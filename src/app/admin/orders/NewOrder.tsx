"use client";

import { useActionState } from "react";
import { createOrder, type ActionState } from "../actions";

interface Props {
  beats: { id: string; title: string; price: number | null }[];
  inquiry: {
    id: string;
    name: string;
    contact: string;
    beatId?: string;
  } | null;
}

export function NewOrder({ beats, inquiry }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    createOrder,
    { ok: false },
  );
  const f =
    "rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm outline-none focus:border-[var(--accent)]";
  const l =
    "flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[var(--muted)]";
  return (
    <details
      open={!!inquiry}
      className="rounded-lg border border-[var(--line)] bg-[var(--surface)]"
    >
      <summary className="cursor-pointer p-4 font-medium">
        New order{inquiry ? ` for ${inquiry.name}` : ""}
      </summary>
      <form
        action={action}
        className="grid gap-3 border-t border-[var(--line)] p-4 sm:grid-cols-4"
      >
        {inquiry && (
          <input type="hidden" name="inquiry_id" value={inquiry.id} />
        )}
        <label className={`${l} sm:col-span-2`}>
          Beat
          <select
            name="beat_id"
            defaultValue={inquiry?.beatId ?? ""}
            required
            className={f}
          >
            <option value="" disabled>
              Pick a beat
            </option>
            {beats.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </label>
        <label className={l}>
          Price USD
          <input
            name="price_usd"
            inputMode="decimal"
            defaultValue="125"
            required
            className={f}
          />
        </label>
        <span />
        <label className={`${l} sm:col-span-2`}>
          Artist
          <input
            name="buyer_name"
            defaultValue={inquiry?.name ?? ""}
            required
            className={f}
          />
        </label>
        <label className={`${l} sm:col-span-2`}>
          Contact
          <input
            name="buyer_contact"
            defaultValue={inquiry?.contact ?? ""}
            required
            className={f}
          />
        </label>
        <div className="flex items-center gap-3 sm:col-span-4">
          <button
            disabled={pending}
            className="rounded bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
          >
            {pending ? "Creating…" : "Create order"}
          </button>
          <span className="text-xs text-[var(--muted)]">
            Send your payment details to the artist privately. Mark the order
            paid once the money arrives.
          </span>
          {state.message && (
            <span className="text-sm text-[var(--accent-text)]">
              {state.message}
            </span>
          )}
        </div>
      </form>
    </details>
  );
}
