import { site } from "../content/site.ts";
import type { Mode } from "../content/types.ts";
export type Rules = { deliveryFrom: number; labelFrom: number };
/** What the ERP offers on the form: its client types and its active products. */
export type Shop = Rules & { clientTypes: string[]; products: { id: string; name: string; unitsPerBundle: number }[] };
/** Same rule the ERP enforces when an order is recorded. */
export function modeFor(packs: number, r: Rules = site): Mode { return packs >= r.labelFrom ? "label" : packs >= r.deliveryFrom ? "delivery" : "pickup"; }
/** Slider position 0..1000 <-> packs: fine steps for small orders, coarse for large ones. */
export function packsAt(pos: number, { deliveryFrom: d, labelFrom: l }: Rules = site): number {
  const p = Math.max(0, Math.min(1000, pos)) / 1000;
  const v = p < 0.4 ? 1 + (p / 0.4) * (d - 1) : p < 0.75 ? d + ((p - 0.4) / 0.35) * (l - d) : l + ((p - 0.75) / 0.25) * (site.maxPacks - l);
  return v < d ? Math.min(d, Math.round(v)) : v < l ? Math.max(d, Math.min(l, Math.round(v / 5) * 5)) : Math.max(l, Math.min(site.maxPacks, Math.round(v / 25) * 25));
}
export function posFor(packs: number, { deliveryFrom: d, labelFrom: l }: Rules = site): number {
  const n = Math.max(1, Math.min(site.maxPacks, packs));
  return Math.round(1000 * (n <= d ? ((n - 1) / (d - 1)) * 0.4 : n <= l ? 0.4 + ((n - d) / (l - d)) * 0.35 : 0.75 + ((n - l) / (site.maxPacks - l)) * 0.25));
}

export type Status = "DRAFT" | "CONFIRMED" | "FULFILLED" | "CANCELLED";
export type Placed = { reference: string; status: Status; orderDate: string; packs: number; bottles: number; commune: string | null; withLogo: boolean };
export class ApiError extends Error { status: number; constructor(status: number) { super(String(status)); this.status = status; } }
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(site.api + path, { ...init, signal: AbortSignal.timeout(init ? 60_000 : 12_000) });
  if (!r.ok) throw new ApiError(r.status);
  return r.json();
}
export const getShop = () => call<Shop>("/api/public/shop");
export const track = (token: string) => call<Placed>(`/api/public/orders/${encodeURIComponent(token)}`);
export async function place(form: FormData): Promise<Placed> {
  try { return await call<Placed>("/api/public/orders", { method: "POST", body: form }); }
  // 409: the same order arrived twice at the same instant, so the first one is there
  catch (e) { if (e instanceof ApiError && e.status === 409) return track(String(form.get("token"))); throw e; }
}
/** Random v4 id. Not crypto.randomUUID(): browsers hide it on plain http. */
export function newToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
}
