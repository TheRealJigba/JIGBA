import type { Beat, BeatLine } from "./types";

/**
 * JIGBA catalog — first 12 beats (18/12/2026).
 * - Previews: 128 kbps MP3 encoded from the producer's WAVs, untagged (producer's decision).
 *   Masters (WAV) are NOT in this repo and never served publicly.
 * - BPM and key: detected automatically (librosa), not confirmed by the producer.
 *   Keys are only filled where the detection was clearly ahead of the runner-up.
 * - Line: proposed from the beat names, pending the producer's confirmation.
 * Replaced by the database + admin in Phase 1.
 */
type Row = [slug: string, title: string, line: BeatLine, bpm: number, key: string | undefined, durationSec: number];

const L: BeatLine = "luxury-west-coast";
const S: BeatLine = "soulful-drumless";

const ROWS: Row[] = [
  ["hypnotic-luxury", "Hypnotic Luxury", L, 73, undefined, 158.0],
  ["guitar-rhythm", "Guitar Rhythm", L, 79, "F minor", 158.8],
  ["coincidences", "COINCIDENCES", L, 76, undefined, 153.2],
  ["cinematic-grandeur", "Cinematic Grandeur", S, 79, "B minor", 192.2],
  ["dusty-rhodes-loop", "Dusty Rhodes Loop", S, 75, "C minor", 158.0],
  ["dusty-soul", "Dusty Soul", S, 79, "C major", 100.4],
  ["dusty-soul-loop", "Dusty Soul Loop", S, 85, "A minor", 136.6],
  ["dusty-soul-fragments", "Dusty Soul Fragments", S, 84, undefined, 142.0],
  ["gritty-blues", "Gritty Blues", S, 81, "Eb minor", 203.5],
  ["gritty-soul", "Gritty Soul", S, 75, undefined, 187.6],
  ["gritty-underground", "Gritty Underground", S, 78, undefined, 163.0],
  ["how-it-feel", "HOW IT FEEL", S, 79, "F# major", 91.4],
];

export const BEATS: Beat[] = ROWS.map(([slug, title, line, bpm, musicalKey, durationSec]) => ({
  slug,
  title,
  line,
  bpm,
  musicalKey,
  metadataEstimated: true,
  tags: [],
  status: "available",
  previewUrl: `/audio/${slug}.mp3`,
  peaksUrl: `/audio/${slug}.peaks.json`,
  durationSec,
  isSample: false,
}));

export function getBeat(slug: string): Beat | undefined {
  return BEATS.find((b) => b.slug === slug);
}

export function similarBeats(beat: Beat, count = 3): Beat[] {
  return BEATS.filter((b) => b.slug !== beat.slug && b.line === beat.line && b.status === "available").slice(0, count);
}
