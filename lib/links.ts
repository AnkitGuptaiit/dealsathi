// Builds store search links for a product name. Search links (rather than guessed
// product URLs) never point at a page that doesn't exist, and they still carry
// the affiliate ID so a purchase earns commission.

export type StoreId =
  | "amazon"
  | "flipkart"
  | "croma"
  | "reliance"
  | "tatacliq"
  | "myntra"
  | "ajio"
  | "nykaa";

export const STORE_NAMES: Record<StoreId, string> = {
  amazon: "Amazon",
  flipkart: "Flipkart",
  croma: "Croma",
  reliance: "Reliance Digital",
  tatacliq: "Tata CLiQ",
  myntra: "Myntra",
  ajio: "AJIO",
  nykaa: "Nykaa",
};

export interface AffiliateIds {
  amazonTag?: string;
  flipkartId?: string;
}

export function isStoreId(value: unknown): value is StoreId {
  return typeof value === "string" && value in STORE_NAMES;
}

export function storeSearchUrl(store: StoreId, query: string, ids: AffiliateIds = {}): string {
  const q = encodeURIComponent(query.trim());
  switch (store) {
    case "amazon": {
      const url = `https://www.amazon.in/s?k=${q}`;
      return ids.amazonTag ? `${url}&tag=${encodeURIComponent(ids.amazonTag)}` : url;
    }
    case "flipkart": {
      const url = `https://www.flipkart.com/search?q=${q}`;
      return ids.flipkartId ? `${url}&affid=${encodeURIComponent(ids.flipkartId)}` : url;
    }
    case "croma":
      return `https://www.croma.com/searchB?q=${q}`;
    case "reliance":
      return `https://www.reliancedigital.in/search?q=${q}`;
    case "tatacliq":
      return `https://www.tatacliq.com/search/?searchCategory=all&text=${q}`;
    case "myntra":
      return `https://www.myntra.com/${encodeURIComponent(query.trim().toLowerCase().replace(/\s+/g, "-"))}`;
    case "ajio":
      return `https://www.ajio.com/search/?text=${q}`;
    case "nykaa":
      return `https://www.nykaa.com/search/result/?q=${q}`;
  }
}
