"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { BEATS_TAG } from "@/lib/catalog";
import { getAdmin, serverClient } from "@/lib/supabase/server";

export interface ActionState {
  ok: boolean;
  message?: string;
}

async function requireAdmin() {
  const ctx = await getAdmin();
  if (!ctx.isAdmin) throw new Error("Not authorized");
  return ctx.supabase;
}

export async function sendMagicLink(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, message: "Enter a valid email." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const nextRaw = String(form.get("next") ?? "/admin");
  const next = /^\/(admin|account|studio)(\/[\w\-/]*)?$/.test(nextRaw)
    ? nextRaw
    : "/admin";
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    const limited =
      error.code === "over_email_send_rate_limit" || error.status === 429;
    return {
      ok: false,
      message: limited
        ? "Too many sign-in emails were sent in the last hour. Try again later, or use the last link you received."
        : "Could not send the link. Try again in a few minutes.",
    };
  }
  return {
    ok: true,
    message:
      "Check your email for the sign-in link. Open it on this same device.",
  };
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

const LINES = ["luxury-west-coast", "soulful-drumless"];
const STATUSES = ["draft", "available", "sold", "unlisted"];
const PRICE = ["inquire", "from", "fixed"];

export async function updateBeat(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const supabase = await requireAdmin();
  const id = String(form.get("id"));
  const num = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v === "" ? null : Number(v);
  };
  const str = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v === "" ? null : v;
  };
  const line = String(form.get("line"));
  const status = String(form.get("status"));
  const priceDisplay = String(form.get("price_display"));
  if (
    !LINES.includes(line) ||
    !STATUSES.includes(status) ||
    !PRICE.includes(priceDisplay)
  ) {
    return { ok: false, message: "Invalid value." };
  }
  const bpm = num("bpm");
  if (bpm !== null && (!Number.isInteger(bpm) || bpm < 40 || bpm > 220))
    return { ok: false, message: "BPM must be 40–220." };
  const price = num("price_usd");
  if (price !== null && (Number.isNaN(price) || price < 0))
    return { ok: false, message: "Invalid price." };

  const { error } = await supabase
    .from("beats")
    .update({
      title: String(form.get("title") ?? "").trim(),
      line,
      status,
      bpm,
      musical_key: str("musical_key"),
      metadata_estimated: form.get("metadata_estimated") === "on",
      description: str("description"),
      tags: String(form.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12),
      price_display: priceDisplay,
      price_usd: price,
      rights_notes: str("rights_notes"),
    })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(BEATS_TAG);
  return { ok: true, message: "Saved." };
}

export async function createCollection(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const supabase = await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  const note = String(form.get("internal_note") ?? "").trim();
  const beatIds = form.getAll("beat_id").map(String);
  if (!title) return { ok: false, message: "Add a title." };
  if (beatIds.length === 0)
    return { ok: false, message: "Pick at least one beat." };
  const { data, error } = await supabase
    .from("collections")
    .insert({ title, internal_note: note || null, visibility: "private_link" })
    .select("id, share_token")
    .single();
  if (error || !data)
    return { ok: false, message: error?.message ?? "Could not create." };
  const { error: itemsError } = await supabase.from("collection_beats").insert(
    beatIds.map((beat_id, position) => ({
      collection_id: data.id,
      beat_id,
      position,
    })),
  );
  if (itemsError) return { ok: false, message: itemsError.message };
  return { ok: true, message: `/s/${data.share_token}` };
}

export async function deleteCollection(form: FormData) {
  const supabase = await requireAdmin();
  await supabase
    .from("collections")
    .delete()
    .eq("id", String(form.get("id")));
  redirect("/admin/collections");
}

export async function updateInquiryStatus(form: FormData) {
  const supabase = await requireAdmin();
  const status = String(form.get("status"));
  if (!["new", "replied", "quoted", "won", "lost"].includes(status)) return;
  await supabase
    .from("inquiries")
    .update({ status })
    .eq("id", String(form.get("id")));
  redirect("/admin");
}

// ---------- Uploads ----------
// Files go straight from the admin's browser to Supabase Storage (storage RLS: admins only).
// These actions create the row first as a draft, then register the uploaded files and
// only then apply the requested status, so a half-finished upload is never public.

