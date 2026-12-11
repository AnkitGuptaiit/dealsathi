import { matchScore } from "./match.ts";

export type Raw = { store: string; title: string; price: number; url: string; img?: string };

export interface ShopOffer extends Raw {
  match: number;
}

/** Keeps the cheapest same-product listing per store, cheapest store first. */
export function bestPerStore(q: string, raw: Raw[]): ShopOffer[] {
  const best = new Map<string, ShopOffer>();
  for (const r of raw) {
    if (!r.store || !r.price || !/^https?:\/\//.test(r.url)) continue;
    const match = matchScore(q, r.title);
    if (match < 0.6) continue;
    const key = r.store.toLowerCase().replace(/\s+/g, "");
    const cur = best.get(key);
    if (!cur || match > cur.match || (match === cur.match && r.price < cur.price)) best.set(key, { ...r, match });
  }
  return [...best.values()].sort((a, b) => a.price - b.price).slice(0, 8);
}
