export type BeatLine = "luxury-west-coast" | "soulful-drumless";
export type BeatStatus = "available" | "sold" | "unlisted";

export interface Beat {
  id?: string;
  slug: string;
  title: string;
  line: BeatLine;
  /** Only shown when confirmed. Undefined means "not confirmed". */
  bpm?: number;
  musicalKey?: string;
  /** True when BPM/key were detected automatically and not yet confirmed by the producer. */
  metadataEstimated?: boolean;
  tags: string[];
  description?: string;
  status: BeatStatus;
  priceDisplay?: "inquire" | "from" | "fixed";
  priceUsd?: number;
  artworkUrl?: string;
  previewUrl: string;
  peaksUrl: string;
  durationSec: number;
  /** True for placeholder content that must be labelled as such in the UI. */
  isSample: boolean;
}

export const LINE_LABEL: Record<BeatLine, string> = {
  "luxury-west-coast": "Luxury / West Coast",
  "soulful-drumless": "Soulful / Drumless",
};
