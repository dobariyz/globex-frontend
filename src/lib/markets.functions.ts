import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// The existing World Ticker backend (hosted outside this project). It only accepts browser
// requests from the original site's address, so the app asks for the data through the server.
const DEFAULT_MARKETS_API_URL = "https://globex-production-9060.up.railway.app";

const marketSchema = z.object({
  countryName: z.string(),
  countryCode: z.string().nullish(),
  indexName: z.string().nullish(),
  indexCode: z.string().nullish(),
  quoteSourceType: z.string().nullish(),
  latitude: z.number(),
  longitude: z.number(),
  percentChange: z.number().nullish(),
  currentPrice: z.number().nullish(),
  openPrice: z.number().nullish(),
  isMarketOpen: z.boolean().nullish(),
  timestamp: z.string().nullish(),
});

export type LiveMarket = z.infer<typeof marketSchema>;

export const getLiveMarkets = createServerFn({ method: "GET" }).handler(async () => {
  const base = (process.env["MARKETS_API_URL"] ?? DEFAULT_MARKETS_API_URL).replace(/\/$/, "");
  const res = await fetch(`${base}/api/markets/live`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    console.error(`Market data service answered ${res.status}`);
    throw new Error("Market data is unavailable right now");
  }
  const parsed = z.array(marketSchema).safeParse(await res.json());
  if (!parsed.success) {
    console.error("Market data service returned an unexpected shape", parsed.error.issues[0]);
    throw new Error("Market data is unavailable right now");
  }
  return parsed.data;
});
