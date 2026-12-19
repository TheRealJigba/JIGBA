import type { Metadata } from "next";
import { StudioHome } from "./StudioHome";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
        Creative Studio
      </p>
      <h1 className="font-display mt-2 text-5xl">
        Write over it. Record the idea.
      </h1>
      <p className="mt-3 max-w-xl text-[var(--muted)]">
        Pick a beat, write your verse and record takes right in the browser. No
        account needed: everything stays on this device.
      </p>
      <StudioHome />
    </div>
  );
}
