export type Mode = "pickup" | "delivery" | "label";
export type Step = { name: string; text: string };
export type Content = {
  lang: "fr" | "en";
  meta: { title: string; description: string };
  skip: string;
  nav: { plant: string; order: string; where: string; who: string; faq: string; other: string; otherHref: string; menu: string; close: string };
  hero: { h1: string; sub: string; cta: string; second: string };
  count: { before: string; unit: [string, string]; after: string };
  line: { title: string; intro: string; zone: string; zones: Step[] };
  water: { steps: Step[]; reveal: string; note: string };
  order: {
    title: string; intro: string; packs: [string, string]; slider: string; less: string; more: string; bottles: string; litres: string;
    modes: Record<Mode, Step>; commune: string; choose: string; logo: string; logoChange: string; logoRemove: string; logoNote: string; logoError: string; unlock: string;
    send: string; copy: string; copied: string; subject: string;
  };
  where: { title: string; intro: string; hint: string; river: string; tshopo: string; plant: string; order: string; bank: { right: string; left: string }; roads: Step[]; schematic: string };
  who: { title: string; lead: string; items: { k: string; v: string }[] };
  faq: { title: string; items: { q: string; a: string }[] };
  footer: { close: string; call: string; write: string; by: string; parent: string; coords: string };
};
