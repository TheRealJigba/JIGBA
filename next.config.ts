import type { NextConfig } from "next";
import { SUPABASE_URL } from "./src/lib/supabase/config";
import { OLD_HOST, SITE_URL } from "./src/lib/site";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Covers uploaded from the admin.
    remotePatterns: [
      new URL(`${SUPABASE_URL}/storage/v1/object/public/public-media/**`),
    ],
  },
  async redirects() {
    // Old links (shared beats, delivery pages, sign-in links) keep working on the new address.
    if (new URL(SITE_URL).host === OLD_HOST) return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: OLD_HOST }],
        destination: `${SITE_URL}/:path*`,
        permanent: true,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
