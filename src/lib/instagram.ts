import { CONTACT } from "./site";

export const PROFILE_URL = `https://www.instagram.com/${CONTACT.instagram}/`;

export interface ChatLink {
  /** Put this in the href of a real link: phones only open the app on a direct tap, not from code. */
  href: string;
  /** Opens the profile in the app, for when the chat link ends up on the website. Phones only. */
  appProfile?: string;
  /** The link leads to the profile, not to the chat, and may do nothing. */
  profileOnly?: boolean;
}

/** The browsers that these apps open links in, inside the app itself. */
const IN_APP: [RegExp, string][] = [
  [/Instagram/, "Instagram"],
  [/Barcelona/, "Threads"],
  [/FBAN|FBAV/, "Facebook"],
];

/** Name of the app whose built-in browser this is, or null. Browser only. */
export function inAppBrowser(): string | null {
  return (
    IN_APP.find(([mark]) => mark.test(navigator.userAgent))?.[1] ?? null
  );
}

const isAndroid = () => /android/i.test(navigator.userAgent);

/** Android can be told which app to open, and where to go without it. */
const intent = (path: string) =>
  `intent://${path}#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=${encodeURIComponent(PROFILE_URL)};end`;

/** Opens the profile in the Instagram app. Phones only. */
export function profileAppUrl() {
  return isAndroid()
    ? intent(`www.instagram.com/${CONTACT.instagram}/`)
    : `instagram://user?username=${CONTACT.instagram}`;
}

/** Where to send someone to write to the producer, for the device in hand. Browser only. */
export function chatLink(): ChatLink {
  // Instagram's website doesn't support chat links, so computers get the profile.
  if (!window.matchMedia("(pointer: coarse)").matches)
    return { href: PROFILE_URL };
  const appProfile = profileAppUrl();
  if (isAndroid())
    return { href: intent(`ig.me/m/${CONTACT.instagram}`), appProfile };
  // Inside those apps an iPhone keeps web links in the same window, on Instagram's sign-in page.
  // Only an app address leaves it, and there is none for a chat. If it fails, the page stays put.
  if (inAppBrowser())
    return { href: appProfile, appProfile, profileOnly: true };
  return { href: `https://ig.me/m/${CONTACT.instagram}`, appProfile };
}
