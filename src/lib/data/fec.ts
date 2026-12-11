import "server-only";
/**
 * Campaign finance totals from the Federal Election Commission's OpenFEC API.
 * This is campaign money only. It says nothing about a member's personal wealth.
 */
import type { CampaignMoney, Chamber } from "./types";

const BASE = "https://api.open.fec.gov/v1";
/** Reports older than this are from a past campaign, so showing them as current would mislead. */
const MAX_AGE_DAYS = 2 * 365;

export const fecEnabled = () => Boolean(process.env.FEC_API_KEY);

/** Newest two-year totals across a member's FEC ids for the office they hold now, or null when there are none. */
export async function getCampaignMoney(fecIds: string[], chamber: Chamber): Promise<CampaignMoney | null> {
  // Ids start with the office sought (H, S or P); a senator's old House campaign isn't their current one.
  const ids = fecIds.filter((id) => id.startsWith(chamber === "senate" ? "S" : "H"));
  const found = (await Promise.all(ids.map(latestTotals))).filter((x) => x !== null);
  found.sort((a, b) => b.end.localeCompare(a.end));
  return found[0] ?? null;
}

async function latestTotals(id: string): Promise<CampaignMoney | null> {
  const key = process.env.FEC_API_KEY;
  if (!key) throw new Error("FEC_API_KEY is not set");
  // The key goes in a header so it can't end up in a logged URL.
  const res = await fetch(`${BASE}/candidate/${id}/totals/?per_page=1&sort=-cycle&election_full=false`, {
    headers: { "X-Api-Key": key },
    next: { revalidate: 86400, tags: ["fec"] },
  });
  if (!res.ok) throw new Error(`FEC totals for ${id} → ${res.status}`);
  const r = (await res.json())?.results?.[0];
  const end = r?.coverage_end_date?.slice(0, 10);
  const start = r?.coverage_start_date?.slice(0, 10);
  if (!start || !end || Date.now() - Date.parse(end) > MAX_AGE_DAYS * 86_400_000) return null;
  if (![r.receipts, r.disbursements, r.last_cash_on_hand_end_period].every(Number.isFinite)) return null;

  const n = (v: unknown) => Number(v) || 0;
  const from = {
    small: n(r.individual_unitemized_contributions),
    large: n(r.individual_itemized_contributions),
    pacs: n(r.other_political_committee_contributions),
    party: n(r.political_party_committee_contributions),
    self: n(r.candidate_contribution) + n(r.loans_made_by_candidate),
  };
  const known = Object.values(from).reduce((a, b) => a + b, 0);
  return {
    start,
    end,
    raised: r.receipts,
    spent: r.disbursements,
    cash: r.last_cash_on_hand_end_period,
    debt: n(r.last_debts_owed_by_committee),
    from: { ...from, other: Math.max(0, r.receipts - known) },
    url: `https://www.fec.gov/data/candidate/${id}/`,
  };
}
