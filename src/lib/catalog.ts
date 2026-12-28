import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./supabase/public";
import { SUPABASE_URL } from "./supabase/config";
import type { Beat, BeatLine, BeatStatus } from "./types";

export const BEATS_TAG = "beats";

export interface BeatRow {
  id: string;
  slug: string;
  title: string;
  line: BeatLine;
  description: string | null;
  bpm: number | null;
  musical_key: string | null;
  metadata_estimated: boolean;
  tags: string[];
  status: BeatStatus | "draft";
  price_display: "inquire" | "from" | "fixed";
  price_usd: number | null;
  duration_sec: number | null;
  beat_assets?: { kind: string; bucket: string; path: string }[];
}

export const PUBLIC_COLUMNS =
  "id, slug, title, line, description, bpm, musical_key, metadata_estimated, tags, status, price_display, price_usd, duration_sec, beat_assets(kind, bucket, path)";

function publicUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/public-media/${path}`;
}

export function rowToBeat(r: BeatRow): Beat {
  const asset = (kind: string) => r.beat_assets?.find((a) => a.kind === kind && a.bucket === "public-media");
  const preview = asset("preview");
  const peaks = asset("peaks");
  const artwork = asset("artwork");
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    line: r.line,
    bpm: r.bpm ?? undefined,
    musicalKey: r.musical_key ?? undefined,
    metadataEstimated: r.metadata_estimated,
    description: r.description ?? undefined,
    tags: r.tags ?? [],
    status: r.status === "sold" ? "sold" : r.status === "available" ? "available" : "unlisted",
    priceDisplay: r.price_display,
    priceUsd: r.price_usd ?? undefined,
    // The first 12 previews ship with the site in /public/audio; new uploads live in Supabase Storage.
    previewUrl: preview ? publicUrl(preview.path) : `/audio/${r.slug}.mp3`,
    peaksUrl: peaks ? publicUrl(peaks.path) : `/audio/${r.slug}.peaks.json`,
    artworkUrl: artwork ? publicUrl(artwork.path) : undefined,
    durationSec: Number(r.duration_sec ?? 0),
    isSample: false,
  };
}

/** Listed beats (available + sold), cached until an admin edit invalidates the "beats" tag. */
export async function getBeats(): Promise<Beat[]> {
  "use cache";
  cacheTag(BEATS_TAG);
  cacheLife("hours");
  const { data, error } = await publicClient()
    .from("beats")
    .select(PUBLIC_COLUMNS)
    .in("status", ["available", "sold"])
    .order("position", { ascending: true });
  if (error) throw new Error(`Could not load the catalog: ${error.message}`);
  return (data as BeatRow[]).map(rowToBeat);
}

export async function getBeat(slug: string): Promise<Beat | undefined> {
  return (await getBeats()).find((b) => b.slug === slug);
}

export function similarBeats(all: Beat[], beat: Beat, count = 3): Beat[] {
  return all.filter((b) => b.slug !== beat.slug && b.line === beat.line && b.status === "available").slice(0, count);
}
