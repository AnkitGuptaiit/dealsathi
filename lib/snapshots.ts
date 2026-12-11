// Prices DealSathi read from store search pages on a known date, shown to visitors who
// don't have the extension yet so they can see what a comparison looks like.
import type { StoreId } from "./links";

export interface SnapshotPrice {
  store: StoreId;
  name: string;
  title: string;
  price: number;
}

export interface Snapshot {
  product: string;
  keys: string[];
  checked: string;
  prices: SnapshotPrice[];
}

export const SNAPSHOTS: Snapshot[] = [
  {
    product: "Sony WH-1000XM5 headphones",
    keys: ["sony", "1000xm5"],
    checked: "11 Dec 2026",
    prices: [
      { store: "croma", name: "Croma", title: "SONY WH-1000XM5 Bluetooth Headphone with Mic (Black)", price: 24999 },
      { store: "flipkart", name: "Flipkart", title: "SONY WH-1000XM5 Wireless Noise Cancellation Bluetooth", price: 26990 },
      { store: "reliance", name: "Reliance Digital", title: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones", price: 31990 },
    ],
  },
  {
    product: "Apple iPhone 17 (256 GB)",
    keys: ["iphone", "17", "256gb"],
    checked: "11 Dec 2026",
    prices: [
      { store: "flipkart", name: "Flipkart", title: "Apple iPhone 17 (Black, 256 GB)", price: 89100 },
      { store: "croma", name: "Croma", title: "Apple iPhone 17 (256GB, Black)", price: 94990 },
      { store: "reliance", name: "Reliance Digital", title: "Apple iPhone 17 256 GB, Black", price: 99900 },
    ],
  },
  {
    product: "Apple MacBook Air M5 (16 GB, 512 GB)",
    keys: ["macbook", "air", "m5"],
    checked: "11 Dec 2026",
    prices: [
      { store: "reliance", name: "Reliance Digital", title: "Apple MacBook Air 13 (M5, 16 GB/512 GB SSD)", price: 134900 },
      { store: "flipkart", name: "Flipkart", title: "Apple MacBook Air (M5, 2026) 16 GB/512 GB SSD", price: 135990 },
      { store: "croma", name: "Croma", title: "Apple MacBook Air (13.6 inch, M5, 16GB, 512GB)", price: 137990 },
    ],
  },
  {
    product: "Apple MacBook Air M3 (16 GB, 256 GB)",
    keys: ["macbook", "air", "m3"],
    checked: "11 Dec 2026",
    prices: [
      { store: "flipkart", name: "Flipkart", title: "Apple MacBook Air M3 (16 GB/256 GB SSD) MC8G4HN/A", price: 114900 },
    ],
  },
  {
    product: "boAt Airdopes 148 Gen 2",
    keys: ["boat", "airdopes", "148"],
    checked: "11 Dec 2026",
    prices: [
      { store: "reliance", name: "Reliance Digital", title: "boAt Airdopes 148 Gen 2 with 48 Hours Playback", price: 879 },
      { store: "croma", name: "Croma", title: "boAt Airdopes 148 Gen 2 TWS Earbuds", price: 1099 },
    ],
  },
  {
    product: "Samsung Galaxy S24 FE (128 GB)",
    keys: ["samsung", "s24", "fe"],
    checked: "11 Dec 2026",
    prices: [{ store: "flipkart", name: "Flipkart", title: "Samsung Galaxy S24 FE 5G (Graphite, 128 GB)", price: 39999 }],
  },
];

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/(\d+)\s*(gb|tb)\b/g, "$1$2")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

const VARIANTS = ["pro", "max", "plus", "mini", "air", "fe", "ultra", "1000xm6", "128gb", "512gb", "1tb", "24gb", "8gb", "256gb"];

/** The saved comparison for this search, if we have one for exactly that product. */
export function findSnapshot(query: string): Snapshot | null {
  const q = new Set(tokens(query));
  return (
    SNAPSHOTS.find((s) => s.keys.every((k) => q.has(k)) && !VARIANTS.some((v) => q.has(v) && !s.keys.includes(v))) ??
    null
  );
}
