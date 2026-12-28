import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { PUBLIC_COLUMNS, rowToBeat, type BeatRow } from "@/lib/catalog";
import { deleteCollection } from "../actions";
import { NewCollection } from "./NewCollection";
import { CopyLink } from "./CopyLink";

export default function AdminCollections() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async (supabase) => {
          const [{ data: beats }, { data: collections }] = await Promise.all([
            supabase
              .from("beats")
              .select(PUBLIC_COLUMNS)
              .in("status", ["available"])
              .order("position"),
            supabase
              .from("collections")
              .select(
                "id, title, share_token, internal_note, created_at, collection_beats(beat_id)",
              )
              .order("created_at", { ascending: false }),
          ]);
          return (
            <section className="grid gap-10 lg:grid-cols-[1fr_1fr]">
              <div>
                <h1 className="font-display text-4xl">New private selection</h1>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Pick 5–8 beats for one artist and send the link by DM. Press a
                  cover to listen, and the name to add the beat.
                </p>
                <NewCollection
                  beats={((beats ?? []) as BeatRow[]).map(rowToBeat)}
                />
              </div>
              <div>
                <h2 className="font-display text-3xl">Sent selections</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {(collections ?? []).map((c) => (
                    <li
                      key={c.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
                    >
                      <p className="font-medium">{c.title}</p>
                      {c.internal_note && (
                        <p className="text-sm text-[var(--muted)]">
                          {c.internal_note}
                        </p>
                      )}
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                        {c.collection_beats.length} beats
                      </p>
                      <div className="mt-2 flex items-center gap-4">
                        <CopyLink path={`/s/${c.share_token}`} />
                        <form action={deleteCollection}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="text-sm text-[var(--muted)] underline">
                            Delete
                          </button>
                        </form>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        }}
      </AdminShell>
    </Suspense>
  );
}
