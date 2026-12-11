
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

import {
  analyzeMarket,
  detectMarketRegime,
  calculateLiquidityZones,
  detectSignalConflict,
  detectDataCaution,
  compareTimeframes
} from "./data/marketEngine.js";

import { parseHistoricalCSV } from "./data/csvHistory.js";
import { detectCandlePatterns } from "./data/patternEngine.js";
import HistoricalChart from "./HistoricalChart.jsx";

const instruments = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY"];
const timeframes = ["1m", "3m", "5m", "15m", "1H", "1D"];

const modules = [
  "Market Trend Detector",
  "Order Flow Intelligence",
  "Liquidity Map",
  "Options Intelligence",
  "Multi-Timeframe Analysis",
  "Market Breadth",
  "Strategy & Backtesting Lab",
  "Performance Intelligence",
  "News & Event Intelligence",
  "AI Explanation Engine",
  "Risk Intelligence",
  "Smart Workspace",
  "Historical Data Comparison",
  "Chart Pattern Recognition",
  "Support & Resistance Analysis"
];

function buildDemoCandles(instrument, timeframe) {
  const bases = {
    NIFTY: 24000,
    BANKNIFTY: 52000,
    FINNIFTY: 25000,
    MIDCPNIFTY: 13000
  };

  const seed =
    instruments.indexOf(instrument) +
    timeframes.indexOf(timeframe) + 1;

  const base = bases[instrument] || 20000;

  return Array.from({ length: 100 }, (_, i) => {
    const wave = Math.sin((i + seed) * 0.25) * base * 0.0015;
    const drift = i * base * 0.00003;
    const close = base + drift + wave;

    const previous = i === 0
      ? close - base * 0.0001
      : base + (i - 1) * base * 0.00003 +
        Math.sin((i - 1 + seed) * 0.25) * base * 0.0015;

    const open = previous;
    const spread = base * 0.00045;

    return {
      date: new Date(Date.UTC(2026, 0, 1, 9, i)).toISOString(),
      open,
      high: Math.max(open, close) + spread,
      low: Math.min(open, close) - spread,
      close,
      volume: 1000 + ((i * 37 + seed * 100) % 1500)
    };
  });
}

function formatValue(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return Number(value).toFixed(2);
}

