import Link from "next/link";
import { AccountLink } from "./account/AccountLink";

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--line)]">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4" aria-label="Main">
        <Link href="/" className="font-display text-2xl tracking-wide">
          JIGBA
        </Link>
        <ul className="flex items-center gap-6 text-sm">
          <li>
            <Link href="/beats" className="hover:text-[var(--accent)]">
              Beats
            </Link>
          </li>
          <li>
            <Link href="/studio" className="hover:text-[var(--accent)]">
              Studio
            </Link>
          </li>
          <li>
            <Link href="/design" className="hover:text-[var(--accent)]">
              Design preview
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
