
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

const instruments = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY"];
const timeframes = ["1m", "3m", "5m", "15m", "1H", "1D"];

const demoBasePrices = {
  NIFTY: 24850,
  BANKNIFTY: 56420,
  FINNIFTY: 26110,
  MIDCPNIFTY: 13240
};

const moduleGroups = [
  {
    title: "Market Intelligence",
    items: [
      "Market Regime Detector",
      "Order Flow Intelligence",
      "Liquidity Map",
      "Multi-Timeframe Confluence",
      "Market Breadth & Sector Rotation"
    ]
  },
  {
    title: "Options & Strategy",
    items: [
      "Options Intelligence",
      "Strategy Lab & Backtesting",
      "Performance Intelligence"
    ]
  },
  {
    title: "AI & Risk",
    items: [
      "News & Event Intelligence",
      "AI Explanation Engine",
      "Risk Intelligence",
      "Smart Workspace"
    ]
  },
  {
    title: "Extra Intelligence",
    items: [
      "Signal Conflict Detector",
      "No-Trade Detector",
      "Prediction vs Reality Tracker"
    ]
  }
];

const functionalModules = [
  "Market Regime Detector",
  "Liquidity Map",
  "Multi-Timeframe Confluence",
  "Signal Conflict Detector",
  "No-Trade Detector"
];

function buildDemoCandles(instrument, timeframe) {
  const base = demoBasePrices[instrument];
  const candles = [];

  const scale =
    timeframe === "1m" ? 1 :
    timeframe === "3m" ? 1.3 :
    timeframe === "5m" ? 1.6 :
    timeframe === "15m" ? 2 :
    timeframe === "1H" ? 3 :
    4;

  const seed = instruments.indexOf(instrument) * 0.7 +
    timeframes.indexOf(timeframe) * 0.2;

  for (let i = 0; i < 60; i++) {
    const movement =
      Math.sin(i * 0.55 + seed) * base * 0.0008 * scale +
      Math.cos(i * 0.21 + seed) * base * 0.0004 * scale +
      i * base * 0.000015;

    const close = base + movement;
    const open = i === 0 ? close - 2 : candles[i - 1].close;

    const high = Math.max(open, close) + base * 0.0002 * scale;
    const low = Math.min(open, close) - base * 0.0002 * scale;

    candles.push({
      open,
      high,
      low,
      close,
      volume: 1000 + ((i * 137) % 900)
    });
  }

  return candles;
}

