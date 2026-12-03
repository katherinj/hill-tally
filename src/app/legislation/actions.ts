"use server";

import { revalidatePath } from "next/cache";
import { billPath, isBillType } from "@/lib/civic";
import { getBill, isSample } from "@/lib/data";
import { ExplanationError, generateExplanation, getGroundingSource, isAiConfigured, PROMPT_VERSION } from "@/lib/ai/explain";
import { writeExplanation } from "@/lib/ai/store";

export type ExplainResult = { ok: true } | { ok: false; reason: "unavailable" | "no_source" | "too_long" | "failed" };

/** One generation per bill + source version at a time, so repeated clicks don't multiply cost. */
const inFlight = new Map<string, Promise<ExplainResult>>();

export async function explainBill(congress: number, type: string, number: string): Promise<ExplainResult> {
  if (isSample || !isAiConfigured()) return { ok: false, reason: "unavailable" };
  if (!Number.isInteger(congress) || !isBillType(type) || !/^\d{1,5}$/.test(number)) return { ok: false, reason: "failed" };

  const { data: bill } = await getBill(congress, type, number);
  if (!bill) return { ok: false, reason: "failed" };

  const source = await getGroundingSource(bill);
  if ("error" in source) return { ok: false, reason: source.error };
  // Already explained from this exact source: nothing to do.
  if (bill.explanation?.en && !bill.explanation.en.stale) return { ok: true };

  const key = `${bill.id}:${source.hash}`;
  let job = inFlight.get(key);
  if (!job) {
    job = (async (): Promise<ExplainResult> => {
      try {
        const result = await generateExplanation(bill, source);
        await writeExplanation(bill.id, {
          en: result.en,
          es: result.es,
          groundedOn: source.kind,
          sourceHash: source.hash,
          model: result.model,
          promptVersion: PROMPT_VERSION,
          createdAt: new Date().toISOString(),
        });
        return { ok: true };
      } catch (e) {
        console.error("[hilltally:explain]", bill.id, e instanceof ExplanationError ? e.message : e);
        return { ok: false, reason: "failed" };
      } finally {
        inFlight.delete(key);
      }
    })();
    inFlight.set(key, job);
  }
  const result = await job;
  if (result.ok) revalidatePath(billPath(congress, type, number));
  return result;
}
