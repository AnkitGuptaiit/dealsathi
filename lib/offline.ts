// Keyless "quick mode": no AI call. Reads the budget and product type from the question,
// then answers with evergreen buying tips and budget-filtered searches across stores.
// No prices or products are invented; every link opens a live store search.

import type { StoreId } from "./links.ts";

interface Category {
  id: string;
  label: string; // plural, used in sentences: "phones"
  match: RegExp;
  query: string; // base store search term
  stores: StoreId[];
  tips: string[];
  uses?: { match: RegExp; label: string; query: string; tip: string; title?: string }[];
}

const ELECTRONICS: StoreId[] = ["amazon", "flipkart", "croma", "reliance", "tatacliq"];
const FASHION: StoreId[] = ["myntra", "ajio", "amazon", "flipkart", "tatacliq"];

export const CATEGORIES: Category[] = [
  {
    id: "phone",
    label: "phones",
    match: /\b(phone|mobile|smartphone|iphone|android)s?\b/i,
    query: "smartphone",
    stores: ELECTRONICS,
    tips: [
      "Check how many years of Android or iOS updates the brand promises; 4+ years keeps the phone safe longer.",
      "For cameras, a main sensor with OIS (optical stabilisation) matters more than the megapixel number.",
      "8 GB RAM and 128 GB storage is a comfortable minimum for most people today.",
      "Compare the same variant (RAM, storage, colour) across stores; prices often differ by variant, not by store.",
    ],
    uses: [
      { match: /camera|photo|video|selfie/i, label: "camera", query: "smartphone OIS camera", tip: "Look at sample photos in low light in reviews; that's where budget phones differ most." },
      { match: /gam(e|ing)|bgmi|pubg/i, label: "gaming", query: "gaming smartphone", tip: "For gaming, check the processor, a 120 Hz screen and reviews that mention heating." },
      { match: /battery/i, label: "battery life", query: "smartphone 6000mAh", tip: "5000 mAh or more plus 33 W+ charging covers a full day of heavy use." },
    ],
  },
  {
    id: "laptop",
    label: "laptops",
    match: /\b(laptop|notebook|macbook)s?\b/i,
    query: "laptop",
    stores: ELECTRONICS,
    tips: [
      "16 GB RAM is worth paying for; 8 GB feels slow within a year or two.",
      "Pick an SSD of 512 GB or more, and check if RAM is upgradeable.",
      "A 300+ nit screen is noticeably better for daytime use.",
      "Look for student offers and bank card offers on the store page before you pay.",
    ],
    uses: [
      { match: /cod(e|ing)|programm|develop|college|student/i, label: "coding and college", query: "laptop 16GB RAM 512GB SSD", tip: "For coding, a good keyboard and 16 GB RAM matter more than a graphics card." },
      { match: /gam(e|ing)/i, label: "gaming", query: "gaming laptop RTX", tip: "For gaming, check the graphics card model and reviews on cooling and fan noise." },
      { match: /office|work|business/i, label: "office work", query: "thin and light laptop", tip: "For office use, weight under 1.5 kg and 8+ hours of battery make the biggest difference." },
    ],
  },
  {
    id: "earbuds",
    label: "earbuds",
    match: /\b(earbuds?|earphones?|tws|headphones?|neckband)\b/i,
    query: "wireless earbuds",
    stores: ["amazon", "flipkart", "croma", "reliance"],
    tips: [
      "ANC (active noise cancellation) helps a lot on commutes; check reviews, since budget ANC varies.",
      "Look for Bluetooth 5.3 and low-latency mode if you watch videos or game.",
      "An IPX4 or higher rating means they survive sweat and light rain.",
    ],
    uses: [
      { match: /gym|run|sport|workout/i, label: "the gym", query: "wireless earbuds IPX5 sports", tip: "For the gym, a secure fit and IPX5 or higher matter more than sound tuning." },
      { match: /call|mic|meeting/i, label: "calls", query: "earbuds ENC mic calls", tip: "For calls, look for multi-mic ENC and read reviews about mic quality outdoors." },
    ],
  },
  {
    id: "ac",
    label: "air conditioners",
    match: /\b(ac|a\.c\.|air ?conditioners?)\b/i,
    query: "split AC",
    stores: ["amazon", "flipkart", "croma", "reliance", "tatacliq"],
    tips: [
      "Inverter ACs cost more upfront but save a lot on the electricity bill in long Indian summers.",
      "A 5-star rating pays back if you run the AC more than 8 hours a day.",
      "Pick copper condenser coils; they last longer and are easier to repair.",
      "Check if installation is free and what the compressor warranty is (often 5 to 10 years).",
    ],
    uses: [
      { match: /1\.5\s*ton/i, label: "1.5 ton", title: "1.5 ton inverter ACs", query: "1.5 ton inverter split AC", tip: "1.5 ton suits rooms of roughly 120 to 180 sq ft." },
      { match: /\b1\s*ton/i, label: "1 ton", title: "1 ton inverter ACs", query: "1 ton inverter split AC", tip: "1 ton suits rooms up to roughly 120 sq ft." },
      { match: /delhi|hot|heat|summer/i, label: "very hot cities", query: "inverter split AC 52 degree cooling", tip: "In very hot cities, check the AC is rated to cool at outside temperatures of 50°C or more." },
    ],
  },
  {
    id: "tv",
    label: "TVs",
    match: /\b(tv|television|smart tv)s?\b/i,
    query: "smart TV",
    stores: ELECTRONICS,
    tips: [
      "Sit about 1.5 times the screen size away; a 43-inch TV suits most bedrooms, 55-inch most living rooms.",
      "4K matters at 50 inches and above; below that, Full HD is fine.",
      "Google TV or webOS get app updates longer than lesser-known systems.",
    ],
  },
  {
    id: "fridge",
    label: "refrigerators",
    match: /\b(fridge|refrigerator)s?\b/i,
    query: "refrigerator",
    stores: ["amazon", "flipkart", "croma", "reliance", "tatacliq"],
    tips: [
      "Roughly 250 to 350 litres suits a family of 3 to 4.",
      "Frost-free double door is easier to live with; direct cool single door is cheaper to run.",
      "Inverter compressors run quieter and save power; check the compressor warranty.",
    ],
  },
  {
    id: "washer",
    label: "washing machines",
    match: /\b(washing machine|washer)s?\b/i,
    query: "washing machine",
    stores: ["amazon", "flipkart", "croma", "reliance", "tatacliq"],
    tips: [
      "Front load cleans better and uses less water; top load is cheaper and quicker.",
      "7 kg suits a family of 3 to 4; 8 kg or more for larger families.",
      "Look for an inverter motor and in-built heater if your water is hard.",
    ],
  },
  {
    id: "watch",
    label: "smartwatches",
    match: /\b(smart ?watch|watch|fitness band)(es)?\b/i,
    query: "smartwatch",
    stores: ["amazon", "flipkart", "croma", "myntra"],
    tips: [
      "AMOLED screens are far easier to read outdoors.",
      "Built-in GPS matters only if you run or cycle without your phone.",
      "Check how well the app syncs with your phone; reviews mention this often.",
    ],
  },
  {
    id: "shoes",
    label: "shoes",
    match: /\b(shoes?|sneakers?|running shoes?|footwear)\b/i,
    query: "running shoes",
    stores: FASHION,
    tips: [
      "Check the brand's size chart; sizes vary between brands.",
      "For running, cushioning and weight matter more than looks.",
      "Look at the return policy before buying online.",
    ],
  },
];

