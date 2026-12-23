import Image from "next/image";
import type { Beat } from "@/lib/types";
import { coverUrl } from "@/lib/covers";
import { Cover } from "./Cover";

/** The beat's cover, or one drawn from its waveform while it has none. Fills the width of its box. */
export function CoverImage({
  beat,
  sizes,
  priority,
}: {
  beat: Beat;
  /** Rendered width, as in the `sizes` attribute of an image. */
  sizes: string;
  priority?: boolean;
}) {
  const url = coverUrl(beat);
  if (!url) return <Cover beat={beat} />;
  return (
    <Image
      src={url}
      alt={`Cover for ${beat.title}`}
      width={1000}
      height={1000}
      sizes={sizes}
      preload={priority}
      className="block aspect-square w-full rounded object-cover"
    />
  );
}
