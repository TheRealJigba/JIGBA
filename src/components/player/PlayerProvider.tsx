"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Beat } from "@/lib/types";

interface PlayerState {
  current: Beat | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  error: string | null;
  queue: Beat[];
}

interface PlayerApi extends PlayerState {
  /**
   * Play a beat, or toggle play/pause if it is already the current one.
   * `queue` is the list it was picked from; next, previous and the end of a beat move along it.
   */
  toggle: (beat: Beat, queue?: Beat[]) => void;
  /** Undefined when there is nothing after (or before) the current beat. */
  next?: () => void;
  previous?: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
}

const PlayerContext = createContext<PlayerApi | null>(null);

/**
 * One audio element for the whole app, mounted in the root layout so playback
 * keeps going while the listener moves between pages.
 */
export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentSlugRef = useRef<string | null>(null);
  const [state, setState] = useState<PlayerState>({
    current: null,
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    volume: 0.9,
    error: null,
    queue: [],
  });

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.volume = 0.9;
    audioRef.current = audio;

    const tick = () => {
      setState((s) => ({ ...s, currentTime: audio.currentTime }));
      rafRef.current = requestAnimationFrame(tick);
    };
    const stopTick = () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };

    const onPlay = () => {
      setState((s) => ({ ...s, isPlaying: true, error: null }));
      stopTick();
      rafRef.current = requestAnimationFrame(tick);
    };
    const onPause = () => {
      stopTick();
      setState((s) => ({ ...s, isPlaying: false, currentTime: audio.currentTime }));
    };
    const onWaiting = () => setState((s) => ({ ...s, isLoading: true }));
    const onCanPlay = () => setState((s) => ({ ...s, isLoading: false }));
    const onMeta = () => setState((s) => ({ ...s, duration: audio.duration }));
    const onError = () => {
      stopTick();
      setState((s) => ({ ...s, isPlaying: false, isLoading: false, error: "This preview could not be loaded." }));
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("error", onError);
    return () => {
      stopTick();
      audio.pause();
      audio.src = "";
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("error", onError);
    };
  }, []);

  const load = useCallback((beat: Beat) => {
    const audio = audioRef.current;
    if (!audio) return;
    currentSlugRef.current = beat.slug;
    audio.src = beat.previewUrl;
    audio.currentTime = 0;
    setState((s) => ({ ...s, current: beat, currentTime: 0, duration: beat.durationSec, isLoading: true, error: null }));
    void audio.play().catch(() => undefined);
  }, []);

  const toggle = useCallback(
    (beat: Beat, queue?: Beat[]) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (queue) setState((s) => ({ ...s, queue }));
      if (currentSlugRef.current !== beat.slug) {
        if (!queue) setState((s) => ({ ...s, queue: [] }));
        load(beat);
      } else if (audio.paused) void audio.play().catch(() => undefined);
      else audio.pause();
    },
    [load],
  );

  const index = state.queue.findIndex((b) => b.slug === state.current?.slug);
  const after = index >= 0 ? state.queue[index + 1] : undefined;
  const before = index > 0 ? state.queue[index - 1] : undefined;
  const next = useMemo(() => after && (() => load(after)), [after, load]);
  const previous = useMemo(() => before && (() => load(before)), [before, load]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !next) return;
    audio.addEventListener("ended", next);
    return () => audio.removeEventListener("ended", next);
  }, [next]);

  const pause = useCallback(() => audioRef.current?.pause(), []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds));
    setState((s) => ({ ...s, currentTime: audio.currentTime }));
  }, []);

  const setVolume = useCallback((v: number) => {
    const audio = audioRef.current;
    const vol = Math.max(0, Math.min(1, v));
    if (audio) audio.volume = vol;
    setState((s) => ({ ...s, volume: vol }));
  }, []);

  const api = useMemo<PlayerApi>(() => ({ ...state, toggle, next, previous, pause, seek, setVolume }), [state, toggle, next, previous, pause, seek, setVolume]);

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}
