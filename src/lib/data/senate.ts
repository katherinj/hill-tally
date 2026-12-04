import "server-only";
/**
 * Senate roll-call votes from senate.gov's official XML feeds (not covered by the Congress.gov API).
 * List:   https://www.senate.gov/legislative/LIS/roll_call_lists/vote_menu_{congress}_{session}.xml
 * Detail: https://www.senate.gov/legislative/LIS/roll_call_votes/vote{congress}{session}/vote_{congress}_{session}_{00001}.xml
 */
import { billId, classifyVote, isBillType, normalizeParty, normalizePosition, parseBillQuery } from "@/lib/civic";
import { tally, UpstreamError } from "./congress-gov";
import type { MemberVote, VoteDetail, VoteSummary } from "./types";

const HEADERS = { "User-Agent": "HillTally/0.1 (civic information app)" };

async function getXml(url: string, revalidate: number) {
  const res = await fetch(url, { headers: HEADERS, next: { revalidate, tags: ["senate"] } });
  if (res.status === 404) return null;
  if (!res.ok) throw new UpstreamError(`senate.gov → ${res.status}`, res.status);
  return res.text();
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").trim();

function tag(xml: string, name: string): string {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
}

function blocks(xml: string, name: string): string[] {
  return [...xml.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "g"))].map((m) => m[1]);
}

const pad = (n: number) => String(n).padStart(5, "0");
export const senateVoteUrl = (c: number, s: number, roll: number) =>
  `https://www.senate.gov/legislative/LIS/roll_call_votes/vote${c}${s}/vote_${c}_${s}_${pad(roll)}.htm`;

function billFromIssue(congress: number, issue: string) {
  const parsed = parseBillQuery(issue);
  if (!parsed) return undefined;
  return { id: billId(congress, parsed.type, parsed.number), label: issue.replace(/\s+/g, " ").trim() };
}

const MONTHS: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

export async function listSenateVotes(congress: number, session: number, limit = 20): Promise<VoteSummary[]> {
  const xml = await getXml(`https://www.senate.gov/legislative/LIS/roll_call_lists/vote_menu_${congress}_${session}.xml`, 600);
  if (!xml) return [];
  const year = Number(tag(xml, "congress_year"));
  return blocks(xml, "vote")
    .slice(0, limit)
    .map((v) => {
      const roll = Number(tag(v, "vote_number"));
      const [day, mon] = tag(v, "vote_date").split("-");
      const question = tag(v, "question");
      const title = tag(v, "title");
      const yes = Number(tag(v, "yeas") || 0);
      const no = Number(tag(v, "nays") || 0);
      return {
        id: `senate-${congress}-${session}-${roll}`,
        chamber: "senate" as const,
        congress,
        session,
        roll,
        date: new Date(Date.UTC(year, MONTHS[mon] ?? 0, Number(day))).toISOString().slice(0, 10),
        question,
        title,
        kind: classifyVote(question, title),
        result: tag(v, "result"),
        bill: billFromIssue(congress, tag(v, "issue")),
        // The list feed has no "not voting" count; the detail page computes the full tally.
        totals: { yes, no, present: 0, notVoting: Math.max(0, 100 - yes - no) },
        sourceUrl: senateVoteUrl(congress, session, roll),
      };
    });
}

export async function getSenateVote(congress: number, session: number, roll: number, lisToBioguide?: Map<string, string>): Promise<VoteDetail | null> {
  const xml = await getXml(`https://www.senate.gov/legislative/LIS/roll_call_votes/vote${congress}${session}/vote_${congress}_${session}_${pad(roll)}.xml`, 86400);
  if (!xml) return null;
  const question = tag(xml, "vote_question_text") || tag(xml, "question");
  const title = tag(xml, "vote_title") || tag(xml, "vote_document_text");
  const docType = tag(xml, "document_type").toLowerCase().replace(/\./g, "");
  const docNum = tag(xml, "document_number");
  const members: MemberVote[] = blocks(xml, "member").map((m) => {
    const raw = tag(m, "vote_cast");
    return {
      bioguideId: lisToBioguide?.get(tag(m, "lis_member_id")),
      name: `${tag(m, "first_name")} ${tag(m, "last_name")}`,
      party: normalizeParty(tag(m, "party")),
      state: tag(m, "state"),
      position: normalizePosition(raw),
      rawPosition: raw,
    };
  });
  const dateText = tag(xml, "vote_date").replace(/,\s+(\d{1,2}:\d{2}\s[AP]M)/, " $1");
  const parsed = new Date(dateText);
  return {
    id: `senate-${congress}-${session}-${roll}`,
    chamber: "senate",
    congress,
    session,
    roll,
    date: isNaN(parsed.getTime()) ? tag(xml, "vote_date") : parsed.toISOString(),
    question,
    title,
    kind: classifyVote(tag(xml, "question") || question, title),
    result: tag(xml, "vote_result_text") || tag(xml, "vote_result"),
    majorityRequired: tag(xml, "majority_requirement") || undefined,
    bill: isBillType(docType) && docNum ? { id: billId(congress, docType, docNum), label: `${tag(xml, "document_name")}` } : undefined,
    sourceUrl: senateVoteUrl(congress, session, roll),
    ...tally(members),
  };
}
