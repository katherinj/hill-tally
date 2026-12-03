import "server-only";
/**
 * Where generated explanations live. Production: the `bill_explanations` table (public read, written
 * with the service-role key). Without Supabase: an in-memory map, fine for local development only.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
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
  const supabase = (await createClient()) ?? createAdminClient();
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
