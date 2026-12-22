import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { updateInquiryStatus } from "./actions";

const STATUSES = ["new", "replied", "quoted", "won", "lost"] as const;

export default function AdminHome() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async (supabase) => {
          const [{ data: inquiries }, { data: beats }] = await Promise.all([
            supabase
              .from("inquiries")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(200),
            supabase.from("beats").select("id, title"),
          ]);
          const titles = new Map(
            (beats ?? []).map((b) => [b.id as string, b.title as string]),
          );
          return (
            <section>
              <h1 className="font-display text-4xl">Inquiries</h1>
              {!inquiries || inquiries.length === 0 ? (
                <p className="mt-4 text-[var(--muted)]">No inquiries yet.</p>
              ) : (
                <ul className="mt-6 flex flex-col gap-3">
                  {inquiries.map((q) => (
                    <li
                      key={q.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-medium">
                          {q.artist_name}{" "}
                          <span className="font-mono text-sm text-[var(--muted)]">
                            {q.contact}
                          </span>
                        </p>
                        <time className="font-mono text-xs text-[var(--muted)]">
                          {new Date(q.created_at).toLocaleString("es-AR", {
                            timeZone: "America/Buenos_Aires",
                          })}
                        </time>
                      </div>
                      <p className="mt-2 text-sm">
                        {(q.beat_ids as string[])
                          .map((id) => titles.get(id) ?? "Unknown beat")
                          .join(" · ")}
                      </p>
                      {q.message && (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--muted)]">
                          {q.message}
                        </p>
                      )}
                      <form
                        action={updateInquiryStatus}
                        className="mt-3 flex items-center gap-2"
                      >
                        <input type="hidden" name="id" value={q.id} />
                        <select
                          name="status"
                          defaultValue={q.status}
                          className="rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-sm"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button className="text-sm underline">Update</button>
                        <a
                          href={`/admin/orders?inquiry=${q.id}`}
                          className="ml-auto text-sm underline"
                        >
                          Create order
                        </a>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        }}
      </AdminShell>
    </Suspense>
  );
}
