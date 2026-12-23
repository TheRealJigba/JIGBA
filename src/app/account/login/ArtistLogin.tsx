"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoginForm } from "@/app/admin/login/LoginForm";
import { useAccount } from "@/components/account/AccountProvider";

export function ArtistLogin() {
  const params = useSearchParams();
  const { user } = useAccount();
  const nextRaw = params.get("next") ?? "/account";
  const next = /^\/(account|studio)(\/[\w\-/]*)?$/.test(nextRaw)
    ? nextRaw
    : "/account";
  if (user) {
    return (
      <p className="mt-6 text-sm">
        You&apos;re signed in as {user.email}.{" "}
        <Link href={next} className="underline">
          Continue
        </Link>
      </p>
    );
  }
  return (
    <>
      {params.get("error") === "browser" && (
        <p className="mt-4 text-sm text-[var(--accent-text)]">
          That link opened in a different browser than the one you used to ask
          for it (the Gmail app does this). Ask for a new link here and open it
          in this same browser.
        </p>
      )}
      {(params.get("error") === "expired" ||
        params.get("error") === "link") && (
        <p className="mt-4 text-sm text-[var(--accent-text)]">
          That link expired or was already used. Ask for a new one.
        </p>
      )}
      <LoginForm next={next} />
      <p className="mt-6 text-xs text-[var(--muted)]">
        By signing in you agree to how we handle your data in the{" "}
        <Link href="/legal/privacy" className="underline">
          privacy notice
        </Link>
        .
      </p>
    </>
  );
}
