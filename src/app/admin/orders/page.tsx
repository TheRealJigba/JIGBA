import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { cancelOrder, renewDelivery } from "../actions";
import { CancelSale } from "./CancelSale";
import { CopyLink } from "../collections/CopyLink";
import { NewOrder } from "./NewOrder";
import { MarkPaid } from "./MarkPaid";

const METHOD_LABEL: Record<string, string> = {
  western_union: "Western Union",
  zelle: "Zelle",
  paypal: "PayPal",
  other: "Other",
};
const usd = (n: number) => `USD ${Number(n).toFixed(0)}`;
const ar = (d: string) =>
  new Date(d).toLocaleString("es-AR", {
    timeZone: "America/Buenos_Aires",
    dateStyle: "short",
    timeStyle: "short",
  });

async function Orders({
  searchParams,
}: {
  searchParams: PageProps<"/admin/orders">["searchParams"];
}) {
  const sp = await searchParams;
  const inquiryId = typeof sp.inquiry === "string" ? sp.inquiry : undefined;
  return (
    <AdminShell>
      {async (supabase) => {
        const [{ data: orders }, { data: beats }, inquiry] = await Promise.all([
          supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(300),
          supabase
            .from("beats")
            .select("id, title, status, price_usd")
            .order("position"),
          inquiryId
            ? supabase
                .from("inquiries")
                .select("id, artist_name, contact, beat_ids")
                .eq("id", inquiryId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        ]);
        const titles = new Map(
          (beats ?? []).map((b) => [b.id as string, b.title as string]),
        );
        const paid = (orders ?? []).filter((o) => o.status === "paid");
        const now = new Date();
        const thisMonth = paid.filter((o) => {
          const d = new Date(o.paid_at);
          return (
            d.getFullYear() === now.getFullYear() &&
            d.getMonth() === now.getMonth()
          );
        });
        const sum = (list: typeof paid) =>
          list.reduce((n, o) => n + Number(o.price_usd), 0);

        return (
          <section className="flex flex-col gap-8">
            <h1 className="font-display text-4xl">Sales</h1>
            <dl className="grid gap-4 sm:grid-cols-3">
              {[
                ["Sold, all time", `${paid.length} · ${usd(sum(paid))}`],
                [
                  "Sold this month",
                  `${thisMonth.length} · ${usd(sum(thisMonth))}`,
                ],
                [
                  "Waiting for payment",
                  String(
                    (orders ?? []).filter((o) => o.status === "pending").length,
                  ),
                ],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
                >
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    {k}
                  </dt>
                  <dd className="mt-1 font-display text-2xl">{v}</dd>
                </div>
              ))}
            </dl>

            <NewOrder
              beats={(beats ?? [])
                .filter((b) => b.status !== "sold")
                .map((b) => ({ id: b.id, title: b.title, price: b.price_usd }))}
              inquiry={
                inquiry.data
                  ? {
                      id: inquiry.data.id,
                      name: inquiry.data.artist_name,
                      contact: inquiry.data.contact,
                      beatId: (inquiry.data.beat_ids as string[])[0],
                    }
                  : null
              }
            />

            {!orders || orders.length === 0 ? (
              <p className="text-[var(--muted)]">
                No orders yet. Create one when an artist agrees to buy.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {orders.map((o) => {
                  const files = (o.delivery_files as { label: string }[]) ?? [];
                  const expired =
                    o.delivery_expires_at &&
                    new Date(o.delivery_expires_at) < now;
                  return (
                    <li
                      key={o.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-medium">
                          #{o.number} · {titles.get(o.beat_id) ?? "Beat"} ·{" "}
                          {usd(o.price_usd)}
                        </p>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                            o.status === "paid"
                              ? "border-[var(--accent)] text-[var(--accent)]"
                              : "border-[var(--line)] text-[var(--muted)]"
                          }`}
                        >
                          {o.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm">
                        {o.buyer_name}{" "}
                        <span className="font-mono text-[var(--muted)]">
                          {o.buyer_contact}
                        </span>
                      </p>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                        Created {ar(o.created_at)}
                        {o.paid_at
                          ? ` · paid ${ar(o.paid_at)} via ${METHOD_LABEL[o.payment_method] ?? o.payment_method}`
                          : ""}
                        {o.payment_reference
                          ? ` · ref ${o.payment_reference}`
                          : ""}
                      </p>
                      {o.status === "pending" && (
                        <div className="mt-3 flex flex-wrap items-end gap-4">
                          <MarkPaid id={o.id} />
                          <form action={cancelOrder}>
                            <input type="hidden" name="id" value={o.id} />
                            <button className="text-sm text-[var(--muted)] underline">
                              Cancel order
                            </button>
                          </form>
                        </div>
                      )}
                      {o.status === "paid" && (
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                          <span className="text-[var(--muted)]">
                            Delivery:{" "}
                            {files.length
                              ? files.map((f) => f.label).join(", ")
                              : "no files yet"}
                            {o.delivery_expires_at
                              ? ` · ${expired ? "expired" : "until"} ${ar(o.delivery_expires_at)}`
                              : ""}
                          </span>
                          <CopyLink path={`/d/${o.delivery_token}`} />
                          <a
                            href={`/d/${o.delivery_token}`}
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                          >
                            Open
                          </a>
                          <form action={renewDelivery}>
                            <input type="hidden" name="id" value={o.id} />
                            <button className="underline">
                              Renew links (30 days)
                            </button>
                          </form>
                          <CancelSale id={o.id} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      }}
    </AdminShell>
  );
}

export default function OrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}
