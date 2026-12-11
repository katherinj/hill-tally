import "server-only";
/**
 * HillTally's single data facade. Pages import from here, never from a provider directly.
 * Live mode (CONGRESS_GOV_API_KEY set) reads official sources; otherwise everything comes
 * from the fictional sample set and is labelled as such. The two never mix on one page.
 */
import { cache } from "react";
import { billLabel, currentCongress, NON_STATES, parseBillQuery } from "@/lib/civic";
import { PROMPT_VERSION, crsHash } from "@/lib/ai/explain";
import { readBlurbs, readExplanation, type BillBlurb } from "@/lib/ai/store";
import * as cg from "./congress-gov";
import { fecEnabled, getCampaignMoney, getPac as fetchPac, getPacDonors } from "./fec";
import { lookupAddress, lookupZip } from "./geocode";
import { getCommittees, getLegislators, getMemberCommittees, getSocial, LEGISLATORS_SOURCE, lisToBioguideMap } from "./legislators";
import * as sample from "./sample";
import { getSenateVote, listSenateVotes } from "./senate";
import type {
  BillDetail,
  BillSummary,
  BillType,
  Chamber,
  LookupResult,
  Member,
  MemberDetail,
  MemberVotePosition,
  PacDetail,
  PacDonors,
  Source,
  Sourced,
  VoteDetail,
  VoteSummary,
} from "./types";

export type DataMode = "live" | "sample";
export const dataMode: DataMode = process.env.CONGRESS_GOV_API_KEY ? "live" : "sample";
export const isSample = dataMode === "sample";

export const SOURCES = {
  congressGov: { name: "Congress.gov API (Library of Congress)", url: "https://api.congress.gov/", kind: "official" },
  senate: { name: "U.S. Senate roll call votes (senate.gov)", url: "https://www.senate.gov/legislative/votes_new.htm", kind: "official" },
  houseClerk: { name: "Office of the Clerk, U.S. House", url: "https://clerk.house.gov/Votes", kind: "official" },
  census: { name: "U.S. Census Bureau Geocoder", url: "https://geocoding.geo.census.gov/", kind: "official" },
  fec: { name: "Federal Election Commission (OpenFEC)", url: "https://www.fec.gov/data/", kind: "official" },
  legislators: LEGISLATORS_SOURCE,
  sample: { name: "HillTally sample data (fictional)", kind: "sample" },
  ai: { name: "Plain-language explanation by Claude (Anthropic), from the official text", kind: "ai" },
} satisfies Record<string, Source>;

const wrap = <T>(data: T, sources: Source[]): Sourced<T> => ({ data, sources, fetchedAt: new Date().toISOString() });
const sampleWrap = <T>(data: T) => wrap(data, [SOURCES.sample]);

export const getCongressInfo = () => currentCongress();

// ── Bills ────────────────────────────────────────────────────────────────

export const getRecentBills = cache(async (opts: { type?: BillType; limit?: number; offset?: number } = {}) => {
  if (isSample) {
    const bills = sample.SAMPLE_BILLS.filter((b) => !opts.type || b.type === opts.type).sort((a, b) =>
      String(b.updateDate).localeCompare(String(a.updateDate)),
    );
    return sampleWrap({ bills: bills as BillSummary[], total: bills.length });
  }
  const { congress } = currentCongress();
  const res = await cg.listBills({ congress, ...opts });
  const bills = await withBlurbs(res.bills);
  return wrap({ ...res, bills }, bills.some((b) => b.oneLiner) ? [SOURCES.congressGov, SOURCES.ai] : [SOURCES.congressGov]);
});

/** Adds stored AI summaries to bills. Never fails: a list without them is fine. */
async function withBlurbs<T extends BillSummary>(bills: T[]): Promise<T[]> {
  const blurbs = await readBlurbs(bills.map((b) => b.id)).catch(() => new Map<string, BillBlurb>());
  return bills.map((b) => ({ ...b, ...blurbs.get(b.id) }));
}

export const getBill = cache(async (congress: number, type: BillType, number: string): Promise<Sourced<BillDetail | null>> => {
  if (isSample) return sampleWrap(sample.SAMPLE_BILLS.find((b) => b.congress === congress && b.type === type && b.number === number) ?? null);
  const bill = await cg.getBill(congress, type, number);
  if (!bill) return wrap(null, [SOURCES.congressGov]);
  const stored = await readExplanation(bill.id).catch(() => null);
  if (stored) {
    // A CRS summary published after a text-based explanation, or an edited summary, makes it stale.
    const currentHash = bill.crsSummary ? crsHash(bill) : undefined;
    const stale = currentHash !== undefined && stored.sourceHash !== currentHash;
    const outdated = stored.promptVersion !== PROMPT_VERSION;
    const meta = { kind: "ai" as const, model: stored.model, generatedAt: stored.createdAt, groundedOn: stored.groundedOn, stale, outdated };
    bill.explanation = { en: { ...stored.en, ...meta }, es: { ...stored.es, ...meta } };
  }
  return wrap(bill, stored ? [SOURCES.congressGov, SOURCES.ai] : [SOURCES.congressGov]);
});

