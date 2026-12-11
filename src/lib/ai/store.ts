import "server-only";
/**
 * Where generated explanations live. Production: the `bill_explanations` table, read and written
 * server-side with the service-role key. Without Supabase: an in-memory map, fine for local development only.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import type { BillSummary } from "@/lib/data/types";
import type { ExplanationBody } from "./explain";

export interface StoredExplanation {
  en: ExplanationBody;
  es: ExplanationBody;
  groundedOn: "crs_summary" | "bill_text";
  sourceHash: string;
  model: string;
  promptVersion: string;
  createdAt: string;
}

const memory = new Map<string, StoredExplanation>();

export async function readExplanation(billId: string): Promise<StoredExplanation | null> {
  const supabase = createAdminClient();
  if (!supabase) return memory.get(billId) ?? null;
  const { data } = await supabase
    .from("bill_explanations")
    .select("locale, body, grounded_on, source_hash, model, prompt_version, created_at")
    .eq("bill_id", billId)
    .order("created_at", { ascending: false })
    .limit(2);
  const en = data?.find((r) => r.locale === "en");
  const es = data?.find((r) => r.locale === "es" && r.source_hash === en?.source_hash);
  if (!en || !es) return null;
  return {
    en: en.body,
    es: es.body,
    groundedOn: en.grounded_on,
    sourceHash: en.source_hash,
    model: en.model,
    promptVersion: en.prompt_version,
    createdAt: en.created_at,
  };
}

export async function writeExplanation(billId: string, e: StoredExplanation) {
  const admin = createAdminClient();
  if (!admin) {
    memory.set(billId, e);
    return;
  }
  const rows = (["en", "es"] as const).map((locale) => ({
    bill_id: billId,
    locale,
    body: e[locale],
    grounded_on: e.groundedOn,
    source_hash: e.sourceHash,
    model: e.model,
    prompt_version: e.promptVersion,
  }));
  const { error } = await admin.from("bill_explanations").upsert(rows, { onConflict: "bill_id,locale,source_hash" });
  if (error) throw new Error(`Saving explanation failed: ${error.message}`);
}

/** The short parts of an explanation, for bill cards. */
export type BillBlurb = Required<Pick<BillSummary, "oneLiner" | "forYou" | "impactAreas">>;

const toBlurb = (en: ExplanationBody, es: ExplanationBody): BillBlurb => ({
  oneLiner: { en: en.oneLiner, es: es.oneLiner },
  forYou: { en: en.forYou, es: es.forYou },
  impactAreas: (en.impacts ?? []).map((i) => i.area),
});

/**
 * Card-sized summaries for a list of bills, from the newest explanation per bill and language.
 * Missing bills are simply absent; any failure returns an empty map so lists still render.
 */
export async function readBlurbs(billIds: string[]): Promise<Map<string, BillBlurb>> {
  const out = new Map<string, BillBlurb>();
  if (!billIds.length) return out;
  const supabase = createAdminClient();
  if (!supabase) {
    for (const id of billIds) {
      const e = memory.get(id);
      if (e?.en.oneLiner && e.es.oneLiner) out.set(id, toBlurb(e.en, e.es));
    }
    return out;
  }
  const { data, error } = await supabase
    .from("bill_explanations")
    .select("bill_id, locale, oneLiner:body->>oneLiner, forYou:body->>forYou, impacts:body->impacts, created_at")
    .in("bill_id", billIds)
    .order("created_at", { ascending: false });
  if (error || !data) return out;
  const seen = new Map<string, { en?: ExplanationBody; es?: ExplanationBody }>();
  for (const row of data as unknown as ({ bill_id: string; locale: "en" | "es" } & ExplanationBody)[]) {
    const entry = seen.get(row.bill_id) ?? {};
    entry[row.locale] ??= row;
    seen.set(row.bill_id, entry);
  }
  for (const [id, { en, es }] of seen) if (en?.oneLiner && es?.oneLiner) out.set(id, toBlurb(en, es));
  return out;
}
