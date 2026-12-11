// Prices for any product without the extension, from Google Shopping (India) through a
// search API with a free tier. Set SERPAPI_API_KEY (250 free searches a month) or
// SERPER_API_KEY (2,500 free queries once). Results are cached for a day to save quota.
import { bestPerStore, type Raw } from "@/lib/shopping";

export const runtime = "nodejs";

const cache = new Map<string, { at: number; body: unknown }>();
const DAY = 24 * 60 * 60 * 1000;

function toNumber(v: unknown): number {
  if (typeof v === "number") return Math.round(v);
  if (typeof v !== "string") return 0;
  const m = /([\d,]+(?:\.\d+)?)/.exec(v);
  return m ? Math.round(parseFloat(m[1].replace(/,/g, ""))) : 0;
}

async function fromSerpApi(q: string, key: string): Promise<Raw[]> {
  const u = new URL("https://serpapi.com/search.json");
  u.search = new URLSearchParams({ engine: "google_shopping", q, gl: "in", hl: "en", google_domain: "google.co.in", location: "India", api_key: key }).toString();
  const res = await fetch(u, { cache: "no-store" });
  if (!res.ok) throw new Error(`SerpApi ${res.status}`);
  const data = (await res.json()) as { shopping_results?: Record<string, unknown>[] };
  return (data.shopping_results || []).map((r) => ({
    store: String(r.source || ""),
    title: String(r.title || ""),
    price: toNumber(r.extracted_price ?? r.price),
    url: String(r.product_link || r.link || ""),
    img: r.thumbnail ? String(r.thumbnail) : undefined,
  }));
}

async function fromSerper(q: string, key: string): Promise<Raw[]> {
  const res = await fetch("https://google.serper.dev/shopping", {
    method: "POST",
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ q, gl: "in", hl: "en", location: "India" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Serper ${res.status}`);
  const data = (await res.json()) as { shopping?: Record<string, unknown>[] };
  return (data.shopping || []).map((r) => ({
    store: String(r.source || ""),
    title: String(r.title || ""),
    price: toNumber(r.price),
    url: String(r.link || ""),
    img: r.imageUrl ? String(r.imageUrl) : undefined,
  }));
}

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 120);
  if (!q) return Response.json({ error: "missing q" }, { status: 400 });
  const serpapi = process.env.SERPAPI_API_KEY;
  const serper = process.env.SERPER_API_KEY;
  if (!serpapi && !serper) return Response.json({ configured: false, offers: [] });

  const key = q.toLowerCase().replace(/\s+/g, " ");
  const hit = cache.get(key);
  const headers = { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" };
  if (hit && Date.now() - hit.at < DAY) return Response.json(hit.body, { headers });
  try {
    const raw = serpapi ? await fromSerpApi(q, serpapi) : await fromSerper(q, serper!);
    const body = { configured: true, q, offers: bestPerStore(q, raw), at: new Date().toISOString() };
    cache.set(key, { at: Date.now(), body });
    return Response.json(body, { headers });
  } catch (e) {
    return Response.json({ configured: true, error: String(e), offers: [] }, { status: 502 });
  }
}
