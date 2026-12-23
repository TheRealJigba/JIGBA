"use client";

import { useAccount } from "./AccountProvider";

export function FavoriteButton({
  beatId,
  title,
  size = 18,
}: {
  beatId?: string;
  title: string;
  size?: number;
}) {
  const { favorites, toggleFavorite } = useAccount();
  if (!beatId) return null;
  const on = favorites.has(beatId);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(beatId)}
      aria-pressed={on}
      aria-label={
        on ? `Remove ${title} from favorites` : `Save ${title} to favorites`
      }
      title={on ? "Saved" : "Save"}
      className={`shrink-0 rounded-full p-1.5 transition-colors ${on ? "text-[var(--accent-text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
      >
        <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
      </svg>
    </button>
  );
}
