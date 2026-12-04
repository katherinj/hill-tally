/**
 * Daily job: write plain-language explanations (and their one-line summaries) for recently updated
 * bills that don't have one yet, until the daily AI budget is used up. Vercel Cron calls it with
 * `Authorization: Bearer $CRON_SECRET`; see vercel.json.
 */
import { getBill, getRecentBills, isSample } from "@/lib/data";
import { isAiConfigured } from "@/lib/ai/explain";
import { dailyBudgetUsd, spentTodayUsd } from "@/lib/ai/budget";
import { explainAndStore } from "@/lib/ai/run";

export const maxDuration = 300;
/** Stop starting new bills with this much of the time limit left (one bill takes ~15–40 s). */
const STOP_AFTER_MS = 230_000;
const CANDIDATES = 40;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret ? request.headers.get("authorization") !== `Bearer ${secret}` : process.env.NODE_ENV === "production") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isSample || !isAiConfigured()) return Response.json({ skipped: "AI explanations or live data aren't configured" });

  const started = Date.now();
  const { data } = await getRecentBills({ limit: CANDIDATES });
  const todo = data.bills.filter((b) => !b.oneLiner);
  const done: { bill: string; costUsd: number }[] = [];
  const skipped: { bill: string; reason: string }[] = [];
  let stopped: string | undefined;

  for (const b of todo) {
    if (Date.now() - started > STOP_AFTER_MS) {
      stopped = "time limit";
      break;
    }
    const res = await getBill(b.congress, b.type, b.number).catch(() => null);
    const bill = res?.data;
    if (!bill) {
      skipped.push({ bill: b.id, reason: "fetch failed" });
      continue;
    }
    const e = bill.explanation?.en;
    if (e && !e.stale && !e.outdated) continue;
    const out = await explainAndStore(bill, "auto");
    if (out.ok) done.push({ bill: b.id, costUsd: Number(out.costUsd.toFixed(4)) });
    else if (out.reason === "budget" || out.reason === "unavailable") {
      stopped = out.reason === "budget" ? "daily budget reached" : "spending log unavailable, so nothing was spent";
      break;
    } else skipped.push({ bill: b.id, reason: out.reason });
  }

  const spent = await spentTodayUsd().catch(() => null);
  return Response.json({
    explained: done,
    skipped,
    stopped: stopped ?? "no more bills to explain",
    remainingWithoutSummary: todo.length - done.length,
    spentTodayUsd: spent === null ? null : Number(spent.toFixed(4)),
    dailyBudgetUsd: dailyBudgetUsd(),
  });
}
