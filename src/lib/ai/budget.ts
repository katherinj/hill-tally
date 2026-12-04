import "server-only";
/**
 * Daily spending cap for AI explanations. Every call (button or automatic) is logged with its cost in
 * `ai_usage`; before a new call we check that today's spend plus a conservative estimate stays under
 * AI_DAILY_BUDGET_USD. "Today" is the UTC day.
 */
import { createAdminClient } from "@/lib/supabase/admin";

/** Claude Opus 5.5 list prices, USD per million tokens. */
const PRICE = { input: 4, output: 20 };
/** Allowance for output + thinking in the pre-call estimate; real calls have used ~1,500. */
const EST_OUTPUT_TOKENS = 3500;

export const dailyBudgetUsd = () => {
  const v = Number(process.env.AI_DAILY_BUDGET_USD);
  return Number.isFinite(v) && v >= 0 && process.env.AI_DAILY_BUDGET_USD !== "" ? v : 0.2;
};

export const costUsd = (inputTokens: number, outputTokens: number) => (inputTokens * PRICE.input + outputTokens * PRICE.output) / 1_000_000;

/** Upper-end estimate for explaining a source of this length (≈4 characters per token, plus the prompt). */
export const estimateCostUsd = (sourceChars: number) => costUsd(Math.ceil(sourceChars / 4) + 1500, EST_OUTPUT_TOKENS);

export interface UsageRow {
  billId: string;
  trigger: "button" | "auto";
  model: string;
  inputTokens: number;
  outputTokens: number;
  ok: boolean;
}

const memory: { at: number; cost: number }[] = [];
const startOfUtcDay = () => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Spent so far today. Throws if the log can't be read, so callers fail closed (no spending). */
export async function spentTodayUsd(): Promise<number> {
  const since = startOfUtcDay();
  const db = createAdminClient();
  if (!db) return memory.filter((m) => m.at >= since).reduce((s, m) => s + m.cost, 0);
  const { data, error } = await db.from("ai_usage").select("cost_usd").gte("created_at", new Date(since).toISOString());
  if (error) throw new Error(`Reading AI usage failed: ${error.message}`);
  return (data ?? []).reduce((s, r) => s + Number(r.cost_usd), 0);
}

export async function canSpend(estimateUsd: number): Promise<{ ok: boolean; spent: number; budget: number }> {
  const budget = dailyBudgetUsd();
  const spent = await spentTodayUsd();
  return { ok: spent + estimateUsd <= budget, spent, budget };
}

export async function recordUsage(u: UsageRow) {
  const cost = costUsd(u.inputTokens, u.outputTokens);
  const db = createAdminClient();
  if (!db) {
    memory.push({ at: Date.now(), cost });
    return cost;
  }
  const { error } = await db.from("ai_usage").insert({
    bill_id: u.billId,
    trigger: u.trigger,
    model: u.model,
    input_tokens: u.inputTokens,
    output_tokens: u.outputTokens,
    cost_usd: cost.toFixed(4),
    ok: u.ok,
  });
  if (error) console.error("[hilltally:budget] could not record usage", error.message);
  return cost;
}
