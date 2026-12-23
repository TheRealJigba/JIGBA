"use client";

import { browserClient } from "@/lib/supabase/browser";
import type { UploadedAsset } from "@/app/admin/actions";
import { computePeaks, decode, encodeMp3 } from "./prepare";

export type Kind = "preview" | "peaks" | "artwork" | "master_wav" | "stems_zip" | "midi";

const PRIVATE: Kind[] = ["master_wav", "stems_zip", "midi"];
const EXT: Record<Kind, string> = {
  preview: "preview.mp3",
  peaks: "peaks.json",
  artwork: "cover.jpg",
  master_wav: "master.wav",
  stems_zip: "stems.zip",
  midi: "midi",
};
// Supabase free plan caps a single file at 50 MB.
export const MAX_BYTES = 50 * 1024 * 1024;

export async function uploadAsset(beatId: string, kind: Kind, body: Blob, fileName?: string): Promise<UploadedAsset> {
  if (body.size > MAX_BYTES) throw new Error(`${fileName ?? kind} is over 50 MB.`);
  const bucket = PRIVATE.includes(kind) ? "private-masters" : "public-media";
  let name = EXT[kind];
  if (kind === "midi") name = fileName?.toLowerCase().endsWith(".zip") ? "midi.zip" : "midi.mid";
  // A fresh name per upload so a replaced preview isn't served stale from the CDN.
  const path = `${beatId}/${Date.now().toString(36)}-${name}`;
  const { error } = await browserClient()
    .storage.from(bucket)
    .upload(path, body, { upsert: true, contentType: body.type || "application/octet-stream", cacheControl: "3600" });
  if (error) throw new Error(`Upload failed (${kind}): ${error.message}`);
  return { kind, bucket, path, sizeBytes: body.size };
}

const COVER_PX = 1600;

/** Crops a cover to a centered square and saves it as a JPEG, so large PNGs from image tools stay light. */
export async function prepareCover(source: File): Promise<Blob> {
  const image = await createImageBitmap(source);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, COVER_PX);
  canvas
    .getContext("2d")!
    .drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not read that image."))),
      "image/jpeg",
      0.88,
    ),
  );
}

/**
 * Builds the public preview + peaks from either a ready MP3 or the master WAV,
 * and uploads both. Returns the assets and the duration.
 */
export async function preparePreview(
  beatId: string,
  source: File,
  sourceIsMp3: boolean,
  onStep: (s: string) => void,
): Promise<{ assets: UploadedAsset[]; durationSec: number }> {
  onStep("Reading audio…");
  const buf = await decode(source);
  const peaks = computePeaks(buf);
  let preview: Blob = source;
  if (!sourceIsMp3) {
    preview = await encodeMp3(buf, (f) => onStep(`Making 128 kbps preview… ${Math.round(f * 100)}%`));
  }
  onStep("Uploading preview…");
  const a1 = await uploadAsset(beatId, "preview", new Blob([preview], { type: "audio/mpeg" }));
  const a2 = await uploadAsset(beatId, "peaks", new Blob([JSON.stringify(peaks)], { type: "application/json" }));
  return { assets: [a1, a2], durationSec: buf.duration };
}
