/** Times the list is written out per half, so one half is wider than any screen. */
const REPEATS = 4;

/** Black strip with short facts sliding by. The text itself lives in src/lib/site.ts. */
export function Ticker({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  const half = Array.from({ length: REPEATS }, () => items).flat();
  return (
    <div className="ticker flex h-9 items-center overflow-hidden bg-[var(--text)] text-[var(--bg)] lg:h-11">
      <p className="sr-only">{items.join(". ")}</p>
      {/* Two identical halves: moving by exactly one of them loops without a jump. */}
      <div
        aria-hidden
        className="ticker-track flex shrink-0 whitespace-nowrap text-base font-medium uppercase lg:text-xl"
      >
        {[...half, ...half].map((item, i) => (
          <span key={i}>
            {item}
            <span className="px-3 lg:px-4">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
