import Link from "next/link";
import { CONTACT } from "@/lib/site";

const link = "underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-20 flex flex-wrap items-end justify-between gap-x-7 gap-y-8 px-5 pb-4 pt-12">
      <p className="font-display text-[clamp(6rem,17vw,17rem)] leading-[0.95] text-[var(--accent)]">
        JIGBA
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-6 text-base">
        {CONTACT.instagram && (
          <a
            href={`https://www.instagram.com/${CONTACT.instagram}/`}
            className={link}
          >
            @{CONTACT.instagram}
          </a>
        )}
        {CONTACT.email && (
          <a href={`mailto:${CONTACT.email}`} className={link}>
            {CONTACT.email}
          </a>
        )}
        <Link href="/legal/privacy" className={link}>
          Privacy
        </Link>
      </nav>
    </footer>
  );
}
