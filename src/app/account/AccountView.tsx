"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/BeatCard";
import { useAccount } from "@/components/account/AccountProvider";
import { browserClient } from "@/lib/supabase/browser";
import {
  CLOUD_LIMIT_BYTES,
  cloudUsage,
  deleteAllCloudFiles,
} from "@/lib/studio/sync";
import { deleteProject, listProjects } from "@/lib/studio/db";

interface CloudProject {
  id: string;
  title: string;
  beat: { title: string };
  updated_at: string;
}

export function AccountView({ beats }: { beats: Beat[] }) {
  const router = useRouter();
  const { user, ready, favorites, signOut } = useAccount();
  const [projects, setProjects] = useState<CloudProject[] | null>(null);
  const [usage, setUsage] = useState(0);
  const [confirmText, setConfirmText] = useState("");
  const [wipeLocal, setWipeLocal] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const uid = user?.id ?? null;
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const sb = browserClient();
    void sb
      .from("studio_projects")
      .select("id, title, beat, updated_at")
      .order("updated_at", { ascending: false })
      .then(({ data }) => alive && setProjects((data as CloudProject[]) ?? []));
    void cloudUsage().then((n) => alive && setUsage(n));
    return () => {
      alive = false;
    };
  }, [uid]);

  if (!ready) return <p className="text-[var(--muted)]">Loading…</p>;
  if (!user) {
    return (
      <div className="max-w-md">
        <h1 className="font-display text-4xl">Your account</h1>
        <p className="mt-3 text-[var(--muted)]">
          You&apos;re not signed in. The Studio and favorites still work on this
          device.
        </p>
        <Link href="/account/login" className="mt-6 inline-block underline">
          Sign in
        </Link>
      </div>
    );
  }

  const saved = beats.filter((b) => b.id && favorites.has(b.id));
  const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

  async function deleteAccount() {
    if (!user) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAllCloudFiles();
      const { error } = await browserClient().rpc("delete_my_account");
      if (error) throw new Error(error.message);
      if (wipeLocal) {
        for (const p of await listProjects())
          if (p.ownerId === user.id) await deleteProject(p.id);
        try {
          localStorage.removeItem("jigba-favorites");
        } catch {
          /* ignore */
        }
      }
      await browserClient().auth.signOut({ scope: "local" });
      router.push("/?account=deleted");
      router.refresh();
    } catch (err) {
      setDeleting(false);
      setDeleteError(
        err instanceof Error && /admin/.test(err.message)
          ? "This is an admin account; it can't be deleted from the site."
          : "Couldn't delete the account. Try again, or contact JIGBA.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-[var(--accent-text)]">
            Account
          </p>
          <h1 className="font-display mt-2 text-5xl">Your library</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          className="text-sm underline"
        >
          Sign out
        </button>
      </header>

      <section>
        <h2 className="font-display text-3xl">Saved beats</h2>
        {saved.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Tap the heart on any beat to save it here.{" "}
            <Link href="/beats" className="underline">
              Browse beats
            </Link>
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
            {saved.map((b) => (
              <BeatCard key={b.slug} beat={b} queue={saved} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl">Studio projects</h2>
          <span className="font-mono text-xs text-[var(--muted)]">
            {mb(usage)} of {CLOUD_LIMIT_BYTES / 1024 / 1024} MB of takes
          </span>
        </div>
        {projects === null ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
        ) : projects.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            No projects in your account yet. Projects you open in the{" "}
            <Link href="/studio" className="underline">
              Studio
            </Link>{" "}
            while signed in are saved here.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/studio/${p.id}`}
                  className="flex flex-wrap items-baseline justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--muted)]"
                >
                  <span className="font-medium">{p.title}</span>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {p.beat?.title} · edited{" "}
                    {new Date(p.updated_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="max-w-xl rounded-lg border border-[var(--line)] p-5">
        <h2 className="font-display text-2xl">Delete account</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Deletes your account, saved beats, and every project, lyric and take
          stored in it. This can&apos;t be undone. Download any takes you want
          to keep first. Inquiries you sent stay with JIGBA so the conversation
          can continue; ask JIGBA directly if you want those removed too.
        </p>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={wipeLocal}
            onChange={(e) => setWipeLocal(e.target.checked)}
          />
          Also delete those projects from this device
        </label>
        <label className="mt-3 flex flex-col gap-1 text-xs text-[var(--muted)]">
          Type DELETE to confirm
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm text-[var(--text)] outline-none focus:border-red-400"
          />
        </label>
        <button
          type="button"
          disabled={confirmText !== "DELETE" || deleting}
          onClick={() => void deleteAccount()}
          className="mt-4 rounded border border-danger px-4 py-2 text-sm text-danger hover:bg-danger/10 disabled:opacity-40"
        >
          {deleting ? "Deleting…" : "Delete my account"}
        </button>
        {deleteError && (
          <p className="mt-3 text-sm text-danger">{deleteError}</p>
        )}
      </section>
    </div>
  );
}
