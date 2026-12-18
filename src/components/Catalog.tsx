"use client";

import { useMemo, useState } from "react";
import type { Beat, BeatLine } from "@/lib/types";
import { LINE_LABEL } from "@/lib/types";
import { BeatCard } from "./BeatCard";

type Availability = "all" | "available";

export function Catalog({ beats, initialLine }: { beats: Beat[]; initialLine?: BeatLine }) {
  const [query, setQuery] = useState("");
  const [line, setLine] = useState<BeatLine | "all">(initialLine ?? "all");
  const [availability, setAvailability] = useState<Availability>("available");
  const [bpmMin, setBpmMin] = useState("");
  const [bpmMax, setBpmMax] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = bpmMin ? Number(bpmMin) : null;
    const max = bpmMax ? Number(bpmMax) : null;
    return beats.filter((b) => {
      if (b.status === "unlisted") return false;
      if (availability === "available" && b.status !== "available") return false;
      if (line !== "all" && b.line !== line) return false;
      if (min !== null && (b.bpm === undefined || b.bpm < min)) return false;
      if (max !== null && (b.bpm === undefined || b.bpm > max)) return false;
      if (q && !`${b.title} ${b.tags.join(" ")} ${LINE_LABEL[b.line]}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [beats, query, line, availability, bpmMin, bpmMax]);

  const field = "rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-[var(--muted)]">
          Search
          <input className={field} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or tag" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
          Style
          <select className={field} value={line} onChange={(e) => setLine(e.target.value as BeatLine | "all")}>
            <option value="all">All styles</option>
            <option value="luxury-west-coast">{LINE_LABEL["luxury-west-coast"]}</option>
            <option value="soulful-drumless">{LINE_LABEL["soulful-drumless"]}</option>
          </select>
        </label>
        <label className="flex w-24 flex-col gap-1 text-xs text-[var(--muted)]">
          BPM from
          <input className={field} inputMode="numeric" value={bpmMin} onChange={(e) => setBpmMin(e.target.value.replace(/\D/g, ""))} />
        </label>
        <label className="flex w-24 flex-col gap-1 text-xs text-[var(--muted)]">
          BPM to
          <input className={field} inputMode="numeric" value={bpmMax} onChange={(e) => setBpmMax(e.target.value.replace(/\D/g, ""))} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
          Availability
          <select className={field} value={availability} onChange={(e) => setAvailability(e.target.value as Availability)}>
            <option value="available">Available only</option>
            <option value="all">Include sold</option>
          </select>
        </label>
      </div>
      <p className="font-mono text-xs text-[var(--muted)]" aria-live="polite">
        {results.length} {results.length === 1 ? "beat" : "beats"}
      </p>
      {results.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--line)] p-8 text-center text-[var(--muted)]">
          No beats match these filters.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((b) => (
            <BeatCard key={b.slug} beat={b} />
          ))}
        </div>
      )}
    </div>
  );
}