function App() {
  const [instrument, setInstrument] = useState("NIFTY");
  const [timeframe, setTimeframe] = useState("5m");
  const [mode, setMode] = useState("DEMO");
  const [historical, setHistorical] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [activeTab, setActiveTab] = useState("Overview");

  const demoCandles = useMemo(
    () => buildDemoCandles(instrument, timeframe),
    [instrument, timeframe]
  );

  const candles = mode === "STUDY" && historical
    ? historical.candles
    : demoCandles;

  const analysis = useMemo(
    () => analyzeMarket(
      candles,
      mode === "STUDY" ? "IMPORTED HISTORICAL CSV" : "SIMULATED DEMO"
    ),
    [candles, mode]
  );

  const regime = useMemo(
    () => detectMarketRegime(analysis),
    [analysis]
  );

  const zones = useMemo(
    () => calculateLiquidityZones(candles, 20),
    [candles]
  );

  const conflict = useMemo(
    () => detectSignalConflict(analysis),
    [analysis]
  );

  const caution = useMemo(
    () => detectDataCaution(analysis),
    [analysis]
  );

  const patterns = useMemo(
    () => detectCandlePatterns(candles),
    [candles]
  );

  const timeframeAnalyses = useMemo(
    () => timeframes.map(tf =>
      analyzeMarket(
        buildDemoCandles(instrument, tf),
        "SIMULATED DEMO"
      )
    ),
    [instrument]
  );

  const timeframeComparison = useMemo(
    () => compareTimeframes(timeframeAnalyses),
    [timeframeAnalyses]
  );

  async function handleCSVUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseHistoricalCSV(text);

      setUploadResult(result);

      if (result.status === "OK") {
        setHistorical(result);
        setMode("STUDY");
        setActiveTab("Historical Study");
      } else {
        setHistorical(null);
        setMode("DEMO");
      }
    } catch (error) {
      setHistorical(null);
      setMode("DEMO");
      setUploadResult({
        status: "INVALID",
        message: error.message || "CSV could not be read.",
        errors: []
      });
    }

    event.target.value = "";
  }

  function resetDemo() {
    setHistorical(null);
    setUploadResult(null);
    setMode("DEMO");
    setActiveTab("Overview");
  }

  const market = analysis.status === "OK" ? analysis.market : null;
  const indicators = analysis.status === "OK"
    ? analysis.indicators
    : {};

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand">
            TRADEINTEL <b>AI</b>
          </div>
          <div className="subbrand">
            Advanced Market Intelligence Platform
          </div>
        </div>
        <span className="demo-pill">EDUCATIONAL V10</span>
      </header>

      <main>
        <section className="welcome">
          <div>
            <p className="eyebrow">MARKET INTELLIGENCE WORKSPACE</p>
            <h1>Market Dashboard</h1>
            <p className="muted">
              बाजार को समझें, डेटा को पहचानें।
            </p>
          </div>

          <div className="mode-switch">
            <button
              className={mode === "DEMO" ? "selected" : ""}
              onClick={resetDemo}
            >
              Demo
            </button>
            <button
              className={mode === "STUDY" ? "selected" : ""}
              onClick={() => {
                if (historical) setMode("STUDY");
              }}
              disabled={!historical}
            >
              Study
            </button>
          </div>
        </section>

        <section className="notice">
          {mode === "DEMO"
            ? "DEMO MODE — Simulated data only. यह Live Market Data नहीं है।"
            : "STUDY MODE — Imported historical CSV data. Live data या broker orders उपलब्ध नहीं हैं।"}
        </section>

        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Market Selector</h2>
              <p className="muted">Instrument और timeframe चुनें।</p>
            </div>
            <span className="data-tag">V10</span>
          </div>

          <div className="instrument-row">
            {instruments.map(item => (
              <button
                key={item}
                className={`instrument ${instrument === item ? "active" : ""}`}
                onClick={() => {
                  setInstrument(item);
                  if (mode === "STUDY") resetDemo();
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="time-row">
            {timeframes.map(item => (
              <button
                key={item}
                className={`time-btn ${timeframe === item ? "active" : ""}`}
                onClick={() => {
                  setTimeframe(item);
                  if (mode === "STUDY") resetDemo();
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="spot-line">
            <span>Data Source:</span>
            <strong>{mode === "DEMO" ? "Simulated" : "Historical CSV"}</strong>
            <small>{candles.length} candles loaded</small>
          </div>
        </section>

        <nav className="tabs">
          {["Overview", "Historical Study", "Intelligence", "V10 Patterns"].map(tab => (
            <button
              key={tab}
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        {activeTab === "Overview" && (
          <>
            <section className="metric-grid">
              <article className="metric">
                <span>Market Trend</span>
                <strong>{market?.trend || "Unavailable"}</strong>
                <small>Educational classification</small>
              </article>
              <article className="metric">
                <span>Market Strength</span>
                <strong>{market?.strength || "—"}</strong>
                <small>Momentum description</small>
              </article>
              <article className="metric">
                <span>Volatility</span>
                <strong>{market?.volatility || "—"}</strong>
                <small>ATR measurement status</small>
              </article>
              <article className="metric">
                <span>Signal Status</span>
                <strong>Study Only</strong>
                <small>No live trading signals</small>
              </article>
            </section>

            <section className="panel ai-panel">
              <p className="eyebrow">AI MARKET EXPLANATION</p>
              <h2>
                {market?.trend === "BULLISH"
                  ? "Positive historical structure"
                  : market?.trend === "BEARISH"
                    ? "Negative historical structure"
                    : "Neutral / Unclear structure"}
              </h2>
              <p>
                {analysis.status === "OK"
                  ? `Selected data में trend ${market.trend}, strength ${market.strength} और volatility ${market.volatility} दिखाई गई है। यह केवल शैक्षणिक विश्लेषण है।`
                  : analysis.message}
              </p>
              <div className="status-row">
                <span className="status-dot" />
                {mode === "DEMO"
                  ? "Simulated data — Not real market information"
                  : "Historical CSV — Not live market information"}
              </div>
            </section>

            <section className="panel">
              <h2>Indicator Snapshot</h2>
              <div className="metric-grid">
                {[
                  ["Latest Close", analysis.price],
                  ["EMA 20", indicators.ema20],
                  ["EMA 50", indicators.ema50],
                  ["RSI 14", indicators.rsi],
                  ["MACD", indicators.macd],
                  ["MACD Signal", indicators.macdSignal],
                  ["MACD Histogram", indicators.macdHistogram],
                  ["VWAP", indicators.vwap],
                  ["ATR 14", indicators.atr]
                ].map(([label, value]) => (
                  <div className="metric" key={label}>
                    <span>{label}</span>
                    <strong>{formatValue(value)}</strong>
                  </div>
                ))}
              </div>
            </section>

            <HistoricalChart candles={candles} />
          </>
        )}

        {activeTab === "Historical Study" && (
          <>
            <section className="panel">
              <div className="section-head">
                <div>
                  <h2>Historical CSV Analysis</h2>
                  <p className="muted">
                    केवल पुराने डेटा का अध्ययन करें।
                  </p>
                </div>
                <span className="data-tag">CSV</span>
              </div>

              <label className="primary-btn">
                Select Historical CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCSVUpload}
                  hidden
                />
              </label>

              {uploadResult && (
                <div className="status-row">
                  {uploadResult.status === "OK"
                    ? "CSV validation successful."
                    : uploadResult.message}
                </div>
              )}

              {uploadResult && uploadResult.status !== "OK" && (
                <ul className="check-list">
                  {(uploadResult.errors || []).map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              )}

              {historical && (
                <div className="status-row">
                  Valid rows: {historical.validRows} / {historical.totalRows}
                </div>
              )}

              <p className="muted tiny">
                CSV में Open, High, Low, Close और Volume कॉलम होने चाहिए।
                कम से कम 30 valid candles आवश्यक हैं।
              </p>
            </section>

            {mode === "STUDY" && historical && (
              <>
                <HistoricalChart candles={candles} />
                <section className="panel">
                  <h2>Historical Data Summary</h2>
                  <div className="metric-grid">
                    <div className="metric">
                      <span>Valid Candles</span>
                      <strong>{historical.validRows}</strong>
                    </div>
                    <div className="metric">
                      <span>Invalid Rows</span>
                      <strong>{historical.errorCount}</strong>
                    </div>
                    <div className="metric">
                      <span>Analysis Status</span>
                      <strong>{analysis.status}</strong>
                    </div>
                    <div className="metric">
                      <span>Data Source</span>
                      <strong>CSV</strong>
                    </div>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {activeTab === "Intelligence" && (
          <>
            <section className="panel">
              <h2>Market Regime</h2>
              <p>{regime.regime || "Unavailable"}</p>
              <p className="muted">
                Historical market structure classification only.
              </p>
            </section>

            <section className="panel">
              <h2>Historical Price Zones</h2>
              {zones.status === "OK" ? (
                <div className="metric-grid">
                  {zones.zones.map(zone => (
                    <div className="metric" key={zone.name}>
                      <span>{zone.name}</span>
                      <strong>{formatValue(zone.price)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Zones unavailable.</p>
              )}
              <p className="muted tiny">
                ये historical high/low levels हैं, actual order-book liquidity नहीं।
              </p>
            </section>

            <section className="panel">
              <h2>Signal Conflict Detector</h2>
              <p>{conflict.result || conflict.message}</p>
              {conflict.observations?.map(item => (
                <p className="muted" key={item}>• {item}</p>
              ))}
              <p className="muted tiny">
                Indicator agreement कोई prediction या trading instruction नहीं है।
              </p>
            </section>

            <section className="panel">
              <h2>Data Caution</h2>
              <p>{caution.cautionCount ?? "—"} caution checks</p>
              <ul className="check-list">
                {(caution.reasons || []).map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2>Multi-Timeframe Comparison</h2>
              {mode === "DEMO" ? (
                <>
                  <p>{timeframeComparison.result || "Unavailable"}</p>
                  {timeframes.map((tf, index) => (
                    <div className="journal-item" key={tf}>
                      <span>{tf}</span>
                      <strong>
                        {timeframeAnalyses[index].market?.trend || "Unavailable"}
                      </strong>
                    </div>
                  ))}
                  <p className="muted tiny">
                    यह अलग-अलग simulated datasets की तुलना है।
                  </p>
                </>
              ) : (
                <p className="muted">
                  अलग-अलग timeframes की तुलना के लिए हर timeframe की अलग historical CSV आवश्यक है।
                </p>
              )}
            </section>

            <section className="panel module-groups">
              <h2>Intelligence Modules</h2>
              <div className="module-list">
                {modules.map((item, index) => (
                  <div className="module-item" key={item}>
                    <span className="module-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{item}</span>
                    <span className="module-state">
                      {index === 0 || index === 2 || index === 4 ||
                       index === 9 || index === 10 || index === 13
                        ? "Available"
                        : "Development"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === "V10 Patterns" && (
          <>
            <section className="panel">
              <p className="eyebrow">V10 HISTORICAL ANALYSIS</p>
              <h2>Chart Pattern Recognition</h2>
              <p className="muted">
                आखिरी उपलब्ध candle और उसके पहले की candle के आधार पर
                संभावित candle shapes की पहचान।
              </p>

              <div className="metric-grid">
                <div className="metric">
                  <span>Pattern Status</span>
                  <strong>{patterns.status}</strong>
                </div>
                <div className="metric">
                  <span>Patterns Detected</span>
                  <strong>{patterns.patternCount ?? 0}</strong>
                </div>
                <div className="metric">
                  <span>Data Candles</span>
                  <strong>{candles.length}</strong>
                </div>
              </div>
            </section>

            <section className="panel">
              <h2>Detected Patterns</h2>
              {patterns.status !== "OK" ? (
                <p className="muted">
                  कम से कम 3 valid candles आवश्यक हैं।
                </p>
              ) : patterns.patterns.length === 0 ? (
                <p className="muted">
                  अंतिम candle में कोई listed pattern नहीं मिला।
                </p>
              ) : (
                patterns.patterns.map((pattern, index) => (
                  <article className="metric" key={`${pattern.name}-${index}`}>
                    <span>{pattern.category}</span>
                    <h3>{pattern.name}</h3>
                    <p>{pattern.explanation}</p>
                  </article>
                ))
              )}
              <p className="muted tiny">
                Candle patterns केवल ऐतिहासिक आकार बताते हैं। ये भविष्य की
                दिशा या किसी trade की सफलता की भविष्यवाणी नहीं करते।
              </p>
            </section>

            <section className="panel">
              <h2>Pattern Study Chart</h2>
              <HistoricalChart candles={candles} />
            </section>
          </>
        )}

        <footer>
          <b>TRADEINTEL AI V10</b>
          <span>Educational Market Intelligence Platform</span>
          <span>Historical / Simulated Data Only</span>
          <span>No live quotes • No broker connection • No order execution</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
