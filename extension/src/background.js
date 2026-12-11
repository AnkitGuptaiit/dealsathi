// The compare engine: given a search, reads results from every store at once and keeps,
// for each store, the listing that is the same product as the search.
importScripts("stores.js", "match.js");

const { STORES, searchUrl, withAffiliate } = self.DealSathiStores;
const { rank } = self.DealSathiMatch;
const CACHE_MS = 10 * 60 * 1000;
const VERSION = chrome.runtime.getManifest().version;

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

async function affiliateIds() {
  const { ids } = await chrome.storage.sync.get("ids").catch(() => ({}));
  return ids || {};
}

async function hasOffscreen() {
  if (chrome.runtime.getContexts) {
    const ctx = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
    return ctx.length > 0;
  }
  return false;
}

// The offscreen page outlives the service worker, so check for it every time
// instead of remembering that we made it.
let creating = null;
async function ensureOffscreen() {
  if (await hasOffscreen()) return;
  if (!creating) {
    creating = chrome.offscreen
      .createDocument({
        url: "src/offscreen.html",
        reasons: ["DOM_PARSER"],
        justification: "Read product names and prices from store search pages",
      })
      .catch((e) => {
        if (!/single offscreen/i.test(String(e))) throw e;
      })
      .finally(() => {
        creating = null;
      });
  }
  await creating;
}

async function fetchCards(store, url) {
  try {
    await ensureOffscreen();
    const got = await chrome.runtime.sendMessage({ target: "offscreen", type: "fetchCards", store, url });
    return got || { status: "error", cards: [] };
  } catch (e) {
    return { status: "error", error: String(e), cards: [] };
  }
}

// For stores that build results with JavaScript: open the page in a minimised window,
// wait for the cards to appear, read them, and close it again.
async function renderCards(store, url) {
  let win = null;
  try {
    win = await chrome.windows.create({ url, focused: false, state: "minimized" });
    const tabId = win.tabs[0].id;
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 900));
      try {
        await chrome.scripting.executeScript({ target: { tabId }, files: ["src/stores.js", "src/extract.js"] });
        const [{ result }] = await chrome.scripting.executeScript({
          target: { tabId },
          args: [store],
          func: (s) => self.DealSathiExtract.extractCards(document, s, self.DealSathiStores.STORES),
        });
        if (result && result.length) return { status: "ok", cards: result };
      } catch {
        // The page is still loading; try again.
      }
    }
    return { status: "none", cards: [] };
  } catch (e) {
    return { status: "error", error: String(e), cards: [] };
  } finally {
    if (win) chrome.windows.remove(win.id).catch(() => {});
  }
}

async function compareStore(store, q, ids) {
  const url = searchUrl(store, q);
  const link = searchUrl(store, q, ids);
  let got = STORES[store].mode === "render" ? await renderCards(store, url) : await fetchCards(store, url);
  // A store that blocks a quick read often still shows results in a normal page.
  if (STORES[store].mode === "fetch" && (!got || !got.cards || !got.cards.length)) {
    const again = await renderCards(store, url);
    if (again.cards.length) got = again;
  }
  const cards = (got && got.cards) || [];
  const matches = rank(q, cards);
  const fix = (c) => ({ ...c, url: withAffiliate(store, c.url, ids) });
  return {
    store,
    name: STORES[store].name,
    status: matches.length ? "ok" : cards.length ? "nomatch" : got.status === "ok" ? "none" : got.status,
    best: matches[0] ? fix(matches[0]) : null,
    others: matches.slice(1, 4).map(fix),
    searchUrl: link,
  };
}

/** Runs every store in parallel and calls onResult as each one finishes. */
async function compare(q, { exclude = [], onResult = () => {} } = {}) {
  q = String(q || "").trim().slice(0, 120);
  if (!q) return { q, results: [] };
  const key = "c:" + q.toLowerCase() + "|" + exclude.sort().join(",");
  const cached = (await chrome.storage.session.get(key))[key];
  if (cached && Date.now() - cached.at < CACHE_MS) {
    cached.results.forEach(onResult);
    return cached;
  }
  const ids = await affiliateIds();
  const stores = Object.keys(STORES).filter((s) => !exclude.includes(s));
  const results = await Promise.all(
    stores.map((s) =>
      compareStore(s, q, ids)
        .catch((e) => ({ store: s, name: STORES[s].name, status: "error", error: String(e), best: null, others: [], searchUrl: searchUrl(s, q, ids) }))
        .then((r) => (onResult(r), r))
    )
  );
  const out = { q, results, at: Date.now() };
  chrome.storage.session.set({ [key]: out }).catch(() => {});
  return out;
}

function handle(msg, reply) {
  if (!msg || msg.target === "offscreen") return false;
  if (msg.type === "ping") {
    reply({ ok: true, version: VERSION });
    return false;
  }
  if (msg.type === "compare") {
    compare(msg.q, { exclude: msg.exclude || [] }).then(reply, (e) => reply({ error: String(e) }));
    return true;
  }
  return false;
}

function onPort(port) {
  if (port.name !== "dealsathi-compare") return;
  port.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "compare") return;
    compare(msg.q, { exclude: msg.exclude || [], onResult: (r) => port.postMessage({ type: "result", result: r }) })
      .then(() => port.postMessage({ type: "done" }))
      .catch((e) => port.postMessage({ type: "error", error: String(e) }));
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => handle(msg, reply));
chrome.runtime.onMessageExternal.addListener((msg, _sender, reply) => handle(msg, reply));
chrome.runtime.onConnect.addListener(onPort);
chrome.runtime.onConnectExternal.addListener(onPort);
