"use server";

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
  return { ok: true };
}
