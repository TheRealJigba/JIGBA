import type { Metadata } from "next";
import { Suspense } from "react";
import { getBeats } from "@/lib/catalog";
import { AccountView } from "./AccountView";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

async function Loader() {
  const beats = await getBeats();
  return <AccountView beats={beats} />;
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
        <Loader />
      </Suspense>
    </div>
  );
}
