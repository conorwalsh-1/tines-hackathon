import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds plain files for the Tines 3B Web step (scripts/build-web.sh); otherwise a normal Next app.
const exportMode = process.env.STATIC_EXPORT === "1";
const nextConfig: NextConfig = exportMode
  ? { output: "export", trailingSlash: true, basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined, images: { unoptimized: true } }
  : {};

export default nextConfig;
