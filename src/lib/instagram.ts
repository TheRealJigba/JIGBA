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

/** The browser that Instagram, Threads or Facebook open links in, inside their own app. */
const IN_APP = /Instagram|Barcelona|FBAN|FBAV/;

/** Where to send someone to write to the producer, for the device in hand. Browser only. */
export function chatLink(): ChatLink {
  // Instagram's website doesn't support chat links, so computers get the profile.
  if (!window.matchMedia("(pointer: coarse)").matches)
    return { href: PROFILE_URL };
  const appProfile = `instagram://user?username=${CONTACT.instagram}`;
  // Android can be told which app to open, and where to go without it.
  if (/android/i.test(navigator.userAgent)) {
    const intent = (path: string) =>
      `intent://${path}#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=${encodeURIComponent(PROFILE_URL)};end`;
    return {
      href: intent(`ig.me/m/${CONTACT.instagram}`),
      appProfile: intent(`www.instagram.com/${CONTACT.instagram}/`),
    };
  }
  // Inside those apps an iPhone keeps web links in the same window, on Instagram's sign-in page.
  // Only an app address leaves it, and there is none for a chat. If it fails, the page stays put.
  if (IN_APP.test(navigator.userAgent))
    return { href: appProfile, appProfile, profileOnly: true };
  return { href: `https://ig.me/m/${CONTACT.instagram}`, appProfile };
}
