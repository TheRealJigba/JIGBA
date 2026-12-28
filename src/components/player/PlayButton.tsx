"use client";

import type { Beat } from "@/lib/types";
import { CoverImage } from "@/components/CoverImage";
import { usePlayer } from "./PlayerProvider";

export function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" />
    </svg>
  );
}

export function PlayButton({
  beat,
  queue,
  size = 44,
}: {
  beat: Beat;
  /** The list this beat is shown in, so the player can move on to the next one. */
  queue?: Beat[];
  size?: number;
}) {
  const player = usePlayer();
  const isCurrent = player.current?.slug === beat.slug;
  const playing = isCurrent && player.isPlaying;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        player.toggle(beat, queue);
      }}
      aria-label={`${playing ? "Pause" : "Play"} ${beat.title}`}
      className="grid shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)]"
      style={{ width: size, height: size }}
    >
      <PlayIcon playing={playing} />
    </button>
  );
}

/** A cover that plays or pauses its beat wherever it is pressed. */
export function PlayCover({
  beat,
  queue,
  sizes,
  compact,
}: {
  beat: Beat;
  queue?: Beat[];
  /** Rendered width, as in the `sizes` attribute of an image. */
  sizes: string;
  /** For small covers: a smaller play sign, centered. */
  compact?: boolean;
}) {
  const player = usePlayer();
  const playing = player.current?.slug === beat.slug && player.isPlaying;
  return (
    <button
      type="button"
      onClick={() => player.toggle(beat, queue)}
      aria-label={`${playing ? "Pause" : "Play"} ${beat.title}`}
      className="group relative block w-full rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)]"
    >
      <CoverImage beat={beat} sizes={sizes} />
      <span
        className={`absolute grid place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform duration-150 group-hover:scale-105 ${compact ? "inset-0 m-auto h-8 w-8" : "bottom-2.5 left-2.5 h-11 w-11"}`}
      >
        <PlayIcon playing={playing} />
      </span>
    </button>
  );
}
