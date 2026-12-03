import type { NextConfig } from "next";

// Em produção (GitHub Pages) o app fica em /<repo>; localmente, na raiz.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Static export: cacheComponents/partialPrefetching não são suportados com output: "export".
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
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
