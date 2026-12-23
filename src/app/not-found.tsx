import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-5 pt-14">
      <h1 className="font-display text-[17vw] sm:text-[9vw]">
        Nothing here.
      </h1>
      <p className="mt-4 text-lg">
        This page doesn&apos;t exist, or the link has changed.
      </p>
      <Link
        href="/beats"
        className="mt-7 inline-block rounded bg-[var(--accent)] px-7 py-4 text-lg font-semibold text-[var(--accent-ink)] hover:opacity-90"
      >
        Browse beats
      </Link>
    </div>
  );
}
