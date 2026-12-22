"use client";

import { useActionState } from "react";
import { sendMagicLink, type ActionState } from "../actions";

export function LoginForm({ next = "/admin" }: { next?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    sendMagicLink,
    { ok: false },
  );
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <input
        type="email"
        name="email"
        required
        placeholder="you@email.com"
        className="rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 outline-none focus:border-[var(--accent)]"
      />
      <button
        disabled={pending}
        className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
      >
        {pending ? "Sending…" : "Email me a link"}
      </button>
      {state.message && (
        <p className={`text-sm ${state.ok ? "" : "text-[var(--accent)]"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
