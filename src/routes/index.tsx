import { createFileRoute, ClientOnly, Link, stripSearchParams } from "@tanstack/react-router";
import { lazy, Suspense, useCallback } from "react";

import { MarketLoader } from "@/components/MarketLoader";
import { marketSearchDefaults, marketSearchSchema, type MarketSearch } from "@/worldticker/search";
import { marketPages } from "@/lib/market-pages";

// Global styles carried over from the original site, in their original order.
import "@/worldticker/index.css";
import "@/worldticker/App.css";
import "@/worldticker/seo.css";
import "@/worldticker/loader.css";
import "@/worldticker/content.css";

// The market screen uses the browser directly (window size, saved watchlist, WebGL globe),
// so it is loaded only in the browser.
const WorldTickerApp = lazy(() => import("@/worldticker/App"));

const TITLE = "World Ticker – Interactive Global Stock Markets Map";
const DESCRIPTION =
  "Explore world stock markets on an interactive 3D globe or 2D map. Compare country ETF proxies, market moves and regional performance.";
const SITE_URL = "https://worldticker.netlify.app/";

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#website`,
      url: SITE_URL,
      name: "World Ticker",
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}#app`,
      url: SITE_URL,
      name: "World Ticker",
      description:
        "An interactive 3D globe and 2D map for exploring stock market index moves by country.",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any (web browser)",
      isPartOf: { "@id": `${SITE_URL}#website` },
    },
  ],
};

const NOSCRIPT_CSS = "body{background:#060c18;overflow:auto!important} #root{height:auto!important}";

export const Route = createFileRoute("/")({
  // View, filters, search text and the selected market live in the address so a view can be shared.
  validateSearch: marketSearchSchema,
  search: { middlewares: [stripSearchParams(marketSearchDefaults)] },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "theme-color", content: "#060c18" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "World Ticker" },
      { property: "og:url", content: SITE_URL },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: `${SITE_URL}preview-image.png` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: `${SITE_URL}preview-image.png` },
    ],
    links: [{ rel: "canonical", href: SITE_URL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(STRUCTURED_DATA) }],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearchChange = useCallback(
    (patch: Partial<MarketSearch>) => {
      void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
    },
    [navigate],
  );

  return (
    <>
      {/* id="root" keeps the original site's global styles applying exactly as before. */}
      <div id="root" className="wt-map-shell">
        <ClientOnly fallback={<MarketLoader />}>
          <Suspense fallback={<MarketLoader />}>
            <WorldTickerApp search={search} onSearchChange={onSearchChange} />
          </Suspense>
        </ClientOnly>
      </div>

      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
      </noscript>

      <section id="about" className="wt-content" aria-labelledby="about-heading">
        <h1 id="about-heading">World Ticker – Interactive Global Stock Markets Map</h1>
        <p>
          World Ticker is a web app for exploring how stock market indices around the world are
          moving. Each country with data appears as a marker and colored region on a 3D globe, or on
          a 2D map view, shaded by that market's percentage change.
        </p>

        <h2>Stock markets by country</h2>
        <ul>{marketPages.map(p => <li key={p.slug}><Link to="/markets/$country" params={{ country: p.slug }}>{p.country} stock market</Link></li>)}</ul>
        <p>
          For each market the app shows the country, index name and symbol, the percentage change,
          the price value it receives, whether the market is open or closed, a volatility level, and
          typical trading hours and time zone for a set of major markets. Top gainers and top losers
          are listed on the globe view, and a scrolling ticker along the bottom shows the loaded
          markets.
        </p>

        <h2>How to use the world market map</h2>
        <p>
          Drag to rotate the globe and scroll or pinch to zoom. Select a marker or a shaded country
          to open its detail panel. Search by country or index name, filter by open markets, big
          movers, region, gainers or losers, and volatility. Switch between the 3D globe and the 2D
          view, add markets to a watchlist that is saved in your browser, and export the visible
          data as a CSV file.
        </p>

        <h2>Data and update timing</h2>
        <p>
          The page checks the backend every 30 seconds. Twelve Data supplies quotes, often using
          US-listed ETF proxies. The backend rotates symbols within its credit budget during the US
          session; saved timestamps are not necessarily exchange trade times.
          Values are shown for information only; they may be delayed, are not investment advice, and
          should be checked against an official exchange or your broker before any decision.
        </p>
        <Link to="/about">About World Ticker and data methodology</Link>

        <h2>What the sentiment gauge means</h2>
        <p>
          The sentiment gauge is a simple summary, not a recommendation. It averages the percentage
          change of all loaded markets, scales it as 50 plus eight times that average, and limits
          the result to between 0 and 100. A score of 50 means the average change is zero. Scores
          are grouped into five bands from Extreme Fear to Extreme Greed. It is not the CNN Fear and
          Greed Index or any other published index.
        </p>
      </section>
    </>
  );
}