function Metric({ label, value, note }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function formatValue(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "N/A";
}

function App() {
  const [instrument, setInstrument] = useState("NIFTY");
  const [timeframe, setTimeframe] = useState("5m");
  const [activeTab, setActiveTab] = useState("Overview");
  const [mode, setMode] = useState("DEMO");
  const [journal, setJournal] = useState([]);

  const candles = useMemo(
    () => buildDemoCandles(instrument, timeframe),
    [instrument, timeframe]
  );

  const analysis = useMemo(
    () => analyzeMarket(candles, "SYNTHETIC DEMO"),
    [candles]
  );

  const timeframeAnalyses = useMemo(
    () => timeframes.map(tf =>
      analyzeMarket(
        buildDemoCandles(instrument, tf),
        "SYNTHETIC DEMO"
      )
    ),
    [instrument]
  );

  const engineReady = analysis?.status === "OK";
  const indicators = analysis?.indicators || {};
  const market = analysis?.market || {};

  const regime = useMemo(
    () => detectMarketRegime(analysis),
    [analysis]
  );

  const liquidity = useMemo(
    () => calculateLiquidityZones(candles),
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

  const confluence = useMemo(
    () => compareTimeframes(timeframeAnalyses),
    [timeframeAnalyses]
  );

  const explanation = engineReady
    ? `${instrument} ke synthetic demo data par ${market.trend} trend, ${market.strength} strength aur ${market.volatility} volatility calculate hui hai. Yeh educational analysis hai.`
    : "Analysis ke liye paryapt demo data available nahi hai.";

  function addPaperNote() {
    setJournal(prev => [
      {
        id: Date.now(),
        text: `${instrument} • ${timeframe} • ${engineReady ? market.trend : "Unavailable"} • Demo observation`,
        time: new Date().toLocaleTimeString()
      },
      ...prev
    ].slice(0, 20));
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand">
            TRADEINTEL <b>AI</b>
          </div>
          <div className="subbrand">
            Market Intelligence Workspace
          </div>
        </div>
        <span className="demo-pill">DEMO MODE</span>
      </header>

      <main>
        <section className="welcome">
          <div>
            <p className="eyebrow">V6 FUNCTIONAL INTELLIGENCE EDITION</p>
            <h1>Market Dashboard</h1>
            <p className="muted">
              बाजार को समझें, डेटा को पहचानें और risk को पहले देखें।
            </p>
          </div>

          <div className="mode-switch">
            <button
              className={mode === "DEMO" ? "selected" : ""}
              onClick={() => setMode("DEMO")}
            >
              Demo
            </button>
            <button
              className={mode === "STUDY" ? "selected" : ""}
              onClick={() => setMode("STUDY")}
            >
              Study
            </button>
          </div>
        </section>

        <div className="notice">
          <b>Data notice:</b> Synthetic demo data is being used.
          Study mode is also not connected to historical data yet.
          No live quotes or broker orders are used.
        </div>

        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Market Selector</h2>
              <p className="muted">Index aur timeframe select karein</p>
            </div>
            <span className="data-tag">Synthetic demo</span>
          </div>

          <div className="instrument-row">
            {instruments.map(item => (
              <button
                key={item}
                className={`instrument ${instrument === item ? "active" : ""}`}
                onClick={() => setInstrument(item)}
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
                onClick={() => setTimeframe(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="spot-line">
            <span>{instrument} indicative value</span>
            <strong>
              Demo: {demoBasePrices[instrument].toLocaleString("en-IN", {
                minimumFractionDigits: 2
              })}
            </strong>
            <small>Not a live quote • {timeframe}</small>
          </div>
        </section>

        <nav className="tabs">
          {["Overview", "Options", "Modules", "Paper Journal"].map(tab => (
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
              <Metric
                label="Market Trend"
                value={engineReady ? market.trend : "Unavailable"}
                note="Synthetic calculation"
              />
              <Metric
                label="Market Strength"
                value={engineReady ? market.strength : "Unavailable"}
              />
              <Metric
                label="Volatility"
                value={engineReady ? market.volatility : "Unavailable"}
                note="ATR-based"
              />
              <Metric
                label="Data Status"
                value={engineReady ? "Ready" : "Unavailable"}
                note="Demo engine"
              />
            </section>

            <section className="panel">
              <h2>Technical Snapshot</h2>
              <div className="snapshot-grid">
                <Metric label="RSI (14)" value={formatValue(indicators.rsi)} />
                <Metric label="EMA 20" value={formatValue(indicators.ema20)} />
                <Metric label="EMA 50" value={formatValue(indicators.ema50)} />
                <Metric label="VWAP" value={formatValue(indicators.vwap)} />
                <Metric label="MACD" value={formatValue(indicators.macd)} />
                <Metric label="ATR" value={formatValue(indicators.atr)} />
                <Metric label="Volume" value="Synthetic" />
              </div>
            </section>

            <section className="panel">
              <p className="eyebrow">MODULE 01</p>
              <h2>Market Regime Detector</h2>
              <Metric
                label="Detected Regime"
                value={regime.regime || "Unavailable"}
                note="EMA, RSI and volatility based"
              />
              <p className="muted">
                {regime.status === "OK"
                  ? `Trend: ${regime.trend} • Strength: ${regime.strength}`
                  : "Required data unavailable"}
              </p>
            </section>

            <section className="panel">
              <p className="eyebrow">MODULE 02</p>
              <h2>Liquidity Map</h2>
              <p className="muted">
                Historical price extremes. Actual order-book liquidity nahi.
              </p>

              {liquidity.status === "OK" ? (
                <div className="metric-grid">
                  {liquidity.zones.map(zone => (
                    <Metric
                      key={zone.name}
                      label={zone.name}
                      value={formatValue(zone.price)}
                      note={zone.type}
                    />
                  ))}
                </div>
              ) : (
                <p>Insufficient data</p>
              )}
            </section>

            <section className="panel">
              <p className="eyebrow">MODULE 03</p>
              <h2>Signal Conflict Detector</h2>
              <Metric
                label="Indicator Comparison"
                value={conflict.result || "Unavailable"}
                note="Descriptive comparison only"
              />
              {conflict.observations?.map((item, index) => (
                <p key={index}>• {item}</p>
              ))}
            </section>

            <section className="panel">
              <p className="eyebrow">MODULE 04</p>
              <h2>No-Trade / Data Caution Detector</h2>
              <p className="muted">
                Yeh educational caution flags hain, trading instruction nahi.
              </p>
              <Metric
                label="Caution Checks"
                value={caution.cautionCount ?? "Unavailable"}
              />
              {caution.reasons?.map((reason, index) => (
                <p key={index}>• {reason}</p>
              ))}
            </section>

            <section className="panel">
              <p className="eyebrow">MODULE 05</p>
              <h2>Multi-Timeframe Confluence</h2>
              <Metric
                label="Comparison"
                value={confluence.result || "Unavailable"}
                note={`${confluence.timeframeCount || 0} demo timeframes compared`}
              />

              <div className="module-list">
                {timeframes.map((tf, index) => (
                  <div className="module-item" key={tf}>
                    <span>{tf}</span>
                    <span>
                      {timeframeAnalyses[index]?.market?.trend || "Unavailable"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel ai-panel">
              <p className="eyebrow">AI EXPLANATION ENGINE</p>
              <h2>Market Explanation</h2>
              <p>{explanation}</p>
              <p className="muted">
                Calculations are rule-based. This is not a prediction or
                real-market recommendation.
              </p>
            </section>

            <section className="panel">
              <h2>Risk Intelligence</h2>
              <ul className="check-list">
                <li>Demo observations ko real market data na samjhein.</li>
                <li>Data source aur timestamp verify karein.</li>
                <li>Conflicting indicators ko clearly identify karein.</li>
                <li>Unverified data par decisions na banayein.</li>
              </ul>
            </section>
          </>
        )}

        {activeTab === "Options" && (
          <section className="panel">
            <h2>Options Intelligence</h2>
            <p className="muted">
              {instrument} • No authorized options data feed connected
            </p>
            <div className="metric-grid">
              <Metric label="PCR" value="Unavailable" />
              <Metric label="ATM IV" value="Unavailable" />
              <Metric label="Max Pain" value="Unavailable" />
              <Metric label="OI Data" value="Unavailable" />
              <Metric label="Greeks" value="Unavailable" />
            </div>
            <p className="muted tiny">
              Real OI, IV, PCR, Greeks aur option chain ke liye authorized
              data provider required hai. No fabricated option metrics.
            </p>
          </section>
        )}

        {activeTab === "Modules" && (
          <div className="module-groups">
            {moduleGroups.map(group => (
              <section className="panel" key={group.title}>
                <h2>{group.title}</h2>
                <div className="module-list">
                  {group.items.map((item, index) => {
                    const ready = functionalModules.includes(item);
                    return (
                      <div className="module-item" key={item}>
                        <span className="module-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>{item}</span>
                        <span className="module-state">
                          {ready ? "Functional Demo" : "In Development"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            <p className="muted tiny">
              Functional Demo ka matlab synthetic data par calculation.
              Historical validation aur live provider integration abhi baaki hain.
            </p>
          </div>
        )}

        {activeTab === "Paper Journal" && (
          <section className="panel">
            <div className="section-head">
              <div>
                <h2>Paper Journal</h2>
                <p className="muted">Demo observations save karein</p>
              </div>
              <button className="primary-btn" onClick={addPaperNote}>
                Save observation
              </button>
            </div>

            {journal.length === 0 ? (
              <p className="muted">Abhi koi observation save nahi hai.</p>
            ) : (
              <div className="journal-list">
                {journal.map(note => (
                  <div className="journal-item" key={note.id}>
                    <span>{note.text}</span>
                    <small>{note.time}</small>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <footer>
          <b>TRADEINTEL AI • V6 Educational Build</b>
          <span>
            Synthetic demo only • No live data • No broker execution
          </span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
