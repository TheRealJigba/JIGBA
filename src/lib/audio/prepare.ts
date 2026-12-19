"use client";

/**
 * Browser-side audio prep for the admin uploader: decode a WAV/MP3, compute
 * waveform peaks and encode the public 128 kbps MP3 preview. Nothing here is
 * sent anywhere; the caller uploads the results.
 */

const SAMPLE_RATE = 44100;
export const PEAK_COUNT = 400;

export async function decode(file: File): Promise<AudioBuffer> {
  const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
  try {
    return await ctx.decodeAudioData(await file.arrayBuffer());
  } finally {
    void ctx.close();
  }
}

/** Same format as the shipped /audio/*.peaks.json: 400 values, 0–1, 3 decimals. */
export function computePeaks(buf: AudioBuffer, count = PEAK_COUNT): number[] {
  const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const size = Math.max(1, Math.floor(buf.length / count));
  const peaks: number[] = [];
  for (let p = 0; p < count; p++) {
    let max = 0;
    const end = Math.min(buf.length, (p + 1) * size);
    for (let i = p * size; i < end; i++) {
      let s = 0;
      for (const c of chans) s += c[i];
      const v = Math.abs(s / chans.length);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  const top = Math.max(...peaks) || 1;
  return peaks.map((v) => Math.round((v / top) * 1000) / 1000);
}

function toInt16(data: Float32Array, from: number, to: number): Int16Array {
  const out = new Int16Array(to - from);
  for (let i = from; i < to; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    out[i - from] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

/** Encode to MP3 (stereo, 44.1 kHz, 128 kbps), yielding to the UI between chunks. */
export async function encodeMp3(buf: AudioBuffer, onProgress?: (fraction: number) => void): Promise<Blob> {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const stereo = buf.numberOfChannels > 1;
  const left = buf.getChannelData(0);
  const right = stereo ? buf.getChannelData(1) : left;
  const enc = new Mp3Encoder(2, buf.sampleRate, 128);
  const parts: BlobPart[] = [];
  const block = 1152 * 40;
  for (let i = 0; i < buf.length; i += block) {
    const end = Math.min(buf.length, i + block);
    const chunk = enc.encodeBuffer(toInt16(left, i, end), toInt16(right, i, end));
    if (chunk.length) parts.push(new Uint8Array(chunk));
    if ((i / block) % 20 === 0) {
      onProgress?.(i / buf.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const tail = enc.flush();
  if (tail.length) parts.push(new Uint8Array(tail));
  onProgress?.(1);
  return new Blob(parts, { type: "audio/mpeg" });
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
