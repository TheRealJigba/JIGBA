"use client";

import { useMemo, useState } from "react";
import type { Take } from "@/lib/studio/db";
import { formatTime } from "@/lib/format";

interface Props {
  take: Take;
  buffer?: AudioBuffer;
  live: boolean;
  disabled: boolean;
  onChange: (patch: Partial<Take>) => void;
  onDelete: () => void;
  onDownload: () => void;
}

function miniPeaks(buf: AudioBuffer | undefined, n = 60): number[] {
  if (!buf) return [];
  const d = buf.getChannelData(0);
  const size = Math.max(1, Math.floor(d.length / n));
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let j = i * size; j < Math.min(d.length, (i + 1) * size); j += 8)
      m = Math.max(m, Math.abs(d[j]));
    out.push(m);
  }
  const top = Math.max(...out) || 1;
  return out.map((v) => v / top);
}

export function TakeRow({
  take,
  buffer,
  live,
  disabled,
  onChange,
  onDelete,
  onDownload,
}: Props) {
  const [confirm, setConfirm] = useState(false);
  const [savedMs, setSavedMs] = useState<number | null>(null);
  const peaks = useMemo(() => miniPeaks(buffer), [buffer]);
  const dur = take.frames / take.sampleRate;
  const begins = Math.max(0, take.startSec + take.nudgeMs / 1000);
  const nudge = (ms: number) =>
    onChange({ nudgeMs: Math.max(-500, Math.min(500, take.nudgeMs + ms)) });

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <input
          type="checkbox"
          checked={take.enabled}
          disabled={live}
          onChange={(e) => onChange({ enabled: e.target.checked })}
          aria-label={`Play ${take.name} with the beat`}
          title="Play with the beat"
        />
        <div className="min-w-0 flex-1">
          <input
            value={take.name}
            disabled={live}
            onChange={(e) => onChange({ name: e.target.value.slice(0, 60) })}
            aria-label="Take name"
            className="w-full bg-transparent text-sm font-medium outline-none focus:text-[var(--accent-text)]"
          />
          <p className="font-mono text-[11px] text-[var(--muted)]">
            {live
              ? "Recording…"
              : `${formatTime(Math.round(begins))} → ${formatTime(Math.round(begins + dur))}`}
            {!live ? ` · comp. ${Math.round(take.latencySec * 1000)} ms` : ""}
            {!live && !take.complete
              ? " · recovered after an interruption"
              : ""}
          </p>
        </div>
        {peaks.length > 0 && (
          <svg
            viewBox="0 0 120 24"
            className="hidden h-6 w-28 sm:block"
            aria-hidden
          >
            {peaks.map((v, i) => (
              <rect
                key={i}
                x={i * 2}
                y={12 - Math.max(1, v * 11)}
                width={1.2}
                height={Math.max(2, v * 22)}
                fill="var(--wave)"
              />
            ))}
          </svg>
        )}
      </div>
      {!live && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1 text-[var(--muted)]">
            Vol
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.01}
              value={take.gain}
              disabled={disabled}
              onChange={(e) => onChange({ gain: Number(e.target.value) })}
              className="w-20 accent-[var(--accent)]"
              aria-label={`${take.name} volume`}
            />
          </label>
          <span
            className="flex items-center gap-1 font-mono text-[var(--muted)]"
            title="Timing nudge"
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => nudge(-10)}
              className="rounded border border-[var(--line)] px-1.5"
              aria-label="Earlier by 10 ms"
            >
              −
            </button>
            <span className="w-14 text-center tabular-nums">
              {take.nudgeMs > 0 ? "+" : ""}
              {take.nudgeMs} ms
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => nudge(10)}
              className="rounded border border-[var(--line)] px-1.5"
              aria-label="Later by 10 ms"
            >
              +
            </button>
          </span>
          {take.nudgeMs !== 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const sec = Math.max(0, take.latencySec - take.nudgeMs / 1000);
                window.dispatchEvent(
                  new CustomEvent("jigba-sync-set", { detail: sec }),
                );
                setSavedMs(Math.round(sec * 1000));
              }}
              className="underline text-[var(--muted)]"
              title="Save this timing as the delay compensation for new takes"
            >
              {savedMs !== null
                ? `Saved: ${savedMs} ms for new takes`
                : "Use for new takes"}
            </button>
          )}
          <button
            type="button"
            disabled={disabled || !buffer}
            onClick={onDownload}
            className="underline disabled:opacity-50"
          >
            WAV
          </button>
          {confirm ? (
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDelete}
                className="text-danger underline"
              >
                Delete take
              </button>
              <button
                type="button"
                onClick={() => setConfirm(false)}
                className="underline"
              >
                Keep
              </button>
            </span>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirm(true)}
              className="text-[var(--muted)] underline"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </li>
  );
}
