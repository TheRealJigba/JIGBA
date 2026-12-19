import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { BeatEditor } from "./BeatEditor";

export default function AdminBeats() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async (supabase) => {
          const { data } = await supabase.from("beats").select("*").order("position");
          return (
            <section>
              <h1 className="font-display text-4xl">Beats</h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Mark a beat Sold only after payment and terms are confirmed. &quot;Estimated&quot; means BPM/key were auto-detected.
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
