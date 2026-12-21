"use client";

import Link from "next/link";
import type { Beat } from "@/lib/types";
import { LINE_LABEL } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { PlayButton } from "./player/PlayButton";
import { usePlayer } from "./player/PlayerProvider";
import { Waveform } from "./player/Waveform";
import { Cover } from "./Cover";
import { FavoriteButton } from "./account/FavoriteButton";

export function BeatCard({ beat }: { beat: Beat }) {
  const p = usePlayer();
  const isCurrent = p.current?.slug === beat.slug;
  const duration = p.duration || beat.durationSec;
  const sold = beat.status === "sold";

  return (
    <article className="group flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--muted)]">
      <div className="flex items-start gap-3">
        <div className="relative">
          <Cover beat={beat} size={56} />
          <div className="absolute inset-0 grid place-items-center">
            <PlayButton beat={beat} size={36} />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-medium">
            <Link href={`/beats/${beat.slug}`} className="hover:underline">
              {beat.title}
            </Link>
          </h3>
          <p className="font-mono text-xs text-[var(--muted)]">
            {LINE_LABEL[beat.line]}
            {beat.bpm ? ` · ${beat.bpm} BPM` : ""}
            {beat.musicalKey ? ` · ${beat.musicalKey}` : ""}
            {` · ${formatTime(beat.durationSec)}`}
          </p>
        </div>
        <span
          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
            sold ? "border-[var(--line)] text-[var(--muted)]" : "border-[var(--accent)] text-[var(--accent)]"
          }`}
        >
          {sold ? "Sold" : "Available"}
        </span>
        <FavoriteButton beatId={beat.id} title={beat.title} />
      </div>
      <Waveform
        peaksUrl={beat.peaksUrl}
        progress={isCurrent ? p.currentTime / duration : null}
        onSeek={isCurrent ? (f) => p.seek(f * duration) : undefined}
        height={32}
        bars={80}
        label={`Waveform of ${beat.title}`}
      />
      {beat.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {beat.tags.map((t) => (
            <li key={t} className="rounded bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
