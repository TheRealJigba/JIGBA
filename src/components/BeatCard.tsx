"use client";

import Link from "next/link";
import type { Beat } from "@/lib/types";
import { PlayButton } from "./player/PlayButton";
import { CoverImage } from "./CoverImage";
import { PickButton } from "./bundle/PickButton";
import { FavoriteButton } from "./account/FavoriteButton";

export const GRID_SIZES = "(min-width: 1024px) 24vw, (min-width: 640px) 32vw, 46vw";

export function BeatCard({
  beat,
  queue,
  sizes = GRID_SIZES,
  pickable = true,
}: {
  beat: Beat;
  /** The list this card belongs to; the player moves along it. */
  queue?: Beat[];
  sizes?: string;
  /** Whether the card offers to add the beat to a special bundle. */
  pickable?: boolean;
}) {
  const details = [beat.bpm && `${beat.bpm} BPM`, beat.musicalKey]
    .filter(Boolean)
    .join(" · ");
  // Says what the cover leads to; nothing on it does.
  const action =
    pickable && beat.status === "available" ? "Get this beat" : "View beat";

  return (
    <article className="min-w-0">
      <div className="relative">
        <Link
          href={`/beats/${beat.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block"
        >
          <CoverImage beat={beat} sizes={sizes} />
        </Link>
        <div className="absolute bottom-2.5 left-2.5">
          <PlayButton beat={beat} queue={queue} />
        </div>
        {pickable && (
          <div className="absolute bottom-2.5 right-2.5">
            <PickButton beat={beat} />
          </div>
        )}
        {beat.status === "sold" && (
          <span className="absolute left-2.5 top-2.5 rounded bg-[var(--text)] px-2.5 py-1 text-sm font-medium text-[var(--bg)]">
            Sold
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight sm:text-lg">
            <Link href={`/beats/${beat.slug}`} className="hover:underline">
              {beat.title}
            </Link>
          </h3>
          <p className="mt-1 font-mono text-sm text-[var(--muted)]">
            {details}
          </p>
          <Link
            href={`/beats/${beat.slug}`}
            aria-label={`${action}: ${beat.title}`}
            className="mt-1 inline-block py-1 text-sm font-semibold underline underline-offset-4 hover:text-[var(--accent-text)]"
          >
            {action}
          </Link>
        </div>
        <FavoriteButton beatId={beat.id} title={beat.title} />
      </div>
    </article>
  );
}

/** A row of covers that slides sideways. */
export function BeatShelf({ beats }: { beats: Beat[] }) {
  return (
    <ul className="shelf flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5">
      {beats.map((b) => (
        <li
          key={b.slug}
          className="w-[62vw] max-w-[420px] shrink-0 snap-start sm:w-[36vw] lg:w-[calc(25%-22px)]"
        >
          <BeatCard
            beat={b}
            queue={beats}
            sizes="(min-width: 1024px) 24vw, (min-width: 640px) 36vw, 62vw"
          />
        </li>
      ))}
    </ul>
  );
}
