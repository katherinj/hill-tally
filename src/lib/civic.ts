/**
 * Pure helpers that turn raw congressional data into HillTally's domain model.
 * Kept framework-free so they are easy to unit test.
 */
import type { BillAction, BillStage, BillType, Chamber, Party, Position, VoteKind } from "./data/types";

export const BILL_TYPES: BillType[] = ["hr", "s", "hjres", "sjres", "hconres", "sconres", "hres", "sres"];

export const BILL_TYPE_LABEL: Record<BillType, string> = {
  hr: "H.R.",
  s: "S.",
  hjres: "H.J.Res.",
  sjres: "S.J.Res.",
  hconres: "H.Con.Res.",
  sconres: "S.Con.Res.",
  hres: "H.Res.",
  sres: "S.Res.",
};

/** congress.gov URL path segment for each bill type. */
export const BILL_TYPE_SLUG: Record<BillType, string> = {
  hr: "house-bill",
  s: "senate-bill",
  hjres: "house-joint-resolution",
  sjres: "senate-joint-resolution",
  hconres: "house-concurrent-resolution",
  sconres: "senate-concurrent-resolution",
  hres: "house-resolution",
  sres: "senate-resolution",
};

export function isBillType(v: string): v is BillType {
  return (BILL_TYPES as string[]).includes(v);
}

export function billLabel(type: BillType, number: string | number) {
  return `${BILL_TYPE_LABEL[type]} ${number}`;
}

export function billId(congress: number, type: BillType, number: string | number) {
  return `${congress}-${type}-${number}`;
}

export function billPath(congress: number, type: BillType, number: string | number) {
  return `/legislation/${congress}/${type}/${number}`;
}

export function congressGovBillUrl(congress: number, type: BillType, number: string | number) {
  return `https://www.congress.gov/bill/${congress}th-congress/${BILL_TYPE_SLUG[type]}/${number}`;
}

/** Parses "H.R. 1234", "hr1234", "S 5", "sjres 209" → type + number. */
export function parseBillQuery(q: string): { type: BillType; number: string } | null {
  const cleaned = q.toLowerCase().replace(/[.\s]/g, "");
  const m = cleaned.match(/^(hr|s|hjres|sjres|hconres|sconres|hres|sres)(\d{1,5})$/);
  return m ? { type: m[1] as BillType, number: String(Number(m[2])) } : null;
}

export function chamberOfType(type: BillType): Chamber {
  return type.startsWith("h") ? "house" : "senate";
}

/** Simple resolutions only need one chamber; joint/concurrent and bills need both. */
export function needsBothChambers(type: BillType) {
  return !(type === "hres" || type === "sres");
}

export function needsPresident(type: BillType) {
  return type === "hr" || type === "s" || type === "hjres" || type === "sjres";
}

/**
 * Derives the pipeline stage from the latest action text, and when available, the full
 * action history. Conservative: if nothing matches we say "introduced"/"committee" rather
 * than guessing a later stage.
 */
export function deriveStage(type: BillType, latestText = "", actions: BillAction[] = []): BillStage {
  const texts = [latestText, ...actions.map((a) => a.text)].map((t) => t.toLowerCase());
  const any = (re: RegExp) => texts.some((t) => re.test(t));

  if (any(/became public law|became private law/)) return "law";
  if (any(/vetoed by president|pocket vetoed/) && !any(/passed over veto|veto overridden/)) return "vetoed";
  if (any(/presented to president/)) return "to_president";

  const passedHouse = any(/passed house|passed\/agreed to in house|agreed to in house|on passage passed|resolution agreed to in house/);
  const passedSenate = any(/passed senate|passed\/agreed to in senate|agreed to in senate|received in the house/);
  // "Received in the House" means it came over from the Senate after Senate passage.
  const receivedInSenate = any(/received in the senate/);

  if (!needsBothChambers(type)) {
    if ((type === "hres" && passedHouse) || (type === "sres" && passedSenate)) return "agreed";
  } else {
    if ((passedHouse || receivedInSenate) && passedSenate) return "passed_both";
    if (passedHouse || receivedInSenate) return "passed_house";
    if (passedSenate) return "passed_senate";
  }

  if (any(/failed of passage|motion to proceed rejected|failed by/)) return "failed";
  if (any(/referred to|committee|subcommittee|reported by|ordered to be reported/)) return "committee";
  return "introduced";
}

/** Ordered milestones for the timeline component, given a bill's type and origin chamber. */
export function stageTrack(type: BillType): BillStage[] {
  if (!needsBothChambers(type)) return ["introduced", "committee", "agreed"];
  const first: BillStage = chamberOfType(type) === "house" ? "passed_house" : "passed_senate";
  const track: BillStage[] = ["introduced", "committee", first, "passed_both"];
  if (needsPresident(type)) track.push("to_president", "law");
  return track;
}

