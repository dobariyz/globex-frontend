// Small pure helpers shared by the market screen (sorting the list, data freshness).

export type SortKey = "gainers" | "losers" | "name" | "region";

export interface SortableMarket {
  country: string;
  change: number;
  region?: string | null;
}

export function sortMarkets<T extends SortableMarket>(points: readonly T[], key: SortKey): T[] {
  const list = [...points];
  if (key === "losers") return list.sort((a, b) => a.change - b.change);
  if (key === "name") return list.sort((a, b) => a.country.localeCompare(b.country));
  if (key === "region") {
    return list.sort(
      (a, b) => (a.region ?? "").localeCompare(b.region ?? "") || b.change - a.change,
    );
  }
  return list.sort((a, b) => b.change - a.change);
}

// Backend quotes rotate in small batches; allow a full rotation before flagging delay.
export const STALE_AFTER_MS = 45 * 60 * 1000;

export interface Freshness {
  state: "none" | "live" | "delayed";
  ageSeconds: number;
}

export function getFreshness(
  lastUpdated: number | null,
  now: number,
  lastFetchFailed: boolean,
): Freshness {
  if (lastUpdated == null) return { state: "none", ageSeconds: 0 };
  const ageMs = Math.max(0, now - lastUpdated);
  const delayed = lastFetchFailed || ageMs > STALE_AFTER_MS;
  return { state: delayed ? "delayed" : "live", ageSeconds: Math.floor(ageMs / 1000) };
}

export function formatAge(seconds: number): string {
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}
