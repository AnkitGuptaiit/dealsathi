// Product-matching eval: does DealSathi keep the same product and drop variants,
// accessories and bundles? Usage: node --experimental-strip-types evals/match/run.mjs [v1|v2]
import { readFileSync } from "node:fs";
const which = process.argv[2] || "v1";
const mod = await import(which === "v2" ? "../../lib/match.ts" : "./match-v1.ts");
const score = mod.matchScore;
const THRESHOLD = 0.6;
const cases = readFileSync(new URL(process.argv[3] || "./cases.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l));
let tp = 0, fp = 0, tn = 0, fn = 0;
const errors = [];
for (const c of cases) {
  const s = score(c.query, c.title);
  const kept = s >= THRESHOLD;
  if (kept && c.same) tp++;
  else if (kept && !c.same) { fp++; errors.push({ type: "wrong product kept", ...c, s }); }
  else if (!kept && !c.same) tn++;
  else { fn++; errors.push({ type: "right product dropped", ...c, s }); }
}
const pct = (x) => (100 * x).toFixed(0) + "%";
console.log(`Matcher ${which}: ${cases.length} cases`);
console.log(`Precision ${pct(tp / (tp + fp))} (of listings kept, share that were the right product)`);
console.log(`Recall    ${pct(tp / (tp + fn))} (of right listings, share kept)`);
console.log(`Accuracy  ${pct((tp + tn) / cases.length)}  | kept right ${tp}, kept wrong ${fp}, dropped right ${fn}, dropped wrong ${tn}`);
for (const e of errors) console.log(`- [${e.type}] #${e.id} ${e.kind}: "${e.query}" vs "${e.title.slice(0, 80)}" score ${e.s.toFixed(2)}`);
