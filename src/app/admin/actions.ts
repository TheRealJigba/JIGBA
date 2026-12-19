"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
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

export async function sendMagicLink(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter a valid email." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/admin` },
  });
  if (error) return { ok: false, message: "Could not send the link. Try again in a few minutes." };
  return { ok: true, message: "Check your email for the sign-in link." };
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

const LINES = ["luxury-west-coast", "soulful-drumless"];
const STATUSES = ["draft", "available", "sold", "unlisted"];
const PRICE = ["inquire", "from", "fixed"];

export async function updateBeat(_prev: ActionState, form: FormData): Promise<ActionState> {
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
  if (!LINES.includes(line) || !STATUSES.includes(status) || !PRICE.includes(priceDisplay)) {
    return { ok: false, message: "Invalid value." };
  }
  const bpm = num("bpm");
  if (bpm !== null && (!Number.isInteger(bpm) || bpm < 40 || bpm > 220)) return { ok: false, message: "BPM must be 40–220." };
  const price = num("price_usd");
  if (price !== null && (Number.isNaN(price) || price < 0)) return { ok: false, message: "Invalid price." };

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

export async function createCollection(_prev: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  const note = String(form.get("internal_note") ?? "").trim();
  const beatIds = form.getAll("beat_id").map(String);
  if (!title) return { ok: false, message: "Add a title." };
  if (beatIds.length === 0) return { ok: false, message: "Pick at least one beat." };
  const { data, error } = await supabase
    .from("collections")
    .insert({ title, internal_note: note || null, visibility: "private_link" })
    .select("id, share_token")
    .single();
  if (error || !data) return { ok: false, message: error?.message ?? "Could not create." };
  const { error: itemsError } = await supabase
    .from("collection_beats")
    .insert(beatIds.map((beat_id, position) => ({ collection_id: data.id, beat_id, position })));
  if (itemsError) return { ok: false, message: itemsError.message };
  return { ok: true, message: `/s/${data.share_token}` };
}

export async function deleteCollection(form: FormData) {
  const supabase = await requireAdmin();
  await supabase.from("collections").delete().eq("id", String(form.get("id")));
  redirect("/admin/collections");
}

export async function updateInquiryStatus(form: FormData) {
  const supabase = await requireAdmin();
  const status = String(form.get("status"));
  if (!["new", "replied", "quoted", "won", "lost"].includes(status)) return;
  await supabase.from("inquiries").update({ status }).eq("id", String(form.get("id")));
  redirect("/admin");
}
