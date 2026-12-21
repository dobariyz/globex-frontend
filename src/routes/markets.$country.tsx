import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getLiveMarkets } from "@/lib/markets.functions";
import { marketPages, SITE_URL } from "@/lib/market-pages";
import "@/worldticker/content.css";

export const Route = createFileRoute("/markets/$country")({
  loader: async ({ params }) => {
    const page = marketPages.find(p => p.slug === params.country);
    if (!page) throw notFound();
    const markets = await getLiveMarkets().catch(() => []);
    return { page, quote: markets.find(m => m.indexCode === page.symbol) ?? null };
  },
  head: ({ params }) => {
    const page = marketPages.find(p => p.slug === params.country);
    if (!page) return { meta: [{ title: "Market not found | World Ticker" }] };
    const title = `${page.country} Stock Market: ${page.benchmark} and ETF Proxy | World Ticker`;
    const description = `Explore ${page.country}'s stock market, ${page.benchmark} benchmark, trading hours and the latest saved ${page.symbol} ETF proxy quote.`;
    const url = `${SITE_URL}/markets/${page.slug}`;
    return {
      meta: [{ title }, { name: "description", content: description },
        { property: "og:title", content: title }, { property: "og:description", content: description },
        { property: "og:url", content: url }, { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" }],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: MarketPage,
});

function MarketPage() {
  const { page, quote } = Route.useLoaderData();
  return (
    <main className="wt-content">
      <nav aria-label="Breadcrumb"><Link to="/">World Ticker</Link> / {page.country}</nav>
      <h1>{page.country} stock market</h1>
      <p>{page.detail}</p>
      <h2>Trading hours</h2>
      <p>Typical local exchange hours: {page.hours}, weekdays. Holidays and special sessions may differ.</p>
      <h2>{page.symbol} ETF proxy</h2>
      {quote ? <p>Latest saved price: {quote.currentPrice?.toLocaleString("en-US") ?? "Unavailable"} USD. Change: {quote.percentChange?.toFixed(2) ?? "Unavailable"}%. Saved: {quote.timestamp ?? "Unknown"} (UTC for recent records).</p>
        : <p>The latest quote is temporarily unavailable.</p>}
      <p>ETF prices are not official index levels. Quotes are supplied through Twelve Data and may be delayed. This is informational, not investment advice.</p>
      <p><Link to="/">Explore the world stock map</Link> · <Link to="/about">About and data methodology</Link></p>
      <h2>Other country markets</h2>
      <ul>{marketPages.filter(p => p.slug !== page.slug).map(p => <li key={p.slug}><Link to="/markets/$country" params={{ country: p.slug }}>{p.country} stock market</Link></li>)}</ul>
    </main>
  );
}
