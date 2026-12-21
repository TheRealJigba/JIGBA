import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { serverClient } from "@/lib/supabase/server";

/**
 * Sign-in link landing.
 * - token_hash links (email template set to {{ .RedirectTo }}&token_hash=…&type=email) work in any
 *   browser, including the one inside the Gmail app.
 * - code links (default template, PKCE) only work in the browser that asked for the link.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next") ?? "/account";
  const safeNext = /^\/(admin|account|studio)(\/[\w\-/]*)?$/.test(next)
    ? next
    : "/account";
  const login = safeNext.startsWith("/admin")
    ? "/admin/login"
    : "/account/login";
  const supabase = await serverClient();

  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
    return NextResponse.redirect(new URL(`${login}?error=expired`, url.origin));
  }

  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
    // Most often: the link was opened in a different browser than the one that asked for it.
    return NextResponse.redirect(new URL(`${login}?error=browser`, url.origin));
  }
  return NextResponse.redirect(new URL(`${login}?error=expired`, url.origin));
}
