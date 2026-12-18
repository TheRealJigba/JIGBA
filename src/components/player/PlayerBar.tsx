"use client";

import Link from "next/link";
import { formatTime } from "@/lib/format";
import { LINE_LABEL } from "@/lib/types";
import { usePlayer } from "./PlayerProvider";
import { PlayIcon } from "./PlayButton";
import { Waveform } from "./Waveform";

/** Persistent bottom player. Lives in the root layout, so it survives navigation. */
export function PlayerBar() {
  const p = usePlayer();
  if (!p.current) return null;
  const beat = p.current;
  const duration = p.duration || beat.durationSec;
  const progress = duration ? p.currentTime / duration : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <button
          type="button"
          onClick={() => p.toggle(beat)}
          aria-label={p.isPlaying ? "Pause" : "Play"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]"
        >
          <PlayIcon playing={p.isPlaying} />
        </button>
        <div className="min-w-0 w-36 sm:w-48">
          <Link href={`/beats/${beat.slug}`} className="block truncate font-medium hover:underline">
            {beat.title}
          </Link>
          <p className="truncate font-mono text-xs text-[var(--muted)]">
            {LINE_LABEL[beat.line]}
            {beat.bpm ? ` · ${beat.bpm} BPM` : ""}
          </p>
        </div>
        <span className="hidden font-mono text-xs tabular-nums text-[var(--muted)] sm:block">{formatTime(p.currentTime)}</span>
        <div className="min-w-0 flex-1">
          <Waveform
            peaksUrl={beat.peaksUrl}
            progress={progress}
            onSeek={(f) => p.seek(f * duration)}
            height={36}
            bars={120}
            label={`Seek in ${beat.title}`}
          />
        </div>
        <span className="hidden font-mono text-xs tabular-nums text-[var(--muted)] sm:block">{formatTime(duration)}</span>
        <label className="hidden items-center gap-2 md:flex">
          <span className="sr-only">Volume</span>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="text-[var(--muted)]">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          </svg>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={p.volume}
            onChange={(e) => p.setVolume(Number(e.target.value))}
            className="w-24 accent-[var(--accent)]"
          />
        </label>
      </div>
      {p.error && <p className="pb-2 text-center text-xs text-[var(--muted)]">{p.error}</p>}
    </div>
  );
}
