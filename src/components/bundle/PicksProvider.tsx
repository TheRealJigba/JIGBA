"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/** Beats picked for a special bundle. Kept in this browser only, like favorites without an account. */
export interface Pick {
  slug: string;
  title: string;
}

interface PicksApi {
  picks: Pick[];
  has: (slug: string) => boolean;
  toggle: (beat: Pick) => void;
  clear: () => void;
}

const Ctx = createContext<PicksApi | null>(null);
const KEY = "jigba-bundle";

function read(): Pick[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter(
          (x) => typeof x?.slug === "string" && typeof x?.title === "string",
        )
      : [];
  } catch {
    return [];
  }
}
function write(picks: Pick[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks));
  } catch {
    /* storage blocked */
  }
}

export function PicksProvider({ children }: { children: React.ReactNode }) {
  const [picks, setPicks] = useState<Pick[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicks(read());
    // Another tab changed the list.
    const sync = (e: StorageEvent) => {
      if (e.key === KEY) setPicks(read());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggle = useCallback(({ slug, title }: Pick) => {
    const now = read();
    const next = now.some((p) => p.slug === slug)
      ? now.filter((p) => p.slug !== slug)
      : [...now, { slug, title }];
    write(next);
    setPicks(next);
  }, []);
  const clear = useCallback(() => {
    write([]);
    setPicks([]);
  }, []);

  const api = useMemo(
    () => ({
      picks,
      has: (slug: string) => picks.some((p) => p.slug === slug),
      toggle,
      clear,
    }),
    [picks, toggle, clear],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function usePicks() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePicks must be used inside PicksProvider");
  return ctx;
}
