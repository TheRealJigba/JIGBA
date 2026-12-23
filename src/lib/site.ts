/** Public address of the site, used for absolute links in share previews. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://jigba.vercel.app";

/** Contact details shown in the footer. Anything left undefined is hidden. */
export const CONTACT: { instagram?: string; email?: string } = {
  instagram: "therealjigba",
  email: "jigba.contact@gmail.com",
};
