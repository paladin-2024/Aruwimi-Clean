import { site } from "../content/site.ts";
import type { Mode } from "../content/types.ts";
/** Same rule the ERP enforces when an order is recorded. */
export function modeFor(packs: number): Mode { return packs >= site.labelFrom ? "label" : packs >= site.deliveryFrom ? "delivery" : "pickup"; }
/** Slider position 0..1000 <-> packs: fine steps for small orders, coarse for large ones. */
export function packsAt(pos: number): number {
  const p = Math.max(0, Math.min(1000, pos)) / 1000;
  const v = p < 0.4 ? 1 + (p / 0.4) * 49 : p < 0.75 ? 50 + ((p - 0.4) / 0.35) * 350 : 400 + ((p - 0.75) / 0.25) * (site.maxPacks - 400);
  return v < 50 ? Math.round(v) : v < 400 ? Math.round(v / 5) * 5 : Math.round(v / 25) * 25;
}
export function posFor(packs: number): number {
  const n = Math.max(1, Math.min(site.maxPacks, packs));
  return Math.round(1000 * (n <= 50 ? ((n - 1) / 49) * 0.4 : n <= 400 ? 0.4 + ((n - 50) / 350) * 0.35 : 0.75 + ((n - 400) / (site.maxPacks - 400)) * 0.25));
}
export function orderHref(message: string, subject: string): string {
  return site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}` : `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
type Draft = { packs: number; bottles: number; mode: Mode; commune: string; logo: boolean };
export function orderMessage(lang: "fr" | "en", o: Draft): string {
  const s = o.packs > 1 ? "s" : "";
  return lang === "fr"
    ? [`Bonjour, je souhaite commander ${o.packs} paquet${s} d’ARUWIMI-CLEAN (${o.bottles} bouteilles de 0,5 L).`, o.mode === "pickup" ? "Retrait à l’usine." : `Livraison : ${o.commune || "commune à préciser"}.`, ...(o.logo ? ["Je voudrais mon logo sur l’étiquette. Je vous envoie le fichier."] : []), "Mon nom : ", "Mon téléphone : "].join("\n")
    : [`Hello, I would like to order ${o.packs} pack${s} of ARUWIMI-CLEAN (${o.bottles} bottles of 0.5 L).`, o.mode === "pickup" ? "I will collect at the plant." : `Delivery: ${o.commune || "commune to be confirmed"}.`, ...(o.logo ? ["I would like my logo on the label. I will send you the file."] : []), "My name: ", "My phone: "].join("\n");
}
