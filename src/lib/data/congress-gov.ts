import "server-only";
/**
 * Congress.gov API v3 client (official, Library of Congress).
 * Docs: https://github.com/LibraryOfCongress/api.congress.gov
 * Every function returns data already mapped to HillTally's domain types.
 */
import {
  billId,
  billLabel,
  classifyVote,
  currentCongress,
  congressGovBillUrl,
  deriveStage,
  isBillType,
  normalizeParty,
  normalizePosition,
  stateFromName,
  stripHtml,
} from "@/lib/civic";
import type {
  BillAction,
  BillDetail,
  BillSummary,
  BillType,
  Chamber,
  Member,
  MemberDetail,
  MemberVote,
  VoteDetail,
  VoteSummary,
  VoteTotals,
} from "./types";

const BASE = "https://api.congress.gov/v3";

export class UpstreamError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any -- upstream JSON is untyped; we map it defensively */
type Json = any;

export async function cg(path: string, params: Record<string, string | number> = {}, revalidate = 900): Promise<Json> {
  const key = process.env.CONGRESS_GOV_API_KEY;
  if (!key) throw new UpstreamError("CONGRESS_GOV_API_KEY is not set", 500);
  const qs = new URLSearchParams({ format: "json", ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${BASE}${path}?${qs}&api_key=${encodeURIComponent(key)}`, {
    next: { revalidate, tags: ["congress-gov"] },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new UpstreamError(`Congress.gov ${path} → ${res.status}`, res.status);
  return res.json();
}

const chamberOf = (s?: string): Chamber => (s?.toLowerCase().startsWith("s") ? "senate" : "house");

function mapBill(b: Json): BillSummary | null {
  const type = String(b.type ?? "").toLowerCase();
  if (!isBillType(type)) return null;
  const latestText = b.latestAction?.text ?? "";
  return {
    id: billId(b.congress, type, b.number),
    congress: Number(b.congress),
    type,
    number: String(b.number),
    title: b.title ?? "",
    originChamber: chamberOf(b.originChamber),
    introducedDate: b.introducedDate,
    latestAction: b.latestAction ? { date: b.latestAction.actionDate, text: latestText } : undefined,
    stage: deriveStage(type, latestText),
    updateDate: b.updateDate,
    policyArea: b.policyArea?.name,
  };
}

export async function listBills(opts: { congress: number; type?: BillType; limit?: number; offset?: number }) {
  const path = opts.type ? `/bill/${opts.congress}/${opts.type}` : `/bill/${opts.congress}`;
  const json = await cg(path, { sort: "updateDate+desc", limit: opts.limit ?? 20, offset: opts.offset ?? 0 }, 900);
  const bills = ((json?.bills ?? []) as Json[]).map(mapBill).filter((b): b is BillSummary => b !== null);
  return { bills, total: Number(json?.pagination?.count ?? bills.length) };
}

function memberRef(m: Json) {
  return {
    bioguideId: m.bioguideId,
    name: [m.firstName, m.middleName, m.lastName].filter(Boolean).join(" ") || m.fullName,
    party: normalizeParty(m.party),
    state: m.state,
    district: m.district === undefined || m.district === null ? undefined : Number(m.district),
  };
}

export async function getBill(congress: number, type: BillType, number: string): Promise<BillDetail | null> {
  const p = `/bill/${congress}/${type}/${number}`;
  const bill = (await cg(p, {}, 1800))?.bill;
  if (!bill) return null;

  const [actions, summaries, cosponsors, committees, related, text] = await Promise.all([
    cg(`${p}/actions`, { limit: 250 }, 1800),
    bill.summaries?.count ? cg(`${p}/summaries`, {}, 3600) : null,
    bill.cosponsors?.count ? cg(`${p}/cosponsors`, { limit: 250 }, 3600) : null,
    cg(`${p}/committees`, {}, 3600),
    bill.relatedBills?.count ? cg(`${p}/relatedbills`, { limit: 20 }, 3600) : null,
    bill.textVersions?.count ? cg(`${p}/text`, {}, 3600) : null,
  ]);

  const mappedActions: BillAction[] = ((actions?.actions ?? []) as Json[]).map((a) => ({
    date: a.actionDate,
    text: a.text,
    type: a.type,
    chamber: a.sourceSystem?.name?.includes("Senate") ? "senate" : a.sourceSystem?.name?.includes("House") ? "house" : undefined,
  }));
  // De-duplicate identical same-day actions reported by multiple source systems.
  const seen = new Set<string>();
  const dedupedActions = mappedActions.filter((a) => {
    const k = `${a.date}|${a.text}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const latestSummary = ((summaries?.summaries ?? []) as Json[]).sort((a, b) => String(b.updateDate).localeCompare(String(a.updateDate)))[0];
  const base = mapBill(bill)!;

  const recordedVotes: VoteSummary[] = ((actions?.actions ?? []) as Json[])
    .flatMap((a) => (a.recordedVotes ?? []).map((rv: Json) => ({ a, rv })))
    .map(({ a, rv }): VoteSummary | null => {
      const chamber = chamberOf(rv.chamber);
      const roll = Number(rv.rollNumber);
      if (!roll) return null;
      const session = Number(rv.sessionNumber ?? 1);
      return {
        id: `${chamber}-${rv.congress ?? congress}-${session}-${roll}`,
        chamber,
        congress: Number(rv.congress ?? congress),
        session,
        roll,
        date: rv.date ?? a.actionDate,
        question: a.text,
        kind: classifyVote(a.text),
        result: "",
        sourceUrl: rv.url,
      };
    })
    .filter((v): v is VoteSummary => v !== null)
    .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i);

  const versions = ((text?.textVersions ?? []) as Json[]).sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));
  const formats = (versions[0]?.formats ?? []) as Json[];
  const pdf = formats.find((f) => f.type === "Formatted Text") ?? formats.find((f) => f.type === "PDF");

  return {
    ...base,
    stage: deriveStage(type, base.latestAction?.text, dedupedActions),
    policyArea: bill.policyArea?.name,
    sponsors: ((bill.sponsors ?? []) as Json[]).map(memberRef),
    cosponsorCount: Number(bill.cosponsors?.count ?? 0),
    cosponsors: ((cosponsors?.cosponsors ?? []) as Json[]).map((c) => ({
      ...memberRef(c),
      sponsorshipDate: c.sponsorshipDate,
      isOriginal: Boolean(c.isOriginalCosponsor),
    })),
    committees: ((committees?.committees ?? []) as Json[]).map((c) => ({ name: c.name, chamber: chamberOf(c.chamber), systemCode: c.systemCode })),
    actions: dedupedActions,
    crsSummary: latestSummary
      ? { text: stripHtml(latestSummary.text ?? ""), actionDesc: latestSummary.actionDesc, date: latestSummary.actionDate }
      : undefined,
    relatedBills: ((related?.relatedBills ?? []) as Json[])
      .map((r) => {
        const t = String(r.type ?? "").toLowerCase();
        if (!isBillType(t)) return null;
        return {
          id: billId(r.congress, t, r.number),
          label: billLabel(t, r.number),
          title: r.title ?? "",
          relationship: r.relationshipDetails?.[0]?.type ?? "Related bill",
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null),
    laws: ((bill.laws ?? []) as Json[]).map((l) => ({ type: l.type, number: l.number })),
    congressGovUrl: congressGovBillUrl(congress, type, number),
    textUrl: pdf?.url,
    votes: recordedVotes,
  };
}

// ── House votes ──────────────────────────────────────────────────────────

/** The official per-party counts added up, or undefined when the record doesn't carry them. */
function sumPartyTotals(parties: unknown): VoteTotals | undefined {
  if (!Array.isArray(parties) || !parties.length) return undefined;
  const sum = (key: string) => parties.reduce((n, p) => n + Number(p?.[key]), 0);
  const totals = { yes: sum("yeaTotal"), no: sum("nayTotal"), present: sum("presentTotal"), notVoting: sum("notVotingTotal") };
  return Object.values(totals).every(Number.isFinite) ? totals : undefined;
}

function mapHouseVote(v: Json): VoteSummary {
  const t = String(v.legislationType ?? "").toLowerCase();
  const question = v.voteQuestion ?? v.voteType ?? "Recorded vote";
  return {
    id: `house-${v.congress}-${v.sessionNumber}-${v.rollCallNumber}`,
    chamber: "house",
    congress: Number(v.congress),
    session: Number(v.sessionNumber),
    roll: Number(v.rollCallNumber),
    date: v.startDate,
    question,
    kind: classifyVote(question),
    result: v.result ?? "",
    bill: isBillType(t) && v.legislationNumber ? { id: billId(v.congress, t, v.legislationNumber), label: billLabel(t, v.legislationNumber) } : undefined,
    totals: sumPartyTotals(v.votePartyTotal),
    sourceUrl: v.sourceDataURL ?? `https://clerk.house.gov/Votes/${new Date(v.startDate).getFullYear()}${v.rollCallNumber}`,
  };
}

/** Latest House roll calls. The list endpoint is ordered oldest→newest, so we page from the end. */
export async function listHouseVotes(congress: number, session: number, limit = 20): Promise<VoteSummary[]> {
  const head = await cg(`/house-vote/${congress}/${session}`, { limit: 1 }, 600);
  const count = Number(head?.pagination?.count ?? 0);
  if (!count) return [];
  const json = await cg(`/house-vote/${congress}/${session}`, { limit, offset: Math.max(0, count - limit) }, 600);
  const items = (json?.houseRollCallVotes ?? []) as Json[];
  // The list omits the question ("On Passage", "On Motion to Recommit"…), which is what tells us the
  // vote type. Each vote's own record has it; recorded votes never change, so cache those for a week.
  const withQuestions = await Promise.all(
    items.map(async (v) => {
      if (v.voteQuestion) return v;
      const d = await cg(`/house-vote/${congress}/${session}/${v.rollCallNumber}`, {}, 604800).catch(() => null);
      const record = d?.houseRollCallVote;
      return record?.voteQuestion ? { ...v, voteQuestion: record.voteQuestion, votePartyTotal: record.votePartyTotal } : v;
    }),
  );
  return withQuestions.map(mapHouseVote).sort((a, b) => b.roll - a.roll);
}

export async function getHouseVote(congress: number, session: number, roll: number): Promise<VoteDetail | null> {
  const json = await cg(`/house-vote/${congress}/${session}/${roll}/members`, { limit: 500 }, 86400);
  const v = json?.houseRollCallVoteMemberVotes;
  if (!v) return null;
  const members: MemberVote[] = ((v.results ?? []) as Json[]).map((m) => ({
    bioguideId: m.bioguideID,
    name: `${m.firstName ?? ""} ${m.lastName ?? ""}`.trim(),
    party: normalizeParty(m.voteParty),
    state: m.voteState,
    position: normalizePosition(m.voteCast ?? ""),
    rawPosition: m.voteCast ?? "",
  }));
  const summary = mapHouseVote(v);
  return { ...summary, ...tally(members) };
}

export function tally(members: MemberVote[]): { totals: VoteTotals; byParty: Record<string, VoteTotals>; members: MemberVote[] } {
  const empty = (): VoteTotals => ({ yes: 0, no: 0, present: 0, notVoting: 0 });
  const totals = empty();
  const byParty: Record<string, VoteTotals> = {};
  for (const m of members) {
    const key = m.position === "not_voting" ? "notVoting" : m.position;
    totals[key]++;
    (byParty[m.party] ??= empty())[key]++;
  }
  return { totals, byParty, members };
}

// ── Members ──────────────────────────────────────────────────────────────

function mapMemberListItem(m: Json): Member {
  const terms = (m.terms?.item ?? []) as Json[];
  const last = terms[terms.length - 1];
  const [lastName, firstName] = String(m.name ?? "").split(", ");
  const stateName = m.state as string | undefined;
  return {
    bioguideId: m.bioguideId,
    name: firstName ? `${firstName} ${lastName}` : m.name,
    party: normalizeParty(m.partyName),
    state: stateName ? (stateFromName(stateName) ?? stateName) : "",
    stateName,
    district: m.district === undefined || m.district === null ? undefined : Number(m.district),
    chamber: chamberOf(last?.chamber),
    photoUrl: m.depiction?.imageUrl,
    photoAttribution: m.depiction?.attribution ? stripHtml(m.depiction.attribution) : undefined,
  };
}

/** All current members for a state (both chambers). */
export async function listStateMembers(state: string): Promise<Member[]> {
  const json = await cg(`/member/${state}`, { currentMember: "true", limit: 250 }, 86400);
  return ((json?.members ?? []) as Json[]).map(mapMemberListItem);
}

export async function getMemberDetail(bioguideId: string): Promise<Partial<MemberDetail> | null> {
  const m = (await cg(`/member/${bioguideId}`, {}, 86400))?.member;
  if (!m) return null;
  const terms = (m.terms ?? []) as Json[];
  const last = terms[terms.length - 1];
  const party = (m.partyHistory ?? []).at(-1)?.partyAbbreviation ?? m.partyHistory?.[0]?.partyName;
  return {
    bioguideId: m.bioguideId,
    name: m.directOrderName ?? [m.firstName, m.lastName].join(" "),
    party: normalizeParty(party),
    state: stateFromName(m.state ?? "") ?? m.state,
    stateName: m.state,
    district: last?.district ?? m.district,
    chamber: chamberOf(last?.chamber),
    photoUrl: m.depiction?.imageUrl,
    photoAttribution: m.depiction?.attribution ? stripHtml(m.depiction.attribution) : undefined,
    firstServed: terms[0]?.startYear,
    website: m.officialWebsiteUrl,
    phone: m.addressInformation?.phoneNumber,
    office: m.addressInformation?.officeAddress,
    leadership: ((m.leadership ?? []) as Json[])
      .filter((l) => l.current === true || Number(l.congress) >= currentCongress().congress)
      .map((l) => ({ title: l.type, congress: l.congress })),
    sponsoredCount: m.sponsoredLegislation?.count,
    cosponsoredCount: m.cosponsoredLegislation?.count,
  };
}

