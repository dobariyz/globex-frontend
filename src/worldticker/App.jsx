import { lazy, Suspense, useEffect, useState, useRef, useCallback, useMemo } from "react";
import countries from "world-atlas/countries-110m.json";
import { feature } from "topojson-client";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { Grid2D } from "./components/Grid2D";
import { getMarketData } from "./services/api";
import { MarketLoader } from "../components/MarketLoader";

// three.js is large; load the globe in its own chunk so the page shell paints first.
const Globe = lazy(() => import("react-globe.gl"));

const PREFERS_REDUCED_MOTION =
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// ── Global CSS injected once ──────────────────────────────────────────────────
if (!document.getElementById("globex-animations")) {
  const s = document.createElement("style");
  s.id = "globex-animations";
  s.textContent = `
    * { box-sizing: border-box; }
    body, html { margin:0; padding:0; overflow:hidden; background:#060c18; }
    @keyframes gx-toast-in {
      from { opacity:0; transform:translateY(-8px); }
      to   { opacity:1; transform:translateY(0); }
    }
    @keyframes gx-pulse {
      0%,100% { opacity:1; } 50% { opacity:0.4; }
    }
    @keyframes gx-marquee {
      from { transform:translateX(0); }
      to   { transform:translateX(-50%); }
    }
    .gx-marquee { animation: gx-marquee 240s linear infinite; will-change: transform; }
    .gx-marquee-hover:hover .gx-marquee { animation-play-state: paused; }
    @media (prefers-reduced-motion: reduce) { .gx-marquee { animation: none; } }
  `;
  document.head.appendChild(s);
}

// ── Layout constants (must match Header + Footer) ─────────────────────────────
const HEADER_H = 88; // 62px bar + 26px ticker
const FOOTER_H = 51; // 3px pulse bar + 48px main bar

// ── Colour helper ─────────────────────────────────────────────────────────────
function getColor(pct) {
  // Strong Green (big gains)
  if (pct >= 10)   return "#022c22";
  if (pct >= 5)    return "#065f46";
  if (pct >= 3)    return "#047857";

  // Medium Green
  if (pct >= 1)    return "#059669";
  if (pct >= 0.5)  return "#10b981";

  // Light Green (tiny gains)
  if (pct >= 0.1)  return "#6ee7b7";

  // Neutral (almost no move)
  if (pct > -0.1)  return "#374151"; // subtle gray

  // Light Red (tiny losses)
  if (pct >= -0.5) return "#fecaca";

  // Medium Red
  if (pct >= -1)   return "#fca5a5";
  if (pct >= -3)   return "#f87171";

  // Strong Red (big losses)
  if (pct >= -5)   return "#ef4444";
  if (pct >= -10)  return "#b91c1c";

  return "#7f1d1d"; // extreme crash
}

// ── useWindowSize hook ────────────────────────────────────────────────────────
function useWindowSize() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    let timeout;
    const fn = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {        // ← debounce 100ms
        setSize({ w: window.innerWidth, h: window.innerHeight });
      }, 100);
    };
    window.addEventListener("resize", fn);
    return () => { window.removeEventListener("resize", fn); clearTimeout(timeout); };
  }, []);
  return size;
}

// ── Toast notification ────────────────────────────────────────────────────────
function Toast({ notifications }) {
  const colors = {
    success: { bg:"rgba(6,95,70,0.95)",  border:"#34d399" },
    info:    { bg:"rgba(5,55,120,0.95)", border:"#00d4ff" },
    warning: { bg:"rgba(92,58,6,0.95)",  border:"#f0b429" },
    error:   { bg:"rgba(100,15,15,0.95)",border:"#f87171" },
  };
  return (
    <div role="status" aria-live="polite">
      {notifications.map((n, i) => {
        const c = colors[n.type] || colors.info;
        return (
          <div key={n.id} style={{
            position:"fixed",
            top: HEADER_H + 12 + i * 48,
            right: 16,
            zIndex: 9999,
            padding:"9px 14px",
            background: c.bg,
            border:`1px solid ${c.border}`,
            borderLeft:`3px solid ${c.border}`,
            borderRadius:4,
            color:"#c8d8f0",
            fontSize:"11px",
            fontFamily:"'DM Mono',monospace",
            letterSpacing:"0.3px",
            animation:"gx-toast-in 0.2s ease",
            backdropFilter:"blur(4px)",
          }}>
            {n.message}
          </div>
        );
      })}
    </div>
  );
}

