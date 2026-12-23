"use client";

import { useMemo, useState } from "react";
import type { Beat, BeatLine } from "@/lib/types";
import { LINE_LABEL } from "@/lib/types";
import { BeatCard } from "./BeatCard";

const STYLES: [BeatLine | "all", string][] = [
  ["all", "All"],
  ["luxury-west-coast", "West Coast"],
  ["soulful-drumless", "Soulful"],
];

// 16px text: anything smaller makes phones zoom in when the field gets focus.
const field =
  "h-11 min-w-0 rounded border border-[var(--line)] bg-[var(--bg)] px-3 text-base outline-none focus:border-[var(--text)]";

export function Catalog({
  beats,
  initialLine,
}: {
  beats: Beat[];
  initialLine?: BeatLine;
}) {
  const [query, setQuery] = useState("");
  const [line, setLine] = useState<BeatLine | "all">(initialLine ?? "all");
  const [withSold, setWithSold] = useState(false);
  const [bpmMin, setBpmMin] = useState("");
  const [bpmMax, setBpmMax] = useState("");
  const anySold = beats.some((b) => b.status === "sold");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = bpmMin ? Number(bpmMin) : null;
    const max = bpmMax ? Number(bpmMax) : null;
    return beats.filter((b) => {
      if (b.status === "unlisted") return false;
      if (!withSold && b.status !== "available") return false;
      if (line !== "all" && b.line !== line) return false;
      if (min !== null && (b.bpm === undefined || b.bpm < min)) return false;
      if (max !== null && (b.bpm === undefined || b.bpm > max)) return false;
      if (
        q &&
        !`${b.title} ${b.tags.join(" ")} ${LINE_LABEL[b.line]}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      return true;
    });
  }, [beats, query, line, withSold, bpmMin, bpmMax]);

  function clear() {
    setQuery("");
    setLine("all");
    setBpmMin("");
    setBpmMax("");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Style" className="flex gap-2">
          {STYLES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={line === value}
              onClick={() => setLine(value)}
              className={`h-11 rounded border px-4 text-base font-medium ${
                line === value
                  ? "border-[var(--text)] bg-[var(--text)] text-[var(--bg)]"
                  : "border-[var(--line)] hover:border-[var(--text)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[var(--muted)]">BPM</span>
          <input
            aria-label="Lowest BPM"
            placeholder="from"
            inputMode="numeric"
            value={bpmMin}
            onChange={(e) => setBpmMin(e.target.value.replace(/\D/g, ""))}
            className={`${field} w-20`}
          />
          <input
            aria-label="Highest BPM"
            placeholder="to"
            inputMode="numeric"
            value={bpmMax}
            onChange={(e) => setBpmMax(e.target.value.replace(/\D/g, ""))}
            className={`${field} w-20`}
          />
        </div>
        <input
          type="search"
          aria-label="Search beats"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${field} flex-1 basis-56`}
        />
        {anySold && (
          <label className="flex h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={withSold}
              onChange={(e) => setWithSold(e.target.checked)}
              className="h-5 w-5 accent-[var(--text)]"
            />
            Show sold
          </label>
        )}
      </div>
      <p
        className="mb-5 mt-6 font-mono text-[var(--muted)]"
        aria-live="polite"
      >
        {results.length} {results.length === 1 ? "beat" : "beats"}
      </p>
      {results.length === 0 ? (
        <div className="border-y border-[var(--line)] py-16 text-center">
          <p className="text-lg">No beats match these filters.</p>
          <button
            type="button"
            onClick={clear}
            className="mt-3 text-lg font-medium underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
          {results.map((b) => (
            <BeatCard key={b.slug} beat={b} queue={results} />
          ))}
        </div>
      )}
    </div>
  );
}
