// Runtime configuration. Haziri runs in one of two modes:
//
//   - "supabase"  when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set.
//   - "demo"      otherwise — data persists in the browser's localStorage,
//                 seeded with realistic Pakistani demo data. We never pretend
//                 demo data is written to a remote backend.

const url = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

export const isSupabaseConfigured = Boolean(url && anonKey);
export const isDemoMode = !isSupabaseConfigured;

export const APP_NAME = "Haziri";
export const APP_TAGLINE = "One event. One link. Zero spreadsheet chaos.";
