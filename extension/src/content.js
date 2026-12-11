// On Amazon.in and Flipkart product pages, shows the same product's price on the other
// stores in a small box, and answers the side panel's request for the current product.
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
        ul { list-style: none; margin: 0; padding: 0; }
        li { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 6px 0; border-top: 1px solid #e8eaf6; }
        li:first-child { border-top: 0; }
        li.here { color: #5a5f78; }
        li.best .p { background: #f2a900; color: #1a1d2e; padding: 1px 6px; border-radius: 4px; }
        .s { font-weight: 600; }
        .p { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
        .m { font-size: 12px; color: #5a5f78; }
        a { color: #1f2a6b; text-decoration: none; }
        a:hover { text-decoration: underline; }
        .save { margin: 8px 0 0; font-size: 13px; font-weight: 600; color: #0b6b3a; }
      </style>
      <div class="bar" role="complementary" aria-label="DealSathi price compare">
        <div class="head"><span>DealSathi<span class="dot"></span></span><button class="x" title="Hide on all pages (turn back on from the toolbar icon)" aria-label="Hide">×</button></div>
        <div class="body">
          <p class="q">Same product on other stores:</p>
          <ul></ul>
          <p class="save" hidden></p>
        </div>
      </div>`;
    const list = root.querySelector("ul");
    const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
    const row = (cls, store, right) => {
      const li = document.createElement("li");
      li.className = cls;
      const name = document.createElement("span");
      name.className = "s";
      name.textContent = store;
      li.append(name, right);
      list.appendChild(li);
      return li;
    };
    const here = document.createElement("span");
    here.className = "p";
    here.textContent = product.price ? inr(product.price) : "this page";
    row("here", STORES[product.store].name + " (here)", here);
    const pending = {};
    for (const s of others) {
      const m = document.createElement("span");
      m.className = "m";
      m.textContent = "checking…";
      pending[s] = { li: row("", STORES[s].name, m), slot: m };
    }
    const results = [];
    const show = (r) => {
      const p = pending[r.store];
      if (!p) return;
      const a = document.createElement("a");
      a.target = "_blank";
      a.rel = "noopener noreferrer sponsored";
      if (r.best) {
        a.href = r.best.url;
        a.className = "p";
        a.textContent = inr(r.best.price);
        a.title = r.best.title;
        results.push(r);
      } else {
        a.href = r.searchUrl;
        a.className = "m";
        a.textContent = r.status === "blocked" ? "open store" : "not found, search";
      }
      p.slot.replaceWith(a);
      p.slot = a;
      const cheapest = results.slice().sort((x, y) => x.best.price - y.best.price)[0];
      for (const k of Object.keys(pending)) pending[k].li.classList.toggle("best", !!cheapest && k === cheapest.store && (!product.price || cheapest.best.price < product.price));
      const save = root.querySelector(".save");
      if (cheapest && product.price && cheapest.best.price < product.price) {
        save.hidden = false;
        save.textContent = `Save ${inr(product.price - cheapest.best.price)} on ${cheapest.name}`;
      }
    };
    try {
      const port = chrome.runtime.connect({ name: "dealsathi-compare" });
      port.onMessage.addListener((m) => {
        if (m.type === "result") show(m.result);
        if (m.type === "done" || m.type === "error") port.disconnect();
      });
      port.postMessage({ type: "compare", q: product.query, exclude: [product.store] });
    } catch {
      for (const s of others) show({ store: s, status: "error", searchUrl: searchUrl(s, product.query, ids) });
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
