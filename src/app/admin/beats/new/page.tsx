import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { NewBeatForm } from "./NewBeatForm";

export default function NewBeatPage() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async () => (
          <section className="flex flex-col gap-4">
            <h1 className="font-display text-4xl">New beat</h1>
            <NewBeatForm />
          </section>
        )}
      </AdminShell>
    </Suspense>
  );
}
