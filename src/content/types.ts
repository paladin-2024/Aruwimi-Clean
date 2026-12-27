export type Mode = "pickup" | "delivery" | "label";
export type Step = { name: string; text: string };
export type Content = {
  meta: { title: string; description: string };
  skip: string;
  nav: { plant: string; order: string; where: string; who: string; faq: string; menu: string; close: string };
  hero: { h1: string; sub: string; cta: string; second: string };
  count: { before: string; unit: [string, string]; after: string };
  line: { title: string; intro: string; zone: string; zones: Step[] };
  water: { steps: Step[]; reveal: string; note: string };
  order: {
    title: string; intro: string; groups: Record<"quantity" | "label" | "you" | "order" | "delivery" | "pickup", string>; packs: [string, string]; slider: string; less: string; more: string; bottles: string; litres: string;
    modes: Record<Mode, Step>; commune: string; communeYours: string; elsewhere: string; pickupAt: string; choose: string; address: string; addressRule: string; optional: string; type: string; typeChoose: string; typeRule: string; email: string; emailHint: string; emailRule: string;
    format: string; formatOnly: string; packsRule: string; channel: string; channels: Record<"ZONE_RETAIL" | "WHOLESALE_BULK" | "RIVER_DISTRIBUTOR", string>; labelText: string; labelTextHint: string; labelNotes: string; labelNotesHint: string; addressHint: string; name: string; phone: string; phoneHint: string; logo: string; logoChange: string; logoRemove: string; logoNote: string; logoError: string; unlock: string;
    send: string; sending: string; privacy: string; failed: string; tooMany: string; call: string; last: string; follow: string; spin: string; communeRule: string; nameRule: string; phoneRule: string;
  };
  done: {
    hello: string; again: string; lead: string; ref: string; steps: { DRAFT: Step; CONFIRMED: Step; FULFILLED: Step }; pickedUp: Step; pickup: string; delivery: string; loading: string; cancelled: string;
    live: string; stale: string; withLogo: string; copy: string; copied: string; close: string; unknown: string;
  };
  where: { title: string; intro: string; hint: string; river: string; tshopo: string; plant: string; order: string; bank: { right: string; left: string }; roads: Step[]; schematic: string };
  who: { title: string; lead: string; items: { k: string; v: string }[] };
  faq: { title: string; items: { q: string; a: string }[] };
  footer: { close: string; call: string; write: string; by: string; parent: string; coords: string };
};
