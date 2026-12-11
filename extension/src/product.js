// Reads the product on the current Amazon.in or Flipkart page and builds a clean search query.
(function (global) {
  function text(sel, root) {
    const el = (root || document).querySelector(sel);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function meta(name) {
    const el = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  }

  function priceFrom(str) {
    const m = /₹\s*([\d,]+(?:\.\d+)?)/.exec(str || "");
    if (!m) return undefined;
    const n = Math.round(parseFloat(m[1].replace(/,/g, "")));
    return n > 0 ? n : undefined;
  }

  // "Samsung Galaxy M35 5G (Moonlight Blue, 8GB RAM, 128GB Storage) | 50MP..." -> "Samsung Galaxy M35 5G 8GB 128GB"
  function cleanQuery(title) {
    if (!title) return "";
    let t = title.split(/\s[|–-]\s/)[0];
    const specs = [];
    t = t.replace(/\(([^)]*)\)/g, (_, inside) => {
      for (const m of inside.matchAll(/\b(\d+\s?(?:GB|TB))\b/gi)) specs.push(m[1].replace(/\s/g, ""));
      return " ";
    });
    const words = t.replace(/[,]/g, " ").split(/\s+/).filter(Boolean).slice(0, 8);
    return [...words, ...specs.slice(0, 2)].join(" ").trim();
  }

  function detect(loc, doc) {
    const host = (loc || location).hostname;
    const path = (loc || location).pathname;
    if (host.endsWith("amazon.in")) {
      if (!/\/(dp|gp\/product)\//.test(path)) return null;
      const title = text("#productTitle") || meta("og:title") || document.title.replace(/:\s*Amazon\.in.*$/i, "");
      const price = priceFrom(text("#corePriceDisplay_desktop_feature_div .a-price .a-offscreen") || text(".a-price .a-offscreen"));
      return { store: "amazon", title, query: cleanQuery(title), price };
    }
    if (host.endsWith("flipkart.com")) {
      if (!/\/p\/itm/.test(path)) return null;
      const title = text("h1") || meta("og:title") || document.title.replace(/\s*[-|]?\s*Flipkart.*$/i, "").replace(/^Buy\s+/i, "");
      const price = priceFrom(text("[class*='price'], ._30jeq3, .Nx9bqj")) || priceFrom(text("h1 ~ div"));
      return { store: "flipkart", title, query: cleanQuery(title), price };
    }
    return null;
  }

  // Short text from the page for the on-device AI summary: title, bullet points and visible reviews.
  function pageDigest() {
    const parts = [];
    for (const sel of ["#feature-bullets", "#productDescription", "[data-hook='review-body']", "#cm-cr-dp-review-list", "div[class*='review']", "div[class*='Review']"]) {
      document.querySelectorAll(sel).forEach((el) => parts.push(el.textContent.replace(/\s+/g, " ").trim()));
    }
    return parts.join("\n").slice(0, 6000);
  }

  global.DealSathiProduct = { detect, cleanQuery, priceFrom, pageDigest };
})(typeof window !== "undefined" ? window : globalThis);
