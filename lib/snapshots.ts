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
];

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/(\d+)\s*(gb|tb)\b/g, "$1$2")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

const VARIANTS = ["pro", "max", "plus", "mini", "air", "fe", "ultra", "xm6", "1000xm6", "128gb", "512gb"];

/** The saved comparison for this search, if we have one for exactly that product. */
export function findSnapshot(query: string): Snapshot | null {
  const q = new Set(tokens(query));
  return (
    SNAPSHOTS.find((s) => s.keys.every((k) => q.has(k)) && !VARIANTS.some((v) => q.has(v) && !s.keys.includes(v))) ??
    null
  );
}
