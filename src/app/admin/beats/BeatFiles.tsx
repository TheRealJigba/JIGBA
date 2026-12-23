"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  deleteAsset,
  privateFileLink,
  registerAssets,
  type UploadedAsset,
} from "../actions";
import {
  MAX_BYTES,
  prepareCover,
  preparePreview,
  uploadAsset,
  type Kind,
} from "@/lib/audio/upload";

export interface AssetRow {
  id: string;
  kind: string;
  bucket: string;
  path: string;
  size_bytes: number | null;
}

const LABEL: Record<string, string> = {
  preview: "Preview MP3",
  peaks: "Waveform",
  artwork: "Cover",
  master_wav: "Master WAV",
  stems_zip: "Stems",
  midi: "MIDI",
};

const mb = (n: number | null) =>
  n ? `${(n / 1024 / 1024).toFixed(1)} MB` : "";

/** Per-beat file manager: add/replace masters, stems, MIDI or the preview; download private files. */
export function BeatFiles({
  beatId,
  assets,
}: {
  beatId: string;
  assets: AssetRow[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const has = (k: string) => assets.find((a) => a.kind === k);

  async function upload(kind: Kind | "preview-from-wav", file: File) {
    setMsg(null);
    if (file.size > MAX_BYTES) return setMsg(`${file.name} is over 50 MB.`);
    try {
      let list: UploadedAsset[] = [];
      let durationSec: number | undefined;
      if (kind === "preview" || kind === "preview-from-wav") {
        const r = await preparePreview(
          beatId,
          file,
          kind === "preview",
          setStep,
        );
        list = r.assets;
        durationSec = r.durationSec;
      } else {
        setStep(`Uploading ${LABEL[kind]}…`);
        const body = kind === "artwork" ? await prepareCover(file) : file;
        list = [await uploadAsset(beatId, kind, body, file.name)];
      }
      setStep("Saving…");
      const res = await registerAssets(beatId, list, { durationSec });
      if (!res.ok) throw new Error(res.message);
      setMsg("Uploaded.");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setStep(null);
    }
  }

  async function download(id: string) {
    const r = await privateFileLink(id);
    if (r.ok && r.url) window.location.assign(r.url);
    else setMsg(r.message ?? "Could not create link.");
  }

  async function remove(a: AssetRow) {
    if (
      !window.confirm(
        `Delete ${LABEL[a.kind] ?? a.kind}? This removes the file from storage.`,
      )
    )
      return;
    const r = await deleteAsset(a.id);
    setMsg(r.message ?? null);
    router.refresh();
  }

  const picker = (
    kind: Kind | "preview-from-wav",
    label: string,
    accept: string,
  ) => (
    <label className="cursor-pointer rounded border border-[var(--line)] px-3 py-1 text-xs hover:border-[var(--accent)]">
      {label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={step !== null}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(kind, file);
        }}
      />
    </label>
  );

  return (
    <div className="flex flex-col gap-3 border-t border-[var(--line)] p-4">
      <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">
        Files
      </p>
      <ul className="flex flex-col gap-1 text-sm">
        {assets.filter((a) => a.kind !== "peaks").length === 0 && (
          <li className="text-[var(--muted)]">
            No uploaded files yet. The preview ships with the site.
          </li>
        )}
        {assets
          .filter((a) => a.kind !== "peaks")
          .map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3">
              <span>{LABEL[a.kind] ?? a.kind}</span>
              <span className="font-mono text-xs text-[var(--muted)]">
                {a.bucket === "private-masters" ? "private" : "public"} ·{" "}
                {mb(a.size_bytes)}
              </span>
              {a.bucket === "private-masters" && (
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => download(a.id)}
                >
                  Download
                </button>
              )}
              <button
                type="button"
                className="text-xs text-[var(--muted)] underline"
                onClick={() => remove(a)}
              >
                Delete
              </button>
            </li>
          ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {picker(
          "artwork",
          has("artwork") ? "Replace cover" : "Add cover",
          "image/png,image/jpeg,image/webp",
        )}
        {picker(
          "master_wav",
          has("master_wav") ? "Replace master WAV" : "Add master WAV",
          ".wav,audio/wav,audio/x-wav",
        )}
        {picker(
          "stems_zip",
          has("stems_zip") ? "Replace stems" : "Add stems ZIP",
          ".zip,application/zip",
        )}
        {picker(
          "midi",
          has("midi") ? "Replace MIDI" : "Add MIDI",
          ".mid,.midi,.zip",
        )}
        {picker(
          "preview-from-wav",
          "New preview from WAV",
          ".wav,audio/wav,audio/x-wav",
        )}
        {picker("preview", "New preview MP3", ".mp3,audio/mpeg")}
        {(step || msg) && (
          <span className="text-xs text-[var(--muted)]" role="status">
            {step ?? msg}
          </span>
        )}
      </div>
    </div>
  );
}
