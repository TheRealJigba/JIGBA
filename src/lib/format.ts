import type { Beat } from "./types";

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** The price as shown to artists, or null when the beat is quoted on request. */
export function formatPrice(
  beat: Pick<Beat, "priceDisplay" | "priceUsd">,
): string | null {
  if (!beat.priceUsd || beat.priceDisplay === "inquire") return null;
  const amount = `$${beat.priceUsd.toFixed(0)}`;
  return beat.priceDisplay === "from" ? `From ${amount}` : amount;
}
