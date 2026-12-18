import { describe, expect, it } from "vitest";

import { formatAge, getFreshness, sortMarkets } from "@/worldticker/lib/market-utils";

const markets = [
  { country: "Japan", change: -1.2, region: "asia" },
  { country: "Brazil", change: 2.5, region: "americas" },
  { country: "Germany", change: 0.4, region: "europe" },
  { country: "Canada", change: 1.1, region: "americas" },
];

describe("sortMarkets", () => {
  it("puts the biggest gain first for gainers and the biggest loss first for losers", () => {
    expect(sortMarkets(markets, "gainers").map((m) => m.country)).toEqual([
      "Brazil",
      "Canada",
      "Germany",
      "Japan",
    ]);
    expect(sortMarkets(markets, "losers")[0]?.country).toBe("Japan");
  });

  it("sorts by name and groups by region", () => {
    expect(sortMarkets(markets, "name").map((m) => m.country)).toEqual([
      "Brazil",
      "Canada",
      "Germany",
      "Japan",
    ]);
    expect(sortMarkets(markets, "region").map((m) => m.country)).toEqual([
      "Brazil",
      "Canada",
      "Japan",
      "Germany",
    ]);
  });
});

describe("getFreshness", () => {
  const t0 = 1_000_000;

  it("is live right after a successful refresh", () => {
    expect(getFreshness(t0, t0 + 20_000, false)).toEqual({ state: "live", ageSeconds: 20 });
  });

  it("is delayed when the last refresh failed or data is older than 90 seconds", () => {
    expect(getFreshness(t0, t0 + 20_000, true).state).toBe("delayed");
    expect(getFreshness(t0, t0 + 91_000, false).state).toBe("delayed");
  });

  it("reports nothing before the first data arrives", () => {
    expect(getFreshness(null, t0, true).state).toBe("none");
  });
});

describe("formatAge", () => {
  it("formats seconds, minutes and hours", () => {
    expect(formatAge(2)).toBe("just now");
    expect(formatAge(42)).toBe("42s ago");
    expect(formatAge(185)).toBe("3m ago");
    expect(formatAge(7300)).toBe("2h ago");
  });
});
