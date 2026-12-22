"use client";

import { useActionState } from "react";
import { markOrderPaid, type ActionState } from "../actions";

export function MarkPaid({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    markOrderPaid,
    { ok: false },
  );
  const f =
    "rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-sm outline-none focus:border-[var(--accent)]";
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <select
        name="payment_method"
        required
        defaultValue=""
        className={f}
        aria-label="Payment method"
      >
        <option value="" disabled>
          Paid via…
        </option>
        <option value="western_union">Western Union</option>
        <option value="zelle">Zelle</option>
        <option value="paypal">PayPal</option>
        <option value="other">Other</option>
      </select>
      <input
        name="payment_reference"
        placeholder="Reference (optional)"
        className={f}
        aria-label="Payment reference"
      />
      <button
        disabled={pending}
        className="rounded-full bg-[var(--accent)] px-3 py-1 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
      >
        {pending ? "Saving…" : "Mark paid & deliver"}
      </button>
      {state.message && (
        <span className="text-sm text-[var(--muted)]">{state.message}</span>
      )}
    </form>
  );
}