/**
 * Title search over the most recently updated bills. Congress.gov's API has no full-text search, so
 * this covers the latest 250 bills; exact bill numbers (e.g. "HR 1234") are fetched directly.
 * Phase 3 replaces this with Postgres full-text search over an ingested copy.
 */
export async function searchBills(q: string, limit = 20): Promise<Sourced<BillSummary[]>> {
  const parsed = parseBillQuery(q);
  if (isSample) {
    const needle = q.toLowerCase();
    return sampleWrap(
      sample.SAMPLE_BILLS.filter(
        (b) =>
          (parsed && b.type === parsed.type && b.number === parsed.number) ||
          b.title.toLowerCase().includes(needle) ||
          b.policyArea?.toLowerCase().includes(needle),
      ).slice(0, limit),
    );
  }
  const { congress } = currentCongress();
  let found: BillSummary[];
  if (parsed) {
    const b = await cg.getBill(congress, parsed.type, parsed.number).catch(() => null);
    found = b ? [b] : [];
  } else {
    const { bills } = await cg.listBills({ congress, limit: 250 });
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    found = bills.filter((b) => words.every((w) => b.title.toLowerCase().includes(w))).slice(0, limit);
  }
  const withLines = await withBlurbs(found);
  return wrap(withLines, withLines.some((b) => b.oneLiner) ? [SOURCES.congressGov, SOURCES.ai] : [SOURCES.congressGov]);
}

// ── Votes ────────────────────────────────────────────────────────────────

export const getRecentVotes = cache(async (opts: { chamber?: Chamber; limit?: number } = {}): Promise<Sourced<VoteSummary[]>> => {
  const limit = opts.limit ?? 20;
  if (isSample) return sampleWrap(sample.SAMPLE_VOTES.filter((v) => !opts.chamber || v.chamber === opts.chamber).slice(0, limit));
  const { congress, session } = currentCongress();
  const [house, senate] = await Promise.all([
    opts.chamber === "senate" ? [] : cg.listHouseVotes(congress, session, limit).catch(() => []),
    opts.chamber === "house" ? [] : listSenateVotes(congress, session, limit).catch(() => []),
  ]);
  const votes = [...house, ...senate].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  const sources: Source[] = [];
  if (opts.chamber !== "senate") sources.push(SOURCES.congressGov, SOURCES.houseClerk);
  if (opts.chamber !== "house") sources.push(SOURCES.senate);
  return wrap(votes, sources);
});

export const getVote = cache(async (chamber: Chamber, congress: number, session: number, roll: number): Promise<Sourced<VoteDetail | null>> => {
  if (isSample) return sampleWrap(sample.SAMPLE_VOTES.find((v) => v.chamber === chamber && v.roll === roll) ?? null);
  if (chamber === "house") return wrap(await cg.getHouseVote(congress, session, roll), [SOURCES.congressGov, SOURCES.houseClerk]);
  const lis = await lisToBioguideMap().catch(() => undefined);
  return wrap(await getSenateVote(congress, session, roll, lis), [SOURCES.senate, ...(lis ? [SOURCES.legislators] : [])]);
});

// ── Location & members ───────────────────────────────────────────────────

export async function lookupLocation(input: { zip?: string; address?: string }): Promise<LookupResult> {
  if (isSample) return { status: "ok", method: "sample", matches: [{ state: sample.SAMPLE_STATE, district: 1 }] };
  if (input.address) return lookupAddress(input.address);
  if (input.zip) return lookupZip(input.zip);
  return { status: "not_found" };
}

export const getDelegation = cache(async (state: string, district: number) => {
  if (isSample) {
    const ms = sample.SAMPLE_MEMBERS.filter((x) => x.state === state);
    return sampleWrap({
      senators: ms.filter((x) => x.chamber === "senate"),
      representative: ms.find((x) => x.chamber === "house" && x.district === district),
    });
  }
  const members = await cg.listStateMembers(state);
  return wrap(
    {
      senators: NON_STATES.has(state) ? [] : members.filter((x) => x.chamber === "senate"),
      representative: members.find((x) => x.chamber === "house" && (x.district ?? 0) === district),
    },
    [SOURCES.congressGov],
  );
});

