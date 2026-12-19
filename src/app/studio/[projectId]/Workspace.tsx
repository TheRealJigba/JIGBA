"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayer } from "@/components/player/PlayerProvider";
import { Waveform } from "@/components/player/Waveform";
import { formatTime } from "@/lib/format";
import { LINE_LABEL, type BeatLine } from "@/lib/types";
import {
  deleteTake,
  getProject,
  listTakes,
  requestPersistence,
  saveProject,
  saveTake,
  type Project,
  type Take,
} from "@/lib/studio/db";
import { alignedTake, StudioEngine } from "@/lib/studio/engine";
import { downloadBlob, encodeWav, safeFileName } from "@/lib/studio/wav";
import { TakeRow } from "./TakeRow";

export interface CatalogInfo {
  status: "available" | "sold" | "unlisted";
  previewUrl: string;
  peaksUrl: string;
}

type Phase = "loading" | "ready" | "missing" | "error";

export function Workspace({
  projectId,
  catalog,
}: {
  projectId: string;
  catalog: Record<string, CatalogInfo>;
}) {
  const player = usePlayer();
  const engineRef = useRef<StudioEngine | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [project, setProject] = useState<Project | null>(null);
  const [takes, setTakes] = useState<Take[]>([]);
  const [pos, setPos] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [armed, setArmed] = useState(false);
  const [echo, setEcho] = useState(false);
  const [level, setLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [beatVol, setBeatVol] = useState(0.8);
  const [saved, setSaved] = useState<"saved" | "saving">("saved");
  const [busy, setBusy] = useState<string | null>(null);
  const [buffers, setBuffers] = useState<Map<string, AudioBuffer>>(new Map());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectRef = useRef<Project | null>(null);

  const info = project ? catalog[project.beat.slug] : undefined;
  const peaksUrl = info?.peaksUrl ?? project?.beat.peaksUrl ?? "";

  // ---------- Load ----------
  useEffect(() => {
    player.pause();
    let alive = true;
    const engine = new StudioEngine();
    engineRef.current = engine;
    engine.setBeatVolume(0.8);
    engine.onLevel = (p) => setLevel(p);
    (async () => {
      try {
        const p = await getProject(projectId);
        if (!alive) return;
        if (!p) return setPhase("missing");
        setProject(p);
        projectRef.current = p;
        const ts = await listTakes(projectId);
        await engine.loadBeat(
          catalog[p.beat.slug]?.previewUrl ?? p.beat.previewUrl,
        );
        for (const t of ts) await engine.loadTake(t);
        if (!alive) return;
        setTakes(ts);
        setBuffers(
          new Map(
            ts.flatMap((t) => {
              const b = engine.takeBuffer(t.id);
              return b ? [[t.id, b] as const] : [];
            }),
          ),
        );
        setDuration(engine.duration);
        setPhase("ready");
      } catch {
        if (alive) setPhase("error");
      }
    })();
    return () => {
      alive = false;
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        if (projectRef.current) void saveProject(projectRef.current);
      }
      void engine.stopRecording().finally(() => engine.close());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // ---------- Playhead ----------
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      setPos(engineRef.current?.position() ?? 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const stopAll = useCallback(async () => {
    const e = engineRef.current;
    if (!e) return;
    if (e.isRecording) {
      setBusy("Saving take…");
      const t = await e.stopRecording();
      setRecording(false);
      if (t)
        setTakes((ts) =>
          t.frames > 0
            ? ts.map((x) => (x.id === t.id ? t : x))
            : ts.filter((x) => x.id !== t.id),
        );
      if (t && t.frames === 0) await deleteTake(t.id);
      const b = t ? e.takeBuffer(t.id) : undefined;
      if (t && b) setBuffers((m) => new Map(m).set(t.id, b));
      setBusy(null);
    } else e.stop();
    setPlaying(false);
    setPos(e.position());
  }, []);

  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    e.onEnded = () => {
      if (e.isRecording) void stopAll();
      setPlaying(false);
      setPos(0);
    };
  }, [stopAll, phase]);

  const togglePlay = useCallback(async () => {
    const e = engineRef.current;
    if (!e || phase !== "ready") return;
    if (e.playing || e.isRecording) return stopAll();
    player.pause();
    await e.play(takes);
    setPlaying(true);
  }, [phase, player, stopAll, takes]);

  // Space bar = play/stop, except while typing.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const el = ev.target as HTMLElement;
      if (
        ev.code !== "Space" ||
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName) ||
        el.isContentEditable
      )
        return;
      ev.preventDefault();
      void togglePlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay]);

  async function armMic(echoCancellation = echo) {
    setMicError(null);
    try {
      await engineRef.current?.armMic({ echoCancellation });
      setArmed(true);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setMicError(
        name === "NotAllowedError"
          ? "Mic access was blocked. Allow it in your browser's site settings and try again."
          : name === "NotFoundError"
            ? "No microphone found."
            : "Could not start the microphone.",
      );
      setArmed(false);
    }
  }

  async function record() {
    const e = engineRef.current;
    if (!e || !project || e.isRecording) return;
    if (e.playing) e.stop();
    void requestPersistence();
    player.pause();
    const t = await e.startRecording(
      project.id,
      `Take ${takes.length + 1}`,
      takes,
    );
    setTakes((ts) => [...ts, t]);
    setRecording(true);
    setPlaying(true);
  }

  function seek(f: number) {
    const e = engineRef.current;
    if (!e || e.isRecording) return;
    const wasPlaying = e.playing;
    e.stop();
    e.setCursor(f * e.duration);
    setPos(e.position());
    if (wasPlaying) void e.play(takes).then(() => setPlaying(true));
  }

  function updateProject(patch: Partial<Project>) {
    setProject((p) => {
      if (!p) return p;
      const next = { ...p, ...patch };
      projectRef.current = next;
      return next;
    });
    setSaved("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      saveTimer.current = null;
      if (projectRef.current) await saveProject(projectRef.current);
      setSaved("saved");
    }, 600);
  }

  async function updateTake(id: string, patch: Partial<Take>) {
    const t = takes.find((x) => x.id === id);
    if (!t) return;
    const next = { ...t, ...patch };
    setTakes((ts) => ts.map((x) => (x.id === id ? next : x)));
    await saveTake(next);
  }

  async function removeTake(id: string) {
    await deleteTake(id);
    engineRef.current?.forgetTake(id);
    setTakes((ts) => ts.filter((x) => x.id !== id));
    setBuffers((m) => {
      const n = new Map(m);
      n.delete(id);
      return n;
    });
  }

  function downloadTake(t: Take) {
    const buf = buffers.get(t.id);
    if (!buf || !project) return;
    const wav = encodeWav([alignedTake(buf, t)], buf.sampleRate, 24);
    downloadBlob(
      wav,
      `${safeFileName(`${project.beat.title} - ${t.name}`)} (voice, starts at 0-00).wav`,
    );
  }

  async function downloadMix() {
    const e = engineRef.current;
    if (!e || !project) return;
    setBusy("Rendering demo…");
    try {
      const mix = await e.renderMix(takes);
      const { encodeMp3 } = await import("@/lib/audio/prepare");
      const mp3 = await encodeMp3(mix, (f) =>
        setBusy(`Rendering demo… ${Math.round(f * 100)}%`),
      );
      downloadBlob(mp3, `${safeFileName(`${project.title} - demo`)}.mp3`);
    } finally {
      setBusy(null);
    }
  }

  // ---------- Render ----------
  if (phase === "missing") {
    return (
      <div className="max-w-lg">
        <h1 className="font-display text-4xl">Project not on this device</h1>
        <p className="mt-3 text-[var(--muted)]">
          Studio projects are saved in the browser where they were made. Open
          this link on that device, or start a new one from any beat.
        </p>
        <Link href="/studio" className="mt-6 inline-block underline">
          Your projects
        </Link>
      </div>
    );
  }
  if (phase === "error") {
    return (
      <p className="max-w-lg text-[var(--muted)]">
        The Studio couldn&apos;t load here. It needs browser storage and audio
        support; private browsing can block it.
      </p>
    );
  }
  if (!project || phase === "loading")
    return <p className="text-[var(--muted)]">Opening the Studio…</p>;

  const beat = project.beat;
  const status = info?.status;
  const progress = duration ? pos / duration : 0;
  const usable = takes.filter(
    (t) => t.frames > 0 || (recording && t.id === takes.at(-1)?.id),
  );

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
            Studio · {LINE_LABEL[beat.line as BeatLine] ?? beat.line}
            {beat.bpm ? ` · ${beat.bpm} BPM` : ""}
            {beat.musicalKey ? ` · ${beat.musicalKey}` : ""}
          </p>
          <input
            aria-label="Project name"
            value={project.title}
            onChange={(e) =>
              updateProject({ title: e.target.value.slice(0, 80) })
            }
            className="font-display mt-2 w-full bg-transparent text-4xl outline-none focus:text-[var(--accent)] sm:text-5xl"
          />
          <p className="mt-1 text-sm text-[var(--muted)]">
            Beat:{" "}
            <Link href={`/beats/${beat.slug}`} className="underline hover:text-[var(--accent)]">
              {beat.title}
            </Link>
          </p>
        </div>
        {status === "available" && (
          <Link
            href={`/beats/${beat.slug}#lock-it-in`}
            className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-ink)]"
          >
            Lock it in
          </Link>
        )}
      </header>

      {status === "sold" && (
        <p className="rounded-md border border-[var(--line)] p-4 text-sm">
          This beat has been locked in by another artist. Your lyrics and takes
          are still yours and stay here.{" "}
          <Link href="/beats" className="underline">
            Find a similar beat
          </Link>
          .
        </p>
      )}
      {!status && (
        <p className="rounded-md border border-[var(--line)] p-4 text-sm text-[var(--muted)]">
          This beat isn&apos;t in the public catalog right now. Your work here
          is kept.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          {/* Transport */}
          <section
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
            aria-label="Transport"
          >
            <Waveform
              peaksUrl={peaksUrl}
              progress={progress}
              onSeek={recording ? undefined : seek}
              height={72}
              bars={160}
              label={`Waveform of ${beat.title}`}
            />
            <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-[var(--muted)]">
              <span>{formatTime(pos)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void togglePlay()}
                disabled={busy !== null}
                className="rounded-full border border-[var(--line)] px-5 py-2 text-sm hover:border-[var(--accent)] disabled:opacity-60"
              >
                {playing ? "Stop" : "Play"}
              </button>
              <button
                type="button"
                onClick={() => (recording ? void stopAll() : void record())}
                disabled={!armed || busy !== null}
                className={`rounded-full px-5 py-2 text-sm font-medium disabled:opacity-40 ${
                  recording
                    ? "bg-red-500 text-white"
                    : "border border-red-500/70 text-red-300 hover:bg-red-500/10"
                }`}
              >
                {recording ? "Stop recording" : "● Record"}
              </button>
              <label className="ml-auto flex items-center gap-2 text-xs text-[var(--muted)]">
                Beat
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={beatVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBeatVol(v);
                    engineRef.current?.setBeatVolume(v);
                  }}
                  className="accent-[var(--accent)]"
                  aria-label="Beat volume"
                />
              </label>
            </div>
            {busy && (
              <p className="mt-3 text-sm text-[var(--muted)]" role="status">
                {busy}
              </p>
            )}
            {recording && (
              <p className="mt-3 text-sm text-red-300" role="status">
                Recording from{" "}
                {formatTime(
                  Math.max(
                    0,
                    (takes.at(-1)?.startSec ?? 0) +
                      (takes.at(-1)?.latencySec ?? 0),
                  ),
                )}
                . Saved as you go.
              </p>
            )}
          </section>

          {/* Mic */}
          <section
            className="rounded-lg border border-[var(--line)] p-4"
            aria-label="Microphone"
          >
            {!armed ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm">
                  To record, the Studio needs your microphone. Your voice stays
                  on this device; nothing is uploaded.
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Use headphones: with speakers the beat leaks into the mic.
                  Only your voice is recorded, the beat is never in the take.
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void armMic()}
                    className="rounded-full bg-[var(--text)] px-4 py-2 text-sm font-medium text-[var(--bg)]"
                  >
                    Enable mic
                  </button>
                  <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                    <input
                      type="checkbox"
                      checked={echo}
                      onChange={(e) => setEcho(e.target.checked)}
                    />
                    No headphones (echo cancellation, lower quality)
                  </label>
                </div>
                {micError && <p className="text-sm text-red-400">{micError}</p>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm">Mic on</span>
                <div
                  className="h-2 w-40 overflow-hidden rounded-full bg-[var(--line)]"
                  aria-label="Input level"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={level}
                >
                  <div
                    className={`h-full ${level > 0.95 ? "bg-red-500" : "bg-[var(--accent)]"}`}
                    style={{
                      width: `${Math.min(100, Math.sqrt(level) * 100)}%`,
                    }}
                  />
                </div>
                {level > 0.95 && (
                  <span className="text-xs text-red-400">Too loud</span>
                )}
                <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={echo}
                    disabled={recording}
                    onChange={(e) => {
                      setEcho(e.target.checked);
                      void armMic(e.target.checked);
                    }}
                  />
                  Echo cancellation
                </label>
                <button
                  type="button"
                  disabled={recording}
                  className="ml-auto text-xs text-[var(--muted)] underline"
                  onClick={() => {
                    engineRef.current?.disarmMic();
                    setArmed(false);
                    setLevel(0);
                  }}
                >
                  Turn mic off
                </button>
              </div>
            )}
          </section>

          {/* Takes */}
          <section aria-label="Takes">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-3xl">Takes</h2>
              {takes.some((t) => t.enabled && t.frames > 0) && (
                <button
                  type="button"
                  disabled={busy !== null || recording}
                  onClick={() => void downloadMix()}
                  className="text-sm underline disabled:opacity-50"
                >
                  Download demo (MP3)
                </button>
              )}
            </div>
            {usable.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">
                No takes yet. Enable the mic and hit Record.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {usable.map((t) => (
                  <TakeRow
                    key={t.id}
                    take={t}
                    buffer={buffers.get(t.id)}
                    live={recording && t.id === takes.at(-1)?.id}
                    disabled={recording}
                    onChange={(patch) => void updateTake(t.id, patch)}
                    onDelete={() => void removeTake(t.id)}
                    onDownload={() => downloadTake(t)}
                  />
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-[var(--muted)]">
              Takes download as 24-bit WAV, voice only, lined up so they start
              at 0:00 of the beat. Drop them at the start of your session. If a
              take feels early or late, use the timing nudge.
            </p>
          </section>
        </div>

        {/* Lyrics */}
        <section className="flex flex-col gap-2" aria-label="Lyrics">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-3xl">Lyrics</h2>
            <span
              className="font-mono text-xs text-[var(--muted)]"
              role="status"
            >
              {saved === "saving" ? "Saving…" : "Saved on this device"}
            </span>
          </div>
          <textarea
            aria-label="Lyrics and notes"
            value={project.lyrics}
            onChange={(e) => updateProject({ lyrics: e.target.value })}
            placeholder={"[Verse 1]\nWrite it here…"}
            className="min-h-[420px] flex-1 resize-y rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 font-mono text-sm leading-relaxed outline-none focus:border-[var(--accent)]"
          />
          <p className="text-xs text-[var(--muted)]">
            Recording works best on a computer with headphones. On a phone it
            works, but expect more delay.
          </p>
        </section>
      </div>
    </div>
  );
}
