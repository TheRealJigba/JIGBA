import Link from "next/link";
import { AccountLink } from "./account/AccountLink";
import { Logo } from "./Logo";

const link = "underline-offset-4 hover:underline";

export function SiteHeader() {
  return (
    <header>
      <nav
        className="flex items-center justify-between gap-4 px-5 py-3"
        aria-label="Main"
      >
        <Link href="/" className="site-logo">
          <Logo className="h-12 w-auto sm:h-14" />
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
