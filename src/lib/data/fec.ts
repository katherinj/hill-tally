import "server-only";
/**
 * Campaign finance totals from the Federal Election Commission's OpenFEC API.
 * This is campaign money only. It says nothing about a member's personal wealth.
 */
import type { Legislator } from "./legislators";
import type { CampaignMoney, Chamber, CommitteeKind, PacDetail, PacDonor, PacDonors, PacRecipient } from "./types";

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

/* eslint-disable @typescript-eslint/no-explicit-any */
async function fec(path: string, params: Record<string, string | number> = {}): Promise<any> {
  const key = process.env.FEC_API_KEY;
  if (!key) throw new Error("FEC_API_KEY is not set");
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  // The key goes in a header so it can't end up in a logged URL.
  const res = await fetch(`${BASE}${path}?${qs}`, { headers: { "X-Api-Key": key }, next: { revalidate: 86400, tags: ["fec"] } });
  if (!res.ok) throw new Error(`FEC ${path} → ${res.status}`);
  return res.json();
}

/**
 * Itemized records, largest first. The FEC pages by cursor, so requests run one after another; the
 * cap keeps one busy campaign from using up the whole rate limit (60 requests a minute).
 */
async function schedule(which: "a" | "b", params: Record<string, string | number>) {
  const MAX_PAGES = 15;
  const sort = which === "a" ? "-contribution_receipt_amount" : "-disbursement_amount";
  const rows: any[] = [];
  let cursor: Record<string, string> = {};
  for (let page = 0; page < MAX_PAGES; page++) {
    const json = await fec(`/schedules/schedule_${which}/`, { ...params, per_page: 100, sort, ...cursor });
    rows.push(...json.results);
    if (json.results.length < 100 || !json.pagination?.last_indexes) return { rows: countable(rows), partial: false };
    cursor = json.pagination.last_indexes;
  }
  return { rows: countable(rows), partial: true };
}

/** Memo lines itemize money already counted on another line. */
const countable = (rows: any[]) => rows.filter((r) => r.memo_code !== "X");

function committeeKind(c: any): CommitteeKind {
  if (!c) return "other";
  if (["H", "S", "P"].includes(c.committee_type)) return "candidate";
  if (["X", "Y", "Z"].includes(c.committee_type)) return "party";
  if (c.designation === "J") return "joint";
  if (c.designation === "D" || c.leadership_pac === "X") return "leadership";
  if (["O", "U"].includes(c.committee_type)) return "super";
  const org = { C: "corporation", W: "corporation", L: "union", T: "trade", M: "membership", V: "cooperative" } as Record<string, CommitteeKind>;
  if (org[c.organization_type]) return org[c.organization_type];
  return ["N", "Q"].includes(c.committee_type) ? "independent" : "other";
}

/** Committees (mostly PACs) that gave to a campaign, biggest first. FEC Form 3, line 11(c). */
export async function getPacDonors(campaign: CampaignMoney): Promise<PacDonors> {
  const { candidateId, cycle } = campaign;
  const committees = (await fec(`/candidate/${candidateId}/committees/`, { cycle, per_page: 50 })).results as any[];
  // The campaign's own committees: principal (P) and authorized (A).
  const own = committees.filter((c) => c.designation === "P" || c.designation === "A");
  if (!own.length) throw new Error(`No campaign committee for ${candidateId}`);
  const results = await Promise.all(own.map((c) => schedule("a", { committee_id: c.committee_id, two_year_transaction_period: cycle, line_number: "F3-11C" })));
  const byDonor = new Map<string, PacDonor>();
  for (const r of results.flatMap((x) => x.rows)) {
    const id = /^C\d{8}$/.test(r.contributor_id ?? "") ? r.contributor_id : undefined;
    const name = r.contributor?.name ?? r.contributor_name ?? "";
    const donor = byDonor.get(id ?? name) ?? { id, name, kind: committeeKind(r.contributor), amount: 0 };
    donor.amount += Number(r.contribution_receipt_amount) || 0;
    byDonor.set(id ?? name, donor);
  }
  const donors = [...byDonor.values()].filter((d) => d.amount > 0).sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  return { donors, total: donors.reduce((n, d) => n + d.amount, 0), reported: campaign.from.pacs, partial: results.some((x) => x.partial), cycle };
}

/** One committee: who runs it, its totals, and the federal campaigns it gave to (Form 3X, line 23). */
export async function getPac(id: string, cycle: number, members: Legislator[]): Promise<PacDetail | null> {
  const c = (await fec(`/committee/${id}/`)).results?.[0];
  if (!c) return null;
  const [totals, given] = await Promise.all([
    fec(`/committee/${id}/totals/`, { cycle, per_page: 1 }).then((j) => j.results?.[0]),
    schedule("b", { committee_id: id, two_year_transaction_period: cycle, line_number: "F3X-23" }),
  ]);
  const byFecId = new Map(members.flatMap((m) => m.fecIds.map((f) => [f, m] as const)));
  const recipients = new Map<string, PacRecipient>();
  for (const r of given.rows) {
    const rc = r.recipient_committee;
    const isCampaign = ["H", "S", "P"].includes(rc?.committee_type);
    const candidateId: string | undefined = isCampaign ? (rc.candidate_ids?.[0] ?? r.candidate_id) : undefined;
    const m = candidateId ? byFecId.get(candidateId) : undefined;
    const name = m?.name ?? rc?.name ?? r.recipient_name ?? "";
    const key = m?.bioguideId ?? r.recipient_committee_id ?? name;
    const entry = recipients.get(key) ?? { name, amount: 0, member: m && { bioguideId: m.bioguideId, party: m.party, state: m.state, district: m.district, chamber: m.chamber } };
    entry.amount += Number(r.disbursement_amount) || 0;
    recipients.set(key, entry);
  }
  const sponsor = ((c.sponsor_candidate_ids ?? []) as string[]).map((f) => byFecId.get(f)).find(Boolean);
  const kind = committeeKind(c);
  // For parties and campaigns this field lists a fundraising partner, not who runs the group.
  const linked = ["corporation", "union", "trade", "membership", "cooperative", "leadership"].includes(kind) ? c.affiliated_committee_name : undefined;
  const start = totals?.coverage_start_date?.slice(0, 10);
  const end = totals?.coverage_end_date?.slice(0, 10);
  return {
    id,
    name: c.name,
    kind,
    lobbyist: c.designation === "B" || c.lobbyist_registrant_pac === "X",
    // "Hoyer" adds nothing next to a link to Steny Hoyer.
    linkedTo: !sponsor && linked && linked.toUpperCase() !== "NONE" ? linked : undefined,
    sponsor: sponsor && { bioguideId: sponsor.bioguideId, name: sponsor.name },
    website: webUrl(c.website),
    totals:
      start && end && [totals.receipts, totals.disbursements, totals.last_cash_on_hand_end_period].every(Number.isFinite)
        ? { start, end, raised: totals.receipts, spent: totals.disbursements, cash: totals.last_cash_on_hand_end_period }
        : undefined,
    recipients: [...recipients.values()].filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name)),
    partial: given.partial,
    cycle,
    url: `https://www.fec.gov/data/committee/${id}/`,
  };
}

/** Committees type their own website into the form, so only accept something that parses as a web address. */
function webUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return u.hostname.includes(".") && /^https?:$/.test(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}

async function latestTotals(id: string): Promise<CampaignMoney | null> {
  const r = (await fec(`/candidate/${id}/totals/`, { per_page: 1, sort: "-cycle", election_full: "false" })).results?.[0];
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
    candidateId: id,
    cycle: r.cycle,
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
