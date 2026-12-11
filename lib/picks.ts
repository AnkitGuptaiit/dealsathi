// The assistant ends each recommendation with a fenced ```picks block holding JSON.
// This file splits that block from the prose and validates it, so the UI can render
// product cards and never trusts malformed model output.

import { isStoreId, type StoreId } from "./links.ts";

export interface Pick {
  name: string;
  why: string;
  priceInr?: number;
  priceSource?: string;
  priceUrl?: string;
  stores: StoreId[];
  /** Store search term, when it differs from the display name (quick mode). */
  query?: string;
  minInr?: number;
  maxInr?: number;
}

const FENCE = "```picks";

/** Prose shown to the user: everything before the picks block (also mid-stream). */
export function visibleText(full: string): string {
  const i = full.indexOf(FENCE);
  return (i === -1 ? full : full.slice(0, i)).trimEnd();
}

function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

function positiveInt(v: unknown): number | undefined {
  return typeof v === "number" && v > 0 ? Math.round(v) : undefined;
}

/** Parses the picks block once the message is complete. Invalid entries are dropped. */
export function extractPicks(full: string): Pick[] {
  const start = full.indexOf(FENCE);
  if (start === -1) return [];
  const bodyStart = start + FENCE.length;
  const end = full.indexOf("```", bodyStart);
  if (end === -1) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(full.slice(bodyStart, end));
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const picks: Pick[] = [];
  for (const item of raw.slice(0, 6)) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    if (typeof r.name !== "string" || !r.name.trim()) continue;
    const stores = Array.isArray(r.stores) ? r.stores.filter(isStoreId) : [];
    const price = typeof r.price_inr === "number" && r.price_inr > 0 ? Math.round(r.price_inr) : undefined;
    picks.push({
      name: r.name.trim().slice(0, 140),
      why: typeof r.why === "string" ? r.why.trim().slice(0, 300) : "",
      priceInr: price,
      priceSource: price && typeof r.price_source === "string" ? r.price_source.slice(0, 40) : undefined,
      priceUrl: price ? safeUrl(r.price_url) : undefined,
      stores: stores.length ? Array.from(new Set(stores)) : ["amazon", "flipkart"],
      query: typeof r.query === "string" && r.query.trim() ? r.query.trim().slice(0, 140) : undefined,
      minInr: positiveInt(r.min_inr),
      maxInr: positiveInt(r.max_inr),
    });
  }
  return picks;
}

/** Link to the /go redirect, which adds affiliate IDs and logs the click. */
export function goHref(store: StoreId, pick: Pick): string {
  const params = new URLSearchParams({ s: store, q: pick.query ?? pick.name });
  if (pick.minInr) params.set("min", String(pick.minInr));
  if (pick.maxInr) params.set("max", String(pick.maxInr));
  return `/go?${params.toString()}`;
}

export function formatInr(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}
