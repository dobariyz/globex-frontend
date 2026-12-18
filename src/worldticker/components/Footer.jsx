import { useState, useMemo } from "react";

const SENTIMENT_LABELS = ["EXTREME FEAR", "FEAR", "NEUTRAL", "GREED", "EXTREME GREED"];

function MiniSparkline({ change }) {
  const bars = useMemo(() => {
    const seed = Math.abs(change * 137.5) % 1;
    return Array.from({ length: 8 }, (_, i) => {
      const noise = Math.sin(i * 2.3 + seed * 10) * 0.5 + 0.5;
      const trend = change >= 0 ? i / 9 : 1 - i / 9;
      return Math.max(0.15, Math.min(1, noise * 0.4 + trend * 0.6));
    });
  }, [change]);

  const color = change >= 0 ? "#34d399" : "#f87171";

  return (
    <svg width="32" height="16" viewBox="0 0 32 16" style={{ flexShrink: 0 }}>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 4}
          y={16 - h * 14}
          width="3"
          height={h * 14}
          fill={color}
          opacity={0.4 + i * 0.075}
          rx="0.5"
        />
      ))}
    </svg>
  );
}

function SentimentMeter({ points }) {
  const score = useMemo(() => {
    if (!points?.length) return 50;
    const avg = points.reduce((s, p) => s + p.change, 0) / points.length;
    return Math.min(100, Math.max(0, 50 + avg * 8));
  }, [points]);

  const idx = Math.min(4, Math.floor(score / 20));
  const colors = ["#f87171", "#fb923c", "#facc15", "#4ade80", "#34d399"];
  const color = colors[idx];
  const label = SENTIMENT_LABELS[idx];
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "0 16px 0 14px", minWidth: "140px", flexShrink: 0 }}>
      {infoOpen && (
        <>
          <div onClick={() => setInfoOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 1500 }} />
          <div
            role="dialog"
            aria-label="What the sentiment gauge means"
            style={{
              position: "fixed", left: "12px", bottom: "62px", zIndex: 1501,
              width: "min(290px, calc(100vw - 24px))", padding: "14px",
              background: "rgba(7,13,26,0.98)", border: "1px solid rgba(255,255,255,0.12)",
              borderLeft: `3px solid ${color}`, borderRadius: "6px",
              boxShadow: "0 18px 50px rgba(0,0,0,0.6)",
              fontFamily: "'DM Mono', monospace", color: "#a9b9d3", fontSize: "11px", lineHeight: 1.6, textAlign: "left",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ color: "#c8d8f0", fontWeight: 700, letterSpacing: "1px", fontSize: "10px" }}>
                SENTIMENT · {Math.round(score)} · {label}
              </span>
              <button onClick={() => setInfoOpen(false)} aria-label="Close explanation"
                style={{ background: "none", border: "none", color: "#8a9ab5", cursor: "pointer", fontSize: "14px", lineHeight: 1, padding: 0 }}>×</button>
            </div>
            <p style={{ margin: 0 }}>
              A quick read of the mood across every market loaded here. 50 means the average market is flat;
              lower means most are falling, higher means most are rising.
            </p>
            <p style={{ margin: "8px 0 0" }}>
              Score = 50 + 8 × the average % change, kept between 0 and 100.
            </p>
            <p style={{ margin: "8px 0 0", color: "#f0b429" }}>
              It is not an official index and not investment advice.
            </p>
          </div>
        </>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "8px", color: "#5a6a85", letterSpacing: "1.5px", fontFamily: "'DM Mono', monospace" }}>
          SENTIMENT
          <button
            onClick={() => setInfoOpen((o) => !o)}
            aria-label="What does the sentiment gauge mean?"
            aria-expanded={infoOpen}
            style={{
              width: "14px", height: "14px", borderRadius: "50%", padding: 0,
              border: "1px solid rgba(255,255,255,0.22)", background: infoOpen ? "rgba(0,212,255,0.15)" : "transparent",
              color: infoOpen ? "#00d4ff" : "#8a9ab5", fontSize: "9px", lineHeight: 1, cursor: "pointer",
              fontFamily: "'DM Mono', monospace",
            }}
          >?</button>
        </span>
        <span style={{ fontSize: "8px", color, letterSpacing: "0.5px", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>
          {Math.round(score)}
        </span>
      </div>
      <div
        role="meter"
        aria-label="Market sentiment: average percentage change of loaded markets, scaled 0 to 100"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(score)}
        aria-valuetext={`${Math.round(score)} of 100, ${label}`}
        style={{ position: "relative", height: "4px", background: "rgba(255,255,255,0.05)", borderRadius: "2px", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${score}%`,
            background: `linear-gradient(90deg, #f87171 0%, #facc15 50%, #34d399 100%)`,
            borderRadius: "2px",
            transition: "width 1s ease",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${score}%`,
            top: "-1px",
            transform: "translateX(-50%)",
            width: "2px",
            height: "6px",
            background: "#fff",
            borderRadius: "1px",
          }}
        />
      </div>
      <div style={{ fontSize: "8px", color, letterSpacing: "0.5px", fontFamily: "'DM Mono', monospace", textAlign: "center" }}>
        {label}
      </div>
    </div>
  );
}

function MarketStats({ points, showCards = true }) {
  const { gainers, losers, flat, topGainer, topLoser } = useMemo(() => {
    if (!points?.length) return { gainers: 0, losers: 0, flat: 0 };
    const g = points.filter((p) => p.change > 0.1);
    const l = points.filter((p) => p.change < -0.1);
    const f = points.filter((p) => Math.abs(p.change) <= 0.1);
    const tg = g.reduce((best, p) => (!best || p.change > best.change ? p : best), null);
    const tl = l.reduce((best, p) => (!best || p.change < best.change ? p : best), null);
    return { gainers: g.length, losers: l.length, flat: f.length, topGainer: tg, topLoser: tl };
  }, [points]);

  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        padding: "0 16px",
        borderLeft: "1px solid rgba(255,255,255,0.06)",
        minWidth: "fit-content",
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "2px", alignItems: "center" }}>
        <span style={{ fontSize: "9px", color: "#2a3a50", letterSpacing: "1px", fontFamily: "'DM Mono', monospace" }}>↑</span>
        <span style={{ fontSize: "13px", color: "#34d399", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>{gainers}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "2px", alignItems: "center" }}>
        <span style={{ fontSize: "9px", color: "#2a3a50", letterSpacing: "1px", fontFamily: "'DM Mono', monospace" }}>–</span>
        <span style={{ fontSize: "13px", color: "#5a6a85", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>{flat}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "2px", alignItems: "center" }}>
        <span style={{ fontSize: "9px", color: "#2a3a50", letterSpacing: "1px", fontFamily: "'DM Mono', monospace" }}>↓</span>
        <span style={{ fontSize: "13px", color: "#f87171", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>{losers}</span>
      </div>

      {showCards && topGainer && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1px",
            padding: "4px 8px",
            background: "rgba(52,211,153,0.06)",
            border: "1px solid rgba(52,211,153,0.12)",
            borderRadius: "3px",
            minWidth: "80px",
          }}
        >
          <span style={{ fontSize: "7px", color: "#34d399", letterSpacing: "1.5px", fontFamily: "'DM Mono', monospace" }}>
            TOP GAIN
          </span>
          <span style={{ fontSize: "9px", color: "#8a9ab5", fontFamily: "'DM Mono', monospace" }}>
            {topGainer.index || topGainer.country}
          </span>
          <span style={{ fontSize: "11px", color: "#34d399", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>
            +{topGainer.change.toFixed(2)}%
          </span>
        </div>
      )}

      {showCards && topLoser && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1px",
            padding: "4px 8px",
            background: "rgba(248,113,113,0.06)",
            border: "1px solid rgba(248,113,113,0.12)",
            borderRadius: "3px",
            minWidth: "80px",
          }}
        >
          <span style={{ fontSize: "7px", color: "#f87171", letterSpacing: "1.5px", fontFamily: "'DM Mono', monospace" }}>
            TOP LOSS
          </span>
          <span style={{ fontSize: "9px", color: "#8a9ab5", fontFamily: "'DM Mono', monospace" }}>
            {topLoser.index || topLoser.country}
          </span>
          <span style={{ fontSize: "11px", color: "#f87171", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>
            {topLoser.change.toFixed(2)}%
          </span>
        </div>
      )}
    </div>
  );
}

export function Footer({ points = [], darkMode, handlePointClick, width = 1920 }) {
  // Two copies side by side; the CSS marquee slides exactly one copy, then loops.
  const doubled = useMemo(() => [...points, ...points], [points]);
  const itemWidth = 200;
  const showLabel = width >= 560;
  const showStats = width >= 720;
  const showStatCards = width >= 1100;

  const BORDER = darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
  const BG = darkMode ? "#050b16" : "#f5f5f5";
  const TEXT_PRIMARY = darkMode ? "#c8d8f0" : "#1a1a1a";
  const TEXT_SECONDARY = darkMode ? "#5a6a85" : "#666666";

  return (
    <>
      <style>{`

        .gx-footer-pulse {
          animation: gx-pulse 2s ease-in-out infinite;
        }
        @keyframes gx-pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 6px #f87171; }
          50% { opacity: 0.4; box-shadow: 0 0 2px #f87171; }
        }

        .gx-ticker-card {
          transition: background 0.15s ease;
        }
        .gx-ticker-card:hover {
          background: rgba(0, 212, 255, 0.05) !important;
          border-color: rgba(0, 212, 255, 0.15) !important;
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          fontFamily: "'DM Mono', monospace",
          lineHeight: 1.3,
        }}
      >
        {/* ── MARKET PULSE BAR (above ticker) ── */}
        <div
          style={{
            height: "3px",
            background: BG,
            display: "flex",
            overflow: "hidden",
          }}
        >
          {points.map((p, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                background: p.change > 1 ? "#34d399"
                  : p.change > 0 ? "#6ee7b7"
                  : p.change < -1 ? "#f87171"
                  : p.change < 0 ? "#fca5a5"
                  : "#3a4a60",
                opacity: 0.7 + Math.abs(p.change) * 0.1,
              }}
              title={`${p.country}: ${p.change > 0 ? "+" : ""}${p.change?.toFixed(2)}%`}
            />
          ))}
        </div>

        {/* ── MAIN FOOTER BAR ── */}
        <div
          style={{
            height: "48px",
            background: BG,
            borderTop: `1px solid ${BORDER}`,
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
            boxShadow: "0 -8px 32px rgba(0,0,0,0.6)",
          }}
        >
          {/* LEFT: LIVE + LABEL */}
          {showLabel && <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "0 14px",
              borderRight: `1px solid ${BORDER}`,
              height: "100%",
              flexShrink: 0,
              background: "rgba(0,0,0,0.2)",
            }}
          >
            <div
              className="gx-footer-pulse"
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "#f87171",
                flexShrink: 0,
              }}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
              <span style={{ fontSize: "8px", color: "#f87171", letterSpacing: "1.5px" }}>TICKER</span>
              <span style={{ fontSize: "7px", color: "#2a3a50", letterSpacing: "1px" }}>30S REFRESH</span>
            </div>
          </div>}

          {/* SENTIMENT METER */}
          <SentimentMeter points={points} />

          <div style={{ width: "1px", height: "28px", background: BORDER, flexShrink: 0 }} />

          {/* CENTER: SCROLLING TICKER */}
          <div
            className="gx-marquee-hover"
            style={{ flex: 1, minWidth: 0, overflow: "hidden", position: "relative", height: "100%" }}
          >
            {/* Left fade */}
            <div
              style={{
                position: "absolute", left: 0, top: 0, bottom: 0, width: "40px",
                background: `linear-gradient(90deg, ${BG}, transparent)`,
                zIndex: 2, pointerEvents: "none",
              }}
            />
            {/* Right fade */}
            <div
              style={{
                position: "absolute", right: 0, top: 0, bottom: 0, width: "40px",
                background: `linear-gradient(270deg, ${BG}, transparent)`,
                zIndex: 2, pointerEvents: "none",
              }}
            />

            <div
              className="gx-marquee"
              style={{
                display: "flex",
                alignItems: "center",
                height: "100%",
                width: "max-content",
                animationDuration: `${Math.max(20, points.length * 6.5)}s`,
                gap: "6px",
                padding: "6px 6px 6px 0",
              }}
            >
              {doubled.map((p, i) => {
                const isUp = p.change >= 0;
                const absChange = Math.abs(p.change);
                const color = isUp ? "#34d399" : "#f87171";

                return (
                  <div
                    key={i}
                    className="gx-ticker-card"
                    onClick={() => handlePointClick(p)}
                    aria-hidden={i >= points.length ? true : undefined}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "4px 10px",
                      background: "rgba(255,255,255,0.02)",
                      border: `1px solid ${BORDER}`,
                      borderRadius: "3px",
                      cursor: "pointer",
                      flexShrink: 0,
                      width: `${itemWidth - 12}px`,
                      height: "34px",
                      boxSizing: "border-box",
                    }}
                  >
                    {/* Status dot */}
                    <div
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        background: p.isOpen ? "#34d399" : "#3a4a60",
                        flexShrink: 0,
                      }}
                    />

                    {/* Labels */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "1px", flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: "9px",
                          color: "#8a9ab5",
                          letterSpacing: "0.3px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {p.index || p.country}
                      </span>
                      <span style={{ fontSize: "8px", color: "#3a4a60", whiteSpace: "nowrap" }}>
                        {p.country}
                      </span>
                    </div>

                    {/* Sparkline */}
                    <MiniSparkline change={p.change} />

                    {/* Change */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "1px", alignItems: "flex-end", flexShrink: 0 }}>
                      <span style={{ fontSize: "10px", color, fontWeight: 700, letterSpacing: "0.3px" }}>
                        {isUp ? "+" : ""}{p.change?.toFixed(2)}%
                      </span>
                      <span style={{ fontSize: "8px", color: "#2a3a50" }}>
                        {p.price != null ? `${p.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: MARKET STATS */}
          {showStats && <div style={{ width: "1px", height: "28px", background: BORDER, flexShrink: 0 }} />}
          {showStats && <MarketStats points={points} showCards={showStatCards} />}
        </div>
      </div>
    </>
  );
}