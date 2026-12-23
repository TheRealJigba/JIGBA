"use client";

import { useEffect, useRef, useState } from "react";
import { InquiryForm } from "@/components/InquiryForm";
import { LOCK_IT_IN } from "@/lib/site";

/** The main button of a beat page. Opens the inquiry form in place, or right away from a #lock-it-in link. */
export function LockItIn({
  beatId,
  price,
}: {
  beatId: string;
  price: string | null;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.location.hash === `#${LOCK_IT_IN}`) setOpen(true);
    const show = () => setOpen(true);
    window.addEventListener(LOCK_IT_IN, show);
    return () => window.removeEventListener(LOCK_IT_IN, show);
  }, []);

  useEffect(() => {
    if (open)
      formRef.current
        ?.querySelector<HTMLInputElement>('input[name="artist_name"]')
        ?.focus();
  }, [open]);

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded bg-[var(--accent)] px-8 py-4 text-lg font-semibold text-[var(--accent-ink)] hover:opacity-90"
      >
        Lock it in{price && ` · ${price}`}
      </button>
    );
  return (
    <div
      ref={formRef}
      className="w-full max-w-lg rounded border border-[var(--line)] bg-[var(--surface)] p-5"
    >
      <InquiryForm
        beatIds={[beatId]}
        label={price ? `Lock it in · ${price}` : "Lock it in"}
      />
    </div>
  );
}
