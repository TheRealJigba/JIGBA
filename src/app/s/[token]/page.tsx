import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getBeats } from "@/lib/catalog";
import { publicClient } from "@/lib/supabase/public";
import { CollectionPicks } from "@/components/CollectionPicks";

export const metadata: Metadata = { title: "Selection", robots: { index: false, follow: false } };

async function SharedCollection({ params }: { params: PageProps<"/s/[token]">["params"] }) {
  const { token } = await params;
  if (!/^[0-9a-f]{24}$/.test(token)) notFound();
  const { data, error } = await publicClient().rpc("get_shared_collection", { p_token: token });
  if (error || !data || data.length === 0) notFound();
  const rows = data as { collection_id: string; title: string; beat_slug: string }[];
  const all = await getBeats();
  const beats = rows.map((r) => all.find((b) => b.slug === r.beat_slug)).filter((b) => b !== undefined);

  return (
    <>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Selected for you</p>
      <h1 className="font-display mt-2 text-5xl">{rows[0].title}</h1>
      <p className="mt-3 max-w-xl text-[var(--muted)]">
        Play through them, check the ones you feel, and lock them in. Every beat is exclusive: one artist per beat.
      </p>
      <CollectionPicks beats={beats} collectionId={rows[0].collection_id} />
    </>
  );
}

export default function SharedCollectionPage({ params }: PageProps<"/s/[token]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Suspense fallback={<p className="text-[var(--muted)]">Loading selection…</p>}>
        <SharedCollection params={params} />
      </Suspense>
    </div>
  );
}
