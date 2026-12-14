export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False until the Supabase env vars are set, so the public site still builds and runs without them. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
