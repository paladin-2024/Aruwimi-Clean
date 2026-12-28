import type { NextConfig } from "next";
// Same folder as `base` in src/content/site.ts
const basePath = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://usine.wscsarl.info").pathname.replace(/\/$/, "");
const config: NextConfig = { basePath, output: "export", trailingSlash: true, images: { unoptimized: true }, poweredByHeader: false, turbopack: { root: __dirname } };
export default config;
