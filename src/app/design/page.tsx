import type { Metadata } from "next";
import { Archivo_Narrow } from "next/font/google";
import type { Beat } from "@/lib/types";
import { getBeats } from "@/lib/catalog";
import { BeatCard } from "@/components/BeatCard";

const archivo = Archivo_Narrow({ variable: "--font-archivo-narrow", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = { title: "Design preview" };

function Specimen({ name, note, beats }: { name: string; note: string; beats: Beat[] }) {
  return (
    <div className="flex flex-col gap-6 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6 text-[var(--text)]">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">{name}</p>
        <p className="mt-1 text-sm text-[var(--muted)]">{note}</p>
      </div>
      <h2 className="font-display text-5xl leading-none">One artist per beat.</h2>
      <p className="text-[var(--muted)]">Listen, find your sound and lock in the beat for your record.</p>
      <div className="flex gap-2">
        {["--bg", "--surface", "--text", "--muted", "--accent"].map((v) => (
          <span key={v} className="h-8 w-8 rounded-full border border-[var(--line)]" style={{ background: `var(${v})` }} title={v} />
        ))}
      </div>
      <div className="grid gap-3">
        {beats.map((b) => (
          <BeatCard key={b.slug} beat={b} />
        ))}
      </div>
    </div>
  );
}

export default async function DesignPage() {
  const beats = (await getBeats()).slice(0, 2);
  return (
    <div className={`${archivo.variable} mx-auto max-w-6xl px-4 py-12`}>
      <h1 className="font-display text-5xl">Design preview</h1>
      <p className="mt-2 max-w-2xl text-[var(--muted)]">
        Both visual directions side by side, using the same components. Direction A was approved on 18/12/2026; B stays here
        for reference. Neither is official brand identity yet.
      </p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Specimen name="A · Late Session (approved)" beats={beats} note="Warm near-black, bone text, brass accent. Archivo (heavy, expanded) + Inter Tight + JetBrains Mono." />
        <div className="theme-b rounded-lg">
          <Specimen name="B · Tape Label (alternative)" beats={beats} note="Bone paper, black ink, oxide red. Archivo Narrow + JetBrains Mono." />
        </div>
      </div>
    </div>
  );
}
