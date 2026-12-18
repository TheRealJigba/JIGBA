"use client";

import { useEffect, useState } from "react";

const cache = new Map<string, Promise<number[]>>();
export function loadPeaks(url: string): Promise<number[]> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []);
    cache.set(url, p);
  }
  return p;
}

interface Props {
  peaksUrl: string;
  /** 0..1 progress, or null when this beat is not the one playing. */
  progress: number | null;
  onSeek?: (fraction: number) => void;
  height?: number;
  bars?: number;
  label: string;
}

/** Waveform drawn from precomputed peaks, so the audio file is never downloaded just to draw it. */
export function Waveform({ peaksUrl, progress, onSeek, height = 48, bars = 100, label }: Props) {
  const [peaks, setPeaks] = useState<number[]>([]);

  useEffect(() => {
    let alive = true;
    loadPeaks(peaksUrl).then((p) => alive && setPeaks(p));
    return () => {
      alive = false;
    };
  }, [peaksUrl]);

  const step = peaks.length > 0 ? peaks.length / bars : 0;
  const values = Array.from({ length: bars }, (_, i) => {
    if (!step) return 0.08;
    const slice = peaks.slice(Math.floor(i * step), Math.max(Math.floor((i + 1) * step), Math.floor(i * step) + 1));
    return Math.max(0.06, ...slice);
  });
  const played = progress === null ? -1 : Math.floor(progress * bars);

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onSeek(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
  };

  const handleKey = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (!onSeek || progress === null) return;
    if (e.key === "ArrowRight") onSeek(Math.min(1, progress + 0.05));
    if (e.key === "ArrowLeft") onSeek(Math.max(0, progress - 0.05));
  };

  return (
    <svg
      viewBox={`0 0 ${bars * 4} ${height}`}
      preserveAspectRatio="none"
      className={`block w-full ${onSeek ? "cursor-pointer" : ""}`}
      style={{ height }}
      role={onSeek ? "slider" : "img"}
      aria-label={label}
      aria-valuemin={onSeek ? 0 : undefined}
      aria-valuemax={onSeek ? 100 : undefined}
      aria-valuenow={onSeek ? Math.round((progress ?? 0) * 100) : undefined}
      tabIndex={onSeek ? 0 : undefined}
      onPointerDown={handlePointer}
      onKeyDown={handleKey}
    >
      {values.map((v, i) => {
        const h = Math.max(2, v * height);
        return (
          <rect
            key={i}
            x={i * 4}
            y={(height - h) / 2}
            width={2.4}
            height={h}
            rx={1.2}
            fill={i <= played ? "var(--accent)" : "var(--wave)"}
          />
        );
      })}
    </svg>
  );
}
