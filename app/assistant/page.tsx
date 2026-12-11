"use client";

import { useEffect, useRef, useState } from "react";
import { extractPicks, formatInr, goHref, visibleText, type Pick } from "@/lib/picks";
import { STORE_NAMES } from "@/lib/links";

type Turn = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "Best phone under ₹20,000 for camera",
  "Laptop for college coding, budget ₹60k",
  "Wireless earbuds under ₹3,000 for the gym",
  "Which 1.5 ton AC should I buy for Delhi summers?",
];

const STORAGE_KEY = "dealsathi-chat-v1";

export default function Assistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setTurns(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    if (!busy) localStorage.setItem(STORAGE_KEY, JSON.stringify(turns.slice(-20)));
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Turn[] = [...turns, { role: "user", content: q }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setInput("");
    setError("");
    setStatus("Thinking…");
    setBusy(true);

    let reply = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as { t: string; v?: string };
          if (ev.t === "text" && ev.v) {
            reply += ev.v;
            setStatus("");
            setTurns([...history, { role: "assistant", content: reply }]);
          } else if (ev.t === "status" && ev.v) {
            setStatus(ev.v);
          } else if (ev.t === "error" && ev.v) {
            setError(ev.v);
          }
        }
      }
    } catch {
      setError("Couldn't reach DealSathi. Check your connection and send again.");
    } finally {
      setBusy(false);
      setStatus("");
      if (!reply) setTurns(history);
    }
  }

  function startOver() {
    setTurns([]);
    setError("");
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="shell">
      <header className="bar">
        <a className="mark" href="/">DealSathi</a>
        <span className="barlinks">
          <a className="barlink" href="/">
            Compare prices
          </a>
          <a className="barlink" href="/extension">
            Chrome extension
          </a>
          {turns.length > 0 && (
            <button className="ghost" onClick={startOver} disabled={busy}>
              New chat
            </button>
          )}
        </span>
      </header>

      <main className="thread" aria-live="polite">
        {turns.length === 0 ? (
          <section className="hello">
            <h1>Tell me what you want to buy.</h1>
            <p>
              Tell me what you need and your budget. I'll show what to check before buying and open
              Amazon, Flipkart, Croma and other stores already filtered to your budget.
            </p>
            <div className="starters">
              {STARTERS.map((s) => (
                <button key={s} className="starter" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </section>
        ) : (
          turns.map((t, i) =>
            t.role === "user" ? (
              <p key={i} className="you">
                {t.content}
              </p>
            ) : (
              <Answer key={i} text={t.content} done={!(busy && i === turns.length - 1)} />
            ),
          )
        )}
        {status && <p className="status">{status}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </main>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <label htmlFor="q" className="sr-only">
          What do you want to buy?
        </label>
        <input
          id="q"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. a washing machine for a family of 4"
          autoComplete="off"
          maxLength={1000}
        />
        <button type="submit" disabled={busy || !input.trim()}>
          Ask
        </button>
      </form>
    </div>
  );
}

function Answer({ text, done }: { text: string; done: boolean }) {
  const prose = visibleText(text);
  const picks = done ? extractPicks(text) : [];
  return (
    <article className="answer">
      <Prose text={prose} />
      {picks.length > 0 && (
        <div className="tags">
          {picks.map((p, i) => (
            <PriceTag key={i} pick={p} />
          ))}
        </div>
      )}
      {picks.length > 0 && (
        <p className="fine">Prices change often. Tap a store to see today's price. Links may earn us a small commission.</p>
      )}
    </article>
  );
}

function PriceTag({ pick }: { pick: Pick }) {
  return (
    <div className="tag">
      <span className="hole" aria-hidden />
      <h3>{pick.name}</h3>
      {pick.why && <p className="why">{pick.why}</p>}
      {pick.priceInr && (
        <p className="price">
          {formatInr(pick.priceInr)}
          {pick.priceSource && (
            <span className="seen">
              {" "}
              seen on{" "}
              {pick.priceUrl ? (
                <a href={pick.priceUrl} target="_blank" rel="noopener noreferrer">
                  {pick.priceSource}
                </a>
              ) : (
                pick.priceSource
              )}
            </span>
          )}
        </p>
      )}
      <div className="stores">
        {pick.stores.map((s) => (
          <a
            key={s}
            className="store"
            href={goHref(s, pick)}
            target="_blank"
            rel="noopener noreferrer sponsored"
          >
            {STORE_NAMES[s]}
          </a>
        ))}
      </div>
    </div>
  );
}

// Minimal, safe markdown: paragraphs, numbered/bulleted lines and **bold**. No HTML injection.
function Prose({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter(Boolean);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*(\d+\.|[-*])\s+/.test(l))) {
          const ordered = /^\s*\d+\./.test(lines[0]);
          const items = lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*(\d+\.|[-*])\s+/, ""))}</li>);
          return ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>;
        }
        return <p key={i}>{inline(b)}</p>;
      })}
    </>
  );
}

function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith("_") && part.endsWith("_")) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}
