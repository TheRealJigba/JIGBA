"use client";

import { useEffect, useState } from "react";
import type { Beat } from "@/lib/types";
import { LINE_LABEL } from "@/lib/types";
import { loadPeaks } from "./player/Waveform";

/**
 * TEMPORARY artwork, generated from the beat's own waveform until real covers exist.
 * Rings are the track's loudness over time, read clockwise from the top.
 */
export function Cover({ beat, size = 64, showTitle = false }: { beat: Beat; size?: number; showTitle?: boolean }) {
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    let alive = true;
    loadPeaks(beat.peaksUrl).then((p) => alive && setPeaks(p));
    return () => {
      alive = false;
    };
  }, [beat.peaksUrl]);

  const tone = beat.line === "luxury-west-coast" ? "var(--line-luxury)" : "var(--line-soulful)";
  const n = 180;
  const step = peaks.length ? peaks.length / n : 0;
  const lines = Array.from({ length: n }, (_, i) => {
    const v = step ? Math.max(...peaks.slice(Math.floor(i * step), Math.floor((i + 1) * step) || 1)) : 0.2;
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r0 = showTitle ? 15 : 20;
    const r1 = r0 + 3 + v * (showTitle ? 18 : 24);
    return { x1: 50 + Math.cos(a) * r0, y1: 50 + Math.sin(a) * r0, x2: 50 + Math.cos(a) * r1, y2: 50 + Math.sin(a) * r1 };
  });

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`Temporary cover for ${beat.title}`}
      className="block shrink-0 rounded-md"
      style={{ background: "#0d0d0d" }}
    >
      <rect x="0" y="0" width="100" height="100" fill="#0d0d0d" />
      {lines.map((l, i) => (
        <line key={i} {...l} stroke={tone} strokeWidth={0.6} strokeLinecap="round" opacity={0.85} />
      ))}
      <circle cx="50" cy="50" r="2.2" fill="#ece6da" />
      {showTitle && (
        <>
          <text x="6" y="10" fontSize="4" fill="#9c958a" fontFamily="var(--font-jetbrains-mono)" letterSpacing="0.4">
            JIGBA
          </text>
          <text x="6" y="93" fontSize="7" fill="#ece6da" fontFamily="var(--font-archivo)" fontWeight={800} letterSpacing="-0.3">
            {beat.title}
          </text>
          <text x="94" y="10" fontSize="3.4" fill={tone} textAnchor="end" fontFamily="var(--font-jetbrains-mono)">
            {LINE_LABEL[beat.line].toUpperCase()}
          </text>
        </>
      )}
    </svg>
  );
}
