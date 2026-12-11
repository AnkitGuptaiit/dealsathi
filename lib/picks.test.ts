import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPicks, visibleText, formatInr } from "./picks.ts";
import { storeSearchUrl } from "./links.ts";

const msg = `Here are my top picks.

\`\`\`picks
[{"name":"Phone A 8GB/128GB","why":"Best camera","price_inr":18999.4,"price_source":"Amazon.in","price_url":"https://www.amazon.in/x","stores":["amazon","flipkart","bogus"]},
 {"name":"","why":"no name"},
 {"name":"Phone B","why":"Battery","price_url":"javascript:alert(1)","stores":[]}]
\`\`\``;

test("visibleText hides the picks block, also mid-stream", () => {
  assert.equal(visibleText(msg), "Here are my top picks.");
  assert.equal(visibleText("Thinking about it ```pic"), "Thinking about it ```pic");
  assert.equal(visibleText("Done.\n```picks\n[{\"na"), "Done.");
});

test("extractPicks validates entries", () => {
  const picks = extractPicks(msg);
  assert.equal(picks.length, 2);
  assert.equal(picks[0].priceInr, 18999);
  assert.deepEqual(picks[0].stores, ["amazon", "flipkart"]);
  assert.equal(picks[1].priceUrl, undefined);
  assert.deepEqual(picks[1].stores, ["amazon", "flipkart"]);
});

test("extractPicks tolerates bad JSON and missing block", () => {
  assert.deepEqual(extractPicks("no block"), []);
  assert.deepEqual(extractPicks("```picks\n{oops\n```"), []);
  assert.deepEqual(extractPicks("```picks\n[{\"name\":\"x\""), []);
});

test("affiliate IDs are added to search links", () => {
  assert.equal(
    storeSearchUrl("amazon", "Phone A", { amazonTag: "me-21" }),
    "https://www.amazon.in/s?k=Phone%20A&tag=me-21",
  );
  assert.equal(storeSearchUrl("flipkart", "Phone A"), "https://www.flipkart.com/search?q=Phone%20A");
  assert.equal(storeSearchUrl("myntra", "Nike Shoes"), "https://www.myntra.com/nike-shoes");
});

test("formatInr uses Indian grouping", () => {
  assert.equal(formatInr(129999), "₹1,29,999");
});

import { quickReply, parseBudget, plan } from "./offline.ts";
import { goHref } from "./picks.ts";

test("parseBudget understands Indian ways of writing money", () => {
  assert.deepEqual(parseBudget("best phone under ₹20,000 for camera"), { maxInr: 20000 });
  assert.deepEqual(parseBudget("laptop budget 60k"), { maxInr: 60000 });
  assert.deepEqual(parseBudget("earbuds under rs 3000"), { maxInr: 3000 });
  assert.deepEqual(parseBudget("tv 30k to 45k"), { minInr: 30000, maxInr: 45000 });
  assert.deepEqual(parseBudget("fridge around 1 lakh"), { minInr: 80000, maxInr: 115000 });
  assert.deepEqual(parseBudget("which 1.5 ton AC for Delhi"), {});
});

test("plan picks category and use", () => {
  const p = plan("Which 1.5 ton AC should I buy for Delhi summers?");
  assert.equal(p.category?.id, "ac");
  assert.equal(p.use?.label, "1.5 ton");
  assert.equal(plan("Laptop for college coding").use?.label, "coding and college");
});

test("quickReply produces valid picks with budget filters", () => {
  const r = quickReply("Best phone under ₹20,000 for camera");
  const picks = extractPicks(r);
  assert.equal(picks.length, 2);
  assert.equal(picks[0].maxInr, 20000);
  assert.equal(picks[0].query, "smartphone OIS camera");
  assert.match(visibleText(r), /Quick mode/);
  assert.equal(extractPicks(quickReply("a nice teapot")).length, 1);
});

test("price filters reach store URLs", () => {
  const picks = extractPicks(quickReply("earbuds under 3k"));
  assert.equal(goHref("amazon", picks[0]), "/go?s=amazon&q=wireless+earbuds&max=3000");
  assert.equal(
    storeSearchUrl("amazon", "earbuds", {}, { maxInr: 3000 }),
    "https://www.amazon.in/s?k=earbuds&rh=p_36:-300000",
  );
  assert.equal(
    storeSearchUrl("flipkart", "tv", {}, { minInr: 30000, maxInr: 45000 }),
    "https://www.flipkart.com/search?q=tv&p%5B%5D=facets.price_range.from%3D30000&p%5B%5D=facets.price_range.to%3D45000",
  );
});

import { findSnapshot } from "./snapshots.ts";
test("snapshot lookup matches only the same product", () => {
  assert.equal(findSnapshot("Sony WH-1000XM5")?.product, "Sony WH-1000XM5 headphones");
  assert.equal(findSnapshot("iphone 17 256 gb")?.product, "Apple iPhone 17 (256 GB)");
  assert.equal(findSnapshot("iPhone 17 Pro 256GB"), null);
  assert.equal(findSnapshot("MacBook Air M3")?.product, "Apple MacBook Air M3 (16 GB, 256 GB)");
  assert.equal(findSnapshot("MacBook Air M5 24GB 1TB"), null);
  assert.equal(findSnapshot("Dell XPS 13"), null);
});

import { bestPerStore } from "./shopping.ts";
test("bestPerStore keeps one same-product offer per store, cheapest first", () => {
  const r = bestPerStore("iPhone 14 256GB", [
    { store: "Flipkart", title: "Apple iPhone 14 (Blue, 256 GB)", price: 64999, url: "https://a" },
    { store: "Flipkart", title: "Apple iPhone 14 (Black, 256 GB)", price: 63999, url: "https://b" },
    { store: "Croma", title: "Apple iPhone 14 Plus 256GB", price: 70000, url: "https://c" },
    { store: "Vijay Sales", title: "Apple iPhone 14 256GB Midnight", price: 62990, url: "https://d" },
    { store: "Amazon.in", title: "iPhone 14 case cover", price: 299, url: "https://e" },
  ]);
  assert.deepEqual(r.map((o) => [o.store, o.price]), [["Vijay Sales", 62990], ["Flipkart", 63999]]);
});
