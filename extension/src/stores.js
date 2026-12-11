// The stores DealSathi compares. "fetch" stores serve results in their HTML; "render" stores
// build results with JavaScript, so they are read from a background tab instead.
(function (global) {
  const STORES = {
    amazon: {
      name: "Amazon",
      mode: "fetch",
      url: (q) => `https://www.amazon.in/s?k=${q}`,
      aff: (id) => `&tag=${encodeURIComponent(id)}`,
      origin: "https://www.amazon.in",
    },
    flipkart: {
      name: "Flipkart",
      mode: "fetch",
      url: (q) => `https://www.flipkart.com/search?q=${q}`,
      aff: (id) => `&affid=${encodeURIComponent(id)}`,
      origin: "https://www.flipkart.com",
      link: /\/p\/itm/,
    },
    croma: {
      name: "Croma",
      mode: "render",
      url: (q) => `https://www.croma.com/searchB?q=${q}%3Arelevance&text=${q}`,
      origin: "https://www.croma.com",
      link: /\/p\/\d+/,
    },
    reliance: {
      name: "Reliance Digital",
      mode: "fetch",
      url: (q) => `https://www.reliancedigital.in/products?q=${q}`,
      origin: "https://www.reliancedigital.in",
      link: /\/product\//,
    },
  };

  function searchUrl(storeId, query, ids) {
    const s = STORES[storeId];
    const url = s.url(encodeURIComponent(query.trim()));
    const id = ids && ids[storeId];
    return id && s.aff ? url + s.aff(id) : url;
  }

  /** Adds the affiliate ID to a product URL on that store, when we have one. */
  function withAffiliate(storeId, productUrl, ids) {
    const id = ids && ids[storeId];
    if (!id) return productUrl;
    try {
      const u = new URL(productUrl);
      if (storeId === "amazon") u.searchParams.set("tag", id);
      if (storeId === "flipkart") u.searchParams.set("affid", id);
      return u.toString();
    } catch {
      return productUrl;
    }
  }

  global.DealSathiStores = { STORES, searchUrl, withAffiliate };
})(typeof window !== "undefined" ? window : globalThis);
