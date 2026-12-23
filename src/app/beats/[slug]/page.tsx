import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBeats, similarBeats } from "@/lib/catalog";
import { LINE_LABEL } from "@/lib/types";
import { formatPrice, formatTime } from "@/lib/format";
import { coverTheme, coverUrl } from "@/lib/covers";
import { BeatDetailPlayer } from "./BeatDetailPlayer";
import { LockItIn } from "./LockItIn";
import { PickButton } from "@/components/bundle/PickButton";
import { BeatShelf } from "@/components/BeatCard";
import { CoverImage } from "@/components/CoverImage";
import { OpenInStudio } from "@/components/studio/OpenInStudio";
import { FavoriteButton } from "@/components/account/FavoriteButton";

export async function generateStaticParams() {
  return (await getBeats()).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/beats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const beat = (await getBeats()).find((b) => b.slug === slug);
  if (!beat) return { title: "Beat not found" };
  const cover = coverUrl(beat);
  const description = [
    LINE_LABEL[beat.line],
    beat.bpm && `${beat.bpm} BPM`,
    beat.musicalKey,
    "Exclusive production by JIGBA.",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    title: beat.title,
    description,
    openGraph: {
      siteName: "JIGBA",
      title: beat.title,
      description,
      images: cover && [{ url: cover, width: 1000, height: 1000 }],
    },
  };
}

const DELIVERED = [
  "WAV master and stems",
  "Exclusive agreement in your name",
  "The beat comes off the site once it's yours",
];

export default async function BeatPage({ params }: PageProps<"/beats/[slug]">) {
  const { slug } = await params;
  const all = await getBeats();
  const beat = all.find((b) => b.slug === slug);
  if (!beat || beat.status === "unlisted") notFound();
  const sold = beat.status === "sold";
  const similar = similarBeats(all, beat, 8);

  const facts: [string, string | undefined][] = [
    ["Tempo", beat.bpm ? `${beat.bpm} BPM` : undefined],
    ["Key", beat.musicalKey],
    ["Length", formatTime(beat.durationSec)],
    ["Style", LINE_LABEL[beat.line]],
  ];

  return (
    <div
      className="bg-[var(--bg)] pb-16 pt-5 text-[var(--text)]"
      style={coverTheme(beat)}
    >
      <div className="grid gap-8 px-5 md:grid-cols-2 md:gap-11">
        <div className="max-w-[720px]">
          <CoverImage
            beat={beat}
            sizes="(min-width: 768px) 48vw, 92vw"
            priority
          />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-7">
          <h1 className="font-display text-7xl sm:text-[9vw]">{beat.title}</h1>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[var(--muted)]">{k}</dt>
                  <dd className="mt-0.5 font-mono text-xl font-semibold">{v}</dd>
                </div>
              ))}
          </dl>
          {beat.description && (
            <p className="max-w-prose text-lg text-[var(--muted)]">
              {beat.description}
            </p>
          )}
          <div
            id="lock-it-in"
            className="flex w-full scroll-mt-6 flex-wrap items-center gap-3"
          >
            {sold ? (
              <p className="w-full text-xl font-semibold">
                This one&apos;s been locked in by another artist.
              </p>
            ) : beat.id ? (
              <LockItIn beatId={beat.id} price={formatPrice(beat)} />
            ) : null}
            <OpenInStudio
              beat={beat}
              className="rounded border border-[var(--muted)] px-6 py-[15px] text-lg font-medium hover:border-[var(--text)] disabled:opacity-60"
            />
            <PickButton
              beat={beat}
              className="flex rounded border border-[var(--muted)] px-6 py-[15px] text-lg font-medium hover:border-[var(--text)]"
            />
            <FavoriteButton beatId={beat.id} title={beat.title} size={26} />
          </div>
          {!sold && (
            <div className="w-full">
              <h2 className="mb-3 text-lg font-semibold">What you get</h2>
              <ul className="border-b border-[var(--line)] text-lg">
                {DELIVERED.map((item) => (
                  <li key={item} className="border-t border-[var(--line)] py-3">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="px-5 pt-10">
        <BeatDetailPlayer beat={beat} queue={[beat, ...similar]} />
      </div>
      {similar.length > 0 && (
        <section className="pt-16">
          <h2 className="font-display mb-6 px-5 text-5xl sm:text-7xl">
            {sold ? "Still available" : "More like this"}
          </h2>
          <BeatShelf beats={similar} />
        </section>
      )}
    </div>
  );
}
