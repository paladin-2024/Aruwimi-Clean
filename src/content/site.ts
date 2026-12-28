// Facts used across the site.
export const site = {
  url: "https://client-eau.wscsarl.info",
  // The ERP that receives the orders. `.env.development` points it at a local one.
  api: process.env.NEXT_PUBLIC_API_URL ?? "https://usine.wscsarl.info",
  // WSC SARL's published contacts.
  phone: "+243 808 817 122",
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
