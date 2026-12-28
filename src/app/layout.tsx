import { base } from "@/content/site";
import "@/app/globals.css";
import { fr } from "@/content/fr";
import { metaFor } from "@/lib/meta";
export { viewport } from "@/lib/meta";
export const metadata = metaFor(fr);
// Here and not in globals.css, because a stylesheet cannot know the site's folder.
const fonts = `@font-face { font-family: Anybody; src: url(${base}/fonts/anybody.woff2) format("woff2"); font-weight: 100 900; font-stretch: 50% 150%; font-display: swap; }
@font-face { font-family: Hanken; src: url(${base}/fonts/hanken.woff2) format("woff2"); font-weight: 100 900; font-display: swap; }`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><head><link rel="preload" href={`${base}/fonts/anybody.woff2`} as="font" type="font/woff2" crossOrigin="" /><style dangerouslySetInnerHTML={{ __html: fonts }} /></head><body>{children}</body></html>;
}
