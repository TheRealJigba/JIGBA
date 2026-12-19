import type { Metadata } from "next";
import { Suspense } from "react";
import { getBeats } from "@/lib/catalog";
import type { BeatLine } from "@/lib/types";
import { Catalog } from "@/components/Catalog";

export const metadata: Metadata = { title: "Beats" };

const LINES: BeatLine[] = ["luxury-west-coast", "soulful-drumless"];

async function CatalogWithParams({ searchParams }: { searchParams: PageProps<"/beats">["searchParams"] }) {
  const { style } = await searchParams;
  const initialLine = LINES.find((l) => l === style);
  const beats = await getBeats();
  return <Catalog key={initialLine ?? "all"} beats={beats} initialLine={initialLine} />;
}

export default function BeatsPage({ searchParams }: PageProps<"/beats">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-display mb-8 text-5xl">Beats</h1>
      <Suspense fallback={<p className="text-[var(--muted)]">Loading catalog…</p>}>
        <CatalogWithParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
