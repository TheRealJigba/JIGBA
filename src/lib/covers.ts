import type { CSSProperties } from "react";
import type { Beat, BeatLine } from "./types";

/** `bg` is a deep tone and `accent` a bright one, both taken from the cover. */
interface CoverColors {
  bg: string;
  accent: string;
}

/** Beats with a cover in public/beat-covers, and the colors their page and player use. */
const COVERS: Record<string, CoverColors> = {
  "hypnotic-luxury": { bg: "#241229", accent: "#f4b35e" },
  "guitar-rhythm": { bg: "#2b1a18", accent: "#f0a35a" },
  coincidences: { bg: "#122d31", accent: "#e7b98a" },
  "sunset-cadillac": { bg: "#3a1522", accent: "#f3c25b" },
  "velvet-lowrider": { bg: "#1b0f30", accent: "#f08aa0" },
  "palm-shade-swing": { bg: "#123634", accent: "#f5dfa6" },
  "boulevard-bounce": { bg: "#2a1838", accent: "#f3cf8a" },
  "golden-coast-strut": { bg: "#12313e", accent: "#f2be5a" },
  "chrome-rims": { bg: "#0d1526", accent: "#ff8a72" },
  "cinematic-grandeur": { bg: "#16252d", accent: "#e6c88c" },
  "dusty-rhodes-loop": { bg: "#2f1d17", accent: "#e5b56c" },
  "dusty-soul": { bg: "#31211a", accent: "#e8c489" },
  "dusty-soul-loop": { bg: "#2f1e20", accent: "#e9b56a" },
  "dusty-soul-fragments": { bg: "#2a1b2a", accent: "#f0bd77" },
  "gritty-blues": { bg: "#0f2136", accent: "#f0bd62" },
  "gritty-soul": { bg: "#1b2623", accent: "#f3c560" },
  "gritty-underground": { bg: "#10231d", accent: "#f0c63f" },
  "how-it-feel": { bg: "#163543", accent: "#f7cf58" },
  "midnight-hymn": { bg: "#121736", accent: "#f5b95a" },
  "faded-letters": { bg: "#262d30", accent: "#e0b45c" },
  "window-light": { bg: "#3a2019", accent: "#f0c27c" },
  "smoke-room-soul": { bg: "#330f16", accent: "#f0b860" },
  "brick-and-organ": { bg: "#3a1a15", accent: "#f3c560" },
  "last-train-home": { bg: "#1f2631", accent: "#f0986a" },
  "cold-cathedral": { bg: "#22313a", accent: "#efc27f" },
  "red-wine": { bg: "#2e0f1a", accent: "#eda04f" },
  "5am-in-vicecity": { bg: "#171c49", accent: "#ff9db2" },
  "gimme-a-moment": { bg: "#1f2d33", accent: "#eeb548" },
  "paper-lanterns": { bg: "#0d2c37", accent: "#f5a05a" },
  "harbor-fog": { bg: "#12292c", accent: "#ff8f78" },
  "domino-spiral": { bg: "#261a2b", accent: "#f0b23e" },
  "garden-radio": { bg: "#14382f", accent: "#f0c451" },
  "night-moth": { bg: "#211a42", accent: "#efb155" },
  "blue-heron": { bg: "#12303a", accent: "#e8a04a" },
  "last-match": { bg: "#13272f", accent: "#ff8a4c" },
  "dial-tone": { bg: "#4a1414", accent: "#f0b048" },
  "koi-pond": { bg: "#0d3236", accent: "#ff8f5a" },
  "rain-parade": { bg: "#132c33", accent: "#ff8468" },
  "desert-postcard": { bg: "#3d1522", accent: "#f0a552" },
  "slow-balloon": { bg: "#1c2247", accent: "#f0b04a" },
  "copper-snake": { bg: "#11302b", accent: "#f0925a" },
  "teacup-storm": { bg: "#25284c", accent: "#f6c33c" },
  "skeleton-key": { bg: "#430f26", accent: "#f0b34a" },
  "velvet-octopus": { bg: "#231540", accent: "#f6a582" },
  "red-bicycle": { bg: "#123934", accent: "#ff8a6b" },
  "tin-robot": { bg: "#15323f", accent: "#ff9a84" },
  "paper-crane": { bg: "#172350", accent: "#ff8f78" },
  "blood-orange": { bg: "#12352f", accent: "#f79a4a" },
};

const DEFAULT_COLORS: Record<BeatLine, CoverColors> = {
  "luxury-west-coast": { bg: "#2a1a18", accent: "#f0b060" },
  "soulful-drumless": { bg: "#1e2622", accent: "#e0c080" },
};

/** The uploaded artwork wins; otherwise the cover that ships with the site, if there is one. */
export function coverUrl(beat: Beat): string | undefined {
  return (
    beat.artworkUrl ??
    (beat.slug in COVERS ? `/beat-covers/${beat.slug}.jpg` : undefined)
  );
}

/** Theme variables that dress a block in the colors of the beat's cover. */
export function coverTheme(beat: Beat): CSSProperties {
  const { bg, accent } = COVERS[beat.slug] ?? DEFAULT_COLORS[beat.line];
  const mix = (percent: number) =>
    `color-mix(in srgb, #fdf1dc ${percent}%, ${bg})`;
  return {
    "--bg": bg,
    "--surface": mix(7),
    "--line": mix(24),
    "--text": "#fdf1dc",
    "--muted": mix(70),
    "--accent": accent,
    "--accent-text": accent,
    "--accent-ink": bg,
    "--wave": mix(36),
    "--danger": "#ffab98",
  } as CSSProperties;
}
