import { getLiveMarkets } from "@/lib/markets.functions";

// Market data comes from the existing World Ticker backend, fetched through the app's server
// because that backend only accepts browser requests from the original site's address.
export const getMarketData = async () => {
  return await getLiveMarkets();
};
