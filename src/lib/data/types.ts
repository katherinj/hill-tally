/**
 * Shared domain types. Every value that reaches the UI is wrapped in `Sourced<T>`
 * so provenance (who published it, when we fetched it) is never lost.
 */
import type { ImpactArea } from "@/lib/impact-areas";

export type SourceKind = "official" | "community" | "ai" | "sample";

export interface Source {
  name: string;
  url?: string;
  kind: SourceKind;
}

export interface Sourced<T> {
  data: T;
  sources: Source[];
  /** ISO timestamp of when HillTally fetched this from upstream. */
  fetchedAt: string;
}

export type Chamber = "house" | "senate";
export type Party = "D" | "R" | "I" | "ID" | "L" | "unknown";

export interface CongressInfo {
  congress: number;
  session: number;
  startYear: number;
  endYear: number;
}

// ── Bills ────────────────────────────────────────────────────────────────

export type BillType = "hr" | "s" | "hjres" | "sjres" | "hconres" | "sconres" | "hres" | "sres";

/** Coarse pipeline stage, derived from official actions. */
export type BillStage =
  | "introduced"
  | "committee"
  | "passed_house"
  | "passed_senate"
  | "passed_both"
  | "to_president"
  | "law"
  | "vetoed"
  | "agreed" // simple resolutions: adopted by one chamber
  | "failed";

export interface BillSummary {
  id: string; // "119-hr-1234"
  congress: number;
  type: BillType;
  number: string;
  title: string;
  originChamber: Chamber;
  introducedDate?: string;
  latestAction?: { date: string; text: string };
  stage: BillStage;
  updateDate?: string;
  policyArea?: string;
  /** One-sentence AI summary, when an explanation has been generated for this bill. */
  oneLiner?: { en: string; es: string };
  /** From the same AI explanation: what it would mean for an ordinary person, and the areas it touches. */
  forYou?: { en?: string; es?: string };
  impactAreas?: ImpactArea[];
}

export interface MemberRef {
  bioguideId: string;
  name: string;
  party: Party;
  state: string;
  district?: number;
}

export interface BillAction {
  date: string;
  text: string;
  type?: string;
  chamber?: Chamber;
}

export interface BillDetail extends BillSummary {
  sponsors: MemberRef[];
  cosponsorCount: number;
  cosponsors: (MemberRef & { sponsorshipDate?: string; isOriginal?: boolean })[];
  committees: { name: string; chamber?: Chamber; systemCode?: string }[];
  actions: BillAction[];
  /** Official CRS summary (HTML stripped to paragraphs). */
  crsSummary?: { text: string; actionDesc: string; date: string };
  /** Plain-language explanation; present only when generated & stored. */
  explanation?: { en?: PlainExplanation; es?: PlainExplanation };
  relatedBills: { id: string; label: string; title: string; relationship: string }[];
  laws: { type: string; number: string }[];
  congressGovUrl: string;
  textUrl?: string;
  votes: VoteSummary[];
}

export interface PlainExplanation {
  oneLiner?: string;
  summary: string;
  /** What would directly change for an ordinary person, or a plain "nothing directly". */
  forYou?: string;
  impacts?: { area: ImpactArea; effect: string }[];
  whyItMatters?: string;
  keyPoints?: string[];
  /** Which official document the AI text was grounded on. */
  groundedOn?: "crs_summary" | "bill_text";
  /** True when the official source changed after this explanation was written. */
  stale?: boolean;
  /** Written with an older prompt that lacks newer sections (one-liner, impacts). */
  outdated?: boolean;
  /** "ai" for generated text, "sample" for sample data. */
  kind: "ai" | "sample";
  model?: string;
  generatedAt?: string;
}

// ── Votes ────────────────────────────────────────────────────────────────

export type VoteKind = "passage" | "amendment" | "procedural" | "cloture" | "nomination" | "veto_override" | "other";
export type Position = "yes" | "no" | "present" | "not_voting";

