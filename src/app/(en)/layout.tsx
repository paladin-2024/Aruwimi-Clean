import "@/app/globals.css";
import { en } from "@/content/en";
import { metaFor } from "@/lib/meta";
export { viewport } from "@/lib/meta";
export const metadata = metaFor(en);
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/fonts/anybody.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