const KINDS = [
  "preview",
  "peaks",
  "artwork",
  "master_wav",
  "stems_zip",
  "midi",
  "other",
] as const;
type AssetKind = (typeof KINDS)[number];
const PUBLIC_KINDS: AssetKind[] = ["preview", "peaks", "artwork"];

export interface NewBeatInput {
  title: string;
  slug: string;
  line: string;
  bpm: number | null;
  musicalKey: string | null;
  metadataEstimated: boolean;
  tags: string[];
}

export async function createBeatDraft(
  input: NewBeatInput,
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const supabase = await requireAdmin();
  const title = input.title.trim();
  if (!title || title.length > 120)
    return { ok: false, message: "Add a title (max 120 characters)." };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(input.slug))
    return { ok: false, message: "Invalid URL name." };
  if (!LINES.includes(input.line))
    return { ok: false, message: "Pick a line." };
  if (
    input.bpm !== null &&
    (!Number.isInteger(input.bpm) || input.bpm < 40 || input.bpm > 220)
  ) {
    return { ok: false, message: "BPM must be 40–220." };
  }
  const { data: last } = await supabase
    .from("beats")
    .select("position")
    .order("position", { ascending: false })
    .limit(1);
  const { data, error } = await supabase
    .from("beats")
    .insert({
      title,
      slug: input.slug,
      line: input.line,
      bpm: input.bpm,
      musical_key: input.musicalKey?.trim().slice(0, 20) || null,
      metadata_estimated: input.metadataEstimated,
      tags: input.tags
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12),
      status: "draft",
      price_display: "fixed",
      price_usd: 125, // JIGBA's exclusive price (Dec 2026); editable per beat
      position: (last?.[0]?.position ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error || !data) {
    const taken = error?.code === "23505";
    return {
      ok: false,
      message: taken
        ? "A beat with that URL name already exists."
        : (error?.message ?? "Could not create."),
    };
  }
  return { ok: true, id: data.id };
}

export interface UploadedAsset {
  kind: string;
  bucket: string;
  path: string;
  sizeBytes: number;
}

export async function registerAssets(
  beatId: string,
  assets: UploadedAsset[],
  opts: { durationSec?: number; status?: string } = {},
): Promise<ActionState> {
  const supabase = await requireAdmin();
  for (const a of assets) {
    if (!KINDS.includes(a.kind as AssetKind))
      return { ok: false, message: "Invalid file kind." };
    const isPublic = PUBLIC_KINDS.includes(a.kind as AssetKind);
    if (a.bucket !== (isPublic ? "public-media" : "private-masters"))
      return { ok: false, message: "Wrong bucket." };
    if (!a.path.startsWith(`${beatId}/`))
      return { ok: false, message: "Invalid path." };
  }
  if (assets.length) {
    // One file per kind per beat: replace the earlier file and row for that kind.
    const { data: old } = await supabase
      .from("beat_assets")
      .select("id, bucket, path")
      .eq("beat_id", beatId)
      .in(
        "kind",
        assets.map((a) => a.kind),
      );
    for (const o of old ?? [])
      await supabase.storage.from(o.bucket).remove([o.path]);
    if (old?.length)
      await supabase
        .from("beat_assets")
        .delete()
        .in(
          "id",
          old.map((o) => o.id),
        );
    const { error } = await supabase.from("beat_assets").insert(
      assets.map((a) => ({
        beat_id: beatId,
        kind: a.kind,
        bucket: a.bucket,
        path: a.path,
        size_bytes: a.sizeBytes,
      })),
    );
    if (error) return { ok: false, message: error.message };
  }
  const patch: Record<string, unknown> = {};
  if (opts.durationSec)
    patch.duration_sec = Math.round(opts.durationSec * 10) / 10;
  if (opts.status && STATUSES.includes(opts.status)) patch.status = opts.status;
  if (Object.keys(patch).length) {
    const { error } = await supabase
      .from("beats")
      .update(patch)
      .eq("id", beatId);
    if (error) return { ok: false, message: error.message };
  }
  if (assets.some((a) => a.bucket === "private-masters")) {
    // A file added after the sale (e.g. stems) shows up on the buyer's delivery page.
    const { data: paid } = await supabase
      .from("orders")
      .select("id")
      .eq("beat_id", beatId)
      .eq("status", "paid");
    if (paid?.length) {
      const files = await deliveryFiles(supabase, beatId);
      await supabase
        .from("orders")
        .update({
          delivery_files: files,
          delivery_expires_at: new Date(
            Date.now() + DELIVERY_DAYS * 86400_000,
          ).toISOString(),
        })
        .in(
          "id",
          paid.map((o) => o.id),
        );
    }
  }
  updateTag(BEATS_TAG);
  return { ok: true, message: "Saved." };
}

