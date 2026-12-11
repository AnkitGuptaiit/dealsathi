"use client";

import { useEffect, useRef, useState } from "react";
import { formatInr } from "@/lib/picks";
import { storeSearchUrl } from "@/lib/links";
import { findSnapshot } from "@/lib/snapshots";
import type { ShopOffer } from "@/lib/shopping";
import { compareStores, pingExtension, type StoreResult, COMPARE_STORES } from "@/lib/extension";

const EXAMPLES = ["iPhone 17 256GB", "Sony WH-1000XM5", "MacBook Air M5", "boAt Airdopes 148 Gen 2"];

type ExtState = "checking" | "missing" | "ready";

export default function Compare() {
  const [ext, setExt] = useState<ExtState>("checking");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Record<string, StoreResult>>({});
  const [busy, setBusy] = useState(false);
  const stop = useRef<() => void>(() => {});

  useEffect(() => {
    pingExtension().then((ok) => {
      setExt(ok ? "ready" : "missing");
      const q = new URLSearchParams(location.search).get("q");
      if (q) {
        setInput(q);
        if (ok) run(q);
        else setQuery(q);
      }
    });
    return () => stop.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function run(text: string) {
    const q = text.trim();
    if (!q) return;
    stop.current();
    setQuery(q);
    setResults({});
    history.replaceState(null, "", `/?q=${encodeURIComponent(q)}`);
    if (ext === "missing") {
      requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }
    setBusy(true);
    stop.current = compareStores(
      q,
      (r) => setResults((prev) => ({ ...prev, [r.store]: r })),
      () => setBusy(false),
    );
  }

  const found = Object.values(results)
    .filter((r) => r.best)
    .sort((a, b) => a.best!.price - b.best!.price);
  const lowest = found[0]?.best?.price ?? 0;
  const highest = found[found.length - 1]?.best?.price ?? 0;
  const lead = found[0]?.best;
  const missing = COMPARE_STORES.filter((s) => results[s.id] && !results[s.id].best);
  const waiting = COMPARE_STORES.filter((s) => !results[s.id]);

  return (
    <div className="shell">
      <header className="bar flat">
        <a className="mark" href="/">
          DealSathi
        </a>
        <span className="barlinks">
          <a className="barlink" href="/assistant">
            Ask for advice
          </a>
          <a className="barlink" href="/extension">
            Extension
          </a>
        </span>
      </header>

      <main className="compare">
        <section className="search">
          <h1>One search. Every store&rsquo;s price.</h1>
          <p className="lede">
            Type a product. DealSathi checks Amazon, Flipkart, Croma and Reliance Digital at the same time and lines up
            the prices for the same item, cheapest first.
          </p>
          <form
            className="searchbox"
            onSubmit={(e) => {
              e.preventDefault();
              run(input);
            }}
          >
            <label htmlFor="q" className="sr-only">
              Product to compare
            </label>
            <input
              id="q"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. iPhone 17 256GB"
              autoComplete="off"
              maxLength={120}
            />
            <button type="submit" disabled={!input.trim() || busy}>
              Compare
            </button>
          </form>
          <p className="examples">
            Try:{" "}
            {EXAMPLES.map((e, i) => (
              <span key={e}>
                <button
                  className="linkish"
                  onClick={() => {
                    setInput(e);
                    run(e);
                  }}
                >
                  {e}
                </button>
                {i < EXAMPLES.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>
        </section>

        {ext === "missing" && query && <Offline query={query} />}
        {ext === "missing" && <NeedsExtension />}

        {ext === "ready" && query && (
          <section className="board" aria-live="polite" aria-busy={busy}>
            {lead && (
              <div className="product">
                {(found.find((r) => r.best?.img)?.best?.img) && (
                  <img
                    src={found.find((r) => r.best?.img)!.best!.img}
                    alt=""
                    width={96}
                    height={96}
                    referrerPolicy="no-referrer"
                    onError={(e) => (e.currentTarget.style.display = "none")}
                  />
                )}
                <div>
                  <p className="for">Results for &ldquo;{query}&rdquo;</p>
                  <h2>{lead.title}</h2>
                  {found.length > 1 && highest > lowest && (
                    <p className="spread">
                      Prices differ by <strong>{formatInr(highest - lowest)}</strong> across {found.length} stores.
                    </p>
                  )}
                </div>
              </div>
            )}
            {!lead && !busy && <p className="empty">No store had a close match for &ldquo;{query}&rdquo;. Try adding the brand or model number.</p>}

            <ol className="ladder">
              {found.map((r, i) => (
                <li key={r.store} className={i === 0 ? "rung low" : "rung"}>
                  <span className="who">{r.name}</span>
                  <span className="track" aria-hidden>
                    <span className="fill" style={{ width: `${Math.max(18, (r.best!.price / highest) * 100)}%` }} />
                  </span>
                  <span className="amt">
                    {formatInr(r.best!.price)}
                    {i === 0 ? (
                      found.length > 1 && <em className="flag">Lowest</em>
                    ) : (
                      <small>+{formatInr(r.best!.price - lowest)}</small>
                    )}
                  </span>
                  <a className="buy" href={r.best!.url} target="_blank" rel="noopener noreferrer sponsored">
                    Buy on {r.name}
                  </a>
                  <span className="listing" title={r.best!.title}>
                    {r.best!.title}
                  </span>
                </li>
              ))}
              {waiting.map((s) => (
                <li key={s.id} className="rung wait">
                  <span className="who">{s.name}</span>
                  <span className="track" aria-hidden>
                    <span className="fill" />
                  </span>
                  <span className="amt">checking…</span>
                </li>
              ))}
            </ol>

            {missing.length > 0 && (
              <p className="also">
                Not matched:{" "}
                {missing.map((s, i) => (
                  <span key={s.id}>
                    <a href={results[s.id].searchUrl} target="_blank" rel="noopener noreferrer sponsored">
                      search {s.name}
                    </a>
                    {results[s.id].status === "blocked" ? " (store asked for a check)" : ""}
                    {i < missing.length - 1 ? ", " : ""}
                  </span>
                ))}
              </p>
            )}
            {!busy && found.length > 0 && (
              <p className="fine">
                Prices are read live from each store&rsquo;s search page by your browser, just now. Bank and exchange
                offers aren&rsquo;t included. Links may earn us a small commission.
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function Offline({ query }: { query: string }) {
  const snap = findSnapshot(query);
  if (snap) {
    const rows = [...snap.prices].sort((a, b) => a.price - b.price);
    const lowest = rows[0].price;
    const highest = rows[rows.length - 1].price;
    return (
      <section className="board" id="results">
        <div className="product">
          <div>
            <p className="for">Prices we checked on {snap.checked}</p>
            <h2>{snap.product}</h2>
            <p className="spread">
              {rows.length > 1 ? (
                <>
                  Prices differed by <strong>{formatInr(highest - lowest)}</strong> across {rows.length} stores.{" "}
                </>
              ) : (
                <>Only {rows[0].name} had this exact model. </>
              )}
              Install the extension below to see today&rsquo;s prices.
            </p>
          </div>
        </div>
        <ol className="ladder">
          {rows.map((r, i) => (
            <li key={r.store} className={i === 0 ? "rung low" : "rung"}>
              <span className="who">{r.name}</span>
              <span className="track" aria-hidden>
                <span className="fill" style={{ width: `${Math.max(18, (r.price / highest) * 100)}%` }} />
              </span>
              <span className="amt">
                {formatInr(r.price)}
                {i === 0 ? rows.length > 1 && <em className="flag">Lowest</em> : <small>+{formatInr(r.price - lowest)}</small>}
              </span>
              <a className="buy" href={storeSearchUrl(r.store, query)} target="_blank" rel="noopener noreferrer sponsored">
                Open {r.name}
              </a>
              <span className="listing">{r.title}</span>
            </li>
          ))}
        </ol>
        {COMPARE_STORES.some((s) => !rows.find((r) => r.store === s.id)) && (
          <p className="also">
            Not listed or a different model on:{" "}
            {COMPARE_STORES.filter((s) => !rows.find((r) => r.store === s.id)).map((s, i, arr) => (
              <span key={s.id}>
                <a href={storeSearchUrl(s.id, query)} target="_blank" rel="noopener noreferrer sponsored">
                  {s.name}
                </a>
                {i < arr.length - 1 ? ", " : ""}
              </span>
            ))}
            {" "}(Amazon prices need the extension)
          </p>
        )}
      </section>
    );
  }
  return <ShoppingResults query={query} />;
}

function ShoppingResults({ query }: { query: string }) {
  const [state, setState] = useState<{ q: string; status: "loading" | "done"; offers: ShopOffer[] }>({
    q: query,
    status: "loading",
    offers: [],
  });
  useEffect(() => {
    let live = true;
    setState({ q: query, status: "loading", offers: [] });
    fetch(`/api/prices?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then((d: { offers?: ShopOffer[] }) => live && setState({ q: query, status: "done", offers: d.offers || [] }))
      .catch(() => live && setState({ q: query, status: "done", offers: [] }));
    return () => {
      live = false;
    };
  }, [query]);

  if (state.status === "loading" || state.q !== query) {
    return (
      <section className="board" id="results" aria-busy="true">
        <p className="for">Results for &ldquo;{query}&rdquo;</p>
        <p className="spread">Looking up prices across Indian stores…</p>
      </section>
    );
  }
  const offers = state.offers;
  if (offers.length) {
    const lowest = offers[0].price;
    const highest = offers[offers.length - 1].price;
    return (
      <section className="board" id="results">
        <div className="product">
          <div>
            <p className="for">Prices from Google Shopping India, today</p>
            <h2>{offers[0].title}</h2>
            {offers.length > 1 && (
              <p className="spread">
                Prices differ by <strong>{formatInr(highest - lowest)}</strong> across {offers.length} stores.
              </p>
            )}
          </div>
        </div>
        <ol className="ladder">
          {offers.map((o, i) => (
            <li key={o.store + i} className={i === 0 ? "rung low" : "rung"}>
              <span className="who">{o.store}</span>
              <span className="track" aria-hidden>
                <span className="fill" style={{ width: `${Math.max(18, (o.price / highest) * 100)}%` }} />
              </span>
              <span className="amt">
                {formatInr(o.price)}
                {i === 0 ? offers.length > 1 && <em className="flag">Lowest</em> : <small>+{formatInr(o.price - lowest)}</small>}
              </span>
              <a className="buy" href={o.url} target="_blank" rel="noopener noreferrer">
                View deal
              </a>
              <span className="listing" title={o.title}>
                {o.title}
              </span>
            </li>
          ))}
        </ol>
        <p className="fine">Updated about once a day. The extension below reads each store live.</p>
      </section>
    );
  }
  return (
    <section className="board" id="results">
      <p className="for">Results for &ldquo;{query}&rdquo;</p>
      <h2 className="offline-h">We haven&rsquo;t checked this product yet</h2>
      <p className="spread">
        Install the free extension below and this page fills with live prices from all 4 stores. For now, open the
        search in each store:
      </p>
      <div className="storebtns">
        {COMPARE_STORES.map((s) => (
          <a key={s.id} className="buy" href={storeSearchUrl(s.id, query)} target="_blank" rel="noopener noreferrer sponsored">
            {s.name}
          </a>
        ))}
      </div>
    </section>
  );
}

function NeedsExtension() {
  return (
    <section className="needs">
      <h2>See live prices from all 4 stores on this page</h2>
      <p>
        Stores don&rsquo;t share prices with other websites, so DealSathi reads them through a small free extension in
        your own Chrome, Edge or Brave on a computer. Nothing is sent to our server. Setup takes 2 minutes:
      </p>
      <ol className="steps">
        <li>
          <a href="/dealsathi-extension.zip" download>
            Download the extension
          </a>{" "}
          and unzip it.
        </li>
        <li>
          Open <code>chrome://extensions</code> and turn on Developer mode (top right).
        </li>
        <li>Click Load unpacked and pick the unzipped folder.</li>
        <li>Reload this page and press Compare.</li>
      </ol>
      <p className="fine">
        Installed an older DealSathi? Remove it first, it can&rsquo;t talk to this page. Not on a computer?{" "}
        <a href="/assistant">Ask for buying advice</a> instead.
      </p>
    </section>
  );
}
