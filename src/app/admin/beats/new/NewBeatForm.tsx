"use client";

import Link from "next/link";
import { useState } from "react";
import {
  createBeatDraft,
  registerAssets,
  type UploadedAsset,
} from "../../actions";
import { slugify } from "@/lib/audio/prepare";
import { MAX_BYTES, preparePreview, uploadAsset } from "@/lib/audio/upload";

const f =
  "rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm outline-none focus:border-[var(--accent)]";
const l =
  "flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[var(--muted)]";

export function NewBeatForm() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ slug: string; status: string } | null>(
    null,
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const file = (k: string) => {
      const v = fd.get(k);
      return v instanceof File && v.size > 0 ? v : null;
    };
    const master = file("master");
    const preview = file("preview");
    const stems = file("stems");
    const midi = file("midi");
    if (!master && !preview)
      return setError("Add the master WAV, or at least an MP3 preview.");
    for (const x of [master, preview, stems, midi]) {
      if (x && x.size > MAX_BYTES)
        return setError(
          `${x.name} is over 50 MB, the current storage limit per file.`,
        );
    }
    const bpmRaw = String(fd.get("bpm") ?? "").trim();
    const status = String(fd.get("status"));

    try {
      setStep("Creating draft…");
      const created = await createBeatDraft({
        title,
        slug,
        line: String(fd.get("line")),
        bpm: bpmRaw ? Number(bpmRaw) : null,
        musicalKey: String(fd.get("musical_key") ?? "") || null,
        metadataEstimated: fd.get("metadata_estimated") === "on",
        tags: String(fd.get("tags") ?? "").split(","),
      });
      if (!created.ok) throw new Error(created.message);
      const id = created.id;

      const { assets, durationSec } = await preparePreview(
        id,
        (preview ?? master)!,
        !!preview,
        setStep,
      );
      const all: UploadedAsset[] = [...assets];
      if (master) {
        setStep("Uploading master WAV (private)…");
        all.push(await uploadAsset(id, "master_wav", master, master.name));
      }
      if (stems) {
        setStep("Uploading stems (private)…");
        all.push(await uploadAsset(id, "stems_zip", stems, stems.name));
      }
      if (midi) {
        setStep("Uploading MIDI (private)…");
        all.push(await uploadAsset(id, "midi", midi, midi.name));
      }
      setStep("Saving…");
      const res = await registerAssets(id, all, { durationSec, status });
      if (!res.ok) throw new Error(res.message);
      setDone({ slug, status });
      setStep(null);
    } catch (err) {
      setStep(null);
      setError(
        `${err instanceof Error ? err.message : "Something failed."} If a draft was created, you can finish it under Beats.`,
      );
    }
  }

  if (done) {
    return (
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6">
        <p className="font-display text-2xl">Uploaded.</p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {done.status === "available"
            ? "It's live in the catalog."
            : "Saved as a draft. It won't show publicly until you set it Available."}
        </p>
        <div className="mt-4 flex gap-4 text-sm">
          {done.status === "available" && (
            <Link href={`/beats/${done.slug}`} className="underline">
              View beat
            </Link>
          )}
          <Link href="/admin/beats" className="underline">
            All beats
          </Link>
          <button
            type="button"
            className="underline"
            onClick={() => window.location.reload()}
          >
            Upload another
          </button>
        </div>
      </div>
    );
  }

  const busy = step !== null;
  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 sm:grid-cols-4"
    >
      <fieldset disabled={busy} className="contents">
        <label className={`${l} sm:col-span-2`}>
          Title
          <input
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className={f}
          />
        </label>
        <label className={`${l} sm:col-span-2`}>
          URL name
          <input
            required
            value={slug}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            className={`${f} font-mono`}
          />
        </label>
        <label className={l}>
          Line
          <select name="line" className={f} defaultValue="soulful-drumless">
            <option value="luxury-west-coast">Luxury / West Coast</option>
            <option value="soulful-drumless">Soulful / Drumless</option>
          </select>
        </label>
        <label className={l}>
          BPM
          <input name="bpm" inputMode="numeric" className={f} />
        </label>
        <label className={l}>
          Key
          <input name="musical_key" placeholder="e.g. C minor" className={f} />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" name="metadata_estimated" /> BPM/key estimated
        </label>
        <label className={`${l} sm:col-span-2`}>
          Tags (comma)
          <input
            name="tags"
            placeholder="soul, dusty, sample-based"
            className={f}
          />
        </label>
        <label className={`${l} sm:col-span-2`}>
          After upload
          <select name="status" className={f} defaultValue="draft">
            <option value="draft">Keep as draft (not public)</option>
            <option value="available">Publish as Available</option>
            <option value="unlisted">
              Unlisted (only in private selections)
            </option>
          </select>
        </label>

        <div className="grid gap-4 border-t border-[var(--line)] pt-4 sm:col-span-4 sm:grid-cols-2">
          <label className={l}>
            Master WAV · private
            <input
              type="file"
              name="master"
              accept=".wav,audio/wav,audio/x-wav"
              className="text-sm normal-case"
            />
            <span className="normal-case tracking-normal">
              The public 128 kbps MP3 preview is made from it here, in your
              browser.
            </span>
          </label>
          <label className={l}>
            Preview MP3 · public · optional
            <input
              type="file"
              name="preview"
              accept=".mp3,audio/mpeg"
              className="text-sm normal-case"
            />
            <span className="normal-case tracking-normal">
              Only if you want a different preview than the master.
            </span>
          </label>
          <label className={l}>
            Stems ZIP · private · optional
            <input
              type="file"
              name="stems"
              accept=".zip,application/zip"
              className="text-sm normal-case"
            />
          </label>
          <label className={l}>
            MIDI · private · optional
            <input
              type="file"
              name="midi"
              accept=".mid,.midi,.zip"
              className="text-sm normal-case"
            />
          </label>
          <p className="text-xs text-[var(--muted)] sm:col-span-2">
            Max 50 MB per file. Private files are never public; only you can
            download them from the admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:col-span-4">
          <button className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60">
            {busy ? "Working…" : "Upload beat"}
          </button>
          {step && (
            <span className="text-sm text-[var(--muted)]" role="status">
              {step} Keep this tab open.
            </span>
          )}
          {error && (
            <span className="text-sm text-red-400" role="alert">
              {error}
            </span>
          )}
        </div>
      </fieldset>
    </form>
  );
}
