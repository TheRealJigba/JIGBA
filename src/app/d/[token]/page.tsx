import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { publicClient } from "@/lib/supabase/public";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = {
  title: "Your purchase",
  robots: { index: false, follow: false },
};

const METHOD_LABEL: Record<string, string> = {
  western_union: "Western Union",
  zelle: "Zelle",
  paypal: "PayPal",
  other: "Other",
};

interface Row {
  number: number;
  buyer_name: string;
  beat_title: string;
  beat_slug: string;
  price_usd: number;
  payment_method: string | null;
  paid_at: string;
  delivery_expires_at: string | null;
  files: { label: string; url: string; size: number | null }[];
}

async function Delivery({
  params,
}: {
  params: PageProps<"/d/[token]">["params"];
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{32}$/.test(token)) notFound();
  const { data, error } = await publicClient().rpc("get_delivery", {
    p_token: token,
  });
  const o = (data as Row[] | null)?.[0];
  if (error || !o) notFound();
  const date = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  const expired =
    !o.delivery_expires_at || new Date(o.delivery_expires_at) < new Date();

  return (
    <div className="flex flex-col gap-10">
      <header>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
          Exclusive · Order #{o.number}
        </p>
        <h1 className="font-display mt-2 text-5xl">{o.beat_title} is yours.</h1>
        <p className="mt-3 text-[var(--muted)]">
          Thanks, {o.buyer_name}. Your files and receipt are below. Keep this
          link private.
        </p>
      </header>

      <section className="print:hidden">
        <h2 className="font-display text-3xl">Files</h2>
        {expired ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            These download links have expired. Ask JIGBA for new ones.
          </p>
        ) : o.files.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            JIGBA is preparing your files. Check back soon.
          </p>
        ) : (
          <>
            <ul className="mt-4 flex flex-col gap-2">
              {o.files.map((f) => (
                <li key={f.url}>
                  <a
                    href={f.url}
                    className="flex items-center justify-between gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--accent)]"
                  >
                    <span className="font-medium">{f.label}</span>
                    <span className="font-mono text-xs text-[var(--muted)]">
                      {f.size
                        ? `${(f.size / 1024 / 1024).toFixed(1)} MB · `
                        : ""}
                      Download
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Links work until {date(o.delivery_expires_at!)}. Download and back
              them up.
            </p>
          </>
        )}
      </section>

      <section className="max-w-lg rounded-lg border border-[var(--line)] p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl">Receipt</h2>
          <PrintButton />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-[var(--muted)]">Order</dt>
          <dd className="font-mono">#{o.number}</dd>
          <dt className="text-[var(--muted)]">Date paid</dt>
          <dd>{date(o.paid_at)}</dd>
          <dt className="text-[var(--muted)]">Artist</dt>
          <dd>{o.buyer_name}</dd>
          <dt className="text-[var(--muted)]">Item</dt>
          <dd>Exclusive production: {o.beat_title}</dd>
          <dt className="text-[var(--muted)]">Paid via</dt>
          <dd>{o.payment_method ? METHOD_LABEL[o.payment_method] : "—"}</dd>
          <dt className="text-[var(--muted)]">Total</dt>
          <dd className="font-mono">USD {Number(o.price_usd).toFixed(2)}</dd>
          <dt className="text-[var(--muted)]">Producer</dt>
          <dd>JIGBA</dd>
        </dl>
        <p className="mt-4 text-xs text-[var(--muted)]">
          The terms of the exclusive are in the agreement JIGBA sends you. This
          receipt confirms payment only.
        </p>
      </section>
    </div>
  );
}

export default function DeliveryPage({ params }: PageProps<"/d/[token]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
        <Delivery params={params} />
      </Suspense>
    </div>
  );
}
