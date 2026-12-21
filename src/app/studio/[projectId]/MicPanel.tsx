"use client";

import { useEffect, useRef, useState } from "react";
import type { StudioEngine } from "@/lib/studio/engine";

type Method = "estimate" | "speaker" | "tap" | "manual";
interface SyncSetting {
  latencySec: number;
  method: Method;
}

type Route = "speaker" | "wired" | "bluetooth";
interface SyncStore {
  route: Route;
  values: Partial<Record<string, SyncSetting>>;
}

// One correction per way of listening: Bluetooth adds its own delay, so its
// value must never be applied when recording through the speaker or wired headphones.
const KEY = "jigba-studio-sync-v2";

function loadSync(): SyncStore {
  try {
    localStorage.removeItem("jigba-studio-sync"); // old single value, could hold a Bluetooth delay
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (
      v &&
      ["speaker", "wired", "bluetooth"].includes(v.route) &&
      typeof v.values === "object"
    )
      return v;
  } catch {
    /* storage blocked */
  }
  return { route: "wired", values: {} };
}

function storeSync(v: SyncStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked */
  }
}

const ROUTE_LABEL: Record<Route, string> = {
  speaker: "Speaker",
  wired: "Wired headphones",
  bluetooth: "Bluetooth",
};

const METHOD_LABEL: Record<Method, string> = {
  estimate: "browser estimate",
  speaker: "speaker test",
  tap: "tap test",
  manual: "set by hand",
};

interface Props {
  engine: StudioEngine | null;
  armed: boolean;
  recording: boolean;
  level: number;
  echo: boolean;
  setEcho: (v: boolean) => void;
  arm: (opts: {
    echoCancellation: boolean;
    deviceId?: string;
  }) => Promise<void>;
  disarm: () => void;
  micError: string | null;
}

