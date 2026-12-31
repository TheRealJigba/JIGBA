import type { SupabaseClient } from "@supabase/supabase-js";

type Internal = {
  id: string;
  rights_notes: string | null;
  source_filename: string | null;
};

/** Internal beat columns by beat id. The database only returns them to the admin account. */
export async function beatInternals(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc("admin_beat_internals");
  // An empty map here would show blank notes, and saving the form would erase them.
  if (error)
    throw new Error(`Could not load the internal notes: ${error.message}`);
  return new Map((data as Internal[]).map((r) => [r.id, r]));
}
