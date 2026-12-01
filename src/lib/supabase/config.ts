export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SETUP_STEPS = [
  "Create a Supabase project at supabase.com",
  "Run supabase/migrations/0001_init.sql in the SQL editor",
  "Copy the Project URL and anon key into .env.local",
  "Restart the dev server",
];
