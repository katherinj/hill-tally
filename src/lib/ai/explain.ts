import "server-only";
/**
 * Plain-language bill explanations (EN + ES), written by Claude and grounded only on official text:
 * the CRS summary when one exists, otherwise the bill's own text. Nothing else is given to the model,
 * and the prompt forbids adding facts that aren't in that source.
 */
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { billLabel, stripHtml } from "@/lib/civic";
import type { BillDetail } from "@/lib/data/types";
import { IMPACT_AREAS } from "@/lib/impact-areas";

export const EXPLAIN_MODEL = "claude-opus-5-5";
/** Bump when the prompt or schema changes; stored explanations record it. */
export const PROMPT_VERSION = "2026-12-03.2";
/** Above this the bill text is too long to explain reliably in one pass; we say so instead of truncating. */
const MAX_SOURCE_CHARS = 400_000;

export const isAiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

const Section = z.object({
  oneLiner: z.string().describe("One sentence, at most 20 words: what the bill would do."),
  summary: z.string().describe("2-4 short sentences: what the bill would do."),
  whyItMatters: z.string().describe("1-2 sentences: who or what it affects, drawn only from the source."),
  keyPoints: z.array(z.string()).describe("2-5 short bullets naming the main provisions."),
  forYou: z.string().describe("1-2 sentences: what would directly change for an ordinary person, or a plain statement that nothing changes directly."),
  impacts: z
    .array(z.object({ area: z.enum(IMPACT_AREAS), effect: z.string().describe("1 sentence: what the source says would change in this area.") }))
    .describe("Only areas the source explicitly addresses; empty if none apply."),
});
const ExplanationSchema = z.object({ en: Section, es: Section });
export type ExplanationBody = z.infer<typeof Section>;

const SYSTEM = `You write plain-language explanations of U.S. congressional bills for HillTally, a nonpartisan civic information app used by first-time voters, young adults, and Spanish-speaking Americans.

You will receive a bill's metadata and one official source document: either the summary written by the nonpartisan Congressional Research Service (CRS) or the bill's legislative text.

Accuracy rules — these matter more than readability:
- Use only facts stated in the source document and metadata. Do not add numbers, dates, programs, effects, motivations, history, or context that the source doesn't contain, even if you believe them to be true.
- If the source is silent or unclear about something, leave it out. Don't guess.
- Preserve the legal meaning. Keep the difference between "requires" and "allows", "directs" and "authorizes", "prohibits" and "limits". Keep amounts, deadlines, and agency names exactly as written.
- Use "would" for anything that is not yet law. The current status is given in the metadata.
- Describe what the bill does, never whether it is good or bad. No persuasive, emotional, or partisan wording, and don't describe what supporters or critics think unless the source itself says so.

Style:
- About an 8th-grade reading level. Short sentences. Explain any unavoidable legal term in a few words.
- oneLiner: one sentence of at most 20 words saying what the bill would do. It appears under the bill's title in lists, so don't repeat the bill number or official title.
- summary: 2–4 sentences. whyItMatters: 1–2 sentences on who or what would be affected. keyPoints: 2–5 brief bullets, no trailing periods needed.
- forYou: 1–2 sentences, addressed to the reader as "you", on what would directly change for an ordinary person if this became law, based only on the source. Many bills don't change anything directly for individuals (studies, reports, agency procedures, commemorations); then say so plainly, e.g. "This bill wouldn't directly change anything for you; it orders a study." Never speculate about indirect, long-term, or economic effects.
- impacts: list only the everyday-life areas the source explicitly addresses, each with one factual sentence on what would change there. A bill about penalties for online drug sales touches public_safety, not healthcare. Don't stretch to fill areas; an empty list is a correct answer. Use the same areas, in the same order, in en and es.

Spanish (es): write it directly in natural, standard U.S. Spanish for a general audience — not a word-for-word translation of the English — with the same facts and the same caution. Keep bill numbers as written. Keep official names of agencies and programs in English, followed by a short Spanish explanation in parentheses the first time they appear.`;

export interface GroundingSource {
  kind: "crs_summary" | "bill_text";
  text: string;
  hash: string;
}

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const crsHash = (bill: BillDetail) => hash(`crs:${bill.title}\n${bill.crsSummary?.text ?? ""}`);

/** The CRS summary when available (official, concise); otherwise the latest bill text. */
export async function getGroundingSource(bill: BillDetail): Promise<GroundingSource | { error: "no_source" | "too_long" }> {
  if (bill.crsSummary?.text) {
    const text = bill.crsSummary.text;
    return { kind: "crs_summary", text, hash: crsHash(bill) };
  }
  if (!bill.textUrl) return { error: "no_source" };
  const res = await fetch(bill.textUrl, { next: { revalidate: 86400 } });
  if (!res.ok) return { error: "no_source" };
  const raw = await res.text();
  const text = bill.textUrl.endsWith(".pdf") ? "" : stripHtml(raw);
  if (!text) return { error: "no_source" };
  if (text.length > MAX_SOURCE_CHARS) return { error: "too_long" };
  return { kind: "bill_text", text, hash: hash(`text:${bill.title}\n${text}`) };
}

export interface CallUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export class ExplanationError extends Error {
  constructor(
    message: string,
    /** Tokens billed for the failed call, so the spending log stays complete. */
    readonly usage?: CallUsage,
  ) {
    super(message);
  }
}

export async function generateExplanation(bill: BillDetail, source: GroundingSource) {
  const client = new Anthropic();
  const sourceLabel = source.kind === "crs_summary" ? "Congressional Research Service summary" : "Bill text";
  const response = await client.beta.messages.parse({
    model: EXPLAIN_MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: { effort: "medium", format: betaZodOutputFormat(ExplanationSchema) },
    // If a safety classifier declines, the API retries on a fallback model inside the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [
      {
        role: "user",
        content: `<bill>
Number: ${billLabel(bill.type, bill.number)} (${bill.congress}th Congress)
Official title: ${bill.title}
Current status: ${bill.stage}${bill.latestAction ? ` — latest action ${bill.latestAction.date}: ${bill.latestAction.text}` : ""}
</bill>

<source type="${source.kind}" label="${sourceLabel}">
${source.text}
</source>

Write the explanation in English (en) and Spanish (es).`,
      },
    ],
  });

  const u = response.usage;
  const usage: CallUsage = {
    model: response.model,
    inputTokens: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
    outputTokens: u.output_tokens,
  };
  if (response.stop_reason === "refusal") throw new ExplanationError("The model declined to explain this bill.", usage);
  if (response.stop_reason === "max_tokens") throw new ExplanationError("The explanation was cut off.", usage);
  if (!response.parsed_output) throw new ExplanationError("The explanation didn't match the expected format.", usage);
  return { ...response.parsed_output, model: response.model, usage };
}
