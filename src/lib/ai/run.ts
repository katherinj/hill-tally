import "server-only";
/**
 * Explain one bill and save the result, under the daily spending cap. Shared by the
 * "Explain this bill" button and the automatic daily job.
 */
import type { BillDetail } from "@/lib/data/types";
import { canSpend, estimateCostUsd, recordUsage } from "./budget";
import { ExplanationError, generateExplanation, getGroundingSource, isAiConfigured, PROMPT_VERSION } from "./explain";
import { writeExplanation } from "./store";

export type ExplainOutcome = { ok: true; costUsd: number } | { ok: false; reason: "unavailable" | "no_source" | "too_long" | "budget" | "failed" };

/** The automatic job skips very long bill texts so one bill can't eat the day's budget. */
const AUTO_MAX_SOURCE_CHARS = 80_000;

/** One generation per bill + source version at a time, so repeated clicks don't multiply cost. */
const inFlight = new Map<string, Promise<ExplainOutcome>>();

export async function explainAndStore(bill: BillDetail, trigger: "button" | "auto"): Promise<ExplainOutcome> {
  if (!isAiConfigured()) return { ok: false, reason: "unavailable" };
  const source = await getGroundingSource(bill);
  if ("error" in source) return { ok: false, reason: source.error };
  if (trigger === "auto" && source.text.length > AUTO_MAX_SOURCE_CHARS) return { ok: false, reason: "too_long" };

  const key = `${bill.id}:${source.hash}`;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const job = (async (): Promise<ExplainOutcome> => {
    try {
      // Fail closed: if today's spend can't be read, don't spend.
      const budget = await canSpend(estimateCostUsd(source.text.length)).catch((e) => {
        console.error("[hilltally:explain] budget check failed", e);
        return null;
      });
      if (!budget) return { ok: false, reason: "unavailable" };
      if (!budget.ok) return { ok: false, reason: "budget" };

      let result;
      try {
        result = await generateExplanation(bill, source);
      } catch (e) {
        if (e instanceof ExplanationError && e.usage) await recordUsage({ billId: bill.id, trigger, ...e.usage, ok: false });
        throw e;
      }
      const costUsd = await recordUsage({ billId: bill.id, trigger, ...result.usage, ok: true });
      await writeExplanation(bill.id, {
        en: result.en,
        es: result.es,
        groundedOn: source.kind,
        sourceHash: source.hash,
        model: result.model,
        promptVersion: PROMPT_VERSION,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, costUsd };
    } catch (e) {
      console.error("[hilltally:explain]", bill.id, e instanceof Error ? e.message : e);
      return { ok: false, reason: "failed" };
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, job);
  return job;
}
