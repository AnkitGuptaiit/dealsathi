// Reads product cards (title, price, link, image) from a store's search results page.
// Works on a fetched document (offscreen page) and on a live page (background tab).
(function (global) {
  function priceOf(text) {
    const m = /₹\s?([\d,]+(?:\.\d+)?)/.exec(text || "");
    if (!m) return 0;
    const n = Math.round(parseFloat(m[1].replace(/,/g, "")));
    return n > 0 ? n : 0;
  }

  function clean(s) {
    return (s || "").replace(/\s+/g, " ").trim();
  }

  function absolute(href, origin) {
    try {
      return new URL(href, origin).toString();
    } catch {
      return "";
    }
  }

  function imageOf(card) {
    for (const img of card.querySelectorAll("img")) {
      const src = img.getAttribute("src") || img.getAttribute("data-src") || "";
      if (/^https?:/.test(src) && !/\.svg(\?|$)/i.test(src)) return src;
    }
    return "";
  }

  function amazon(root, origin) {
    const out = [];
    for (const card of root.querySelectorAll('div[data-component-type="s-search-result"]')) {
      if (card.querySelector(".puis-sponsored-label-text, .s-sponsored-label-text")) continue;
      const h2 = card.querySelector("h2");
      const title = clean((h2 && (h2.getAttribute("aria-label") || h2.textContent)) || "");
      const priceEl = card.querySelector(".a-price:not(.a-text-price) .a-offscreen") || card.querySelector(".a-price .a-offscreen");
      const link = card.querySelector("a[href*='/dp/']");
      const price = priceEl ? priceOf(priceEl.textContent) : 0;
      if (!title || !price || !link) continue;
      const asin = card.getAttribute("data-asin");
      out.push({
        title,
        price,
        url: asin ? `${origin}/dp/${asin}` : absolute(link.getAttribute("href"), origin).split("?")[0],
        img: imageOf(card),
      });
      if (out.length >= 12) break;
    }
    return out;
  }

  // Works for stores whose cards are built around a product link: climb from the link
  // to the nearest element that shows a ₹ price, and read the card from there.
  function generic(root, origin, linkPattern) {
    const out = [];
    const seen = new Set();
    for (const a of root.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href");
      if (!linkPattern.test(href)) continue;
      const url = absolute(href, origin).split("?")[0];
      if (seen.has(url)) continue;
      let card = a;
      for (let i = 0; i < 7 && card && !/₹/.test(card.textContent); i++) card = card.parentElement;
      if (!card) continue;
      const named = card.querySelector("[class*='title' i], [class*='name' i], [data-testid*='title' i]");
      const heading = card.querySelector("h1, h2, h3, h4");
      const img = card.querySelector("img[alt]");
      const candidates = [
        a.getAttribute("title"),
        heading && heading.textContent,
        named && named.textContent,
        img && img.getAttribute("alt"),
        a.textContent,
      ]
        .map(clean)
        // A product name has several words and no price in it (icon labels like "star-half" don't).
        .filter((t) => t.length > 8 && /\s/.test(t) && !/₹/.test(t));
      const title = candidates[0] || "";
      const price = priceOf(card.textContent);
      if (!title || !price) continue;
      seen.add(url);
      out.push({ title: title.slice(0, 160), price, url, img: imageOf(card) });
      if (out.length >= 12) break;
    }
    return out;
  }

  function extractCards(root, storeId, stores) {
    const s = stores[storeId];
    if (storeId === "amazon") return amazon(root, s.origin);
    return generic(root, s.origin, s.link);
  }

  global.DealSathiExtract = { extractCards, priceOf };
})(typeof window !== "undefined" ? window : globalThis);
