import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client.
 * Bypasses Row Level Security — use ONLY in server-side API routes.
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
