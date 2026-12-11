// Adds a small "compare on other stores" bar to Amazon.in and Flipkart product pages,
// and answers the side panel's request for the current product.
(function () {
  const { STORES, searchUrl } = window.DealSathiStores;
  const { detect, pageDigest } = window.DealSathiProduct;
  let host = null;
  let lastUrl = "";

  async function affiliateIds() {
    try {
      const { ids } = await chrome.storage.sync.get("ids");
      return ids || {};
    } catch {
      return {};
    }
  }

  async function render() {
    lastUrl = location.href;
    const product = detect(location, document);
    if (host) host.remove();
    host = null;
    if (!product || !product.query) return;
    const { hidden } = await chrome.storage.local.get("hidden").catch(() => ({}));
    if (hidden) return;
    const ids = await affiliateIds();

    host = document.createElement("div");
    host.id = "dealsathi-bar";
    const root = host.attachShadow({ mode: "closed" });
    const others = Object.keys(STORES).filter((s) => s !== product.store);
    root.innerHTML = `
      <style>
        :host { all: initial; }
        .bar { position: fixed; right: 16px; bottom: 16px; z-index: 2147483646; width: 290px;
          font: 14px/1.4 system-ui, sans-serif; color: #1a1d2e; background: #fff;
          border: 2px solid #1f2a6b; border-radius: 12px; box-shadow: 0 6px 24px rgba(31,42,107,.25); }
        .head { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px;
          background: #1f2a6b; color: #fff; border-radius: 9px 9px 0 0; font-weight: 700; }
        .head .dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #f2a900; margin-left: 3px; }
        .x { all: unset; cursor: pointer; padding: 0 4px; font-size: 18px; line-height: 1; }
        .x:focus-visible, a:focus-visible { outline: 3px solid #f2a900; }
        .body { padding: 10px 12px 12px; }
        .q { font-size: 12px; color: #5a5f78; margin: 0 0 8px; }
        .stores { display: flex; flex-wrap: wrap; gap: 6px; }
        a { text-decoration: none; font-weight: 600; font-size: 13px; color: #1f2a6b; background: #e8eaf6; padding: 5px 9px; border-radius: 6px; }
        a:hover { background: #f2a900; color: #1a1d2e; }
      </style>
      <div class="bar" role="complementary" aria-label="DealSathi price compare">
        <div class="head"><span>DealSathi<span class="dot"></span></span><button class="x" title="Hide on all pages (turn back on from the toolbar icon)" aria-label="Hide">×</button></div>
        <div class="body">
          <p class="q">Find this on other stores:</p>
          <div class="stores"></div>
        </div>
      </div>`;
    const list = root.querySelector(".stores");
    for (const s of others) {
      const a = document.createElement("a");
      a.href = searchUrl(s, product.query, ids);
      a.target = "_blank";
      a.rel = "noopener noreferrer sponsored";
      a.textContent = STORES[s].name;
      list.appendChild(a);
    }
    root.querySelector(".q").title = product.query;
    root.querySelector(".x").addEventListener("click", () => {
      chrome.storage.local.set({ hidden: true });
      host.remove();
    });
    document.documentElement.appendChild(host);
  }

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (msg && msg.type === "dealsathi:getProduct") {
      reply({ product: detect(location, document), digest: pageDigest(), url: location.href });
    } else if (msg && msg.type === "dealsathi:show") {
      chrome.storage.local.set({ hidden: false }).then(render);
    }
  });

  render();
  // Flipkart and Amazon change pages without a full reload; re-check when the URL changes.
  setInterval(() => {
    if (location.href !== lastUrl) render();
  }, 1000);
})();
