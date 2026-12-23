"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  countTakes,
  deleteProject,
  listProjects,
  storageEstimate,
  type Project,
} from "@/lib/studio/db";
import { deleteRemoteProject, syncAll } from "@/lib/studio/sync";
import { useAccount } from "@/components/account/AccountProvider";

interface Row extends Project {
  takes: number;
}

export function StudioHome() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [usage, setUsage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const { user, ready } = useAccount();
  const [syncState, setSyncState] = useState<
    "idle" | "syncing" | "done" | "error"
  >("idle");

  async function load() {
    try {
      const ps = await listProjects();
      setRows(
        await Promise.all(
          ps.map(async (p) => ({ ...p, takes: await countTakes(p.id) })),
        ),
      );
      const e = await storageEstimate();
      if (e && e.usage >= 1024 * 1024)
        setUsage(
          `${(e.usage / 1024 / 1024).toFixed(0)} MB used on this device`,
        );
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  // Signed in: bring this browser and the account up to date, then list again.
  const uid = user?.id ?? null;
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSyncState("syncing");
    syncAll(uid)
      .then(() => alive && setSyncState("done"))
      .catch(() => alive && setSyncState("error"))
      .finally(() => alive && void load());
    return () => {
      alive = false;
    };
  }, [uid]);

  if (failed) {
    return (
      <p className="mt-10 rounded-md border border-[var(--line)] p-4 text-sm text-[var(--muted)]">
        This browser is blocking local storage (private browsing can do this),
        so the Studio can&apos;t save your work here.
      </p>
    );
  }
  if (!rows)
    return (
      <p className="mt-10 text-sm text-[var(--muted)]">
        Loading your projects…
      </p>
    );

  return (
    <section className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-3xl">Your projects</h2>
        <Link
          href="/beats"
          className="text-sm underline hover:text-[var(--accent-text)]"
        >
          Pick a beat
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-[var(--muted)]">
          Nothing here yet. Open any beat and hit{" "}
          <span className="text-[var(--text)]">Open in Studio</span>.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {rows.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              <Link href={`/studio/${p.id}`} className="min-w-0 flex-1">
                <span className="block font-medium hover:text-[var(--accent-text)]">
                  {p.title}
                </span>
                <span className="font-mono text-xs text-[var(--muted)]">
                  {p.beat.title} · {p.takes} {p.takes === 1 ? "take" : "takes"}{" "}
                  · edited{" "}
                  {new Date(p.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </Link>
              {confirming === p.id ? (
                <span className="flex items-center gap-3 text-sm">
                  {user && p.ownerId === user.id
                    ? "Delete everywhere, including your account?"
                    : "Delete project and its takes?"}
                  <button
                    type="button"
                    className="text-danger underline"
                    onClick={async () => {
                      if (user && p.ownerId === user.id)
                        await deleteRemoteProject(p.id);
                      await deleteProject(p.id);
                      setConfirming(null);
                      void load();
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => setConfirming(null)}
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="text-sm text-[var(--muted)] underline"
                  onClick={() => setConfirming(p.id)}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-[var(--muted)]">
        {user ? (
          <>
            {syncState === "syncing"
              ? "Syncing with your account…"
              : syncState === "error"
                ? "Couldn't reach your account right now; showing what's on this device."
                : "Synced with your account."}{" "}
            Projects open on any device where you sign in.
          </>
        ) : (
          <>
            Projects are saved in this browser only{usage ? ` (${usage})` : ""}.
            Clearing site data deletes them.{" "}
            {ready && (
              <Link
                href="/account/login?next=/studio"
                className="underline hover:text-[var(--text)]"
              >
                Sign in to keep them on every device.
              </Link>
            )}
          </>
        )}
      </p>
    </section>
  );
}
