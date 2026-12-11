// Decides which search result is the same product as the query, so the table compares
// like with like (an "iPhone 16" search should not pick an "iPhone 16 Pro" or a case).
(function (global) {
  const VARIANT_WORDS = ["pro", "max", "plus", "ultra", "mini", "lite", "fe", "neo", "prime", "air", "edge", "fold", "flip"];
  const ACCESSORY_WORDS = ["case", "cover", "protector", "glass", "guard", "charger", "cable", "adapter", "skin", "strap", "stand", "holder", "pouch", "tempered", "lens", "refurbished", "renewed"];

  function tokens(s) {
    return (s || "")
      .toLowerCase()
      .replace(/(\d+)\s*(gb|tb|mah|inch|hz|w)\b/g, "$1$2")
      .replace(/[^a-z0-9.]+/g, " ")
      .split(" ")
      .filter((t) => t && t.length > 0);
  }

  /** 0..1, where 1 means every query word is in the title and nothing contradicts it. */
  function score(query, title) {
    const q = tokens(query);
    const t = new Set(tokens(title));
    if (!q.length || !t.size) return 0;
    let hit = 0;
    for (const w of q) if (t.has(w)) hit++;
    let s = hit / q.length;
    const qs = new Set(q);
    for (const v of VARIANT_WORDS) if (t.has(v) && !qs.has(v)) s -= 0.45;
    for (const a of ACCESSORY_WORDS) if (t.has(a) && !qs.has(a)) s -= 0.6;
    // Words with digits are model numbers or sizes ("s24", "1000xm5", "128gb"): a title
    // missing one of them is a different product or a different variant.
    for (const w of qs) if (/\d/.test(w) && !t.has(w)) s -= 0.5;
    return Math.max(0, Math.min(1, s));
  }

  /** Sorts items by match, keeps those that look like the same product, cheapest first among equals. */
  function rank(query, items, minScore = 0.6) {
    return items
      .map((it) => ({ ...it, match: score(query, it.title) }))
      .filter((it) => it.match >= minScore && it.price > 0)
      .sort((a, b) => b.match - a.match || a.price - b.price);
  }

  global.DealSathiMatch = { tokens, score, rank };
})(typeof window !== "undefined" ? window : globalThis);
