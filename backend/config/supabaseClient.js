const { createClient } = require("@supabase/supabase-js");

const rawSupabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!rawSupabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase configuration. Ensure SUPABASE_URL and SUPABASE_ANON_KEY are set in your environment (.env)."
  );
}

// The supabase-js client expects the base project URL and appends `/rest/v1`
// itself. Accept either the base URL or a copied REST URL by trimming any
// trailing slash and a trailing `/rest/v1` segment.
const supabaseUrl = rawSupabaseUrl
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/rest\/v1$/, "");

// We bypass Supabase's built-in auth and use the client purely as a data layer.
// Sessions are issued and verified manually via JWT to satisfy the task spec.
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

module.exports = supabase;
