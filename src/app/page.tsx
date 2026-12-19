import Link from "next/link";
import { getBeats } from "@/lib/catalog";
import { BeatCard } from "@/components/BeatCard";

export default async function Home() {
  const latest = (await getBeats())
    .filter((b) => b.status === "available")
    .slice(0, 3);
  return (
    <>
      <section className="grain border-b border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-20 sm:py-28">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
            Exclusive productions
          </p>
          <h1 className="font-display max-w-3xl text-5xl leading-[1.05] sm:text-7xl">
            One artist per beat.
          </h1>
          <p className="max-w-xl text-lg text-[var(--muted)]">
            Hip-hop production for independent artists. Listen, find your sound
            and lock in the beat for your record.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/beats"
              className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[var(--accent-ink)] hover:opacity-90"
            >
              Browse beats
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display mb-8 text-4xl">Two sounds</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/beats?style=luxury-west-coast"
            className="group rounded-lg border border-[var(--line)] bg-[var(--surface)] p-8 hover:border-[var(--line-luxury)]"
          >
            <p
              className="font-mono text-xs uppercase tracking-wider"
              style={{ color: "var(--line-luxury)" }}
            >
              Luxury / West Coast
            </p>
            <p className="font-display mt-3 text-3xl">
              Laid-back bounce, warm bass, clean drums.
            </p>
          </Link>
          <Link
            href="/beats?style=soulful-drumless"
            className="group rounded-lg border border-[var(--line)] bg-[var(--surface)] p-8 hover:border-[var(--line-soulful)]"
          >
            <p
              className="font-mono text-xs uppercase tracking-wider"
              style={{ color: "var(--line-soulful)" }}
            >
              Soulful / Drumless
            </p>
            <p className="font-display mt-3 text-3xl">
              Sample-driven soul, jazz textures, room to rap.
            </p>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-4xl">Latest</h2>
          <Link
            href="/beats"
            className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
          >
            All beats
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((b) => (
            <BeatCard key={b.slug} beat={b} />
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 py-16">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
              Creative Studio
            </p>
            <h2 className="font-display mt-2 text-4xl">
              Write over it. Record the idea. Lock it in.
            </h2>
            <p className="mt-3 text-[var(--muted)]">
              Open any beat in the Studio, write your verse and record takes in
              the browser. No account, nothing uploaded.
            </p>
          </div>
          <Link
            href="/studio"
            className="rounded-full border border-[var(--line)] px-5 py-2.5 text-sm hover:border-[var(--accent)]"
          >
            Open the Studio
          </Link>
        </div>
      </section>
    </>
  );
}