export function MicPanel({
  engine,
  armed,
  recording,
  level,
  echo,
  setEcho,
  arm,
  disarm,
  micError,
}: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [store, setStore] = useState<SyncStore>({ route: "wired", values: {} });
  // Echo cancellation (iOS voice processing) adds its own delay, so it gets its own value.
  const slotFor = (route: Route, ec: boolean) => (ec ? `${route}-ec` : route);
  const slot = slotFor(store.route, echo);
  const sync = store.values[slot] ?? null;
  const [testing, setTesting] = useState<null | "speaker" | "tap">(null);
  const [note, setNote] = useState<string | null>(null);
  const taps = useRef<number[]>([]);
  const clicks = useRef<number[]>([]);

  // Restore this device's sync settings.
  useEffect(() => {
    const s = loadSync();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStore(s);
    engine?.setCalibratedLatency(
      s.values[slotFor(s.route, echo)]?.latencySec ?? null,
    );
  }, [engine, echo]);

  // A take's timing nudge can be saved as the setting for new takes (see TakeRow).
  useEffect(() => {
    const onSet = (e: Event) => {
      const sec = (e as CustomEvent<number>).detail;
      if (typeof sec === "number") {
        const v = Math.max(0, Math.min(1, sec));
        apply({ latencySec: v, method: "manual" });
        setNote(
          `Saved: new takes in this mode use ${Math.round(v * 1000)} ms.`,
        );
      }
    };
    window.addEventListener("jigba-sync-set", onSet);
    return () => window.removeEventListener("jigba-sync-set", onSet);
  });

  // List microphones once permission is granted (labels are hidden before that).
  useEffect(() => {
    if (!armed) return;
    let alive = true;
    navigator.mediaDevices
      .enumerateDevices()
      .then((all) => {
        if (!alive) return;
        setDevices(all.filter((d) => d.kind === "audioinput" && d.deviceId));
        setDeviceId(engine?.micDeviceId ?? "");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [armed, engine]);

  function apply(v: SyncSetting | null) {
    const values = { ...store.values };
    if (v) values[slot] = v;
    else delete values[slot];
    const next = { ...store, values };
    setStore(next);
    storeSync(next);
    engine?.setCalibratedLatency(v?.latencySec ?? null);
  }

  function setRoute(route: Route) {
    const next = { ...store, route };
    setStore(next);
    storeSync(next);
    setNote(null);
    engine?.setCalibratedLatency(
      next.values[slotFor(route, echo)]?.latencySec ?? null,
    );
  }

  const current = engine ? (sync?.latencySec ?? engine.estimatedLatency()) : 0;
  const ms = Math.round(current * 1000);

  async function speakerTest() {
    if (!engine) return;
    setNote(null);
    setTesting("speaker");
    // Measured with the same echo setting used for recording, since it changes the delay.
    const r = await engine.measureLatency();
    setTesting(null);
    if (r === null) {
      setNote(
        echo
          ? 'Echo cancellation filtered out the clicks. Record a short take clapping on the beat, line it up with the take\'s − / + timing, then tap "Use for new takes".'
          : "Couldn't hear the clicks clearly. Unplug headphones, turn the volume up and try again in a quiet room.",
      );
      return;
    }
    apply({ latencySec: r, method: "speaker" });
    setNote(`Measured ${Math.round(r * 1000)} ms. New takes will use it.`);
  }

  async function tapTest() {
    if (!engine) return;
    setNote(null);
    taps.current = [];
    setTesting("tap");
    clicks.current = await engine.playClicks(10, 0.6);
    const end = clicks.current.at(-1)! + 0.8;
    await new Promise((r) =>
      setTimeout(r, (end - engine.ctx.currentTime) * 1000),
    );
    setTesting(null);
    const r = engine.tapLatency(clicks.current, taps.current);
    if (r === null) {
      setNote(
        "Not enough taps. Tap on every click you hear, starting with the first one.",
      );
      return;
    }
    apply({ latencySec: r, method: "tap" });
    setNote(`Measured ${Math.round(r * 1000)} ms. New takes will use it.`);
  }

  function onTap() {
    if (engine) taps.current.push(engine.ctx.currentTime);
  }

  const btn =
    "rounded-full border border-[var(--line)] px-3 py-1 text-xs hover:border-[var(--accent)] disabled:opacity-50";

  if (!armed) {
    return (
      <section
        className="flex flex-col gap-3 rounded-lg border border-[var(--line)] p-4"
        aria-label="Microphone"
      >
        <p className="text-sm">
          To record, the Studio needs your microphone. Your voice stays on this
          device; nothing is uploaded.
        </p>
        <p className="text-xs text-[var(--muted)]">
          Use headphones: with speakers the beat leaks into the mic. Only your
          voice is recorded, the beat is never in the take.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => void arm({ echoCancellation: echo })}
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
      </section>
    );
  }

  return (
    <section
      className="flex flex-col gap-4 rounded-lg border border-[var(--line)] p-4"
      aria-label="Microphone"
    >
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
            style={{ width: `${Math.min(100, Math.sqrt(level) * 100)}%` }}
          />
        </div>
        {level > 0.95 && <span className="text-xs text-red-400">Too loud</span>}
        <button
          type="button"
          disabled={recording || testing !== null}
          className="ml-auto text-xs text-[var(--muted)] underline"
          onClick={disarm}
        >
          Turn mic off
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
        {devices.length > 1 && (
          <label className="flex items-center gap-2">
            Mic
            <select
              value={deviceId}
              disabled={recording || testing !== null}
              onChange={(e) => {
                setDeviceId(e.target.value);
                void arm({
                  echoCancellation: echo,
                  deviceId: e.target.value || undefined,
                });
              }}
              className="max-w-56 rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[var(--text)]"
            >
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={echo}
            disabled={recording || testing !== null}
            onChange={(e) => {
              setEcho(e.target.checked);
              void arm({
                echoCancellation: e.target.checked,
                deviceId: deviceId || undefined,
              });
            }}
          />
          Echo cancellation
        </label>
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--muted)]">Listening on</span>
          {(Object.keys(ROUTE_LABEL) as Route[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={store.route === r}
              disabled={recording || testing !== null}
              onClick={() => setRoute(r)}
              className={`rounded-full border px-3 py-1 disabled:opacity-50 ${
                store.route === r
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-[var(--line)] hover:border-[var(--muted)]"
              }`}
            >
              {ROUTE_LABEL[r]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--muted)]">Delay compensation</span>
          <span className="font-mono tabular-nums">{ms} ms</span>
          <span className="text-[var(--muted)]">
            ({METHOD_LABEL[sync?.method ?? "estimate"]})
          </span>
          <button
            type="button"
            className={btn}
            disabled={recording || testing !== null}
            aria-label="Less delay"
            onClick={() =>
              apply({
                latencySec: Math.max(0, current - 0.01),
                method: "manual",
              })
            }
          >
            −10
          </button>
          <button
            type="button"
            className={btn}
            disabled={recording || testing !== null}
            aria-label="More delay"
            onClick={() =>
              apply({
                latencySec: Math.min(1, current + 0.01),
                method: "manual",
              })
            }
          >
            +10
          </button>
          {sync && (
            <button
              type="button"
              className="text-[var(--muted)] underline"
              disabled={recording || testing !== null}
              onClick={() => apply(null)}
            >
              Reset
            </button>
          )}
          {store.route === "speaker" ? (
            <button
              type="button"
              className={btn}
              disabled={recording || testing !== null}
              onClick={() => void speakerTest()}
            >
              {testing === "speaker" ? "Listening…" : "Run sync test"}
            </button>
          ) : (
            <button
              type="button"
              className={btn}
              disabled={recording || testing !== null}
              onClick={() => void tapTest()}
            >
              Run sync test
            </button>
          )}
        </div>
        {testing === "tap" && (
          <button
            type="button"
            onPointerDown={onTap}
            className="h-24 w-full rounded-lg bg-[var(--accent)] font-display text-2xl text-[var(--accent-ink)] active:opacity-80"
          >
            Tap on every click
          </button>
        )}
        <p className="text-xs text-[var(--muted)]">
          {note ??
            (store.route === "speaker"
              ? "Sync test: the mic listens to a few clicks from the speaker and measures the delay. Turn the volume up."
              : store.route === "bluetooth" && !sync
                ? "Bluetooth adds its own delay. Run the sync test: tap on each click you hear in your headphones."
                : "Sync test: tap on each click you hear in your headphones. Each way of listening keeps its own value.")}
        </p>
      </div>
    </section>
  );
}
