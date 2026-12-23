import type { NextConfig } from "next";
import { SUPABASE_URL } from "./src/lib/supabase/config";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Covers uploaded from the admin.
    remotePatterns: [
      new URL(`${SUPABASE_URL}/storage/v1/object/public/public-media/**`),
    ],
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
