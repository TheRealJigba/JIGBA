import Image from "next/image";
import Link from "next/link";
import { getBeats } from "@/lib/catalog";
import { BeatShelf } from "@/components/BeatCard";
import { Logo } from "@/components/Logo";
import { Ticker } from "@/components/Ticker";
import { formatPrice } from "@/lib/format";
import { TICKER } from "@/lib/site";

const SHELF = 8;
const more = "text-base font-medium underline underline-offset-4";

export default async function Home() {
  // The catalog runs oldest to newest.
  const latest = (await getBeats())
    .filter((b) => b.status === "available")
    .reverse();
  const westCoast = latest.filter((b) => b.line === "luxury-west-coast");
  const soulful = latest.filter((b) => b.line === "soulful-drumless");

  const prices = new Set(latest.map(formatPrice));
  const price = prices.size === 1 ? [...prices][0] : null;

  return (
    <>
      <Ticker items={price ? [...TICKER, `${price} each`] : TICKER} />

      {/* Laid out like the producer's own poster: flat lettering, the whole portrait with room
          around it, small wide-set text at the sides. Nothing overlaps the face or the name. */}
      <section className="home-hero relative overflow-hidden border-b border-[var(--text)] max-lg:border-0 lg:h-[calc(100svh-124px)] lg:min-h-[640px]">
        <div className="px-5 pt-5 lg:absolute lg:left-0 lg:top-0 lg:pt-6">
          <Logo className="h-auto w-full lg:w-[min(45vw,max(480px,calc(149svh-685px)))]" />
        </div>
        <div className="label flex justify-between px-5 pt-5 leading-[1.35] lg:absolute lg:left-[53vw] lg:right-0 lg:top-0 lg:pl-0 lg:pt-6">
          <p>
            Producer
            <br />
            Engineer
            <br />
            Mentor
          </p>
          <p className="text-right">
            Exclusive
            <br />
            Hip-hop
            <br />
            Music
          </p>
        </div>
        <Image
          src="/producer-snow.webp"
          alt="JIGBA, leaning forward and looking at the camera"
          width={848}
          height={735}
          sizes="(min-width: 1024px) 55vw, (min-width: 700px) 620px, 88vw"
          preload
          className="mx-auto -mt-2 block w-[88vw] max-w-[620px] lg:absolute lg:bottom-0 lg:right-[1vw] lg:m-0 lg:h-[83%] lg:max-h-[800px] lg:w-[55vw] lg:max-w-none lg:object-contain lg:object-right-bottom"
        />
        <div className="flex flex-col items-start gap-5 px-5 pt-6 lg:absolute lg:bottom-10 lg:left-0 lg:pt-0">
          <h1 className="font-display text-[17vw] sm:text-8xl lg:text-[62px]">
            One artist
            <br />
            per beat.
          </h1>
          <Link
            href="/beats"
            className="rounded bg-[var(--accent)] px-7 py-4 text-lg font-semibold text-[var(--accent-ink)] hover:opacity-90"
          >
            Browse beats
          </Link>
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