export function stageIndex(type: BillType, stage: BillStage): number {
  const track = stageTrack(type);
  if (stage === "vetoed") return track.indexOf("to_president");
  if (stage === "failed") return -1;
  // A House bill that passed the Senate first is unusual; treat any single-chamber passage as step 3.
  if (stage === "passed_house" || stage === "passed_senate") return 2;
  const i = track.indexOf(stage);
  return i === -1 ? 0 : i;
}

// ── Votes ────────────────────────────────────────────────────────────────

/**
 * Classifies a roll call from its question. The goal is honesty: only "passage" votes are
 * about the measure as a whole; everything else is about procedure, an amendment, or a person.
 */
export function classifyVote(question: string, title = ""): VoteKind {
  const q = `${question} ${title}`.toLowerCase();
  if (/override|objections of the president|veto/.test(q)) return "veto_override";
  if (/cloture/.test(q)) return "cloture";
  if (/nomination|confirmation/.test(q)) return "nomination";
  // Suspension votes pass the measure outright, so they are passage votes despite the "motion" wording.
  if (/suspend the rules and (pass|agree)/.test(q)) return "passage";
  const qOnly = question.toLowerCase();
  if (/amendment/.test(qOnly) && !/senate amendment to the house|house amendment to the senate|concur/.test(qOnly)) return "amendment";
  if (
    /motion to (proceed|table|recommit|adjourn|reconsider|instruct|waive|discharge|refer)|previous question|point of order|quorum|journal|providing for consideration|motion to concur.*with an amendment/.test(
      q,
    )
  )
    return "procedural";
  if (/passage|pass the bill|agreeing to the resolution|suspend the rules and pass|suspend the rules and agree|concur|joint resolution|adoption|on the (bill|resolution|joint resolution|conference report)/.test(q))
    return "passage";
  return "other";
}

export function normalizePosition(raw: string): Position {
  const v = raw.trim().toLowerCase();
  if (v === "yea" || v === "aye" || v === "yes" || v === "guilty") return "yes";
  if (v === "nay" || v === "no" || v === "not guilty") return "no";
  if (v === "present") return "present";
  return "not_voting";
}

export function normalizeParty(raw?: string): Party {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "d" || v.startsWith("democrat")) return "D";
  if (v === "r" || v.startsWith("republican")) return "R";
  if (v === "id") return "ID";
  if (v === "i" || v.startsWith("independent")) return "I";
  if (v === "l" || v.startsWith("libertarian")) return "L";
  return "unknown";
}

// ── States ───────────────────────────────────────────────────────────────

export const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho",
  IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas",
  UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
  WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia", PR: "Puerto Rico", GU: "Guam",
  VI: "U.S. Virgin Islands", AS: "American Samoa", MP: "Northern Mariana Islands",
};

/** Census FIPS → USPS code (states, DC, territories). */
export const FIPS_TO_STATE: Record<string, string> = {
  "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE",
  "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA",
  "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN",
  "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM",
  "36": "NY", "37": "NC", "38": "ND", "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI",
  "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA",
  "54": "WV", "55": "WI", "56": "WY", "60": "AS", "66": "GU", "69": "MP", "72": "PR", "78": "VI",
};

/** Jurisdictions with a non-voting delegate and no senators. */
export const NON_STATES = new Set(["DC", "PR", "GU", "VI", "AS", "MP"]);

export function stateFromName(name: string): string | undefined {
  const n = name.toLowerCase();
  return Object.entries(STATES).find(([, v]) => v.toLowerCase() === n)?.[0];
}

export function districtLabel(state: string, district?: number) {
  if (district === undefined) return state;
  return district === 0 ? `${state}-AL` : `${state}-${district}`;
}

/** Current congress & session from today's date (sessions start Jan 3 of each year). */
export function currentCongress(now = new Date()) {
  const year = now.getUTCFullYear();
  const beforeJan3 = now.getUTCMonth() === 0 && now.getUTCDate() < 3;
  const y = beforeJan3 ? year - 1 : year;
  const congress = Math.floor((y - 1789) / 2) + 1;
  const startYear = 1789 + (congress - 1) * 2;
  return { congress, session: y === startYear ? 1 : 2, startYear, endYear: startYear + 2 };
}

export function stripHtml(html: string) {
  return html
    .replace(/<\/(p|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/**
 * Whether the question put to the vote was approved, from the official result text.
 * Undefined when the wording isn't one we recognize, so the UI can quote it instead of guessing.
 */
export function voteApproved(kind: VoteKind, result: string): boolean | undefined {
  const r = result.toLowerCase();
  // "Veto sustained" means the override failed, so the word alone is ambiguous there.
  if (kind === "other" || (kind === "veto_override" && /sustained/.test(r))) return undefined;
  if (/\bnot\b|fail|reject|defeat/.test(r)) return false;
  if (/passed|agreed|confirmed|adopted|invoked/.test(r)) return true;
  return undefined;
}
