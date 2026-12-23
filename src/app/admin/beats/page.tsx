import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { BeatEditor } from "./BeatEditor";

export default function AdminBeats() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async (supabase) => {
          const { data } = await supabase
            .from("beats")
            .select("*, beat_assets(id, kind, bucket, path, size_bytes)")
            .order("position");
          return (
            <section>
              <div className="flex items-center justify-between gap-4">
                <h1 className="font-display text-4xl">Beats</h1>
                <Link
                  href="/admin/beats/masters"
                  className="ml-auto rounded-full border border-[var(--line)] px-4 py-2 text-sm hover:border-[var(--accent)]"
                >
                  Upload masters
                </Link>
                <Link
                  href="/admin/beats/new"
                  className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-ink)]"
                >
                  New beat
                </Link>
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Mark a beat Sold only after payment and terms are confirmed.
                &quot;Estimated&quot; means BPM/key were auto-detected.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                {(data ?? []).map((b) => (
                  <BeatEditor key={b.id} beat={b} />
                ))}
              </div>
            </section>
          );
        }}
      </AdminShell>
    </Suspense>
  );
}
