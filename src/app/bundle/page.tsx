import type { Metadata } from "next";
import { getBeats } from "@/lib/catalog";
import { BundleView } from "./BundleView";

export const metadata: Metadata = {
  title: "Special bundle",
  description:
    "Taking more than one beat? Talk to JIGBA on Instagram and work out a deal for all of them.",
};

export default async function BundlePage() {
  const beats = (await getBeats()).filter((b) => b.status === "available");
  return (
    <div className="px-5 pt-4">
      <h1 className="font-display text-7xl sm:text-9xl">Special bundle</h1>
      <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
        Taking more than one beat? Pick the ones you want and talk to JIGBA on
        Instagram. You&apos;ll work out a deal for all of them together.
      </p>
      <BundleView beats={beats} />
    </div>
  );
}
