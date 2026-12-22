"use client";

import { useActionState } from "react";
import { updateBeat, type ActionState } from "../actions";
import { BeatFiles } from "./BeatFiles";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function BeatEditor({ beat }: { beat: Record<string, any> }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    updateBeat,
    { ok: false },
  );
  const f =
    "rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm outline-none focus:border-[var(--accent)]";
  const l =
    "flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[var(--muted)]";
  return (
    <details className="rounded-lg border border-[var(--line)] bg-[var(--surface)]">
      <summary className="flex cursor-pointer items-center justify-between gap-3 p-4">
        <span className="font-medium">{beat.title}</span>
        <span className="font-mono text-xs text-[var(--muted)]">
          {beat.status} · {beat.bpm ?? "—"} BPM · {beat.musical_key ?? "—"}
        </span>
      </summary>
      <form
        action={action}
        className="grid gap-3 border-t border-[var(--line)] p-4 sm:grid-cols-4"
      >
        <input type="hidden" name="id" value={beat.id} />
        <label className={`${l} sm:col-span-2`}>
          Title
          <input
            name="title"
            defaultValue={beat.title}
            required
            className={f}
          />
        </label>
        <label className={l}>
          Line
          <select name="line" defaultValue={beat.line} className={f}>
            <option value="luxury-west-coast">Luxury / West Coast</option>
            <option value="soulful-drumless">Soulful / Drumless</option>
          </select>
        </label>
        <label className={l}>
          Status
          <select name="status" defaultValue={beat.status} className={f}>
            <option value="draft">Draft</option>
            <option value="available">Available</option>
            <option value="sold">Sold</option>
            <option value="unlisted">Unlisted</option>
          </select>
        </label>
        <label className={l}>
          BPM
          <input
            name="bpm"
            inputMode="numeric"
            defaultValue={beat.bpm ?? ""}
            className={f}
          />
        </label>
        <label className={l}>
          Key
          <input
            name="musical_key"
            defaultValue={beat.musical_key ?? ""}
            className={f}
          />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input
            type="checkbox"
            name="metadata_estimated"
            defaultChecked={beat.metadata_estimated}
          />{" "}
          Estimated
        </label>
        <label className={l}>
          Tags (comma)
          <input
            name="tags"
            defaultValue={(beat.tags ?? []).join(", ")}
            className={f}
          />
        </label>
        <label className={l}>
          Price shown
          <select
            name="price_display"
            defaultValue={beat.price_display}
            className={f}
          >
            <option value="inquire">Inquire only</option>
            <option value="from">From $X</option>
            <option value="fixed">Fixed $X</option>
          </select>
        </label>
        <label className={l}>
          Price USD
          <input
            name="price_usd"
            inputMode="decimal"
            defaultValue={beat.price_usd ?? ""}
            className={f}
          />
        </label>
        <label className={`${l} sm:col-span-2`}>
          Description
          <textarea
            name="description"
            rows={2}
            defaultValue={beat.description ?? ""}
            className={f}
          />
        </label>
        <label className={`${l} sm:col-span-4`}>
          Rights notes (internal)
          <textarea
            name="rights_notes"
            rows={2}
            defaultValue={beat.rights_notes ?? ""}
            className={f}
          />
        </label>
        <div className="flex items-center gap-3 sm:col-span-4">
          <button
            disabled={pending}
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          {state.message && (
            <span className="text-sm text-[var(--muted)]">{state.message}</span>
          )}
        </div>
      </form>
      <BeatFiles beatId={beat.id} assets={beat.beat_assets ?? []} />
    </details>
  );
}
