"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { registerAssets } from "../../actions";
import { MAX_BYTES, uploadAsset } from "@/lib/audio/upload";

export interface MasterTarget {
  id: string;
  title: string;
  status: string;
  sourceFilename: string;
  hasMaster: boolean;
}

/**
 * Match key for a file name: the timestamp in a generator file name
 * (e.g. 2026-12-22T16-00-31), otherwise the name ignoring case, spaces and underscores.
 */
const matchKey = (name: string) =>
  name.match(/\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}/)?.[0] ??
  name.toLowerCase().replace(/[\s_]+/g, " ").trim();

export function BulkMasters({ targets }: { targets: MasterTarget[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Record<string, string>>({});
  const [unmatched, setUnmatched] = useState<string[]>([]);

  async function run(files: File[]) {
    setBusy(true);
    setUnmatched([]);
    const byStamp = new Map(
      targets.map((t) => [matchKey(t.sourceFilename), t]),
    );
    const misses: string[] = [];
    for (const file of files) {
      const t = byStamp.get(matchKey(file.name));
      if (!t) {
        misses.push(file.name);
        continue;
      }
      const set = (s: string) => setLog((l) => ({ ...l, [t.id]: s }));
      if (file.size > MAX_BYTES) {
        set("Over 50 MB, not uploaded.");
        continue;
      }
      try {
        set("Uploading…");
        const a = await uploadAsset(t.id, "master_wav", file, file.name);
        const r = await registerAssets(t.id, [a]);
        set(r.ok ? "Master saved." : (r.message ?? "Could not save."));
      } catch (e) {
        set(e instanceof Error ? e.message : "Upload failed.");
      }
    }
    setUnmatched(misses);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <label
        className={`w-fit cursor-pointer rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-ink)] ${busy ? "opacity-50" : ""}`}
      >
        {busy ? "Uploading…" : "Choose WAV files"}
        <input
          type="file"
          multiple
          accept=".wav,audio/wav,audio/x-wav"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) void run(files);
          }}
        />
      </label>
      {unmatched.length > 0 && (
        <p className="text-sm text-[var(--muted)]" role="status">
          No beat matched: {unmatched.join(", ")}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] text-sm">
        {targets.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="font-medium">{t.title}</span>
            {t.status === "draft" && (
              <span className="text-xs text-[var(--muted)]">draft</span>
            )}
            <span className="font-mono text-xs text-[var(--muted)]">
              {t.sourceFilename}
            </span>
            <span className="ml-auto text-xs" role="status">
              {log[t.id] ?? (t.hasMaster ? "Master on file" : "No master yet")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
