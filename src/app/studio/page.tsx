import type { Metadata } from "next";
import { InAppNotice } from "@/components/InAppBrowser";
import { StudioHome } from "./StudioHome";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <div className="max-w-4xl px-5 py-12">
      <p className="label text-[var(--accent-text)]">
        Creative Studio
      </p>
      <h1 className="font-display mt-2 text-5xl">
        Write over it. Record the idea.
      </h1>
      <p className="mt-3 max-w-xl text-[var(--muted)]">
        Pick a beat, write your verse and record takes right in the browser. No
        account needed: everything stays on this device.
      </p>
      <InAppNotice reason="studio" path="/studio" />
      <StudioHome />
    </div>
  );
}
