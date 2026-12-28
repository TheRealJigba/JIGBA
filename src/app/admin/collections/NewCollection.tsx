"use client";

import { useActionState } from "react";
import { PlayCover } from "@/components/player/PlayButton";
import type { Beat } from "@/lib/types";
import { createCollection, type ActionState } from "../actions";
import { CopyLink } from "./CopyLink";

export function NewCollection({ beats }: { beats: Beat[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    createCollection,
    { ok: false },
  );
  const f =
    "w-full rounded border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
        Title the artist sees
        <input
          name="title"
          required
          maxLength={120}
          placeholder="Selection for you"
          className={f}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
        Internal note (who it&apos;s for, never shown)
        <input name="internal_note" maxLength={300} className={f} />
      </label>
      <fieldset className="grid gap-2 rounded border border-[var(--line)] p-3 sm:grid-cols-2">
        <legend className="px-1 text-xs text-[var(--muted)]">Beats</legend>
        {beats.map((b) => (
          <div
            key={b.id}
            className="flex min-w-0 items-center gap-3 rounded border border-transparent p-1 has-[:checked]:border-[var(--accent)]"
          >
            <div className="w-14 shrink-0">
              <PlayCover beat={b} queue={beats} sizes="56px" compact />
            </div>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch pr-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-tight">
                  {b.title}
                </span>
                <span className="mt-0.5 block font-mono text-xs text-[var(--muted)]">
                  {[b.bpm && `${b.bpm} BPM`, b.musicalKey]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <input
                type="checkbox"
                name="beat_id"
                value={b.id}
                className="h-5 w-5 shrink-0 accent-[var(--accent)]"
              />
            </label>
          </div>
        ))}
      </fieldset>
      <button
        disabled={pending}
        className="self-start rounded bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create link"}
      </button>
      {state.message &&
        (state.ok ? (
          <p className="text-sm">
            Ready: <span className="font-mono">{state.message}</span>{" "}
            <CopyLink path={state.message} />
          </p>
        ) : (
          <p className="text-sm text-[var(--accent-text)]">{state.message}</p>
        ))}
    </form>
  );
}
