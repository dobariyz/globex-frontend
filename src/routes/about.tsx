import { createFileRoute, Link } from "@tanstack/react-router";
import { marketPages, SITE_URL } from "@/lib/market-pages";
import "@/worldticker/content.css";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [{ title: "About World Ticker | Data and Methodology" },
      { name: "description", content: "Learn how World Ticker displays country stock market ETF proxies, refreshes quotes and calculates its sentiment gauge." }],
    links: [{ rel: "canonical", href: `${SITE_URL}/about` }],
  }),
  component: About,
});

function About() {
  return <main className="wt-content">
    <nav aria-label="Breadcrumb"><Link to="/">World Ticker</Link> / About</nav>
    <h1>About World Ticker</h1>
    <p>World Ticker is an independent interactive tool for comparing stock market movements across countries on a 3D globe or 2D map.</p>
    <p>For feedback or project details, visit the <a href="https://github.com/dobariyz/globex-frontend">World Ticker frontend repository</a> or its <a href="https://github.com/dobariyz/globex-frontend/issues">issue tracker</a>.</p>
    <h2>Where does the data come from?</h2>
    <p>Quotes are requested from <a href="https://twelvedata.com/">Twelve Data</a>. Many country readings use US-listed country ETFs as proxies, not official exchange index levels. ETF holdings, currency movements and US trading hours can cause differences. Data may be delayed or unavailable.</p>
    <h2>How often does it update?</h2>
    <p>The browser checks the backend every 30 seconds. The backend rotates a limited number of symbols during the US trading session to respect its API budget. Saved quotes can be older outside that window or when the provider is unavailable. The timestamp on each market shows when it was saved, not necessarily the exchange trade time.</p>
    <h2>How is sentiment calculated?</h2>
    <p>The gauge takes the average percentage change of loaded markets, multiplies it by eight and adds 50, then limits the result to 0–100. It is a custom summary, not an official fear and greed index.</p>
    <h2>Explore country markets</h2>
    <ul>{marketPages.map(p => <li key={p.slug}><Link to="/markets/$country" params={{ country: p.slug }}>{p.country} stock market</Link></li>)}</ul>
    <p>For information only, not investment advice. Verify figures with an official exchange or broker.</p>
  </main>;
}
