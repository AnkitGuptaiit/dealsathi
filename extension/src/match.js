// Decides which search result is the same product as the query, so the table compares
// like with like (an "iPhone 16" search should not pick an "iPhone 16 Pro" or a case).
// Kept in step with lib/match.ts (v2, 12 Dec 2026; see evals/match).
(function (global) {
  const VARIANT_WORDS = ["pro", "max", "plus", "ultra", "mini", "lite", "fe", "neo", "prime", "air", "edge", "fold", "flip", "elite"];
  const ACCESSORY_WORDS = ["case", "cover", "protector", "glass", "guard", "charger", "cable", "adapter", "skin", "strap", "stand", "holder", "pouch", "tempered", "lens", "refurbished", "renewed", "bundle", "combo"];
  const COLOUR_WORDS = "black|white|blue|orange|green|violet|purple|silver|gold|red|grey|gray|marine|pink|mint|graphite";

  function normalise(s) {
    return (s || "")
      .toLowerCase()
      .replace(/\bultra\s+(hd|high definition)\b/g, "uhd")
      .replace(new RegExp(`\\b(ultra|mega|super)\\s+(${COLOUR_WORDS})\\b`, "g"), "$2")
      .replace(/\b([a-z]{1,4})-(\d[a-z0-9]*)\b/g, "$1$2") // WH-1000XM4 -> wh1000xm4
      .replace(/(\d+(?:\.\d+)?)\s*-?\s*inch(es)?\b/g, "$1inch")
      .replace(/(\d+)\s*(gb|tb|mah|hz|w)\b/g, "$1$2");
  }

  function tokens(s) {
    return normalise(s)
      .replace(/[^a-z0-9.+]+/g, " ")
      .split(" ")
      .map((t) => t.replace(/^\.+|\.+$/g, ""))
      .filter(Boolean);
  }

  /** A query number such as "15" or "43inch" is present if the title has it, or a size like "15.3inch". */
  function hasWord(t, w) {
    if (t.has(w)) return true;
    const n = /^(\d+)(inch)?$/.exec(w);
    if (!n) return false;
    for (const x of t) if (new RegExp(`^${n[1]}(\\.\\d+)?inch$`).test(x)) return true;
    return false;
  }

  function score(query, title) {
    const q = tokens(query).filter((w) => w !== "+");
    const tl = tokens(title);
    const t = new Set(tl);
    if (!q.length || !t.size) return 0;
    let hit = 0;
    for (const w of q) if (hasWord(t, w)) hit++;
    let s = hit / q.length;
    const qs = new Set(q);
    for (const v of VARIANT_WORDS) if (t.has(v) && !qs.has(v)) s -= 0.45;
    for (const a of ACCESSORY_WORDS) if (t.has(a) && !qs.has(a)) s -= 0.6;
    // Words with digits are model numbers or sizes ("s24", "1000xm5", "128gb"): a title
    // missing one of them is a different product or a different variant.
    for (const w of qs) if (/\d/.test(w) && !hasWord(t, w)) s -= 0.5;
    // A newer generation the shopper didn't ask for ("Gen 2").
    const gen = tl.findIndex((x, i) => x === "gen" && /^\d+$/.test(tl[i + 1] || ""));
    if (gen >= 0 && !qs.has("gen")) s -= 0.45;
    // "Earbuds+ Bassheads 100": another product sold together.
    if (/\S\+\s*[a-z]/i.test(title) && !/\+/.test(query)) s -= 0.6;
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
