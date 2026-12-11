// Same-product check shared with the extension (extension/src/match.js): model numbers
// and sizes must match, variant words and accessories count against a listing.
const VARIANT_WORDS = ["pro", "max", "plus", "ultra", "mini", "lite", "fe", "neo", "prime", "air", "edge", "fold", "flip"];
const ACCESSORY_WORDS = ["case", "cover", "protector", "glass", "guard", "charger", "cable", "adapter", "skin", "strap", "stand", "holder", "pouch", "tempered", "lens", "refurbished", "renewed"];

export function tokens(s: string): string[] {
  return (s || "")
    .toLowerCase()
    .replace(/(\d+)\s*(gb|tb|mah|inch|hz|w)\b/g, "$1$2")
    .replace(/[^a-z0-9.]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

export function matchScore(query: string, title: string): number {
  const q = tokens(query);
  const t = new Set(tokens(title));
  if (!q.length || !t.size) return 0;
  let hit = 0;
  for (const w of q) if (t.has(w)) hit++;
  let s = hit / q.length;
  const qs = new Set(q);
  for (const v of VARIANT_WORDS) if (t.has(v) && !qs.has(v)) s -= 0.45;
  for (const a of ACCESSORY_WORDS) if (t.has(a) && !qs.has(a)) s -= 0.6;
  for (const w of qs) if (/\d/.test(w) && !t.has(w)) s -= 0.5;
  return Math.max(0, Math.min(1, s));
}