/** Short-lived download link for a private file. Never shown to the public. */
export async function privateFileLink(
  assetId: string,
): Promise<{ ok: boolean; url?: string; message?: string }> {
  const supabase = await requireAdmin();
  const { data: asset } = await supabase
    .from("beat_assets")
    .select("bucket, path")
    .eq("id", assetId)
    .single();
  if (!asset || asset.bucket !== "private-masters")
    return { ok: false, message: "Not found." };
  const { data, error } = await supabase.storage
    .from("private-masters")
    .createSignedUrl(asset.path, 300, { download: true });
  if (error || !data)
    return { ok: false, message: error?.message ?? "Could not create link." };
  return { ok: true, url: data.signedUrl };
}

export async function deleteAsset(assetId: string): Promise<ActionState> {
  const supabase = await requireAdmin();
  const { data: asset } = await supabase
    .from("beat_assets")
    .select("bucket, path")
    .eq("id", assetId)
    .single();
  if (!asset) return { ok: false, message: "Not found." };
  await supabase.storage.from(asset.bucket).remove([asset.path]);
  const { error } = await supabase
    .from("beat_assets")
    .delete()
    .eq("id", assetId);
  if (error) return { ok: false, message: error.message };
  updateTag(BEATS_TAG);
  return { ok: true, message: "Removed." };
}

// ---------- Orders (manual payment) ----------
const METHODS = ["western_union", "zelle", "paypal", "other"];
const DELIVERY_DAYS = 30;
const FILE_LABEL: Record<string, string> = {
  master_wav: "Master WAV",
  stems_zip: "Stems",
  midi: "MIDI",
  other: "File",
};

