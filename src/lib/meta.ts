import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";
import type { Content } from "@/content/types";
export const metaFor = (c: Content): Metadata => ({
  metadataBase: new URL(site.url), title: c.meta.title, description: c.meta.description, icons: { icon: "/media/logo.webp" },
  alternates: { canonical: c.lang === "fr" ? "/" : "/en/", languages: { fr: "/", en: "/en/", "x-default": "/" } },
  openGraph: { title: c.meta.title, description: c.meta.description, type: "website", locale: c.lang === "fr" ? "fr_CD" : "en", siteName: "ARUWIMI-CLEAN", images: [{ url: `/media/hero-${c.lang}-wide.webp`, width: 1600, height: 900 }] }, twitter: { card: "summary_large_image" },
});
export const viewport: Viewport = { themeColor: "#ffffff" };
