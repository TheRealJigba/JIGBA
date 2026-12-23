"use client";

import type { Beat } from "@/lib/types";
import { usePicks } from "./PicksProvider";

function PickIcon({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={on ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} />
    </svg>
  );
}

/** Adds a beat to the special bundle: a round button on covers, a labelled one on the beat page. */
export function PickButton({
  beat,
  className,
  outlined,
}: {
  beat: Beat;
  /** Given for the labelled version. */
  className?: string;
  /** For the round button outside a cover. */
  outlined?: boolean;
}) {
  const { has, toggle } = usePicks();
  if (beat.status !== "available") return null;
  const on = has(beat.slug);
  if (className)
    return (
      <button
        type="button"
        onClick={() => toggle(beat)}
        aria-pressed={on}
        className={`items-center gap-2 ${className}`}
      >
        <PickIcon on={on} />
        {on ? "In your bundle" : "Add to bundle"}
      </button>
    );
  return (
    <button
      type="button"
      onClick={() => toggle(beat)}
      aria-pressed={on}
      aria-label={
        on ? `Remove ${beat.title} from bundle` : `Add ${beat.title} to bundle`
      }
      title={on ? "In your bundle" : "Add to bundle"}
      className={`grid h-11 w-11 place-items-center rounded-full transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)] ${
        on ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--bg)] text-[var(--text)]"
      } ${outlined ? "border border-[var(--text)]" : ""}`}
    >
      <PickIcon on={on} />
    </button>
  );
}
