// Public values by design: the publishable key only grants what Row Level Security allows.
// Secret keys never live in this repo or in the browser.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://uokinjzmishdgjeoojlv.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_nSJv67OTe9mRtrp12tEeXw_HyeXV8k9";