// ── Selected market detail panel ──────────────────────────────────────────────
function DetailPanel({ point, onClose, onFavorite, onShare, isFav, getVolatility, getMarketHours, maxWidth = 248 }) {
  if (!point) return null;
  const isUp  = point.change >= 0;
  const color = isUp ? "#34d399" : "#f87171";
  const vol   = getVolatility(point.change);
  const hours = getMarketHours(point.country);
  const BORDER = "rgba(255,255,255,0.06)";

  return (
    <div style={{
      position:"fixed",
      top: HEADER_H + 12,
      left: 16,
      zIndex: 500,
      width: Math.min(248, maxWidth),
      background:"rgba(5,11,22,0.97)",
      border:`1px solid ${color}33`,
      borderLeft:`3px solid ${color}`,
      borderRadius:4,
      padding:"14px 16px",
      fontFamily:"'DM Mono',monospace",
      textAlign:"left", lineHeight:1.35,
      boxShadow:"0 12px 40px rgba(0,0,0,0.7)",
    }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
        <div>
          <div style={{ fontSize:13, color:"#c8d8f0", fontWeight:700, letterSpacing:"0.5px" }}>
            {point.country}
          </div>
          <div style={{ fontSize:9, color:"#3a4a60", letterSpacing:"1px", marginTop:2 }}>
            {point.index} · {point.symbol}
          </div>
        </div>
        <div style={{ display:"flex", gap:6 }}>
          <button onClick={onShare} aria-label={`Copy a link to ${point.country}`} title="Copy link" style={{
            background:"none", border:`1px solid ${BORDER}`,
            borderRadius:3, padding:"3px 7px",
            fontSize:10, color:"#5a6a85",
            cursor:"pointer", lineHeight:1,
          }}>⤴</button>
          <button onClick={() => onFavorite(point.country)}
            aria-label={isFav ? `Remove ${point.country} from watchlist` : `Add ${point.country} to watchlist`}
            aria-pressed={isFav} style={{
            background:"none",
            border:`1px solid ${isFav ? "#f0b429" : BORDER}`,
            borderRadius:3, padding:"3px 7px",
            fontSize:9, color: isFav ? "#f0b429" : "#3a4a60",
            cursor:"pointer", fontFamily:"'DM Mono',monospace",
          }}>
            {isFav ? "★" : "☆"}
          </button>
          <button onClick={onClose} aria-label="Close details" style={{
            background:"none", border:`1px solid ${BORDER}`,
            borderRadius:3, padding:"3px 7px",
            fontSize:11, color:"#3a4a60",
            cursor:"pointer", lineHeight:1,
          }}>×</button>
        </div>
      </div>

      {/* Change */}
      <div style={{ display:"flex", alignItems:"baseline", gap:8, marginBottom:12 }}>
        <span style={{ fontSize:26, color, fontWeight:700, letterSpacing:"-0.5px" }}>
          {isUp?"+":""}{point.change.toFixed(2)}%
        </span>
        <span style={{ fontSize:9, color: isUp ? "#065f46" : "#7f1d1d" }}>
          {isUp ? "▲ GAIN" : "▼ LOSS"}
        </span>
      </div>

      {/* Stats */}
      <div style={{
        display:"grid", gridTemplateColumns:"1fr 1fr",
        gap:6, padding:10,
        background:"rgba(255,255,255,0.02)",
        border:`1px solid ${BORDER}`,
        borderRadius:3, marginBottom:10,
      }}>
        {[
          { label:"PRICE",
            value: point.price != null
              ? point.price.toLocaleString(undefined,{maximumFractionDigits:2})
              : "—",
            color:"#8a9ab5" },
          { label:"DAY OPEN",
            value: point.open != null
              ? point.open.toLocaleString(undefined,{maximumFractionDigits:2})
              : "—",
            color:"#8a9ab5" },
          { label:"STATUS",
            value: point.isOpen ? "OPEN" : "CLOSED",
            color: point.isOpen ? "#34d399" : "#f87171" },
          { label:"VOLATILITY",
            value: vol === "high" ? "HIGH" : vol === "medium" ? "MEDIUM" : "LOW",
            color: vol === "high" ? "#f87171" : vol === "medium" ? "#f0b429" : "#34d399" },
          { label:"MARKET HRS",
            value:`${hours.open}–${hours.close}`,
            color:"#8a9ab5" },
          { label:"REGION",
            value: point.region && point.region !== "other" ? point.region.toUpperCase() : "—",
            color:"#8a9ab5" },
        ].map(s => (
          <div key={s.label}>
            <div style={{ fontSize:7, color:"#5a6a85", letterSpacing:"1.5px", marginBottom:2 }}>
              {s.label}
            </div>
            <div style={{ fontSize:11, color:s.color, fontWeight:500 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ fontSize:9, color:"#1e2d40", letterSpacing:"0.3px" }}>
        {hours.tz} TIMEZONE
      </div>

      {(point.dataDate || point.dataTime) && (
        <div style={{
          fontSize:8,
          color:"#2a3a50",
          letterSpacing:"0.3px",
          marginTop:10,
          paddingTop:8,
          borderTop:`1px solid ${BORDER}`,
        }}>
          📅 Saved by API: {point.dataDate} {point.dataTime}
        </div>
      )}
    </div>
  );
}

// ── Market Leaders panel ──────────────────────────────────────────────────────
function LeadersPanel({ gainers, losers, onClick, pos }) {
  const BORDER = "rgba(255,255,255,0.06)";
  const Row = ({ item, up }) => (
    <div onClick={() => onClick(item)}
      role="button" tabIndex={0}
      aria-label={`${item.country}, ${up?"+":""}${item.change.toFixed(2)}%`}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(item); } }}
      style={{
        padding:"5px 0", cursor:"pointer",
        borderBottom:`1px solid ${BORDER}`,
        transition:"padding-left 0.15s",
      }}
      onMouseEnter={e => e.currentTarget.style.paddingLeft="6px"}
      onMouseLeave={e => e.currentTarget.style.paddingLeft="0px"}
    >
      <div style={{ fontSize:10, color:"#8a9ab5", fontFamily:"'DM Mono',monospace" }}>
        {item.country}
      </div>
      <div style={{
        fontSize:11, fontWeight:700,
        color: up ? "#34d399" : "#f87171",
        fontFamily:"'DM Mono',monospace",
      }}>
        {up?"+":""}{item.change.toFixed(2)}%
      </div>
    </div>
  );

  return (
    <div style={{
      position:"fixed",
      bottom: FOOTER_H + 16,
      right: 16,
      zIndex: 400,
      width: 230,
      ...pos,
      background:"rgba(5,11,22,0.97)",
      border:`1px solid ${BORDER}`,
      borderRadius:4,
      padding:"12px",
      fontFamily:"'DM Mono',monospace",
      textAlign:"left", lineHeight:1.35,
      boxShadow:"0 8px 32px rgba(0,0,0,0.6)",
    }}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <div>
          <div style={{
            fontSize:7, color:"#34d399", letterSpacing:"1.5px",
            marginBottom:8, paddingBottom:4,
            borderBottom:"1px solid rgba(52,211,153,0.2)",
          }}>TOP GAINERS</div>
          {gainers.map((g,i) => <Row key={i} item={g} up={true}/>)}
        </div>
        <div>
          <div style={{
            fontSize:7, color:"#f87171", letterSpacing:"1.5px",
            marginBottom:8, paddingBottom:4,
            borderBottom:"1px solid rgba(248,113,113,0.2)",
          }}>TOP LOSERS</div>
          {losers.map((l,i) => <Row key={i} item={l} up={false}/>)}
        </div>
      </div>
    </div>
  );
}

// ── Watchlist panel ───────────────────────────────────────────────────────────
function WatchlistPanel({ items, onClick, onRemove, pos }) {
  if (!items.length) return null;
  const BORDER = "rgba(255,255,255,0.06)";
  return (
    <div style={{
      position:"fixed",
      bottom: FOOTER_H + 16,
      left: 16,
      zIndex: 400,
      width: 200,
      maxHeight: 280,
      ...pos,
      overflowY:"auto",
      background:"rgba(5,11,22,0.97)",
      border:`1px solid ${BORDER}`,
      borderRadius:4,
      fontFamily:"'DM Mono',monospace",
      textAlign:"left", lineHeight:1.35,
      boxShadow:"0 8px 32px rgba(0,0,0,0.6)",
    }}>
      <div style={{
        padding:"9px 12px 6px",
        borderBottom:`1px solid ${BORDER}`,
        fontSize:8, color:"#f0b429", letterSpacing:"1.5px",
      }}>
        ★ WATCHLIST · {items.length}
      </div>
      {items.map((item,i) => (
        <div key={i}
          style={{
            padding:"7px 12px",
            borderBottom:`1px solid ${BORDER}`,
            display:"flex", alignItems:"center", gap:8,
            cursor:"pointer", transition:"background 0.12s",
          }}
          onClick={() => onClick(item)}
          role="button" tabIndex={0}
          aria-label={`Show ${item.country}`}
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(item); } }}
          onMouseEnter={e => e.currentTarget.style.background="rgba(255,255,255,0.03)"}
          onMouseLeave={e => e.currentTarget.style.background="transparent"}
        >
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:10, color:"#8a9ab5", whiteSpace:"nowrap",
              overflow:"hidden", textOverflow:"ellipsis" }}>
              {item.country}
            </div>
            <div style={{
              fontSize:11, fontWeight:700,
              color: item.change>=0 ? "#34d399" : "#f87171",
            }}>
              {item.change>=0?"+":""}{item.change.toFixed(2)}%
              <span style={{ fontSize:8, marginLeft:6,
                color: item.isOpen ? "#34d399" : "#3a4a60" }}>
                {item.isOpen?"●":"○"}
              </span>
            </div>
          </div>
          <button
            aria-label={`Remove ${item.country} from watchlist`}
            onClick={e => { e.stopPropagation(); onRemove(item.country); }}
            style={{
              background:"none", border:"none",
              color:"#2a3a50", cursor:"pointer",
              fontSize:12, padding:0, lineHeight:1,
              flexShrink:0,
            }}
          >×</button>
        </div>
      ))}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
