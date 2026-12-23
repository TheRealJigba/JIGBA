import Image from "next/image";
import Link from "next/link";
import { getBeats } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { BeatShelf } from "@/components/BeatCard";
import { CoverImage } from "@/components/CoverImage";
import { PlayButton } from "@/components/player/PlayButton";

const FEATURED = "hypnotic-luxury";
const SHELF = 8;
const more = "text-base font-medium underline underline-offset-4";

export default async function Home() {
  // The catalog runs oldest to newest.
  const latest = (await getBeats())
    .filter((b) => b.status === "available")
    .reverse();
  const westCoast = latest.filter((b) => b.line === "luxury-west-coast");
  const soulful = latest.filter((b) => b.line === "soulful-drumless");
  const featured = latest.find((b) => b.slug === FEATURED) ?? latest[0];
  // Starts the queue on the featured beat, so "next" always has somewhere to go.
  const fromFeatured = [featured, ...latest.filter((b) => b !== featured)];

  return (
    <>
      <section className="overflow-hidden">
        {/* The producer's own lettering, with the portrait in front. Everything here is sized in
            em (1em = the width of the lettering), so the two scale together. */}
        <div className="relative isolate pt-2 text-[92vw] leading-none sm:text-[min(88vw,104svh)]">
          <Image
            src="/logo-worn.webp"
            alt="BYJIGBA"
            width={1812}
            height={872}
            sizes="(min-width: 640px) 88vw, 92vw"
            preload
            className="mx-auto block w-[1em] max-w-none"
          />
          <Image
            src="/jigba.webp"
            alt="JIGBA, looking at the camera"
            width={700}
            height={608}
            sizes="(min-width: 640px) 45vw, 64vw"
            preload
            className="relative mx-auto -mt-[0.2em] block w-[0.62em] max-w-none sm:-mt-[0.24em] sm:-mb-[0.1em] sm:w-[0.5em]"
          />
        </div>
        <div className="relative flex flex-col gap-9 bg-[var(--text)] px-5 py-8 text-[var(--bg)] lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="lg:shrink-0">
            <p className="label">Producer, engineer, mentor</p>
            <h1 className="font-display mt-4 text-[17vw] leading-[0.98] sm:text-[clamp(4rem,6.4vw,8rem)]">
              One artist
              <br />
              per beat.
            </h1>
          </div>
          <div className="flex flex-col items-start gap-5 lg:max-w-[26rem]">
            <p className="text-lg leading-snug">
              Hip-hop production for independent artists. Listen, find your
              sound and lock in the beat for your record.
            </p>
            <Link
              href="/beats"
              className="rounded bg-[var(--accent)] px-7 py-4 text-lg font-semibold text-[var(--accent-ink)] hover:opacity-90"
            >
              Browse beats
            </Link>
          </div>
          {featured && (
            <div className="flex items-center gap-4">
              <div className="w-24 shrink-0 lg:w-40">
                <CoverImage
                  beat={featured}
                  sizes="(min-width: 1024px) 160px, 96px"
                />
              </div>
              <div className="flex-1">
                <p className="text-lg font-semibold leading-tight">
                  {featured.title}
                </p>
                <p className="mt-1 font-mono">
                  {[
                    featured.bpm && `${featured.bpm} BPM`,
                    formatPrice(featured),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <PlayButton beat={featured} queue={fromFeatured} size={60} />
            </div>
          )}
        </div>
      </section>

      <section className="pt-14">
        <div className="mb-6 flex items-end justify-between gap-4 px-5">
          <h2 className="font-display text-5xl sm:text-7xl">Latest</h2>
          <Link href="/beats" className={more}>
            All {latest.length} beats
          </Link>
        </div>
        <BeatShelf beats={latest.slice(0, SHELF)} />
      </section>

      <section className="mt-20 grid md:grid-cols-2">
        <Link
          href="/beats?style=luxury-west-coast"
          className="group flex min-h-[340px] flex-col justify-between gap-10 bg-[var(--accent)] p-5 pb-7 text-[var(--accent-ink)] md:min-h-[34vw]"
        >
          <span className="label">{westCoast.length} beats</span>
          <span>
            <span className="font-display block text-6xl sm:text-[7vw]">
              Luxury / West Coast
            </span>
            <span className="mt-4 block text-lg font-medium underline-offset-4 group-hover:underline">
              Laid-back bounce, warm bass, clean drums.
            </span>
          </span>
        </Link>
        <Link
          href="/beats?style=soulful-drumless"
          className="group flex min-h-[340px] flex-col justify-between gap-10 bg-[var(--text)] p-5 pb-7 text-[var(--bg)] md:min-h-[34vw]"
        >
          <span className="label">{soulful.length} beats</span>
          <span>
            <span className="font-display block text-6xl sm:text-[7vw]">
              Soulful / Drumless
            </span>
            <span className="mt-4 block text-lg font-medium underline-offset-4 group-hover:underline">
              Sample-driven soul, jazz textures, room to rap.
            </span>
          </span>
        </Link>
      </section>

      <section className="pt-20">
        <div className="mb-6 flex items-end justify-between gap-4 px-5">
          <h2 className="font-display text-5xl sm:text-7xl">West Coast</h2>
          <Link href="/beats?style=luxury-west-coast" className={more}>
            See all
          </Link>
        </div>
        <BeatShelf beats={westCoast.slice(0, SHELF)} />
      </section>

      <section className="mt-20 flex flex-col items-start gap-7 border-t border-[var(--text)] px-5 pt-14">
        <h2 className="font-display max-w-[11em] text-6xl sm:text-[9vw]">
          Write over it. Record the idea. Lock it in.
        </h2>
        <p className="max-w-xl text-lg text-[var(--muted)]">
          Open any beat in the Studio, write your verse and record takes in the
          browser. No account needed.
        </p>
        <Link
          href="/studio"
          className="rounded bg-[var(--text)] px-7 py-4 text-lg font-semibold text-[var(--bg)] hover:opacity-85"
        >
          Open the Studio
        </Link>
      </section>
    </>
  );
}
