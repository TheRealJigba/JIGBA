"use client";

import { cancelOrder } from "../actions";

/** Cancels a paid sale (a test or a refund): the beat goes back on sale and the buyer's links stop working. */
export function CancelSale({ id }: { id: string }) {
  return (
    <form
      action={cancelOrder}
      onSubmit={(e) => {
        if (
          !window.confirm(
            "Cancel this sale? The beat goes back on sale and the buyer's delivery link and downloads stop working.",
          )
        )
          e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-[var(--muted)] underline">
        Cancel sale (test or refund)
      </button>
    </form>
  );
}
