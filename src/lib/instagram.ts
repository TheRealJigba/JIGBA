import { CONTACT } from "./site";

export const PROFILE_URL = `https://www.instagram.com/${CONTACT.instagram}/`;

export interface ChatLink {
  /** Put this in the href of a real link: phones only open the app on a direct tap, not from code. */
  href: string;
  /** Opens the profile in the app, for when the chat link ends up on the website. Phones only. */
  appProfile?: string;
}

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
  return { href: `https://ig.me/m/${CONTACT.instagram}`, appProfile };
}
