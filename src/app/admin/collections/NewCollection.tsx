"use client";

import { useActionState } from "react";
import { createCollection, type ActionState } from "../actions";
import { CopyLink } from "./CopyLink";

export function NewCollection({
  beats,
}: {
  beats: { id: string; title: string }[];
}) {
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
      <fieldset className="grid grid-cols-2 gap-2 rounded border border-[var(--line)] p-3">
        <legend className="px-1 text-xs text-[var(--muted)]">Beats</legend>
        {beats.map((b) => (
          <label key={b.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="beat_id"
              value={b.id}
              className="accent-[var(--accent)]"
            />{" "}
            {b.title}
          </label>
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
