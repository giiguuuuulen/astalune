import type { NextConfig } from "next";

// GitHub Pages build: a static export of the site with the in-browser demo
// (see lib/staticDemo.ts and .github/workflows/pages.yml).
const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

const nextConfig: NextConfig = {
  // PPR (Cache Components) is not available in static export mode.
  cacheComponents: !staticDemo,
  // PGlite ships WASM + data files that must be loaded from node_modules, not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: !staticDemo,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(staticDemo && {
    output: "export",
    // Project pages are served from /<repo>; the workflow passes it in.
    basePath: process.env.PAGES_BASE_PATH || undefined,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
};

export default nextConfig;
