"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { getBeats } from "@/lib/catalog";
import { notifyConfigured, notifyInquiry } from "@/lib/notify";
import { publicClient } from "@/lib/supabase/public";

export interface InquiryState {
  ok: boolean;
  error?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitInquiry(_prev: InquiryState, form: FormData): Promise<InquiryState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(form.get("website") ?? "")) return { ok: true };

  const artistName = String(form.get("artist_name") ?? "").trim();
  const contact = String(form.get("contact") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const beatIds = form.getAll("beat_id").map(String).filter((id) => UUID.test(id)).slice(0, 20);
  const collectionId = String(form.get("collection_id") ?? "");

  if (!artistName || artistName.length > 120) return { ok: false, error: "Add your artist name." };
  if (contact.length < 3 || contact.length > 200) return { ok: false, error: "Add an email or Instagram handle." };
  if (message.length > 4000) return { ok: false, error: "Message is too long." };
  if (beatIds.length === 0) return { ok: false, error: "Pick at least one beat." };

  const { error } = await publicClient()
    .from("inquiries")
    .insert({
      artist_name: artistName,
      contact,
      message: message || null,
      beat_ids: beatIds,
      collection_id: UUID.test(collectionId) ? collectionId : null,
    });
  if (error) return { ok: false, error: "Could not send right now. Try again in a minute." };

  if (notifyConfigured()) {
    const h = await headers();
    const siteUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
    after(async () => {
      // Unlisted beats only appear in private selections, so fall back to "a beat" for those titles.
      const titles = new Map((await getBeats()).map((b) => [b.id, b.title]));
      await notifyInquiry({
        artistName,
        contact,
        message,
        beatTitles: beatIds.map((id) => titles.get(id) ?? "a beat from a selection"),
        fromSelection: UUID.test(collectionId),
        siteUrl,
      });
    });
  }
  return { ok: true };
}
