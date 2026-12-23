"use client";

import { useState, useSyncExternalStore } from "react";
import { CONTACT, SITE_URL } from "@/lib/site";
import { inAppBrowser, PROFILE_URL, profileAppUrl } from "@/lib/instagram";

const never = () => () => {};

/** Name of the app whose built-in browser is showing the site, or null. Always null on the server. */
function useInAppBrowser() {
  return useSyncExternalStore(never, inAppBrowser, () => null);
}

const REASON = {
  studio:
    "The mic may not work here, and what you write or record stays in this window.",
  signin:
    "The link we email you opens in another browser, so you wouldn't be signed in here.",
};

/** Asks people inside another app's browser to move to their own. Shows nothing anywhere else. */
export function InAppNotice({
  reason,
  path,
  menu = true,
}: {
  reason: keyof typeof REASON;
  /** Page to open in the other browser. */
  path: string;
  /** Whether the app's own "open in browser" menu leads to the right page too. */
  menu?: boolean;
}) {
  const app = useInAppBrowser();
  const [copied, setCopied] = useState(false);
  if (!app) return null;
  const browser = /android/i.test(navigator.userAgent) ? "Chrome" : "Safari";
  const url = `${SITE_URL}${path}`;
  return (
    <aside className="my-6 max-w-xl rounded border border-[var(--text)] p-4">
      <p className="font-semibold">
        Open this page in {browser}. You&apos;re in {app}&apos;s browser.
      </p>
      <p className="mt-1 text-[var(--muted)]">
        {REASON[reason]} Copy the link and paste it in {browser}
        {menu && ", or use the menu at the top of this window"}.
      </p>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard
            ?.writeText(url)
            .then(() => setCopied(true))
            .catch(() => setCopied(false))
        }
        className="mt-3 rounded bg-[var(--text)] px-4 py-2.5 font-semibold text-[var(--bg)]"
      >
        {copied ? "Link copied" : "Copy link"}
      </button>
      <p className="mt-2 select-all break-all text-sm text-[var(--muted)]">
        {url}
      </p>
    </aside>
  );
}

/** The producer's profile. Inside Instagram a web link would end on its sign-in page. */
export function InstagramLink({ className }: { className?: string }) {
  const app = useInAppBrowser();
  return (
    <a href={app ? profileAppUrl() : PROFILE_URL} className={className}>
      @{CONTACT.instagram}
    </a>
  );
}
