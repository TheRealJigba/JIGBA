import "server-only";

/**
 * Email JIGBA when an inquiry arrives. Uses Resend if RESEND_API_KEY and
 * INQUIRY_NOTIFY_TO are set in the deployment's environment; otherwise it does
 * nothing (the inquiry is always saved in the database and shown in /admin).
 */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function notifyConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.INQUIRY_NOTIFY_TO);
}

export async function notifyInquiry(i: {
  artistName: string;
  contact: string;
  message: string;
  beatTitles: string[];
  fromSelection: boolean;
  siteUrl: string;
}) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_NOTIFY_TO;
  if (!key || !to) return;
  const from =
    process.env.INQUIRY_NOTIFY_FROM || "JIGBA site <onboarding@resend.dev>";
  const beats = i.beatTitles.join(", ") || "(unknown beat)";
  const html = `
    <p><strong>${esc(i.artistName)}</strong> wants to lock in: <strong>${esc(beats)}</strong>${i.fromSelection ? " (from a private selection)" : ""}.</p>
    <p>Contact: ${esc(i.contact)}</p>
    ${i.message ? `<p>Message:<br>${esc(i.message).replace(/\n/g, "<br>")}</p>` : ""}
    <p><a href="${esc(i.siteUrl)}/admin">Open inquiries</a></p>`;
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: to.split(",").map((s) => s.trim()),
        subject: `New inquiry: ${i.artistName} · ${beats}`.slice(0, 180),
        html,
      }),
    });
  } catch (e) {
    console.error("Inquiry email failed", e);
    return;
  }
  if (!res.ok)
    console.error(
      "Inquiry email failed",
      res.status,
      await res.text().catch(() => ""),
    );
}
