import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

/* Plain-language description of what the site actually does with data today. */
export default function PrivacyPage() {
  const h = "font-display mt-10 text-2xl";
  const p = "mt-3 text-[var(--muted)] leading-relaxed";
  return (
    <article className="max-w-2xl px-5 py-12">
      <p className="label text-[var(--accent-text)]">
        Privacy
      </p>
      <h1 className="font-display mt-2 text-5xl">Your data, plainly</h1>
      <p className={p}>
        Last updated December 21, 2026. This notice describes what this site
        does today.
      </p>

      <h2 className={h}>Without an account</h2>
      <p className={p}>
        You can listen, use the Studio and save beats without signing up. Studio
        projects, lyrics, takes, saved beats, the beats you pick for a bundle and
        your sync setting are stored
        only in your browser on your device. They are not sent to us. Clearing
        your browser&apos;s site data deletes them.
      </p>

      <h2 className={h}>When you send an inquiry</h2>
      <p className={p}>
        We store the artist name, contact and message you write, and which beats
        you asked about, so JIGBA can answer you. JIGBA gets an email notice
        with the same details. Only JIGBA can see inquiries; they are never
        shown on the site. The special bundle page works the same way if you
        leave your Instagram there; if you don&apos;t, nothing is sent to us.
        The chat itself happens on Instagram, under its own rules.
      </p>

      <h2 className={h}>With an account (optional)</h2>
      <p className={p}>
        We store your email address to sign you in with a one-time link, plus
        the beats you save and the Studio projects you sync: titles, lyrics and
        voice takes (as WAV files). Your projects and takes are private to your
        account; JIGBA does not access them. Takes are limited to 200 MB per
        account.
      </p>
      <p className={p}>
        You can delete your account at any time from your{" "}
        <Link href="/account" className="underline">
          account page
        </Link>
        . That removes your email, saved beats, and every project and take
        stored in the account. Inquiries you sent are kept so the conversation
        can continue; ask JIGBA to remove them if you want.
      </p>

      <h2 className={h}>Cookies and tracking</h2>
      <p className={p}>
        The site uses a cookie only to keep you signed in. There are no ads, no
        analytics and no tracking cookies.
      </p>

      <h2 className={h}>Who processes the data</h2>
      <p className={p}>
        Vercel hosts the site. Supabase stores the database, sign-in and files
        (servers in the United States). Resend delivers the email notices. Each
        acts on JIGBA&apos;s behalf.
      </p>

      <h2 className={h}>Questions</h2>
      <p className={p}>
        Ask JIGBA through the inquiry form on any beat, and say it&apos;s about
        privacy.
      </p>
    </article>
  );
}
