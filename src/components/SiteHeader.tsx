import Link from "next/link";
import { AccountLink } from "./account/AccountLink";
import { Logo } from "./Logo";

const link = "underline-offset-4 hover:underline";

export function SiteHeader() {
  return (
    <header>
      <nav
        className="flex items-center justify-between gap-4 px-5 py-4"
        aria-label="Main"
      >
        <Link href="/" className="text-[var(--accent)]">
          <Logo className="h-9 sm:h-11" />
        </Link>
        <ul className="flex items-center gap-5 whitespace-nowrap text-base font-medium sm:gap-7">
          <li>
            <Link href="/beats" className={link}>
              Beats
            </Link>
          </li>
          <li>
            <Link href="/studio" className={link}>
              Studio
            </Link>
          </li>
          <li>
            <AccountLink />
          </li>
        </ul>
      </nav>
    </header>
  );
}
