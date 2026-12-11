import test from "node:test";
import assert from "node:assert/strict";
import "../src/match.js";
const { score, rank } = globalThis.DealSathiMatch;

test("same product scores high, variants and accessories score low", () => {
  assert.equal(score("Apple iPhone 16 128GB", "Apple iPhone 16 (Black, 128 GB)"), 1);
  assert.ok(score("Apple iPhone 16 128GB", "Apple iPhone 16 Pro (128 GB)") < 0.6);
  assert.ok(score("Apple iPhone 16 128GB", "Apple iPhone 16 (Black, 256 GB)") < 0.6);
  assert.ok(score("Apple iPhone 16", "Spigen case for iPhone 16 Back Cover") < 0.6);
  assert.ok(score("Samsung Galaxy S24 FE", "Samsung Galaxy S26 FE 5G 256 GB") < 0.6);
  assert.ok(score("Sony WH-1000XM5", "Sony WH-1000XM6 headphones") < 0.6);
});

test("rank keeps matches, best first then cheapest", () => {
  const r = rank("iPhone 17 256GB", [
    { title: "Apple iPhone 17 Pro 256 GB", price: 124990 },
    { title: "Apple iPhone 17 256 GB, White", price: 99900 },
    { title: "Apple iPhone 17 (Black, 256 GB)", price: 89100 },
  ]);
  assert.deepEqual(r.map((x) => x.price), [89100, 99900]);
});
