import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: the site builds to ./out and can be hosted on any static server / CDN.
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  // Allow deploying under a sub-path (e.g. https://example.com/v2) via NEXT_PUBLIC_BASE_PATH.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
};

export default nextConfig;
