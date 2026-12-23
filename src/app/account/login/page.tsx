import type { Metadata } from "next";
import { Suspense } from "react";
import { InAppNotice } from "@/components/InAppBrowser";
import { ArtistLogin } from "./ArtistLogin";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function AccountLoginPage() {
  return (
    <div className="max-w-sm px-5 py-16">
      <h1 className="font-display text-4xl">Sign in</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Optional. An account keeps your Studio projects, takes and saved beats
        on every device. We email you a one-time link, no password.
      </p>
      <InAppNotice reason="signin" path="/account/login" />
      <Suspense fallback={null}>
        <ArtistLogin />
      </Suspense>
    </div>
  );
}
