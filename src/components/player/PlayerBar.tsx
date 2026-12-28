"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PickButton } from "@/components/bundle/PickButton";
import { CoverImage } from "@/components/CoverImage";
import { coverTheme } from "@/lib/covers";
import { formatTime } from "@/lib/format";
import type { Beat } from "@/lib/types";
import { usePlayer } from "./PlayerProvider";
import { PlayIcon } from "./PlayButton";
import { Waveform } from "./Waveform";

function SkipButton({
  label,
  onClick,
  flip,
  className = "",
}: {
  label: string;
  onClick?: () => void;
  flip?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      className={`h-11 w-11 shrink-0 place-items-center disabled:opacity-35 ${className || "grid"}`}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
        className={flip ? "-scale-x-100" : ""}
      >
        <path d="M5 4l11 8-11 8zM17 4h3v16h-3z" fill="currentColor" />
      </svg>
    </button>
  );
}

/** Adds the beat that is playing to the bundle. Private selections have their own way to pick. */
function PlayerPick({ beat }: { beat: Beat }) {
  const pathname = usePathname();
  if (/^\/(s|admin)(\/|$)/.test(pathname)) return null;
  return (
    <>
      <span className="mr-1 lg:hidden">
        <PickButton beat={beat} outlined />
      </span>
      <PickButton
        beat={beat}
        className="hidden min-w-44 justify-center rounded border border-[var(--muted)] px-4 py-2.5 font-medium hover:border-[var(--text)] lg:flex"
      />
    </>
  );
}

/** The beat's name, leading to its page. Not in the admin, where leaving would lose a half-made selection. */
function PlayerTitle({ beat }: { beat: Beat }) {
  const pathname = usePathname();
  if (/^\/admin(\/|$)/.test(pathname))
    return <span className="block truncate font-semibold">{beat.title}</span>;
  return (
    <Link
      href={`/beats/${beat.slug}`}
      className="block truncate font-semibold hover:underline"
    >
      {beat.title}
    </Link>
  );
}

/** Persistent bottom player, in the colors of the beat's cover. Lives in the root layout, so it survives navigation. */
export function PlayerBar() {
  const p = usePlayer();
  if (!p.current) return null;
  const beat = p.current;
  const duration = p.duration || beat.durationSec;
  const progress = duration ? p.currentTime / duration : 0;

  return (
    <section
      aria-label="Player"
      className="bg-[var(--bg)] pb-[env(safe-area-inset-bottom)] text-[var(--text)]"
      style={coverTheme(beat)}
    >
      <div className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 pt-2.5 pb-1.5 md:grid-cols-[48px_minmax(0,220px)_auto_minmax(0,1fr)] lg:grid-cols-[48px_minmax(0,220px)_auto_minmax(0,1fr)_auto] md:gap-x-5 md:px-5 md:py-3">
        {/* Same as the play button, which is the one keyboards and screen readers get. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => p.toggle(beat, p.queue)}
        >
          <CoverImage beat={beat} sizes="48px" />
        </button>
        <div className="min-w-0">
          <Suspense>
            <PlayerTitle beat={beat} />
          </Suspense>
          <p className="truncate font-mono text-sm text-[var(--muted)]">
            {beat.bpm && `${beat.bpm} BPM`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Suspense>
            <PlayerPick beat={beat} />
          </Suspense>
          <SkipButton
            label="Previous beat"
            onClick={p.previous}
            flip
            className="hidden sm:grid"
          />
          <button
            type="button"
            onClick={() => p.toggle(beat, p.queue)}
            aria-label={p.isPlaying ? "Pause" : "Play"}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]"
          >
            <PlayIcon playing={p.isPlaying} />
          </button>
          <SkipButton label="Next beat" onClick={p.next} />
        </div>
        <div className="col-span-3 flex min-w-0 items-center gap-3 font-mono text-xs text-[var(--muted)] md:col-span-1">
          <span>{formatTime(p.currentTime)}</span>
          <div className="min-w-0 flex-1">
            <Waveform
              peaksUrl={beat.peaksUrl}
              progress={progress}
              onSeek={(f) => p.seek(f * duration)}
              height={28}
              bars={120}
              label={`Seek in ${beat.title}`}
            />
          </div>
          <span>{formatTime(duration)}</span>
        </div>
        <label className="hidden items-center gap-2 lg:flex">
          <span className="sr-only">Volume</span>
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            className="text-[var(--muted)]"
          >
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
      {p.error && <p className="pb-2 text-center text-sm">{p.error}</p>}
    </section>
  );
}
