import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { beatInternals } from "@/lib/admin/beatInternals";
import { BulkMasters, type MasterTarget } from "./BulkMasters";

/** Upload many master WAVs at once; each file is matched to its beat by the original filename. */
export default function AdminBulkMasters() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <AdminShell>
        {async (supabase) => {
          const [{ data }, internal] = await Promise.all([
            supabase
              .from("beats")
              .select("id, title, status, beat_assets(kind)")
              .order("position"),
            beatInternals(supabase),
          ]);
          const targets: MasterTarget[] = (data ?? []).flatMap((b) => {
            const sourceFilename = internal.get(b.id)?.source_filename;
            if (!sourceFilename) return [];
            return {
              id: b.id,
              title: b.title,
              status: b.status,
              sourceFilename,
              hasMaster: (b.beat_assets ?? []).some(
                (a: { kind: string }) => a.kind === "master_wav",
              ),
            };
          });
          return (
            <section className="flex flex-col gap-4">
              <Link
                href="/admin/beats"
                className="text-sm text-[var(--muted)] underline"
              >
                Back to beats
              </Link>
              <h1 className="font-display text-4xl">Upload masters</h1>
              <p className="max-w-2xl text-sm text-[var(--muted)]">
                Pick the original WAV files. Each one is matched to its beat by
                the date and time in its file name (or the beat title), then stored privately. Stems
                still go in each beat&apos;s Files section.
              </p>
              <BulkMasters targets={targets} />
            </section>
          );
        }}
      </AdminShell>
    </Suspense>
  );
}
