import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client (service role), used to store AI bill explanations.
 * HillTally has no user accounts; nothing here is exposed to the browser.
 */
export function createAdminClient() {
  // The project URL isn't secret; accept the NEXT_PUBLIC_ name many Supabase guides use.
  const raw = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!raw || !key) return null;
  // The dashboard's Data API page shows ".../rest/v1/"; the client wants only the project origin.
  let url: string;
  try {
    url = new URL(raw).origin;
  } catch {
    return null;
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
