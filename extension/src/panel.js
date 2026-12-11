// Side panel: shows the product from the active tab, store links, and an optional
// review summary from Chrome's built-in on-device model (no server, no cost).
const { STORES, searchUrl } = window.DealSathiStores;
const $ = (id) => document.getElementById(id);
let current = null;

async function ids() {
  const { ids } = await chrome.storage.sync.get("ids");
  return ids || {};
}

async function load() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let data = null;
  if (tab && tab.id) {
    try {
      data = await chrome.tabs.sendMessage(tab.id, { type: "dealsathi:getProduct" });
    } catch {
      data = null; // not a supported store page
    }
  }
  current = data && data.product && data.product.query ? data : null;
  $("empty").hidden = !!current;
  $("product").hidden = !current;
  $("summary").textContent = "";
  if (!current) return;

  const p = current.product;
  $("title").textContent = p.title;
  $("price").textContent = p.price ? `₹${p.price.toLocaleString("en-IN")} on ${STORES[p.store].name}` : "";
  const list = $("stores");
  list.textContent = "";
  const affiliate = await ids();
  for (const s of Object.keys(STORES).filter((s) => s !== p.store)) {
    const a = document.createElement("a");
    a.href = searchUrl(s, p.query, affiliate);
    a.target = "_blank";
    a.rel = "noopener noreferrer sponsored";
    a.textContent = STORES[s].name;
    list.appendChild(a);
  }
  const all = document.createElement("a");
  all.href = `https://dealsathi.vercel.app/?q=${encodeURIComponent(p.query)}`;
  all.target = "_blank";
  all.rel = "noopener";
  all.className = "all";
  all.textContent = "Compare all prices on one page";
  list.appendChild(all);
  await checkAi();
}

const AI_OPTIONS = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

async function checkAi() {
  const btn = $("summarise");
  if (!("LanguageModel" in self)) {
    $("ai-status").textContent = "Chrome's built-in AI isn't available in this browser. Store links still work.";
    btn.hidden = true;
    return;
  }
  const state = await LanguageModel.availability(AI_OPTIONS).catch(() => "unavailable");
  if (state === "unavailable") {
    $("ai-status").textContent = "This computer can't run Chrome's built-in AI (it needs about 16 GB RAM or a 4 GB+ GPU). Store links still work.";
    btn.hidden = true;
    return;
  }
  $("ai-status").textContent =
    state === "available"
      ? "Runs privately on your computer. Nothing is sent to a server."
      : "First use downloads Chrome's AI model (a few GB, once). Runs privately on your computer.";
  btn.hidden = false;
}

async function summarise() {
  if (!current) return;
  const btn = $("summarise");
  const out = $("summary");
  btn.disabled = true;
  out.textContent = "Reading the page…";
  try {
    const session = await LanguageModel.create({
      ...AI_OPTIONS,
      initialPrompts: [
        {
          role: "system",
          content:
            "You help Indian shoppers decide. From the product text and reviews given, write: 3 pros, 3 cons, and one line on who should buy it. Use short bullet points. Only use facts from the text; if reviews are missing, say so.",
        },
      ],
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          out.textContent = `Downloading Chrome's AI model: ${Math.round(e.loaded * 100)}%`;
        });
      },
    });
    const prompt = `Product: ${current.product.title}\n\nPage text and reviews:\n${current.digest || "(no reviews found on the page)"}`;
    out.textContent = "";
    for await (const chunk of session.promptStreaming(prompt)) out.textContent += chunk;
    session.destroy();
  } catch (e) {
    out.textContent = "Couldn't create the summary on this computer. Store links still work.";
    console.warn(e);
  } finally {
    btn.disabled = false;
  }
}

$("summarise").addEventListener("click", summarise);
$("refresh").addEventListener("click", load);
$("save").addEventListener("click", async () => {
  await chrome.storage.sync.set({ ids: { amazon: $("amazon-id").value.trim(), flipkart: $("flipkart-id").value.trim() } });
  $("saved").textContent = "Saved. New links will use these IDs.";
  load();
});
$("show-bar").addEventListener("click", async () => {
  await chrome.storage.local.set({ hidden: false });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) chrome.tabs.sendMessage(tab.id, { type: "dealsathi:show" }).catch(() => {});
  $("saved").textContent = "The compare bar will show on product pages again.";
});

ids().then((v) => {
  $("amazon-id").value = v.amazon || "";
  $("flipkart-id").value = v.flipkart || "";
});
chrome.tabs.onActivated.addListener(load);
chrome.tabs.onUpdated.addListener((_id, info) => {
  if (info.status === "complete") load();
});
load();
