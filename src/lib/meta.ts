import type { Metadata, Viewport } from "next";
import { base, site } from "@/content/site";
import type { Content } from "@/content/types";
export const metaFor = (c: Content): Metadata => ({
  // metadataBase already carries the folder, the icon does not go through it
  metadataBase: new URL(site.url), title: c.meta.title, description: c.meta.description, icons: { icon: `${base}/media/logo.webp` },
  alternates: { canonical: "/" },
  openGraph: { title: c.meta.title, description: c.meta.description, type: "website", locale: "fr_CD", siteName: "ARUWIMI-CLEAN", images: [{ url: `/media/hero-fr-wide.webp`, width: 1600, height: 900 }] }, twitter: { card: "summary_large_image" },
});
export const viewport: Viewport = { themeColor: "#ffffff" };
