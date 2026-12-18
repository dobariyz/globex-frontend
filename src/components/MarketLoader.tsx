// Loading screen for the market view. Styles live in src/worldticker/loader.css.
export function MarketLoader() {
  return (
    <div className="wt-loader" role="status" aria-live="polite">
      <svg className="wt-loader-globe" viewBox="0 0 84 84" fill="none" aria-hidden="true">
        <circle cx="42" cy="42" r="36" stroke="#00d4ff" strokeWidth="1.2" opacity="0.55" />
        <line x1="6" y1="42" x2="78" y2="42" stroke="#00d4ff" strokeWidth="0.8" opacity="0.4" />
        <ellipse cx="42" cy="42" rx="36" ry="15" stroke="#00d4ff" strokeWidth="0.8" opacity="0.3" />
        <ellipse
          className="wt-meridian"
          cx="42"
          cy="42"
          rx="17"
          ry="36"
          stroke="#a78bfa"
          strokeWidth="1"
          opacity="0.7"
        />
        <circle cx="42" cy="42" r="4" fill="#00d4ff" />
      </svg>
      <div className="wt-loader-bars" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="wt-loader-text">Loading live markets…</div>
    </div>
  );
}
