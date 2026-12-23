"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCK_IT_IN } from "@/lib/site";
import { usePicks } from "./PicksProvider";

/** Only where beats are being chosen: not on the bundle page itself, the Studio or private pages. */
const SHOWN = /^\/($|beats(\/|$)|account$)/;

/** Sits on top of the player while there are beats picked, and leads to the bundle page. */
export function PicksBar() {
  const { picks, clear } = usePicks();
  const pathname = usePathname();
  if (picks.length === 0 || !SHOWN.test(pathname)) return null;
  const enough = picks.length > 1;
  return (
    <section
      aria-label="Your bundle"
      className="picks-bar flex items-center justify-between gap-4 bg-[var(--text)] px-4 py-2.5 text-[var(--bg)] md:px-5"
    >
      <p className="min-w-0 leading-tight" aria-live="polite">
        <span className="block truncate font-semibold">
          {enough ? `${picks.length} beats picked` : picks[0].title}
        </span>
        <span className="block truncate text-sm opacity-75">
          {enough
            ? picks.map((p) => p.title).join(", ")
            : "Add more for a bundle"}
        </span>
      </p>
      <div className="flex shrink-0 items-center gap-4">
        <button
          type="button"
          onClick={clear}
          className="py-2 text-sm underline underline-offset-4"
        >
          Clear
        </button>
        <Link
          href={enough ? "/bundle" : `/beats/${picks[0].slug}#${LOCK_IT_IN}`}
          // On the beat's own page the link only scrolls, so the form is told to open.
          onClick={
            enough
              ? undefined
              : () => window.dispatchEvent(new Event(LOCK_IT_IN))
          }
          className="rounded bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90"
        >
          {enough ? "Special bundle" : "Get this beat"}
        </Link>
      </div>
    </section>
  );
}