export async function createOrder(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const supabase = await requireAdmin();
  const beatId = String(form.get("beat_id") ?? "");
  const buyerName = String(form.get("buyer_name") ?? "").trim();
  const contact = String(form.get("buyer_contact") ?? "").trim();
  const price = Number(String(form.get("price_usd") ?? "").trim());
  const inquiryId = String(form.get("inquiry_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(beatId))
    return { ok: false, message: "Pick a beat." };
  if (!buyerName) return { ok: false, message: "Add the artist's name." };
  if (contact.length < 3)
    return { ok: false, message: "Add a contact (email or Instagram)." };
  if (!Number.isFinite(price) || price < 0)
    return { ok: false, message: "Invalid price." };
  const { data: beat } = await supabase
    .from("beats")
    .select("status")
    .eq("id", beatId)
    .single();
  if (!beat || beat.status === "sold")
    return { ok: false, message: "That beat is already sold." };
  const { error } = await supabase.from("orders").insert({
    beat_id: beatId,
    buyer_name: buyerName,
    buyer_contact: contact,
    price_usd: price,
    inquiry_id: /^[0-9a-f-]{36}$/i.test(inquiryId) ? inquiryId : null,
  });
  if (error) return { ok: false, message: error.message };
  if (/^[0-9a-f-]{36}$/i.test(inquiryId))
    await supabase
      .from("inquiries")
      .update({ status: "quoted" })
      .eq("id", inquiryId);
  redirect("/admin/orders");
}

type Supa = Awaited<ReturnType<typeof requireAdmin>>;

/** Signed download links for the beat's private files, valid DELIVERY_DAYS days. */
async function deliveryFiles(supabase: Supa, beatId: string) {
  const [{ data: beat }, { data: assets }] = await Promise.all([
    supabase.from("beats").select("title").eq("id", beatId).single(),
    supabase
      .from("beat_assets")
      .select("kind, path, size_bytes")
      .eq("beat_id", beatId)
      .eq("bucket", "private-masters"),
  ]);
  const files = [];
  for (const a of assets ?? []) {
    const ext = a.path.split(".").pop() ?? "bin";
    const label = FILE_LABEL[a.kind] ?? "File";
    const { data } = await supabase.storage
      .from("private-masters")
      .createSignedUrl(a.path, DELIVERY_DAYS * 86400, {
        download: `${beat?.title ?? "JIGBA"} - ${label}.${ext}`,
      });
    if (data?.signedUrl)
      files.push({
        kind: a.kind,
        label,
        url: data.signedUrl,
        size: a.size_bytes,
      });
  }
  return files;
}

export async function markOrderPaid(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const supabase = await requireAdmin();
  const id = String(form.get("id"));
  const method = String(form.get("payment_method"));
  const reference = String(form.get("payment_reference") ?? "")
    .trim()
    .slice(0, 200);
  if (!METHODS.includes(method))
    return { ok: false, message: "Pick how they paid." };
  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();
  if (!order || order.status !== "pending")
    return { ok: false, message: "Only pending orders can be marked paid." };
  const files = await deliveryFiles(supabase, order.beat_id);
  const { error } = await supabase
    .from("orders")
    .update({
      status: "paid",
      payment_method: method,
      payment_reference: reference || null,
      paid_at: new Date().toISOString(),
      delivery_files: files,
      delivery_expires_at: new Date(
        Date.now() + DELIVERY_DAYS * 86400_000,
      ).toISOString(),
    })
    .eq("id", id);
  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? "This beat already has a paid order."
          : error.message,
    };
  }
  await supabase
    .from("beats")
    .update({ status: "sold" })
    .eq("id", order.beat_id);
  if (order.inquiry_id)
    await supabase
      .from("inquiries")
      .update({ status: "won" })
      .eq("id", order.inquiry_id);
  updateTag(BEATS_TAG);
  refresh();
  return {
    ok: true,
    message: files.length
      ? `Paid. ${files.length} file(s) ready for the artist.`
      : "Paid, but this beat has no private files yet. Upload them under Beats → Files, then renew the links.",
  };
}

export async function renewDelivery(form: FormData) {
  const supabase = await requireAdmin();
  const id = String(form.get("id"));
  const { data: order } = await supabase
    .from("orders")
    .select("beat_id, status")
    .eq("id", id)
    .single();
  if (!order || order.status !== "paid") return;
  const files = await deliveryFiles(supabase, order.beat_id);
  await supabase
    .from("orders")
    .update({
      delivery_files: files,
      delivery_expires_at: new Date(
        Date.now() + DELIVERY_DAYS * 86400_000,
      ).toISOString(),
    })
    .eq("id", id);
  redirect("/admin/orders");
}

export async function cancelOrder(form: FormData) {
  const supabase = await requireAdmin();
  const id = String(form.get("id"));
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, beat_id, inquiry_id")
    .eq("id", id)
    .single();
  if (!order || order.status === "cancelled") redirect("/admin/orders");
  if (order.status === "paid") {
    // Download links already handed out can't be revoked, so move the private files:
    // links signed for the old paths stop working.
    const { data: assets } = await supabase
      .from("beat_assets")
      .select("id, path")
      .eq("beat_id", order.beat_id)
      .eq("bucket", "private-masters");
    for (const a of assets ?? []) {
      const name = a.path.split("/").pop()!.replace(/^[^-]+-/, "");
      const to = `${order.beat_id}/${crypto.randomUUID().slice(0, 13)}-${name}`;
      const { error } = await supabase.storage
        .from("private-masters")
        .move(a.path, to);
      if (!error)
        await supabase.from("beat_assets").update({ path: to }).eq("id", a.id);
    }
    await supabase
      .from("beats")
      .update({ status: "available", sold_at: null })
      .eq("id", order.beat_id)
      .eq("status", "sold");
    if (order.inquiry_id)
      await supabase
        .from("inquiries")
        .update({ status: "quoted" })
        .eq("id", order.inquiry_id);
  }
  await supabase
    .from("orders")
    .update({
      status: "cancelled",
      delivery_files: [],
      delivery_expires_at: new Date().toISOString(),
    })
    .eq("id", id);
  updateTag(BEATS_TAG);
  refresh();
  redirect("/admin/orders");
}