export interface VoteTotals {
  yes: number;
  no: number;
  present: number;
  notVoting: number;
}

export interface VoteSummary {
  id: string; // "house-119-2-74"
  chamber: Chamber;
  congress: number;
  session: number;
  roll: number;
  date: string;
  question: string;
  kind: VoteKind;
  result: string;
  title?: string;
  bill?: { id: string; label: string };
  totals?: VoteTotals;
  sourceUrl: string;
}

export interface MemberVote {
  bioguideId?: string;
  name: string;
  party: Party;
  state: string;
  position: Position;
  rawPosition: string;
}

export interface VoteDetail extends VoteSummary {
  members: MemberVote[];
  byParty: Record<string, VoteTotals>;
  majorityRequired?: string;
}

// ── Members ──────────────────────────────────────────────────────────────

export interface Member extends MemberRef {
  chamber: Chamber;
  photoUrl?: string;
  photoAttribution?: string;
  stateName?: string;
}

/** A campaign's money over a two-year FEC reporting period. Not the member's personal finances. */
export interface CampaignMoney {
  candidateId: string;
  /** The even year that ends the FEC two-year period. */
  cycle: number;
  start: string;
  end: string;
  raised: number;
  spent: number;
  cash: number;
  debt: number;
  /** Where the money raised came from; `other` is whatever the FEC's categories don't account for. */
  from: Record<"small" | "large" | "pacs" | "party" | "self" | "other", number>;
  url: string;
}

export type CommitteeKind =
  | "corporation" | "union" | "trade" | "membership" | "cooperative" // PACs run by an organization
  | "leadership" | "independent" | "super" | "joint" | "party" | "candidate" | "other";

/** A PAC or other political committee that gave to a campaign, with its donations added up. */
export interface PacDonor {
  id?: string;
  name: string;
  kind: CommitteeKind;
  amount: number;
}

export interface PacDonors {
  donors: PacDonor[];
  total: number;
  /** The campaign's own PAC total. Larger than `total` while the FEC is still posting itemized donations. */
  reported: number;
  /** True when there were too many records to read them all; only the largest donations are included. */
  partial: boolean;
  cycle: number;
}

export interface PacRecipient {
  name: string;
  amount: number;
  /** Set when the recipient is a current member of Congress. */
  member?: { bioguideId: string; party: Party; state: string; district?: number; chamber: Chamber };
}

export interface PacDetail {
  id: string;
  name: string;
  kind: CommitteeKind;
  lobbyist: boolean;
  /** The connected organization or sponsoring member, as reported to the FEC. */
  linkedTo?: string;
  sponsor?: { bioguideId: string; name: string };
  website?: string;
  totals?: { start: string; end: string; raised: number; spent: number; cash: number };
  recipients: PacRecipient[];
  partial: boolean;
  cycle: number;
  url: string;
}

export interface MemberDetail extends Member {
  firstServed?: number;
  termEnd?: string;
  website?: string;
  phone?: string;
  office?: string;
  contactForm?: string;
  social: { platform: "x" | "facebook" | "youtube" | "instagram" | "mastodon"; handle: string; url: string }[];
  committees: { name: string; role?: string; url?: string }[];
  leadership: { title: string; congress?: number }[];
  sponsoredCount?: number;
  cosponsoredCount?: number;
  congressGovUrl: string;
}

export interface MemberVotePosition {
  vote: VoteSummary;
  position: Position;
}

// ── Location lookup ──────────────────────────────────────────────────────

export interface DistrictMatch {
  state: string; // USPS code
  district: number; // 0 = at-large
  /** Share of the ZIP's land area in this district (ZIP lookups only). */
  share?: number;
}

export type LookupResult =
  | { status: "ok"; method: "address" | "zip" | "sample"; matches: DistrictMatch[]; matchedAddress?: string }
  | { status: "not_found" | "needs_address" | "unavailable"; message?: string };