export interface Plan {
  category?: Category;
  use?: NonNullable<Category["uses"]>[number];
  minInr?: number;
  maxInr?: number;
}

function toInr(num: string, unit?: string): number {
  const n = parseFloat(num.replace(/,/g, ""));
  if (!unit) return Math.round(n);
  const u = unit.toLowerCase();
  if (u.startsWith("k") || u === "thousand") return Math.round(n * 1000);
  if (u.startsWith("l")) return Math.round(n * 100000);
  return Math.round(n);
}

const AMOUNT = String.raw`(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b`;

export function parseBudget(text: string): { minInr?: number; maxInr?: number } {
  const t = text.toLowerCase();
  const range = new RegExp(`${AMOUNT}\\s*(?:-|to)\\s*${AMOUNT}`, "i").exec(t);
  if (range) {
    const a = toInr(range[1], range[2] ?? range[4]);
    const b = toInr(range[3], range[4]);
    if (a >= 100 && b > a) return { minInr: a, maxInr: b };
  }
  const under = new RegExp(`(?:under|below|less than|within|upto|up to|max|budget(?: of| is)?|around)\\s*${AMOUNT}`, "i").exec(t);
  if (under) {
    const v = toInr(under[1], under[2]);
    if (v >= 100) return /around/.test(under[0]) ? { minInr: Math.round(v * 0.8), maxInr: Math.round(v * 1.15) } : { maxInr: v };
  }
  const bare = new RegExp(`(?:₹|rs\\.?|inr)\\s*([\\d,]+)\\s*(k|thousand|lakh|lac|l)?\\b|\\b([\\d,]+(?:\\.\\d+)?)\\s*(k|thousand|lakh|lac)\\b`, "i").exec(t);
  if (bare) {
    const v = bare[1] ? toInr(bare[1], bare[2]) : toInr(bare[3], bare[4]);
    if (v >= 100) return { maxInr: v };
  }
  return {};
}

