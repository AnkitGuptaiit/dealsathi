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
