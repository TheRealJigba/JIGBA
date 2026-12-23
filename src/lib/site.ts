/** Public address of the site, used for absolute links in share previews. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://jigba.vercel.app";

/** Contact details shown in the footer. Anything left undefined is hidden. */
export const CONTACT: { instagram?: string; email?: string } = {
  instagram: "therealjigba",
  email: "jigba.contact@gmail.com",
};

/**
 * Text of the moving strip on the home page. Only say what is true for every beat. The price is
 * added on its own, from the catalog, while all available beats cost the same.
 */
export const TICKER = [
  "Exclusive beats",
  "One artist per beat",
  "WAV master and stems",
];
