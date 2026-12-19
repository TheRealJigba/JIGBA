"use client";

import { useState } from "react";
import type { Beat } from "@/lib/types";
import { BeatCard } from "./BeatCard";
import { InquiryForm } from "./InquiryForm";

export function CollectionPicks({ beats, collectionId }: { beats: Beat[]; collectionId: string }) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-4 sm:grid-cols-2">
        {beats.map((b) => (
          <div key={b.slug} className="flex flex-col gap-2">
            <BeatCard beat={b} />
            {b.status === "available" && b.id && (
              <label className="flex cursor-pointer items-center gap-2 px-1 text-sm">
                <input
                  type="checkbox"
                  checked={picked.includes(b.id)}
                  onChange={() => toggle(b.id!)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                I want this one
              </label>
            )}
          </div>
        ))}
      </div>
      <aside className="h-fit rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 lg:sticky lg:top-6">
        <p className="font-display text-2xl">Your picks</p>
        <p className="mt-1 font-mono text-xs text-[var(--muted)]">
          {picked.length === 0 ? "Check the beats you want." : `${picked.length} selected`}
        </p>
        {picked.length > 0 && (
          <div className="mt-4">
            <InquiryForm key={picked.join(",")} beatIds={picked} collectionId={collectionId} label="Lock in my picks" />
          </div>
        )}
      </aside>
    </div>
  );
}
