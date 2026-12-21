import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { getFreshness, formatAge } from "../lib/market-utils";

// Build ticker tape items from the markets actually loaded by the app.
function toTickerItems(points = []) {
  return points.map((p) => ({
    symbol: p.symbol || p.country,
    value: p.price != null ? p.price.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—",
    change: `${p.change >= 0 ? "+" : ""}${p.change.toFixed(2)}%`,
    up: p.change >= 0,
  }));
}

function FilterGroup({ options, active, onSelect, accentColor, accentBg }) {
  return (
    <div style={{ display: "flex", gap: "3px", flexWrap: "wrap" }}>
      {options.map((opt) => {
        const isActive = active === opt.key;
        return (
          <button
            key={opt.key}
            onClick={() => onSelect(opt.key)}
            title={opt.title || opt.label}
            aria-pressed={isActive}
            style={{
              padding: "5px 10px",
              fontSize: "10px",
              fontFamily: "'DM Mono', monospace",
              letterSpacing: "0.5px",
              borderRadius: "3px",
              border: isActive
                ? `1px solid ${accentColor}`
                : "1px solid rgba(255,255,255,0.06)",
              background: isActive ? accentBg : "rgba(255,255,255,0.02)",
              color: isActive ? accentColor : "#5a6a85",
              cursor: "pointer",
              fontWeight: isActive ? 700 : 400,
              transition: "all 0.15s ease",
              whiteSpace: "nowrap",
              textTransform: "uppercase",
            }}
            onMouseEnter={(e) => {
              if (!isActive) {
                e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                e.currentTarget.style.color = "#8a9ab5";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                e.currentTarget.style.color = "#5a6a85";
              }
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

const MARKET_ZONES = [
  { label: "NYC", offset: -4, color: "#00d4ff" },
  { label: "LON", offset: 1, color: "#f0b429" },
  { label: "TKY", offset: 9, color: "#a78bfa" },
  { label: "SGP", offset: 8, color: "#34d399" },
];

function LiveClock({ offset, label, color }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const utc = now.getTime() + now.getTimezoneOffset() * 60000;
      const local = new Date(utc + 3600000 * offset);
      const h = String(local.getHours()).padStart(2, "0");
      const m = String(local.getMinutes()).padStart(2, "0");
      const s = String(local.getSeconds()).padStart(2, "0");
      setTime(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [offset]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1px" }}>
      <span style={{ fontSize: "9px", letterSpacing: "1.5px", color: "#5a6a85", fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>
        {label}
      </span>
      <span style={{ fontSize: "11px", fontFamily: "'DM Mono', monospace", color, letterSpacing: "0.5px", fontWeight: 500 }}>
        {time}
      </span>
    </div>
  );
}

const FILTER_SETS = [
  {
    id: "market",
    title: "Markets",
    options: [
      { key: "all", label: "ALL" },
      { key: "active", label: "OPEN" },
      { key: "movers", label: "MOVERS" },
    ],
    accentColor: "#a78bfa",
    accentBg: "rgba(167,139,250,0.1)",
  },
  {
    id: "region",
    title: "Region",
    options: [
      { key: "all", label: "GLOBAL" },
      { key: "americas", label: "AMR" },
      { key: "europe", label: "EUR" },
      { key: "asia", label: "ASI" },
    ],
    accentColor: "#f0b429",
    accentBg: "rgba(240,180,41,0.08)",
  },
  {
    id: "perf",
    title: "Performance",
    options: [
      { key: "all", label: "ALL" },
      { key: "gainers", label: "▲ GAIN" },
      { key: "losers", label: "▼ LOSS" },
    ],
    accentColor: "#34d399",
    accentBg: "rgba(52,211,153,0.08)",
  },
  {
    id: "vol",
    title: "Volatility",
    options: [
      { key: "all", label: "VOL", panelLabel: "ALL" },
      { key: "high", label: "HIGH" },
      { key: "low", label: "LOW" },
    ],
    accentColor: "#f87171",
    accentBg: "rgba(248,113,113,0.08)",
  },
];

// Re-renders only itself every few seconds to keep the "updated … ago" text current.
function FreshnessBadge({ lastUpdated, fetchFailed, count, short, textSecondary }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  const { state, ageSeconds } = getFreshness(lastUpdated, Math.max(now, lastUpdated ?? 0), fetchFailed);
  const delayed = state === "delayed";
  const color = delayed ? "#f0b429" : "#34d399";
  const age = formatAge(ageSeconds);
  return (
    <div
      role="status"
      title={
        delayed
          ? `Latest saved quote is delayed, ${age}. Individual markets may be older.`
          : `Latest saved quote ${age}. Individual markets may be older.`
      }
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 8px",
        background: delayed ? "rgba(240,180,41,0.08)" : "rgba(52,211,153,0.06)",
        border: `1px solid ${delayed ? "rgba(240,180,41,0.3)" : "rgba(52,211,153,0.15)"}`,
        borderRadius: "3px",
        flexShrink: 0,
        whiteSpace: "nowrap",
      }}
    >
      <div
        className={delayed ? undefined : "globex-pulse"}
        style={{ width: "5px", height: "5px", borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}` }}
      />
      <span style={{ fontSize: "9px", color, letterSpacing: "1px", fontWeight: 500 }}>
        {delayed ? "DELAYED" : "LIVE"}
      </span>
      {(!short || delayed) && (
        <span style={{ fontSize: "9px", color: delayed ? color : textSecondary, letterSpacing: "0.5px" }}>
          {delayed ? `last update ${age}` : `updated ${age}`}
        </span>
      )}
      {!short && (
        <span style={{ fontSize: "9px", color: textSecondary, letterSpacing: "0.5px" }}>
          · {count} mkts
        </span>
      )}
    </div>
  );
}

export function Header({
  darkMode,
  setDarkMode,
  viewMode,
  setViewMode,
  marketMode,
  setMarketMode,
  regionFilter,
  setRegionFilter,
  performanceFilter,
  setPerformanceFilter,
  volatilityFilter,
  setVolatilityFilter,
  searchTerm,
  setSearchTerm,
  exportToCSV,
  onShare,
  lastUpdated = null,
  fetchFailed = false,
  width = 1920,
  points = [],
}) {
  const tickerItems = toTickerItems(points);
  const [panelOpen, setPanelOpen] = useState(false);
  const panelRef = useRef(null);

  // Layout tiers: everything inline on very wide screens, a filters panel below that,
  // and search / export / share move into the panel on small screens.
  const showClocks = width >= 2060;
  const inlineFilters = width >= 1780;
  const compact = width < 900;
  const tiny = width < 480;

  useEffect(() => {
    if (!panelOpen) return undefined;
    const onDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setPanelOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setPanelOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [panelOpen]);

  useEffect(() => { if (inlineFilters) setPanelOpen(false); }, [inlineFilters]);

  const filterValues = { market: marketMode, region: regionFilter, perf: performanceFilter, vol: volatilityFilter };
  const filterSetters = { market: setMarketMode, region: setRegionFilter, perf: setPerformanceFilter, vol: setVolatilityFilter };
  const activeCount =
    FILTER_SETS.filter((f) => filterValues[f.id] !== "all").length + (compact && searchTerm ? 1 : 0);
  const resetFilters = () => {
    FILTER_SETS.forEach((f) => filterSetters[f.id]("all"));
    setSearchTerm("");
  };

  // Theme colors based on dark mode
  const BG = darkMode ? "#070d1a" : "#f5f5f5";
  const BORDER = darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
  const TEXT_PRIMARY = darkMode ? "#c8d8f0" : "#1a1a1a";
  const TEXT_SECONDARY = darkMode ? "#5a6a85" : "#666666";

  const barButton = {
    padding: "6px 12px",
    fontSize: "10px",
    fontFamily: "'DM Mono', monospace",
    letterSpacing: "0.5px",
    textTransform: "uppercase",
    borderRadius: "3px",
    border: `1px solid ${BORDER}`,
    background: "rgba(255,255,255,0.02)",
    color: TEXT_SECONDARY,
    cursor: "pointer",
    transition: "all 0.2s ease",
    whiteSpace: "nowrap",
    flexShrink: 0,
  };

  const searchBox = (
    <div
      className="globex-search"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: compact ? "9px 12px" : "6px 12px",
        background: "rgba(255,255,255,0.02)",
        border: `1px solid ${BORDER}`,
        borderRadius: "4px",
        flex: compact ? "none" : "0 1 190px",
        minWidth: compact ? 0 : "110px",
        transition: "border-color 0.2s",
      }}
      onFocusCapture={(e) => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.3)")}
      onBlurCapture={(e) => (e.currentTarget.style.borderColor = BORDER)}
    >
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
        <circle cx="6.5" cy="6.5" r="5" stroke={TEXT_SECONDARY} strokeWidth="1.5" />
        <line x1="10.5" y1="10.5" x2="14" y2="14" stroke={TEXT_SECONDARY} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        type="text"
        aria-label="Search markets by country or index name"
        placeholder="Search..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          background: "transparent",
          border: "none",
          outline: "none",
          color: TEXT_PRIMARY,
          fontSize: compact ? "16px" : "11px",
          fontFamily: "'DM Mono', monospace",
          letterSpacing: "0.3px",
          width: "100%",
          minWidth: 0,
        }}
      />
      {searchTerm && (
        <button
          onClick={() => setSearchTerm("")}
          aria-label="Clear search"
          style={{ background: "none", border: "none", color: TEXT_SECONDARY, cursor: "pointer", fontSize: "14px", padding: 0, lineHeight: 1 }}
        >
          ×
        </button>
      )}
    </div>
  );

  const shareButton = (
    <button onClick={onShare} className="globex-csv-btn" title="Copy a link to this exact view" style={barButton}>
      ⤴ Share
    </button>
  );
  const csvButton = (
    <button onClick={exportToCSV} className="globex-csv-btn" title="Export visible data to CSV" style={barButton}>
      ↓ CSV
    </button>
  );

  return (
    <>
      <style>{`
        .globex-filter-sep {
          width: 1px;
          height: 20px;
          background: ${BORDER};
          flex-shrink: 0;
        }

        .globex-search input::placeholder {
          color: ${darkMode ? "#3a4a60" : "#999"};
        }

        .globex-view-btn {
          position: relative;
          padding: 6px 14px;
          font-size: 10px;
          font-family: 'DM Mono', monospace;
          letter-spacing: 1px;
          text-transform: uppercase;
          border-radius: 3px;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
          font-weight: 500;
        }

        .globex-pulse {
          animation: globex-pulse-ring 2s ease-in-out infinite;
        }

        @keyframes globex-pulse-ring {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.4); }
        }

        .globex-csv-btn:hover {
          background: rgba(0, 212, 255, 0.08) !important;
          border-color: rgba(0, 212, 255, 0.3) !important;
          color: #00d4ff !important;
        }

        .globex-panel {
          animation: globex-panel-in 0.16s ease;
        }
        @keyframes globex-panel-in {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          fontFamily: "'DM Mono', monospace",
        }}
      >
        {/* -- MAIN HEADER BAND -- */}
        <div
          style={{
            background: BG,
            borderBottom: `1px solid ${BORDER}`,
            height: "62px",
            display: "flex",
            alignItems: "center",
            padding: compact ? "0 12px" : "0 20px",
            gap: compact ? "8px" : "16px",
            boxShadow: "0 1px 24px rgba(0,0,0,0.6)",
          }}
        >
          {/* LOGO */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "fit-content" }}>
            {width >= 380 && (
            <div style={{ position: "relative", width: "30px", height: "30px" }}>
              <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                <circle cx="15" cy="15" r="13" stroke="#00d4ff" strokeWidth="1" opacity="0.3" />
                <circle cx="15" cy="15" r="9" stroke="#00d4ff" strokeWidth="1" opacity="0.5" />
                <circle cx="15" cy="15" r="5" fill="#00d4ff" opacity="0.15" />
                <circle cx="15" cy="15" r="3" fill="#00d4ff" opacity="0.8" />
                <line x1="2" y1="15" x2="28" y2="15" stroke="#00d4ff" strokeWidth="0.5" opacity="0.4" />
                <line x1="15" y1="2" x2="15" y2="28" stroke="#00d4ff" strokeWidth="0.5" opacity="0.4" />
                <ellipse cx="15" cy="15" rx="5.5" ry="13" stroke="#00d4ff" strokeWidth="0.5" opacity="0.35" />
              </svg>
              <div
                className="globex-pulse"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: "#00d4ff",
                  boxShadow: "0 0 8px #00d4ff",
                }}
              />
            </div>
            )}
            <div>
              <div
                style={{
                  fontFamily: "'Chakra Petch', sans-serif",
                  fontSize: "18px",
                  fontWeight: 700,
                  letterSpacing: "3px",
                  background: "linear-gradient(90deg, #00d4ff 0%, #a78bfa 60%, #f0b429 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  textTransform: "uppercase",
                  lineHeight: 1,
                }}
              >
                WORLD TICKER
              </div>
              <div style={{ fontSize: "8px", color: TEXT_SECONDARY, letterSpacing: "2px", marginTop: "2px" }}>
                GLOBAL MARKETS
              </div>
            </div>
          </div>

          <Link to="/about" title="About and market methodology" style={{ color: TEXT_SECONDARY, fontSize: 10 }}>About</Link>

          {/* DATA FRESHNESS */}
          {!tiny && (
            <FreshnessBadge
              lastUpdated={lastUpdated}
              fetchFailed={fetchFailed}
              count={points.length}
              short={width < 1100}
              textSecondary={TEXT_SECONDARY}
            />
          )}

          {/* WORLD CLOCKS - very wide screens only */}
          {showClocks && (
            <div
              style={{
                display: "flex",
                gap: "14px",
                padding: "6px 12px",
                background: "rgba(255,255,255,0.02)",
                border: `1px solid ${BORDER}`,
                borderRadius: "4px",
                flexShrink: 0,
              }}
            >
              {MARKET_ZONES.map((z) => (
                <LiveClock key={z.label} label={z.label} offset={z.offset} color={z.color} />
              ))}
            </div>
          )}

          {!compact && <div className="globex-filter-sep" />}

          {/* VIEW MODE - sliding switch between the globe and the map */}
          <div
            role="group"
            aria-label="Switch between the 3D globe and the 2D map"
            className="wt-switch"
            data-view={viewMode}
            style={{
              border: `1px solid ${BORDER}`,
              background: darkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)",
            }}
          >
            <span className="wt-switch-thumb" aria-hidden="true" />
            {[
              { key: "3d", label: "3D GLOBE", short: "3D", name: "3D globe view" },
              { key: "2d", label: "2D MAP", short: "2D", name: "2D map view" },
            ].map((v) => {
              const on = viewMode === v.key;
              return (
                <button
                  key={v.key}
                  onClick={() => setViewMode(v.key)}
                  className="wt-switch-btn"
                  aria-label={v.name}
                  aria-pressed={on}
                  title={`${v.name} (press V to switch)`}
                  style={{
                    padding: compact ? "0 11px" : "0 14px",
                    color: on ? (darkMode ? "#00d4ff" : "#0e7490") : TEXT_SECONDARY,
                  }}
                >
                  {v.key === "3d" ? (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.3" />
                      <ellipse cx="8" cy="8" rx="2.7" ry="6.2" stroke="currentColor" strokeWidth="1.1" />
                      <path d="M1.8 8h12.4" stroke="currentColor" strokeWidth="1.1" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M1.8 4.2 5.7 2.6l4.6 1.6 3.9-1.6v9.2l-3.9 1.6-4.6-1.6-3.9 1.6V4.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      <path d="M5.7 2.6v9.2M10.3 4.2v9.2" stroke="currentColor" strokeWidth="1.1" />
                    </svg>
                  )}
                  <span>{compact ? v.short : v.label}</span>
                </button>
              );
            })}
          </div>

          {/* FILTERS - inline on very wide screens */}
          {inlineFilters && (
            <div style={{ display: "flex", gap: "8px", flexShrink: 0, alignItems: "center" }}>
              {FILTER_SETS.map((f) => (
                <div key={f.id} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <div className="globex-filter-sep" />
                  <FilterGroup
                    options={f.options}
                    active={filterValues[f.id]}
                    onSelect={filterSetters[f.id]}
                    accentColor={f.accentColor}
                    accentBg={f.accentBg}
                  />
                </div>
              ))}
            </div>
          )}

          {/* SPACER */}
          <div style={{ flex: 1, minWidth: 0 }} />

          {!compact && searchBox}

          {/* FILTERS PANEL - everything below very wide screens */}
          {!inlineFilters && (
            <div ref={panelRef} style={{ flexShrink: 0 }}>
              <button
                onClick={() => setPanelOpen((o) => !o)}
                className="globex-csv-btn"
                aria-haspopup="dialog"
                aria-expanded={panelOpen}
                aria-label={compact ? "Search and filters" : "Filters"}
                style={{
                  ...barButton,
                  padding: compact ? "8px 10px" : barButton.padding,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  ...(activeCount > 0 || panelOpen
                    ? { borderColor: "rgba(0,212,255,0.4)", color: "#00d4ff", background: "rgba(0,212,255,0.08)" }
                    : {}),
                }}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 4h12M4.5 8h7M7 12h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                {!tiny && "Filters"}
                {activeCount > 0 && (
                  <span
                    style={{
                      minWidth: "15px",
                      height: "15px",
                      padding: "0 4px",
                      borderRadius: "8px",
                      background: "#00d4ff",
                      color: "#04101f",
                      fontSize: "9px",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {activeCount}
                  </span>
                )}
              </button>

              {panelOpen && (
                <div
                  className="globex-panel"
                  role="dialog"
                  aria-label="Filters"
                  style={{
                    position: "fixed",
                    top: "96px",
                    right: "12px",
                    width: `${Math.min(340, width - 24)}px`,
                    maxHeight: "calc(100vh - 160px)",
                    overflowY: "auto",
                    zIndex: 2000,
                    textAlign: "left",
                    lineHeight: 1.35,
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                    background: darkMode ? "rgba(7,13,26,0.98)" : "rgba(250,250,250,0.98)",
                    border: `1px solid ${darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"}`,
                    borderRadius: "6px",
                    boxShadow: "0 18px 50px rgba(0,0,0,0.55)",
                  }}
                >
                  {compact && searchBox}
                  {FILTER_SETS.map((f) => (
                    <div key={f.id}>
                      <div style={{ fontSize: "9px", color: TEXT_SECONDARY, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "6px" }}>
                        {f.title}
                      </div>
                      <FilterGroup
                        options={f.options.map((o) => ({ ...o, label: o.panelLabel || o.label }))}
                        active={filterValues[f.id]}
                        onSelect={filterSetters[f.id]}
                        accentColor={f.accentColor}
                        accentBg={f.accentBg}
                      />
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "12px", borderTop: `1px solid ${BORDER}` }}>
                    <button onClick={resetFilters} className="globex-csv-btn" disabled={activeCount === 0 && !searchTerm}
                      style={{ ...barButton, opacity: activeCount === 0 && !searchTerm ? 0.45 : 1 }}>
                      ↺ Reset
                    </button>
                    {compact && shareButton}
                    {compact && csvButton}
                  </div>
                </div>
              )}
            </div>
          )}

          {!compact && shareButton}
          {!compact && csvButton}

          {/* DARK MODE TOGGLE */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? "Light mode" : "Dark mode"}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: `1px solid ${BORDER}`,
              background: "rgba(255,255,255,0.03)",
              color: TEXT_SECONDARY,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "14px",
              flexShrink: 0,
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,212,255,0.3)";
              e.currentTarget.style.color = "#00d4ff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = BORDER;
              e.currentTarget.style.color = TEXT_SECONDARY;
            }}
          >
            {darkMode ? "☀" : "☾"}
          </button>
        </div>

        {/* -- TICKER TAPE -- */}
        <div
          style={{
            height: "26px",
            background: darkMode ? "rgba(4,8,18,0.98)" : "rgba(245,245,245,0.95)",
            borderBottom: `1px solid ${BORDER}`,
            overflow: "hidden",
            position: "relative",
            display: "flex",
            alignItems: "center",
          }}
        >
          {tiny && (
            <div style={{ position: "relative", zIndex: 3, paddingLeft: "8px", flexShrink: 0, background: darkMode ? "rgba(4,8,18,1)" : "rgba(245,245,245,1)", transform: "scale(0.9)", transformOrigin: "left center" }}>
              <FreshnessBadge
                lastUpdated={lastUpdated}
                fetchFailed={fetchFailed}
                count={points.length}
                short
                textSecondary={TEXT_SECONDARY}
              />
            </div>
          )}
          <div style={{ position: "relative", flex: 1, minWidth: 0, height: "100%", overflow: "hidden" }}>
          {/* Left fade */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: tiny ? "24px" : "60px",
              background: `linear-gradient(90deg, ${darkMode ? "rgba(4,8,18,1)" : "rgba(245,245,245,1)"} 0%, transparent 100%)`,
              zIndex: 2,
            }}
          />
          {/* Right fade */}
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: tiny ? "24px" : "60px",
              background: `linear-gradient(270deg, ${darkMode ? "rgba(4,8,18,1)" : "rgba(245,245,245,1)"} 0%, transparent 100%)`,
              zIndex: 2,
            }}
          />

          <div
            className="gx-marquee"
            aria-hidden="true"
            style={{
              display: "flex",
              alignItems: "center",
              height: "100%",
              whiteSpace: "nowrap",
              width: "max-content",
              animationDuration: `${Math.max(20, tickerItems.length * 6.7)}s`,
            }}
          >
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span
                key={i}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0 18px",
                  fontSize: "10px",
                  fontFamily: "'DM Mono', monospace",
                }}
              >
                <span style={{ color: TEXT_SECONDARY, letterSpacing: "0.5px" }}>{item.symbol}</span>
                <span style={{ color: TEXT_PRIMARY, fontWeight: 500 }}>{item.value}</span>
                <span
                  style={{
                    color: item.up ? "#34d399" : "#f87171",
                    fontSize: "9px",
                  }}
                >
                  {item.change}
                </span>
                <span style={{ color: darkMode ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.18)", marginLeft: "22px" }}>·</span>
              </span>
            ))}
          </div>
          </div>
        </div>
      </div>
    </>
  );
}