function App({ search, onSearchChange }) {
  const globeEl = useRef();
  const { w: winW, h: winH } = useWindowSize();

  const globeW = winW;
  const globeH = winH - HEADER_H - FOOTER_H;

  const [points,          setPoints]          = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState(null);
  const [autoRotate,      setAutoRotate]      = useState(!PREFERS_REDUCED_MOTION);
  const [showCountryColors,setShowCountryColors]=useState(true);
  const [heatmapIntensity, setHeatmapIntensity]=useState(0.7);
  const [countriesGeoJson, setCountriesGeoJson]=useState([]);
  const [darkMode,         setDarkMode]        = useState(true); // default dark
  const [soundEnabled,     setSoundEnabled]    = useState(false);
  const [favorites,        setFavorites]       = useState(
    () => JSON.parse(localStorage.getItem("globex-favs") || "[]")
  );
  const [notifications,    setNotifications]   = useState([]);
  const [lastUpdated,      setLastUpdated]     = useState(null);
  const [fetchFailed,      setFetchFailed]     = useState(false);
  const [mobilePanel,      setMobilePanel]     = useState(null); // "leaders" | "watch" | null

  // ── View, filters and selection live in the page address (shareable links) ──
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const viewMode          = pick(search.view,   ["3d","2d"], "3d");
  const marketMode        = pick(search.market, ["all","active","movers"], "all");
  const regionFilter      = pick(search.region, ["all","americas","europe","asia"], "all");
  const performanceFilter = pick(search.perf,   ["all","gainers","losers"], "all");
  const volatilityFilter  = pick(search.vol,    ["all","high","low"], "all");
  const setViewMode          = (v) => onSearchChange({ view: v });
  const setMarketMode        = (v) => onSearchChange({ market: v });
  const setRegionFilter      = (v) => onSearchChange({ region: v });
  const setPerformanceFilter = (v) => onSearchChange({ perf: v });
  const setVolatilityFilter  = (v) => onSearchChange({ vol: v });

  const selectedPoint = useMemo(
    () => (search.sel ? points.find(p => p.country === search.sel) || null : null),
    [points, search.sel]
  );
  const setSelectedPoint = (p) => onSearchChange({ sel: p ? p.country : "" });
  const selectedRef = useRef(null);
  selectedRef.current = selectedPoint;

  // Search text is typed locally and written to the address shortly after typing stops.
  const [searchTerm, setSearchTerm] = useState(search.q);
  const pushedQ = useRef(search.q);
  useEffect(() => {
    if (search.q !== pushedQ.current) { pushedQ.current = search.q; setSearchTerm(search.q); }
  }, [search.q]);
  useEffect(() => {
    if (searchTerm === pushedQ.current) return undefined;
    const t = setTimeout(() => { pushedQ.current = searchTerm; onSearchChange({ q: searchTerm }); }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const compact = winW < 900;

  // Each view stays loaded after its first visit, so switching back is instant
  // and the map keeps its zoom and position.
  const [seenViews, setSeenViews] = useState(() => ({ [viewMode]: true }));
  useEffect(() => {
    setSeenViews(s => (s[viewMode] ? s : { ...s, [viewMode]: true }));
  }, [viewMode]);
  const viewRef = useRef(viewMode);
  viewRef.current = viewMode;

  // The hidden globe stops drawing; coming back, it turns to the selected market.
  useEffect(() => {
    const g = globeEl.current;
    if (!g) return undefined;
    if (viewMode === "3d") {
      g.resumeAnimation?.();
      const sel = selectedRef.current;
      if (sel) g.pointOfView({ lat:sel.lat, lng:sel.lng, altitude:2.5 }, 900);
      return undefined;
    }
    const t = setTimeout(() => g.pauseAnimation?.(), 320);
    return () => clearTimeout(t);
  }, [viewMode]);

  // Press V anywhere (outside a text box) to flip between the globe and the map.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "v" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const el = e.target;
      if (el?.isContentEditable || ["INPUT","TEXTAREA","SELECT"].includes(el?.tagName)) return;
      onSearchChange({ view: viewRef.current === "3d" ? "2d" : "3d" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

const colorMap = useMemo(() => {
  const ALIAS = {
    "United States":"United States of America",
    "Russia":"Russian Federation",
    "South Korea":"Republic of Korea",
  };
  const hexToRgba = (hex, a) => {
    const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${a})`;
  };
  const map = {};
  points.forEach(p => {
    const name = ALIAS[p.country] || p.country;
    map[name] = hexToRgba(p.color, heatmapIntensity);
    map[p.country] = map[name];
  });
  return map;
}, [points, heatmapIntensity]);

  // Data fetch
  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 30000);
    return () => clearInterval(id);
  }, []);

  // Initialize GeoJSON countries
  useEffect(() => {
    const geoFeatures = feature(countries, countries.objects.countries).features;
    setCountriesGeoJson(geoFeatures);
  }, []);

  // Apply body background based on dark mode
  useEffect(() => {
    document.body.style.background = darkMode ? "#060c18" : "#ffffff";
    document.documentElement.style.background = darkMode ? "#060c18" : "#ffffff";
  }, [darkMode]);

  // Globe controls
  useEffect(() => {
    if (globeEl.current && points.length > 0) {
      globeEl.current.controls().autoRotate      = autoRotate;
      globeEl.current.controls().autoRotateSpeed = 0.5;
    }
  }, [autoRotate, points]);

  // Auto-pan to active markets - DISABLED to prevent lag and rendering issues
  // useEffect(() => {
  // if (!autoRotate || !globeEl.current || points.length === 0) return;
  // const active = points.filter(p => p.isOpen);
  // if (!active.length) return;
  // const id = setInterval(() => {
  //   if (!autoRotate) return; // ← extra guard
  //   const m = active[Math.floor(Math.random() * active.length)];
  //   globeEl.current.pointOfView({ lat:m.lat, lng:m.lng, altitude:2 }, 3000);
  // }, 8000);
  // return () => clearInterval(id);
  // }, [autoRotate, points]);

  const fetchData = async () => {
    try {
      const data = await getMarketData();
      if (!data?.length) { setError("No market data"); setFetchFailed(true); setLoading(false); return; }

      const mapped = data.map(item => ({
        lat:         item.latitude,
        lng:         item.longitude,
        lon:         item.longitude, // alias for Grid2D
        size:        0.8,
        color:       getColor(item.percentChange ?? 0),
        country:     item.countryName,
        countryCode: item.countryCode,
        index:       item.indexName,
        symbol:      item.indexCode,
          quoteSourceType: item.quoteSourceType || "ETF proxy",
        change:      item.percentChange ?? 0,
        price:       item.currentPrice,
        open:        item.openPrice,
        isOpen:      item.isMarketOpen,
        region:      getRegion(item.countryName),
          dataDate:    item.timestamp?.replace("T", " ").slice(0, 10) || "",
          dataTime:    item.timestamp?.replace("T", " ").slice(11, 19) || "",
      }));

      setPoints(mapped);
      // The backend stores quote timestamps in UTC without an offset.
      const savedTimes = data.map(item => item.timestamp
        ? Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(item.timestamp) ? item.timestamp : `${item.timestamp}Z`)
        : NaN).filter(Number.isFinite);
      setLastUpdated(savedTimes.length ? Math.max(...savedTimes) : null);
      setFetchFailed(false);
      setLoading(false);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Market data is unavailable right now — retrying…");
      setFetchFailed(true);
      setLoading(false);
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const REGION_MAP = {
    "United States":"americas","USA":"americas","Canada":"americas","Brazil":"americas","Mexico":"americas","Argentina":"americas","Chile":"americas",
    "United Kingdom":"europe","Germany":"europe","France":"europe","Switzerland":"europe","Spain":"europe","Italy":"europe","Netherlands":"europe","Sweden":"europe","Norway":"europe","Denmark":"europe","Finland":"europe","Poland":"europe","Austria":"europe","Belgium":"europe","Portugal":"europe","Ireland":"europe","Greece":"europe","Czech Republic":"europe","Romania":"europe","Russia":"europe",
    "India":"asia","Japan":"asia","China":"asia","Australia":"asia","Singapore":"asia","Hong Kong":"asia","South Korea":"asia","Taiwan":"asia","Indonesia":"asia","Thailand":"asia","Malaysia":"asia","Vietnam":"asia","Philippines":"asia","New Zealand":"asia","Pakistan":"asia","Bangladesh":"asia",
  };
  const getRegion      = (c) => REGION_MAP[c] || "other";
  const getVolatility  = (ch) => Math.abs(ch) >= 3 ? "high" : Math.abs(ch) >= 1.5 ? "medium" : "low";
  const getMarketHours = (c) => ({
    "United States":  { open:"09:30", close:"16:00", tz:"EST" },
    "United Kingdom": { open:"08:00", close:"16:30", tz:"GMT" },
    "Germany":        { open:"09:00", close:"17:30", tz:"CET" },
    "Japan":          { open:"09:00", close:"15:00", tz:"JST" },
    "Australia":      { open:"10:00", close:"16:00", tz:"AEST" },
    "Hong Kong":      { open:"09:30", close:"16:00", tz:"HKT" },
    "India":          { open:"09:15", close:"15:30", tz:"IST" },
    "China":          { open:"09:30", close:"15:00", tz:"CST" },
    "Singapore":      { open:"09:00", close:"17:00", tz:"SGT" },
    "Canada":         { open:"09:30", close:"16:00", tz:"EST" },
    "Brazil":         { open:"10:00", close:"17:00", tz:"BRT" },
    "France":         { open:"09:00", close:"17:30", tz:"CET" },
  }[c] || { open:"N/A", close:"N/A", tz:"N/A" });

  const sendNotification = (message, type = "info") => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 3000);
  };

  const toggleFavorite = (country) => {
    const next = favorites.includes(country)
      ? favorites.filter(f => f !== country)
      : [...favorites, country];
    setFavorites(next);
    localStorage.setItem("globex-favs", JSON.stringify(next));
    sendNotification(
      favorites.includes(country) ? "Removed from watchlist" : "Added to watchlist",
      "success"
    );
  };

  const exportToCSV = () => {
    const rows = [
      ["Country","Index","Symbol","Price","Change %","Status"],
      ...displayedPoints.map(p => [
        p.country, p.index, p.symbol,
        (p.price||0).toFixed(2), p.change.toFixed(2),
        p.isOpen?"Open":"Closed",
      ]),
    ];
    const blob = new Blob([rows.map(r=>r.join(",")).join("\n")], { type:"text/csv" });
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `globex-${new Date().toISOString().slice(0,10)}.csv`,
    });
    a.click();
    sendNotification("Data exported", "success");
  };

  const shareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      sendNotification("Link to this view copied", "success");
    } catch {
      sendNotification("Copy the address from your browser bar to share", "warning");
    }
  };

  const getMarketModeFiltered = (arr) => {
    if (marketMode === "active")  return arr.filter(p => p.isOpen);
    if (marketMode === "movers")  return arr.filter(p => Math.abs(p.change) >= 2);
    return arr;
  };

  const filteredPoints = points.filter(p => {
    const q = searchTerm.toLowerCase();
    if (q && !p.country?.toLowerCase().includes(q) && !p.index?.toLowerCase().includes(q)) return false;
    if (performanceFilter === "gainers" && p.change <  0.5)  return false;
    if (performanceFilter === "losers"  && p.change > -0.5)  return false;
    if (regionFilter !== "all" && getRegion(p.country) !== regionFilter) return false;
    if (volatilityFilter === "high" && getVolatility(p.change) !== "high") return false;
    if (volatilityFilter === "low"  && getVolatility(p.change) === "high") return false;
    return true;
  });

  const displayedPoints = getMarketModeFiltered(filteredPoints);

  const handlePointClick = (point) => {
    if (!point) return;
    setSelectedPoint(point);
    if (viewMode === "3d" && globeEl.current) {
      globeEl.current.pointOfView({ lat:point.lat, lng:point.lng, altitude:2.5 }, 1000);
    }
  };

  const getTopPerformers  = (n=3) => [...points].sort((a,b)=>b.change-a.change).slice(0,n);
  const getWorstPerformers = (n=3) => [...points].sort((a,b)=>a.change-b.change).slice(0,n);

  // ── Globe tooltip HTML ────────────────────────────────────────────────────
  const globeTooltip = useCallback((d) => `
    <div style="
      background:rgba(5,11,22,0.97);
      padding:12px 14px;
      border-radius:4px;
      border-left:3px solid ${d.change>=0?"#34d399":"#f87171"};
      border:1px solid ${d.change>=0?"#34d39944":"#f8717144"};
      font-family:'DM Mono',monospace;
      min-width:200px;
    ">
      <div style="font-size:13px;color:#c8d8f0;font-weight:700;margin-bottom:4px">${d.country}</div>
      <div style="font-size:9px;color:#3a4a60;margin-bottom:8px">${d.index} · ${d.symbol}</div>
      <div style="font-size:20px;font-weight:700;color:${d.change>=0?"#34d399":"#f87171"};margin-bottom:6px">
        ${d.change>=0?"+":""}${d.change.toFixed(2)}%
      </div>
      <div style="font-size:10px;color:#3a4a60;margin-bottom:6px">
        ${(d.price||0).toLocaleString(undefined,{maximumFractionDigits:2})} &nbsp;·&nbsp;
        <span style="color:${d.isOpen?"#34d399":"#f87171"}">${d.isOpen?"● OPEN":"○ CLOSED"}</span>
      </div>
      <div style="font-size:8px;color:#2a3a50;border-top:1px solid rgba(255,255,255,0.1);padding-top:6px;margin-top:6px">
        📅 Fetched ${d.dataDate || 'N/A'} ${d.dataTime || ''}
      </div>
    </div>
  `, []);

  // ── Loading / error screens ───────────────────────────────────────────────
  if (loading || !countriesGeoJson.length) return <MarketLoader />;

  // Only block the screen when there is nothing to show; otherwise keep the last
  // data on screen and flag it as delayed in the top bar.
  if (error && !points.length) return (
    <div style={{
      display:"flex", alignItems:"center", justifyContent:"center",
      height:"100vh", background: darkMode ? "#060c18" : "#ffffff",
      fontFamily:"'DM Mono',monospace", flexDirection:"column", gap:12,
      transition: "background 0.3s ease",
    }}>
      <div role="alert" style={{ fontSize:11, color:"#f87171", letterSpacing:"1px", textAlign:"center", padding:"0 20px" }}>{error}</div>
      <button onClick={fetchData} style={{
        padding:"8px 20px", fontSize:10, letterSpacing:"1px",
        background:"transparent", border:"1px solid rgba(0,212,255,0.3)",
        borderRadius:3, color:"#00d4ff", cursor:"pointer",
        fontFamily:"'DM Mono',monospace",
      }}>RETRY</button>
    </div>
  );

  return (
    <main style={{ 
      background: darkMode ? "#060c18" : "#ffffff", 
      width: "100vw", 
      height: "100vh", 
      overflow: "hidden",
      transition: "background 0.3s ease"
    }}>

      {/* Toasts */}
      <Toast notifications={notifications}/>

      {/* Header */}
      <Header
        darkMode={darkMode}         setDarkMode={setDarkMode}
        viewMode={viewMode}         setViewMode={setViewMode}
        marketMode={marketMode}     setMarketMode={setMarketMode}
        regionFilter={regionFilter} setRegionFilter={setRegionFilter}
        performanceFilter={performanceFilter} setPerformanceFilter={setPerformanceFilter}
        volatilityFilter={volatilityFilter}   setVolatilityFilter={setVolatilityFilter}
        searchTerm={searchTerm}     setSearchTerm={setSearchTerm}
        exportToCSV={exportToCSV}
        onShare={shareLink}
        lastUpdated={lastUpdated}
        fetchFailed={fetchFailed}
        width={winW}
        points={points}
      />

      {/* Footer */}
      <Footer points={points} darkMode={darkMode} handlePointClick={handlePointClick} width={winW}/>

      {/* ── 3D GLOBE ────────────────────────────────────────────────────── */}
      {(viewMode === "3d" || seenViews["3d"]) && (
        <div className={`wt-view${viewMode === "3d" ? " is-active" : ""}`} aria-hidden={viewMode !== "3d"} role="region" aria-label="Interactive 3D globe of global stock market index moves. Select a marker for details; the same data is available in the 2D view." style={{
          position:"fixed",
          top:    HEADER_H,
          left:   0,
          width:  globeW,
          height: globeH,
          overflow:"hidden",
          background:"#000008", // deep space fallback
        }}>
          <Suspense fallback={null}>
          <Globe
            ref={globeEl}
            width={globeW}
            height={globeH}
              rendererConfig={{ antialias: true, powerPreference: "high-performance" }}
            globeImageUrl="/earth-blue-marble.jpg"
            backgroundImageUrl="/night-sky.jpg"
            pointsData={displayedPoints}
            pointColor={d => d.color}
            pointAltitude={0.01}
            pointRadius={d =>
              selectedPoint?.country === d.country
                ? Math.abs(d.change) / 10 + 1.2
                : Math.abs(d.change) / 10 + 0.5
            }
            onGlobeReady={() => {
              const g = globeEl.current;
              if (!g) return;
              g.controls().autoRotate      = autoRotate;
              g.controls().autoRotateSpeed = 0.5;
              const sel = selectedRef.current;
              if (sel) g.pointOfView({ lat:sel.lat, lng:sel.lng, altitude:2.5 }, 0);
              if (viewRef.current !== "3d") g.pauseAnimation?.();
            }}
            onPointHover={() => {}}
            onPointClick={handlePointClick}
            polygonsData={countriesGeoJson}
            onPolygonClick={poly => {
              const match = points.find(p => p.country === poly?.properties?.name);
              if (match) handlePointClick(match);
            }}
            polygonCapColor={d =>
              colorMap[d.properties?.name] || "rgba(255,255,255,0.04)"
            }
            polygonSideColor={() => "rgba(255,255,255,0.04)"}
            polygonStrokeColor={() => "rgba(255,255,255,0.12)"}
            pointLabel={globeTooltip}
            atmosphereColor="#1a5fa8"
            atmosphereAltitude={0.18}
          />
          </Suspense>
        </div>
      )}

      {/* ── 2D MAP ──────────────────────────────────────────────────────── */}
      {(viewMode === "2d" || seenViews["2d"]) && (
        <Grid2D
          active={viewMode === "2d"}
          displayedPoints={displayedPoints}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          handlePointClick={handlePointClick}
          toggleFavorite={toggleFavorite}
          favorites={favorites}
          countriesGeoJson={countriesGeoJson}
          selectedCountry={selectedPoint?.country || null}
          width={winW}
        />
      )}

      {/* ── DETAIL PANEL (both modes) ─────────────────────────────────── */}
      <DetailPanel
        point={selectedPoint}
        onClose={() => setSelectedPoint(null)}
        onFavorite={toggleFavorite}
        onShare={shareLink}
        maxWidth={winW - 32}
        isFav={favorites.includes(selectedPoint?.country)}
        getVolatility={getVolatility}
        getMarketHours={getMarketHours}
      />

      {/* ── MARKET LEADERS + WATCHLIST (3D view) ─────────────────────── */}
      {viewMode === "3d" && points.length > 0 && !compact && (
        <LeadersPanel
          gainers={getTopPerformers(3)}
          losers={getWorstPerformers(3)}
          onClick={handlePointClick}
        />
      )}
      {viewMode === "3d" && favorites.length > 0 && !compact && (
        <WatchlistPanel
          items={points.filter(p => favorites.includes(p.country))}
          onClick={handlePointClick}
          onRemove={toggleFavorite}
        />
      )}

      {/* Small screens: the two panels open from buttons so the globe stays visible */}
      {viewMode === "3d" && points.length > 0 && compact && (
        <>
          <div style={{
            position:"fixed", left:12, bottom: FOOTER_H + 12, zIndex: 410,
            display:"flex", gap:8, fontFamily:"'DM Mono',monospace",
          }}>
            {[
              { key:"leaders", label:"▲▼ LEADERS", color:"#34d399", show:true },
              { key:"watch",   label:`★ WATCHLIST · ${favorites.length}`, color:"#f0b429", show:favorites.length > 0 },
            ].filter(b => b.show).map(b => {
              const on = mobilePanel === b.key;
              return (
                <button key={b.key}
                  onClick={() => setMobilePanel(on ? null : b.key)}
                  aria-expanded={on}
                  style={{
                    padding:"8px 12px", fontSize:10, letterSpacing:"1px",
                    background: on ? "rgba(5,11,22,0.97)" : "rgba(5,11,22,0.85)",
                    border:`1px solid ${on ? b.color : "rgba(255,255,255,0.14)"}`,
                    borderRadius:4, color: on ? b.color : "#a9b9d3",
                    cursor:"pointer", fontFamily:"'DM Mono',monospace",
                    backdropFilter:"blur(6px)",
                  }}>
                  {b.label}
                </button>
              );
            })}
          </div>
          {mobilePanel === "leaders" && (
            <LeadersPanel
              gainers={getTopPerformers(3)}
              losers={getWorstPerformers(3)}
              onClick={(p) => { setMobilePanel(null); handlePointClick(p); }}
              pos={{ right:"auto", left:12, bottom: FOOTER_H + 56, width: Math.min(260, winW - 24) }}
            />
          )}
          {mobilePanel === "watch" && favorites.length > 0 && (
            <WatchlistPanel
              items={points.filter(p => favorites.includes(p.country))}
              onClick={(p) => { setMobilePanel(null); handlePointClick(p); }}
              onRemove={toggleFavorite}
              pos={{ left:12, bottom: FOOTER_H + 56, width: Math.min(240, winW - 24) }}
            />
          )}
        </>
      )}
    </main>
  );
}

export default App;
