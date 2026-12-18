import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BEATS, getBeat, similarBeats } from "@/lib/catalog";
import { LINE_LABEL } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { BeatDetailPlayer } from "./BeatDetailPlayer";
import { BeatCard } from "@/components/BeatCard";
import { Cover } from "@/components/Cover";

export function generateStaticParams() {
  return BEATS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/beats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const beat = getBeat(slug);
  return { title: beat?.title ?? "Beat not found" };
}

export default async function BeatPage({ params }: PageProps<"/beats/[slug]">) {
  const { slug } = await params;
  const beat = getBeat(slug);
  if (!beat || beat.status === "unlisted") notFound();
  const sold = beat.status === "sold";
  const similar = similarBeats(beat);

  const facts: [string, string | undefined][] = [
    ["Style", LINE_LABEL[beat.line]],
    ["BPM", beat.bpm?.toString()],
    ["Key", beat.musicalKey],
    ["Length", formatTime(beat.durationSec)],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link href="/beats" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
        ← All beats
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">{LINE_LABEL[beat.line]}</p>
            <h1 className="font-display mt-2 text-5xl sm:text-6xl">{beat.title}</h1>
          </div>
          <BeatDetailPlayer beat={beat} />
          {beat.description && <p className="max-w-prose text-[var(--muted)]">{beat.description}</p>}
          {beat.isSample && (
            <p className="rounded-md border border-dashed border-[var(--line)] p-4 font-mono text-xs text-[var(--muted)]">
              Sample data. This placeholder is not a JIGBA production and is not for sale.
            </p>
          )}
        </div>
        <aside className="flex flex-col gap-6 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6">
          <Cover beat={beat} size={272} showTitle />
          <dl className="grid grid-cols-2 gap-4">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">{k}</dt>
                  <dd className="mt-1 font-mono">{v}</dd>
                </div>
              ))}
          </dl>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">Status</p>
            <p className="mt-1">{sold ? "This one's been locked in by another artist." : "Available as an exclusive."}</p>
          </div>
          <p className="text-sm text-[var(--muted)]">
            Exclusive inquiries open in Phase 1. Terms and deliverables will be shown here per beat.
          </p>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display mb-6 text-3xl">{sold ? "Similar beats still available" : "More like this"}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((b) => (
              <BeatCard key={b.slug} beat={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
