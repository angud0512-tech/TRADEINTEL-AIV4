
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
import HistoricalChart from "./HistoricalChart.jsx";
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
    timeframe === "1H" ? 3 : 4;

  const seed =
    instruments.indexOf(instrument) * 0.7 +
    timeframes.indexOf(timeframe) * 0.2;

  for (let i = 0; i < 60; i++) {
    const movement =
      Math.sin(i * 0.55 + seed) * base * 0.0008 * scale +
      Math.cos(i * 0.21 + seed) * base * 0.0004 * scale +
      i * base * 0.000015;

    const close = base + movement;
    const open = i === 0 ? close - 2 : candles[i - 1].close;

    candles.push({
      open,
      high: Math.max(open, close) + base * 0.0002 * scale,
      low: Math.min(open, close) - base * 0.0002 * scale,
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

  const [historical, setHistorical] = useState(null);
  const [csvMessage, setCsvMessage] = useState("");
  const [csvFileName, setCsvFileName] = useState("");

  const demoCandles = useMemo(
    () => buildDemoCandles(instrument, timeframe),
    [instrument, timeframe]
  );

  const studyReady =
    mode === "STUDY" &&
    historical?.status === "OK";

  const candles = studyReady
    ? historical.candles
    : demoCandles;

  const analysis = useMemo(
    () => analyzeMarket(
      candles,
      studyReady ? "IMPORTED HISTORICAL CSV" : "SYNTHETIC DEMO"
    ),
    [candles, studyReady]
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
    ? `${instrument} ke ${studyReady ? "imported historical" : "synthetic demo"} data par ${market.trend} trend, ${market.strength} strength aur ${market.volatility} volatility calculate hui hai. Yeh educational analysis hai.`
    : "Analysis ke liye paryapt valid data available nahi hai.";

  async function handleCSVUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setHistorical(null);
    setCsvFileName(file.name);
    setCsvMessage("CSV file read ho rahi hai...");

    try {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        throw new Error("Sirf CSV file upload karein.");
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error("File size 10 MB se kam honi chahiye.");
      }

      const text = await file.text();
      const result = parseHistoricalCSV(text);

      setHistorical(result);
      setCsvMessage(result.message);

      if (result.status === "OK") {
        setMode("STUDY");
        setActiveTab("Historical Data");
      }
    } catch (error) {
      setHistorical(null);
      setCsvMessage(error.message || "CSV read nahi ho payi.");
    }

    event.target.value = "";
  }

  function addPaperNote() {
    setJournal(prev => [
      {
        id: Date.now(),
        text: `${instrument} • ${timeframe} • ${engineReady ? market.trend : "Unavailable"} • ${studyReady ? "Historical Study" : "Demo"} observation`,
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
        <span className="demo-pill">
          {studyReady ? "STUDY MODE" : "DEMO MODE"}
        </span>
      </header>

      <main>
        <section className="welcome">
          <div>
            <p className="eyebrow">
              V7 HISTORICAL DATA EDITION
            </p>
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
          <b>Data notice:</b>{" "}
          {studyReady
            ? "Imported CSV historical data is being analyzed. Data is not live."
            : "Synthetic demo data is being used. Historical analysis ke liye CSV import karein."}
          {" "}No live quotes or broker orders are used.
        </div>

        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Market Selector</h2>
              <p className="muted">
                Index aur timeframe select karein
              </p>
            </div>
            <span className="data-tag">
              {studyReady ? "Imported CSV" : "Synthetic demo"}
            </span>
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
              {studyReady
                ? `CSV: ${formatValue(candles[candles.length - 1]?.close)}`
                : `Demo: ${demoBasePrices[instrument].toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            </strong>
            <small>
              {studyReady ? "Imported CSV • Not live" : `Not a live quote • ${timeframe}`}
            </small>
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">V7 DATA IMPORT</p>
          <h2>Historical CSV Import</h2>
          <p className="muted">
            OHLCV historical CSV file select karein.
          </p>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleCSVUpload}
          />

          {csvFileName && (
            <p className="muted">
              Selected file: {csvFileName}
            </p>
          )}

          {csvMessage && (
            <p><b>{csvMessage}</b></p>
          )}

          {historical && (
            <>
              <div className="metric-grid">
                <Metric
                  label="Total Rows"
                  value={historical.totalRows}
                />
                <Metric
                  label="Valid Rows"
                  value={historical.validRows}
                />
                <Metric
                  label="Invalid Rows"
                  value={historical.errorCount}
                />
                <Metric
                  label="Validation"
                  value={historical.status}
                />
              </div>

              {historical.errors?.length > 0 && (
                <div>
                  <h3>Validation Errors</h3>
                  {historical.errors.map((error, index) => (
                    <p key={index} className="muted">
                      {error}
                    </p>
                  ))}
                </div>
              )}

              {historical.status === "OK" && (
                <p className="muted">
                  CSV validation successful. Study mode is ready.
                </p>
              )}
            </>
          )}

          <p className="muted tiny">
            Supported columns: Date, Open, High, Low, Close, Volume.
            Minimum 30 valid candles. Maximum file size 10 MB.
          </p>
        </section>

        <nav className="tabs">
          {["Overview", "Historical Data", "Options", "Modules", "Paper Journal"].map(tab => (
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
                note={studyReady ? "Historical calculation" : "Synthetic calculation"}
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
                note={studyReady ? "Imported CSV" : "Demo engine"}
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
                <Metric label="Volume" value={studyReady ? "CSV" : "Synthetic"} />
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
                Historical price extremes, actual order-book liquidity nahi.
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
              ) : <p>Insufficient data</p>}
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
                Educational caution flags, trading instruction nahi.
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
              {studyReady ? (
                <p className="muted">
                  Ek CSV file se alag timeframes verify nahi kiye ja sakte.
                  Har timeframe ki separate historical file chahiye.
                </p>
              ) : (
                <>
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
                </>
              )}
            </section>

            <section className="panel ai-panel">
              <p className="eyebrow">AI EXPLANATION ENGINE</p>
              <h2>Market Explanation</h2>
              <p>{explanation}</p>
              <p className="muted">
                Rule-based educational analysis. Not a prediction or real-market recommendation.
              </p>
            </section>

            <section className="panel">
              <h2>Risk Intelligence</h2>
              <ul className="check-list">
                <li>Imported historical data ko live data na samjhein.</li>
                <li>CSV source aur date range verify karein.</li>
                <li>Incorrect candles analysis ko affect kar sakte hain.</li>
                <li>Historical results future performance guarantee nahi karte.</li>
              </ul>
            </section>
          </>
        )}

        {activeTab === "Historical Data" && (
          <section className="panel">
            <h2>Historical Analysis</h2>
            {!studyReady ? (
              <p className="muted">
                Pehle valid CSV file upload karein aur Study mode select karein.
              </p>
            ) : (
              <>
                <p className="muted">
                  Source: {csvFileName || "Imported CSV"} • Historical data only
                </p>
                <div className="metric-grid">
                  <Metric label="Candles" value={candles.length} />
                  <Metric label="First Close" value={formatValue(candles[0]?.close)} />
                  <Metric label="Latest Close" value={formatValue(candles[candles.length - 1]?.close)} />
                  <Metric label="Total Volume" value={candles.reduce((sum, item) => sum + item.volume, 0).toLocaleString("en-IN")} />
                </div>
                <HistoricalChart candles={candles} />
                <h3>Latest Historical Candles</h3>
                <div className="module-list">
                  {candles.slice(-10).reverse().map((candle, index) => (
                    <div className="module-item" key={index}>
                      <span>{candle.date || `Candle ${candles.length - index}`}</span>
                      <span>
                        O {formatValue(candle.open)} | H {formatValue(candle.high)} | L {formatValue(candle.low)} | C {formatValue(candle.close)}
                      </span>
                    </div>
                  ))}
                </div>
                <h3>Historical Indicators</h3>
                <div className="snapshot-grid">
                  <Metric label="RSI (14)" value={formatValue(indicators.rsi)} />
                  <Metric label="EMA 20" value={formatValue(indicators.ema20)} />
                  <Metric label="EMA 50" value={formatValue(indicators.ema50)} />
                  <Metric label="VWAP" value={formatValue(indicators.vwap)} />
                  <Metric label="MACD" value={formatValue(indicators.macd)} />
                  <Metric label="ATR" value={formatValue(indicators.atr)} />
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === "Options" && (
          <section className="panel">
            <h2>Options Intelligence</h2>
            <p className="muted">
              No authorized options data feed connected.
            </p>
            <div className="metric-grid">
              <Metric label="PCR" value="Unavailable" />
              <Metric label="ATM IV" value="Unavailable" />
              <Metric label="Max Pain" value="Unavailable" />
              <Metric label="OI Data" value="Unavailable" />
              <Metric label="Greeks" value="Unavailable" />
            </div>
            <p className="muted tiny">
              No fabricated option metrics.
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
              Historical CSV analysis is now available. Other modules remain in development.
            </p>
          </div>
        )}

        {activeTab === "Paper Journal" && (
          <section className="panel">
            <div className="section-head">
              <div>
                <h2>Paper Journal</h2>
                <p className="muted">
                  Educational observations save karein
                </p>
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
          <b>TRADEINTEL AI • V7 Educational Build</b>
          <span>
            Historical CSV + Synthetic Demo • No live data • No broker execution
          </span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
