// Store search links. Shared by the content script and the side panel (loaded as a classic script).
// Affiliate IDs are read from chrome.storage (set them on the panel's settings section).
(function (global) {
  const STORES = {
    amazon: { name: "Amazon", url: (q) => `https://www.amazon.in/s?k=${q}` , aff: (id) => `&tag=${encodeURIComponent(id)}` },
    flipkart: { name: "Flipkart", url: (q) => `https://www.flipkart.com/search?q=${q}`, aff: (id) => `&affid=${encodeURIComponent(id)}` },
    croma: { name: "Croma", url: (q) => `https://www.croma.com/searchB?q=${q}` },
    reliance: { name: "Reliance Digital", url: (q) => `https://www.reliancedigital.in/search?q=${q}` },
    tatacliq: { name: "Tata CLiQ", url: (q) => `https://www.tatacliq.com/search/?searchCategory=all&text=${q}` },
    vijaysales: { name: "Vijay Sales", url: (q) => `https://www.vijaysales.com/search-listing?q=${q}` },
  };

  function searchUrl(storeId, query, ids) {
    const s = STORES[storeId];
    const url = s.url(encodeURIComponent(query.trim()));
    const id = ids && ids[storeId];
    return id && s.aff ? url + s.aff(id) : url;
  }

  global.DealSathiStores = { STORES, searchUrl };
})(typeof window !== "undefined" ? window : globalThis);
