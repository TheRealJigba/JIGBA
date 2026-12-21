import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtistLogin } from "./ArtistLogin";

export const metadata: Metadata = { title: "Sign in" };

export default function AccountLoginPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl">Sign in</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Optional. An account keeps your Studio projects, takes and saved beats
        on every device. We email you a one-time link, no password.
      </p>
      <Suspense fallback={null}>
        <ArtistLogin />
      </Suspense>
    </div>
  );
}
