export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Auth and sync features turn on only when Supabase is configured. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