export const getMember = cache(async (bioguideId: string): Promise<Sourced<MemberDetail | null>> => {
  if (isSample) return sampleWrap(sample.sampleMemberDetail(bioguideId));
  const [official, legislators, social, committees] = await Promise.all([
    cg.getMemberDetail(bioguideId),
    getLegislators().catch(() => []),
    getSocial(bioguideId).catch(() => []),
    getMemberCommittees(bioguideId).catch(() => []),
  ]);
  if (!official) return wrap(null, [SOURCES.congressGov]);
  const community = legislators.find((l) => l.bioguideId === bioguideId);
  const detail: MemberDetail = {
    bioguideId,
    name: official.name ?? community?.name ?? bioguideId,
    party: official.party && official.party !== "unknown" ? official.party : (community?.party ?? "unknown"),
    state: official.state ?? community?.state ?? "",
    stateName: official.stateName,
    district: official.district ?? community?.district,
    chamber: official.chamber ?? community?.chamber ?? "house",
    photoUrl: official.photoUrl,
    photoAttribution: official.photoAttribution,
    firstServed: official.firstServed,
    termEnd: community?.termEnd,
    // Official values first; community dataset fills gaps.
    website: official.website ?? community?.website,
    phone: official.phone ?? community?.phone,
    office: official.office ?? community?.office,
    contactForm: community?.contactForm,
    social,
    committees,
    leadership: official.leadership ?? [],
    sponsoredCount: official.sponsoredCount,
    cosponsoredCount: official.cosponsoredCount,
    congressGovUrl: `https://www.congress.gov/member/${bioguideId}`,
  };
  return wrap(detail, [SOURCES.congressGov, SOURCES.legislators]);
});

/** Campaign totals from the FEC, or null when there's no key, no current campaign, or only sample data. */
export const getMemberCampaign = cache(async (bioguideId: string, chamber: Chamber) => {
  if (isSample || !fecEnabled()) return null;
  const legislator = (await getLegislators()).find((l) => l.bioguideId === bioguideId);
  return legislator ? getCampaignMoney(legislator.fecIds, chamber) : null;
});

/** Committees that gave to a member's campaign, or null when there's no campaign data to read. */
export const getMemberPacs = cache(async (bioguideId: string, chamber: Chamber): Promise<Sourced<PacDonors> | null> => {
  const campaign = await getMemberCampaign(bioguideId, chamber);
  return campaign ? wrap(await getPacDonors(campaign), [SOURCES.fec]) : null;
});

/** One PAC for the current two-year FEC period. Null when the FEC has no such committee. */
export const getPac = cache(async (id: string): Promise<Sourced<PacDetail | null>> => {
  const year = new Date().getFullYear();
  const pac = await fetchPac(id, year + (year % 2), await getLegislators());
  return wrap(pac, pac?.recipients.some((r) => r.member) || pac?.sponsor ? [SOURCES.fec, SOURCES.legislators] : [SOURCES.fec]);
});

/** Positions on the most recent roll calls in the member's chamber. */
export const getMemberVotes = cache(async (bioguideId: string, chamber: Chamber, limit = 15): Promise<Sourced<MemberVotePosition[]>> => {
  if (isSample) {
    return sampleWrap(
      sample.SAMPLE_VOTES.flatMap((v) => {
        const p = v.members.find((x) => x.bioguideId === bioguideId);
        return p ? [{ vote: v, position: p.position }] : [];
      }),
    );
  }
  const { data: votes } = await getRecentVotes({ chamber, limit });
  const details = await Promise.all(votes.map((v) => getVote(chamber, v.congress, v.session, v.roll).catch(() => null)));
  const out: MemberVotePosition[] = [];
  details.forEach((d, i) => {
    const p = d?.data?.members.find((x) => x.bioguideId === bioguideId);
    // The full record carries the exact question, so prefer its wording and vote type.
    if (p) out.push({ vote: { ...votes[i], question: d!.data!.question, kind: d!.data!.kind, totals: d!.data!.totals, title: d!.data!.title ?? votes[i].title }, position: p.position });
  });
  return wrap(out, chamber === "house" ? [SOURCES.congressGov, SOURCES.houseClerk] : [SOURCES.senate, SOURCES.legislators]);
});

export async function searchMembers(q: string, limit = 12): Promise<Sourced<Member[]>> {
  const needle = q.toLowerCase();
  if (isSample) return sampleWrap(sample.SAMPLE_MEMBERS.filter((x) => x.name.toLowerCase().includes(needle)).slice(0, limit));
  const all = await getLegislators();
  const upper = q.trim().toUpperCase();
  return wrap(
    all
      .filter((l) => l.name.toLowerCase().includes(needle) || l.state === upper)
      .slice(0, limit)
      .map((l) => ({ bioguideId: l.bioguideId, name: l.name, party: l.party, state: l.state, district: l.district, chamber: l.chamber })),
    [SOURCES.legislators],
  );
}

export async function searchCommittees(q: string, limit = 8) {
  if (isSample) return sampleWrap([] as Awaited<ReturnType<typeof getCommittees>>);
  const needle = q.toLowerCase();
  const all = await getCommittees();
  return wrap(
    all.filter((c) => c.name.toLowerCase().includes(needle) || c.jurisdiction?.toLowerCase().includes(needle)).slice(0, limit),
    [SOURCES.legislators],
  );
}

/** Runs a data call and captures failure, so one unreachable source doesn't take down a whole page. */
export async function attempt<T>(p: Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await p };
  } catch (e) {
    console.error("[hilltally:data]", e);
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export { billLabel };
export type { BillDetail, BillSummary, MemberDetail, Sourced, VoteDetail, VoteSummary };
