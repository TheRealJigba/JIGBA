"use client";

import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";

interface Props {
  beatIds: string[];
  collectionId?: string;
  label: string;
}

export function InquiryForm({ beatIds, collectionId, label }: Props) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { ok: false });
  const field =
    "w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";

  if (state.ok) {
    return (
      <div className="rounded-md border border-[var(--accent)] p-4 text-sm">
        <p className="font-medium">Got it. JIGBA will hit you up soon.</p>
        <p className="mt-1 text-[var(--muted)]">Beats stay available until the deal is locked in.</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      {beatIds.map((id) => (
        <input key={id} type="hidden" name="beat_id" value={id} />
      ))}
      {collectionId && <input type="hidden" name="collection_id" value={collectionId} />}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
        Artist name
        <input name="artist_name" required maxLength={120} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
        Email or Instagram
        <input name="contact" required maxLength={200} placeholder="you@email.com or @handle" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
        Message (optional)
        <textarea name="message" rows={3} maxLength={4000} className={field} />
      </label>
      {state.error && <p className="text-sm text-[var(--accent)]">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
      >
        {pending ? "Sending…" : label}
      </button>
      <p className="text-xs text-[var(--muted)]">An inquiry doesn&apos;t reserve the beat. Availability is confirmed before payment.</p>
    </form>
  );
}