export function plan(text: string): Plan {
  const category = CATEGORIES.find((c) => c.match.test(text));
  const use = category?.uses?.find((u) => u.match.test(text));
  return { category, use, ...parseBudget(text) };
}

function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function budgetPhrase(p: Plan) {
  if (p.minInr && p.maxInr) return `between ${inr(p.minInr)} and ${inr(p.maxInr)}`;
  if (p.maxInr) return `under ${inr(p.maxInr)}`;
  return "";
}

/** Builds the quick-mode reply in the same format as the AI reply (prose + picks block). */
export function quickReply(text: string): string {
  const p = plan(text);
  const note = "_Quick mode: buying tips and filtered store searches. Full AI picks are coming soon._";

  if (!p.category) {
    const q = text.trim().slice(0, 80);
    return `${note}

I don't have a buying guide for that yet, but you can search every store at once below.

Tip: add a budget, like "under ₹15,000", and I'll filter the results by price where the store allows it.

\`\`\`picks
${JSON.stringify([{ name: q, why: "Same search on every store", query: q, stores: ["amazon", "flipkart", "croma", "myntra", "ajio", "nykaa"] }])}
\`\`\``;
  }

  const c = p.category;
  const budget = budgetPhrase(p);
  const tips = [...(p.use ? [p.use.tip] : []), ...c.tips].slice(0, 4);
  const base = p.use?.title ?? `${c.label[0].toUpperCase()}${c.label.slice(1)}${p.use ? ` for ${p.use.label}` : ""}`;
  const title = `${base}${budget ? ` ${budget}` : ""}`;
  const query = p.use?.query ?? c.query;

  const picks: Record<string, unknown>[] = [
    { name: title, why: "Opens each store already filtered to your search" + (p.maxInr ? " and budget" : ""), query, min_inr: p.minInr, max_inr: p.maxInr, stores: c.stores },
  ];
  if (p.use) {
    picks.push({
      name: `All ${c.label}${budget ? ` ${budget}` : ""}`,
      why: "A wider search, in case the focused one is too narrow",
      query: c.query,
      min_inr: p.minInr,
      max_inr: p.maxInr,
      stores: c.stores,
    });
  }

  const ask = !p.maxInr ? `\n\nTell me your budget (for example "under ₹20,000") and I'll filter the store results by price.` : "";

  return `${note}

**What to check when buying ${c.label}${budget ? ` ${budget}` : ""}:**

${tips.map((t) => `- ${t}`).join("\n")}

Compare the same model on each store below; prices and bank offers often differ.${ask}

\`\`\`picks
${JSON.stringify(picks)}
\`\`\``;
}
