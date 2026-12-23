import Link from "next/link";
import { Logo } from "./Logo";
import { CONTACT } from "@/lib/site";

const link = "underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-20 flex flex-wrap items-end justify-between gap-x-7 gap-y-8 px-5 pb-4 pt-12">
      <div className="text-[var(--accent)]">
        <Logo className="h-[clamp(6rem,15vw,15rem)]" />
      </div>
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
