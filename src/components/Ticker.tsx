import Link from "next/link";

/** Times the list is written out per half, so one half is wider than any screen. */
const REPEATS = 4;

export interface TickerItem {
  text: string;
  href?: string;
}

/** Black strip with short facts sliding by. The text itself lives in src/lib/site.ts. */
export function Ticker({ items }: { items: TickerItem[] }) {
  if (items.length === 0) return null;
  const half = Array.from({ length: REPEATS }, () => items).flat();
  return (
    <div className="ticker relative flex h-9 items-center overflow-hidden bg-[var(--text)] text-[var(--bg)] lg:h-11">
      {/* The still version, for screen readers and the keyboard. */}
      <ul className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-0 focus-within:z-10 focus-within:flex focus-within:items-center focus-within:gap-6 focus-within:bg-[var(--text)] focus-within:px-5 focus-within:uppercase">
        {items.map(({ text, href }) => (
          <li key={text}>
            {href ? (
              <Link href={href} className="underline">
                {text}
              </Link>
            ) : (
              text
            )}
          </li>
        ))}
      </ul>
      {/* Two identical halves: moving by exactly one of them loops without a jump. */}
      <div
        aria-hidden
        className="ticker-track flex h-full shrink-0 whitespace-nowrap text-base font-medium uppercase lg:text-xl"
      >
        {[...half, ...half].map(({ text, href }, i) => (
          <span key={i} className="flex items-center">
            {href ? (
              <Link
                href={href}
                tabIndex={-1}
                className="flex h-full items-center underline-offset-4 hover:underline"
              >
                {text}
              </Link>
            ) : (
              text
            )}
            <span className="px-3 lg:px-4">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
