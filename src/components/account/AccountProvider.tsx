"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { browserClient } from "@/lib/supabase/browser";

/**
 * Optional artist account. Everything works without one: favorites are kept in
 * this browser and merged into the account when the artist signs in.
 */
interface AccountApi {
  user: User | null;
  ready: boolean;
  favorites: Set<string>;
  toggleFavorite: (beatId: string) => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AccountApi | null>(null);
const FAV_KEY = "jigba-favorites";

function readLocalFavs(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function writeLocalFavs(ids: Iterable<string>) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...ids]));
  } catch {
    /* storage blocked */
  }
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  useEffect(() => {
    const sb = browserClient();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFavorites(new Set(readLocalFavs()));
    void sb.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = user?.id ?? null;
  // Signed in: merge this browser's favorites into the account, then mirror the account's list.
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const sb = browserClient();
    (async () => {
      const local = readLocalFavs();
      if (local.length) {
        await sb.from("favorites").upsert(
          local.map((beat_id) => ({ beat_id })),
          { onConflict: "user_id,beat_id", ignoreDuplicates: true },
        );
      }
      const { data } = await sb.from("favorites").select("beat_id");
      if (!alive || !data) return;
      const ids = new Set(data.map((r) => r.beat_id as string));
      setFavorites(ids);
      writeLocalFavs(ids);
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  const toggleFavorite = useCallback(
    (beatId: string) => {
      setFavorites((prev) => {
        const next = new Set(prev);
        const adding = !next.has(beatId);
        if (adding) next.add(beatId);
        else next.delete(beatId);
        writeLocalFavs(next);
        if (user) {
          const sb = browserClient();
          void (adding
            ? sb
                .from("favorites")
                .upsert(
                  { beat_id: beatId },
                  { onConflict: "user_id,beat_id", ignoreDuplicates: true },
                )
            : sb.from("favorites").delete().eq("beat_id", beatId));
        }
        return next;
      });
    },
    [user],
  );

  const signOut = useCallback(async () => {
    await browserClient().auth.signOut();
    setUser(null);
  }, []);

  const api = useMemo(
    () => ({ user, ready, favorites, toggleFavorite, signOut }),
    [user, ready, favorites, toggleFavorite, signOut],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAccount must be used inside <AccountProvider>");
  return v;
}
