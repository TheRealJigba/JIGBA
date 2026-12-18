import type { Beat } from "./types";

/**
 * SAMPLE DATA — Phase 0 only.
 * The audio files are synthesized placeholders generated for this prototype.
 * They are not JIGBA productions. BPM is the tempo the placeholder was
 * generated at; keys are intentionally left empty.
 * Replace this module with the real catalog (database) in Phase 1.
 */
const audio = (slug: string) => ({
  previewUrl: `/sample-audio/${slug}.mp3`,
  peaksUrl: `/sample-audio/${slug}.peaks.json`,
});

export const SAMPLE_BEATS: Beat[] = [
  { slug: "sample-beat-01", title: "Sample Beat 01", line: "luxury-west-coast", bpm: 88, tags: ["sample", "bounce"], status: "available", durationSec: 22.8, isSample: true, ...audio("sample-beat-01") },
  { slug: "sample-beat-02", title: "Sample Beat 02", line: "luxury-west-coast", bpm: 94, tags: ["sample", "smooth"], status: "available", durationSec: 21.4, isSample: true, ...audio("sample-beat-02") },
  { slug: "sample-beat-03", title: "Sample Beat 03", line: "soulful-drumless", bpm: 80, tags: ["sample", "drumless"], status: "available", durationSec: 25.0, isSample: true, ...audio("sample-beat-03") },
  { slug: "sample-beat-04", title: "Sample Beat 04", line: "soulful-drumless", bpm: 72, tags: ["sample", "cinematic"], status: "sold", durationSec: 27.7, isSample: true, ...audio("sample-beat-04") },
  { slug: "sample-beat-05", title: "Sample Beat 05", line: "luxury-west-coast", bpm: 90, tags: ["sample", "bounce"], status: "available", durationSec: 22.3, isSample: true, ...audio("sample-beat-05") },
  { slug: "sample-beat-06", title: "Sample Beat 06", line: "soulful-drumless", bpm: 76, tags: ["sample", "dusty"], status: "available", durationSec: 26.3, isSample: true, ...audio("sample-beat-06") },
];

export function getBeat(slug: string): Beat | undefined {
  return SAMPLE_BEATS.find((b) => b.slug === slug);
}

export function similarBeats(beat: Beat, count = 3): Beat[] {
  return SAMPLE_BEATS.filter((b) => b.slug !== beat.slug && b.line === beat.line && b.status === "available").slice(0, count);
}
