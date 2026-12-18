"use client";

import type { Beat } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { PlayButton } from "@/components/player/PlayButton";
import { usePlayer } from "@/components/player/PlayerProvider";
import { Waveform } from "@/components/player/Waveform";

export function BeatDetailPlayer({ beat }: { beat: Beat }) {
  const p = usePlayer();
  const isCurrent = p.current?.slug === beat.slug;
  const duration = isCurrent ? p.duration || beat.durationSec : beat.durationSec;
  return (
    <div className="flex items-center gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
      <PlayButton beat={beat} size={56} />
      <div className="min-w-0 flex-1">
        <Waveform
          peaksUrl={beat.peaksUrl}
          progress={isCurrent ? p.currentTime / duration : null}
          onSeek={isCurrent ? (f) => p.seek(f * duration) : undefined}
          height={64}
          bars={140}
          label={`Waveform of ${beat.title}`}
        />
        <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-[var(--muted)]">
          <span>{formatTime(isCurrent ? p.currentTime : 0)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
