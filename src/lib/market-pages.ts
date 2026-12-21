export const SITE_URL = "https://worldticker.netlify.app";

// These are country funds, not the official exchange index levels.
export const marketPages = [
  { slug: "united-states", country: "United States", symbol: "SPY", benchmark: "S&P 500", hours: "9:30 a.m. to 4:00 p.m. New York time", detail: "The S&P 500 tracks large US companies across major sectors. SPY is an ETF that seeks to track the index; its share price is not the index level." },
  { slug: "canada", country: "Canada", symbol: "EWC", benchmark: "S&P/TSX Composite", hours: "9:30 a.m. to 4:00 p.m. Toronto time", detail: "The Canadian equity market has substantial exposure to financials, energy and materials. EWC provides a US-listed Canada equity proxy, not a direct quote of the S&P/TSX Composite." },
  { slug: "japan", country: "Japan", symbol: "EWJ", benchmark: "Nikkei 225", hours: "9:00 a.m. to 11:30 a.m. and 12:30 p.m. to 3:30 p.m. Tokyo time", detail: "The Nikkei 225 is a price-weighted benchmark of large Japanese companies. EWJ tracks a broader Japan equity portfolio, so its returns can differ from the Nikkei and reflect currency moves." },
  { slug: "united-kingdom", country: "United Kingdom", symbol: "EWU", benchmark: "FTSE 100", hours: "8:00 a.m. to 4:30 p.m. London time", detail: "The FTSE 100 follows large companies listed in London, many with international revenues. EWU is a US-listed UK equity fund and is not the FTSE 100 index itself." },
  { slug: "germany", country: "Germany", symbol: "EWG", benchmark: "DAX", hours: "9:00 a.m. to 5:30 p.m. Frankfurt time", detail: "The DAX is a benchmark for major German companies. EWG is a US-listed Germany equity ETF; differences in holdings, trading hours and exchange rates can affect its return." },
  { slug: "india", country: "India", symbol: "INDA", benchmark: "Nifty 50", hours: "9:15 a.m. to 3:30 p.m. India time", detail: "The Nifty 50 represents large companies on India's National Stock Exchange. INDA provides broader Indian equity exposure rather than a direct Nifty 50 quote." },
] as const;
