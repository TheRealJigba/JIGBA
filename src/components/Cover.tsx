"use client";

import { useEffect, useState } from "react";
import type { Beat } from "@/lib/types";
import { coverTheme } from "@/lib/covers";
import { loadPeaks } from "./player/Waveform";

const LINES = 180;

/**
 * Stand-in for a beat with no cover, generated from its own waveform.
 * Rings are the track's loudness over time, read clockwise from the top.
 */
export function Cover({ beat }: { beat: Beat }) {
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    let alive = true;
    loadPeaks(beat.peaksUrl).then((p) => alive && setPeaks(p));
    return () => {
      alive = false;
    };
  }, [beat.peaksUrl]);

  const step = peaks.length ? peaks.length / LINES : 0;
  const lines = Array.from({ length: LINES }, (_, i) => {
    const v = step ? Math.max(...peaks.slice(Math.floor(i * step), Math.floor((i + 1) * step) || 1)) : 0.2;
    const a = (i / LINES) * Math.PI * 2 - Math.PI / 2;
    const r0 = 17;
    const r1 = r0 + 3 + v * 20;
    return { x1: 50 + Math.cos(a) * r0, y1: 50 + Math.sin(a) * r0, x2: 50 + Math.cos(a) * r1, y2: 50 + Math.sin(a) * r1 };
  });

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Cover for ${beat.title}`}
      className="block aspect-square w-full rounded bg-[var(--bg)]"
      style={coverTheme(beat)}
    >
      {lines.map((l, i) => (
        <line key={i} {...l} stroke="var(--accent)" strokeWidth={0.6} strokeLinecap="round" />
      ))}
      <circle cx="50" cy="50" r="2.2" fill="var(--text)" />
    </svg>
  );
}
