"use client";

import type { Beat } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { PlayButton } from "@/components/player/PlayButton";
import { usePlayer } from "@/components/player/PlayerProvider";
import { Waveform } from "@/components/player/Waveform";

export function BeatDetailPlayer({
  beat,
  queue,
}: {
  beat: Beat;
  queue: Beat[];
}) {
  const p = usePlayer();
  const isCurrent = p.current?.slug === beat.slug;
  const duration = isCurrent ? p.duration || beat.durationSec : beat.durationSec;
  return (
    <div className="flex items-center gap-4 sm:gap-6">
      <PlayButton beat={beat} queue={queue} size={72} />
      <div className="min-w-0 flex-1">
        <Waveform
          peaksUrl={beat.peaksUrl}
          progress={isCurrent ? p.currentTime / duration : null}
          onSeek={isCurrent ? (f) => p.seek(f * duration) : undefined}
          height={88}
          bars={140}
          label={`Waveform of ${beat.title}`}
        />
        <div className="mt-2 flex justify-between font-mono">
          <span>{formatTime(isCurrent ? p.currentTime : 0)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
