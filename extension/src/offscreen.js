// Fetches a store's search page and reads the product cards from its HTML.
// Runs in an offscreen document because service workers have no DOMParser.
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (!msg || msg.target !== "offscreen" || msg.type !== "fetchCards") return;
  (async () => {
    const { STORES } = self.DealSathiStores;
    try {
      const res = await fetch(msg.url, { credentials: "include", headers: { "Accept-Language": "en-IN,en;q=0.9" } });
      if (!res.ok) return reply({ status: res.status === 503 || res.status === 403 ? "blocked" : "error", code: res.status, cards: [] });
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const cards = self.DealSathiExtract.extractCards(doc, msg.store, STORES);
      const blocked = !cards.length && /captcha|robot check|access denied/i.test(html.slice(0, 20000));
      reply({ status: blocked ? "blocked" : "ok", cards });
    } catch (e) {
      reply({ status: "error", error: String(e), cards: [] });
    }
  })();
  return true;
});
