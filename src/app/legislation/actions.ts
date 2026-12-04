"use server";

import { revalidatePath } from "next/cache";
import { billPath, isBillType } from "@/lib/civic";
import { getBill, isSample } from "@/lib/data";
import { isAiConfigured } from "@/lib/ai/explain";
import { explainAndStore } from "@/lib/ai/run";

export type ExplainResult = { ok: true } | { ok: false; reason: "unavailable" | "no_source" | "too_long" | "budget" | "failed" };

export async function explainBill(congress: number, type: string, number: string): Promise<ExplainResult> {
  if (isSample || !isAiConfigured()) return { ok: false, reason: "unavailable" };
  if (!Number.isInteger(congress) || !isBillType(type) || !/^\d{1,5}$/.test(number)) return { ok: false, reason: "failed" };

  const { data: bill } = await getBill(congress, type, number);
  if (!bill) return { ok: false, reason: "failed" };
  // Already explained from this exact source with the current prompt: nothing to do.
  if (bill.explanation?.en && !bill.explanation.en.stale && !bill.explanation.en.outdated) return { ok: true };

  const result = await explainAndStore(bill, "button");
  if (!result.ok) return result;
  revalidatePath(billPath(congress, type, number));
  return { ok: true };
}
