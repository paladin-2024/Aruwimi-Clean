const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://usine.wscsarl.info";
// The folder part of that address ("" at the root). Next adds it to its own files only, not to ours in public/.
export const base = new URL(siteUrl).pathname.replace(/\/$/, "");
// Facts used across the site.
export const site = {
  // Where this site is published, folder included: https://example.com/aruwimi
  url: siteUrl,
  // The ERP that receives the orders. `.env.development` points it at a local one.
  api: process.env.NEXT_PUBLIC_API_URL ?? "https://usine.wscsarl.info",
  // WSC SARL's published contacts.
  phone: "+243 997 116 387",
  email: "contact@wscsarl.info",
  parent: "https://wscsarl.info",
  bottlesPerHour: 3000,
  bottlesPerPack: 24,
  litresPerBottle: 0.5,
  // Starting values only: the page reads the real ones from ERP > Ventes & CRM > Paramètres
  deliveryFrom: 50,
  labelFrom: 400,
  maxPacks: 1000,
};
export const communes = ["Makiso", "Tshopo", "Mangobo", "Kabondo", "Kisangani", "Lubunga"] as const;
export type Commune = (typeof communes)[number];
