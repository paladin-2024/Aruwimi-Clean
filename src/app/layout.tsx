import "@/app/globals.css";
import { fr } from "@/content/fr";
import { metaFor } from "@/lib/meta";
export { viewport } from "@/lib/meta";
export const metadata = metaFor(fr);
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><head><link rel="preload" href="/fonts/anybody.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
