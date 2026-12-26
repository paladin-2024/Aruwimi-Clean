// Facts used across the site.
export const site = {
  url: "https://usine.wscsarl.info",
  // WSC SARL's published contacts. Set `whatsapp` (digits only, e.g. "243...") to turn every order button into a WhatsApp chat.
  phone: "+243 997 116 387",
  email: "contact@wscsarl.info",
  whatsapp: "",
  parent: "https://wscsarl.info",
  bottlesPerHour: 3000,
  bottlesPerPack: 24,
  litresPerBottle: 0.5,
  // Same thresholds as ERP > Ventes & CRM > Paramètres
  deliveryFrom: 50,
  labelFrom: 400,
  maxPacks: 1000,
};
export const communes = ["Makiso", "Tshopo", "Mangobo", "Kabondo", "Kisangani", "Lubunga"] as const;
export type Commune = (typeof communes)[number];
