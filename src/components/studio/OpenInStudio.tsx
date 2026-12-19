"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Beat } from "@/lib/types";
import {
  createProject,
  listProjects,
  type BeatSnapshot,
} from "@/lib/studio/db";

export function snapshot(b: Beat): BeatSnapshot {
  return {
    slug: b.slug,
    title: b.title,
    line: b.line,
    previewUrl: b.previewUrl,
    peaksUrl: b.peaksUrl,
    durationSec: b.durationSec,
    bpm: b.bpm,
    musicalKey: b.musicalKey,
  };
}

/** Opens the latest local project for this beat, or starts one. No account needed. */
export function OpenInStudio({
  beat,
  className,
}: {
  beat: Beat;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className={
          className ??
          "rounded-full border border-[var(--line)] px-4 py-2 text-sm hover:border-[var(--accent)] disabled:opacity-60"
        }
        onClick={async () => {
          setBusy(true);
          try {
            const existing = (await listProjects()).find(
              (p) => p.beat.slug === beat.slug,
            );
            const p = existing ?? (await createProject(snapshot(beat)));
            router.push(`/studio/${p.id}`);
          } catch {
            setBusy(false);
            setError(true);
          }
        }}
      >
        {busy ? "Opening…" : "Open in Studio"}
      </button>
      {error && (
        <p className="text-xs text-red-400">
          The Studio needs browser storage. Private browsing may block it.
        </p>
      )}
    </>
  );
}
