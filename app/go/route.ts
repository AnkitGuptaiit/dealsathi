import { isStoreId, storeSearchUrl } from "@/lib/links";

// Redirects to a store search with our affiliate ID, and logs the click.
// Click-outs are the product's main success metric, so every store link goes through here.
export function GET(req: Request) {
  const url = new URL(req.url);
  const store = url.searchParams.get("s");
  const q = (url.searchParams.get("q") ?? "").slice(0, 140);
  if (!isStoreId(store) || !q.trim()) {
    return Response.json({ error: "Unknown store or empty query" }, { status: 400 });
  }
  console.log(JSON.stringify({ event: "click_out", store, q, at: new Date().toISOString() }));
  const num = (k: string) => {
    const v = Number(url.searchParams.get(k));
    return Number.isFinite(v) && v > 0 && v < 1e8 ? v : undefined;
  };
  const target = storeSearchUrl(
    store,
    q,
    {
      amazonTag: process.env.AMAZON_ASSOCIATE_TAG || undefined,
      flipkartId: process.env.FLIPKART_AFFILIATE_ID || undefined,
    },
    { minInr: num("min"), maxInr: num("max") },
  );
  return Response.redirect(target, 302);
}
