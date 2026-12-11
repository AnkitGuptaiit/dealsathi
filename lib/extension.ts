// Talks to the DealSathi Chrome extension, which reads prices from the stores in the
// visitor's own browser (stores don't let other websites read their pages).
import type { StoreId } from "./links";

export const EXTENSION_ID = "gemjbmghhfdblopohlnfbofdalfghmmn";

export const COMPARE_STORES: { id: StoreId; name: string }[] = [
  { id: "amazon", name: "Amazon" },
  { id: "flipkart", name: "Flipkart" },
  { id: "croma", name: "Croma" },
  { id: "reliance", name: "Reliance Digital" },
];

export interface Listing {
  title: string;
  price: number;
  url: string;
  img?: string;
  match?: number;
}

export interface StoreResult {
  store: StoreId;
  name: string;
  status: "ok" | "nomatch" | "none" | "blocked" | "error";
  best: Listing | null;
  others: Listing[];
  searchUrl: string;
}

type ChromeRuntime = {
  sendMessage: (id: string, msg: unknown, cb: (r: unknown) => void) => void;
  connect: (id: string, info: { name: string }) => {
    postMessage: (m: unknown) => void;
    disconnect: () => void;
    onMessage: { addListener: (f: (m: { type: string; result?: StoreResult }) => void) => void };
    onDisconnect: { addListener: (f: () => void) => void };
  };
  lastError?: unknown;
};

function runtime(): ChromeRuntime | null {
  const c = (globalThis as unknown as { chrome?: { runtime?: ChromeRuntime } }).chrome;
  return c?.runtime?.sendMessage ? c.runtime : null;
}

/** Resolves true when the extension is installed and answering. */
export function pingExtension(timeoutMs = 1500): Promise<boolean> {
  const rt = runtime();
  if (!rt) return Promise.resolve(false);
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), timeoutMs);
    try {
      rt.sendMessage(EXTENSION_ID, { type: "ping" }, (r) => {
        clearTimeout(t);
        void rt.lastError;
        resolve(!!(r && (r as { ok?: boolean }).ok));
      });
    } catch {
      clearTimeout(t);
      resolve(false);
    }
  });
}

/** Streams one result per store as each finishes. Returns a function that stops listening. */
export function compareStores(q: string, onResult: (r: StoreResult) => void, onDone: () => void): () => void {
  const rt = runtime();
  if (!rt) {
    onDone();
    return () => {};
  }
  let finished = false;
  const finish = () => {
    if (!finished) {
      finished = true;
      onDone();
    }
  };
  const port = rt.connect(EXTENSION_ID, { name: "dealsathi-compare" });
  port.onMessage.addListener((m) => {
    if (m.type === "result" && m.result) onResult(m.result);
    if (m.type === "done" || m.type === "error") {
      finish();
      port.disconnect();
    }
  });
  port.onDisconnect.addListener(finish);
  port.postMessage({ type: "compare", q });
  return () => {
    finished = true;
    try {
      port.disconnect();
    } catch {}
  };
}
