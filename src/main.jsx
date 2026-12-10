import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { analyzeMarket } from "./data/marketEngine.js";

const instruments = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY"];
const timeframes = ["1m", "3m", "5m", "15m", "1H", "1D"];

const demoBasePrices = {
  NIFTY: 24850,
  BANKNIFTY: 56420,
  FINNIFTY: 26110,
  MIDCPNIFTY: 13240
};

function buildDemoCandles(instrument, timeframe) {
  const base = demoBasePrices[instrument];
  const candles = [];
  const scale = timeframe === "1m" ? 1 : timeframe === "1D" ? 4 : 2;

  for (let i = 0; i < 60; i++) {
    const movement =
      Math.sin(i * 0.55) * base * 0.0008 * scale +
      Math.cos(i * 0.21) * base * 0.0004 * scale +
      i * base * 0.000015;

    const close = base + movement;
    const open = i === 0 ? close - 2 : candles[i - 1].close;
    const high = Math.max(open, close) + base * 0.0002;
    const low = Math.min(open, close) - base * 0.0002;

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

const moduleGroups = [
  { title: "Market Intelligence", items: ["Market Regime Detector", "Order Flow Intelligence", "Liquidity Map", "Multi-Timeframe Confluence", "Market Breadth & Sector Rotation"] },
  { title: "Options & Strategy", items: ["Options Intelligence", "Strategy Lab & Backtesting", "Performance Intelligence"] },
  { title: "AI & Risk", items: ["News & Event Intelligence", "AI Explanation Engine", "Risk Intelligence", "Smart Workspace"] },
  { title: "Extra Intelligence", items: ["Signal Conflict Detector", "No-Trade Detector", "Prediction vs Reality Tracker"] }
];

const instrumentData = {
  const candles = useMemo(
  () => buildDemoCandles(instrument, timeframe),
  [instrument, timeframe]
);

const analysis = useMemo(
  () => analyzeMarket(candles, "SYNTHETIC DEMO"),
  [candles]
);
  NIFTY: { spot: "Demo: 24,850.00", trend: "Neutral", strength: "Moderate", volatility: "Normal", rsi: "48.6", ema: "Mixed", vwap: "Near VWAP", volume: "Average" },
  BANKNIFTY: { spot: "Demo: 56,420.00", trend: "Sideways", strength: "Moderate", volatility: "High", rsi: "46.2", ema: "EMA 20 below EMA 50", vwap: "Below VWAP", volume: "Above average" },
  FINNIFTY: { spot: "Demo: 26,110.00", trend: "Neutral", strength: "Low", volatility: "Normal", rsi: "51.3", ema: "Mixed", vwap: "Near VWAP", volume: "Average" },
  MIDCPNIFTY: { spot: "Demo: 13,240.00", trend: "Sideways", strength: "Moderate", volatility: "Normal", rsi: "49.1", ema: "Mixed", vwap: "Near VWAP", volume: "Average" }
};

function Metric({ label, value, note }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}

function App() {
  const [instrument, setInstrument] = useState("NIFTY");
  const [timeframe, setTimeframe] = useState("5m");
  const [activeTab, setActiveTab] = useState("Overview");
  const [mode, setMode] = useState("DEMO");
  const [journal, setJournal] = useState([]);
  const data = instrumentData[instrument];

  const explanation = useMemo(() => {
    if (data.trend === "Sideways") return `${instrument} के demo संकेत फिलहाल sideways हैं। VWAP, EMA और RSI में एक जैसी दिशा नहीं दिख रही, इसलिए जल्दबाजी में trade signal मानना सही नहीं होगा।`;
    return `${instrument} के demo संकेत neutral हैं। EMA, VWAP और RSI से अभी मजबूत एकतरफा confirmation नहीं मिलता। बेहतर है कि price structure और volume की पुष्टि का इंतजार करें।`;
  }, [instrument, data]);

  function addPaperNote() {
    setJournal(prev => [{ id: Date.now(), text: `${instrument} • ${timeframe} • Demo observation saved`, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 8));
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand">TRADEINTEL <b>AI</b></div>
          <div className="subbrand">Market Intelligence Workspace</div>
        </div>
        <span className="demo-pill">DEMO MODE</span>
      </header>

      <main>
        <section className="welcome">
          <div>
            <p className="eyebrow">ADVANCED EDUCATIONAL EDITION</p>
            <h1>Market Dashboard</h1>
            <p className="muted">बाजार को समझें, डेटा को पहचानें और risk को पहले देखें।</p>
          </div>
          <div className="mode-switch" aria-label="Data mode">
            <button className={mode === "DEMO" ? "selected" : ""} onClick={() => setMode("DEMO")}>Demo</button>
            <button className={mode === "STUDY" ? "selected" : ""} onClick={() => setMode("STUDY")}>Study</button>
          </div>
        </section>

        <div className="notice"><b>ध्यान दें:</b> यह build synthetic demo values दिखाता है। यह live market feed नहीं है और कोई वास्तविक trade/order नहीं भेजता।</div>

        <section className="panel">
          <div className="section-head">
            <div><h2>Market Selector</h2><p className="muted">Index चुनें और timeframe बदलें</p></div>
            <span className="data-tag">{mode === "DEMO" ? "Synthetic data" : "Study mode"}</span>
          </div>
          <div className="instrument-row">
            {instruments.map(item => <button key={item} className={`instrument ${instrument === item ? "active" : ""}`} onClick={() => setInstrument(item)}>{item}</button>)}
          </div>
          <div className="time-row">
            {timeframes.map(item => <button key={item} className={`time-btn ${timeframe === item ? "active" : ""}`} onClick={() => setTimeframe(item)}>{item}</button>)}
          </div>
          <div className="spot-line"><span>{instrument} indicative value</span><strong>{data.spot}</strong><small>Not a live quote • {timeframe}</small></div>
        </section>

        <nav className="tabs">
          {["Overview", "Options", "Modules", "Paper Journal"].map(tab => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>)}
        </nav>

        {activeTab === "Overview" && <>
          <section className="metric-grid">
            <Metric label="Market Trend" value={data.trend} note="Direction estimate (demo)" />
            <Metric label="Market Strength" value={data.strength} note="Participation estimate" />
            <Metric label="Volatility" value={data.volatility} note="Movement estimate" />
            <Metric label="Signal Status" value="No Trade" note="No confirmed setup" />
          </section>
          <section className="panel">
            <h2>Technical Snapshot</h2>
            <div className="snapshot-grid">
              <Metric label="RSI (14)" value={data.rsi} note="Illustrative" />
              <Metric label="EMA 20 / 50" value={data.ema} />
              <Metric label="VWAP" value={data.vwap} />
              <Metric label="Volume" value={data.volume} />
            </div>
          </section>
          <section className="panel ai-panel">
            <p className="eyebrow">AI EXPLANATION ENGINE</p>
            <h2>Market Explanation</h2>
            <p>{explanation}</p>
            <div className="status-row"><span className="status-dot"></span><b>No-trade check:</b> Confirmation is insufficient in this demo snapshot.</div>
          </section>
          <section className="panel">
            <div className="section-head"><div><h2>Risk Intelligence</h2><p className="muted">Educational risk checklist</p></div></div>
            <ul className="check-list">
              <li>एक trade में पहले से तय risk limit रखें।</li>
              <li>Stop-loss और position sizing को समझे बिना setup न लें।</li>
              <li>News/event और volatility की जाँच करें।</li>
              <li>Demo संकेत को वास्तविक market recommendation न मानें।</li>
            </ul>
          </section>
        </>}

        {activeTab === "Options" && <section className="panel">
          <div className="section-head"><div><h2>Options Intelligence</h2><p className="muted">{instrument} • illustrative option metrics</p></div><span className="data-tag">Demo only</span></div>
          <div className="metric-grid">
            <Metric
  label="Market Trend"
  value={analysis.status === "OK" ? analysis.market.trend : "Unavailable"}
  note="Calculated by Market Engine"
              <Metric label="Market Strength" value={data.strength} note="Participation estimate" />
<Metric label="Volatility" value={data.volatility} note="Movement estimate" />
<Metric label="Signal Status" value="No Trade" note="No confirmed setup" />
</section>
<section className="panel">
<h2>Technical Snapshot</h2>
<div className="snapshot-grid">
<Metric label="RSI (14)" value={data.rsi} note="Illustrative" />
<Metric label="EMA 20 / 50" value={data.ema} />
<Metric label="VWAP" value={data.vwap} />
<Metric label="Volume" value={data.volume} />
</div>
</section>
<section className="panel ai-panel">
<p className="eyebrow">AI EXPLANATION ENGINE</p>
<h2>Market Explanation</h2>
<p>{explanation}</p>
<div className="status-row"><span className="status-dot"></span><b>No-trade check:</b> Confirmation is insufficient in this demo snapshot.</div>
</section>
<section className="panel">
<div className="section-head"><div><h2>Risk Intelligence</h2><p className="muted">Educational risk checklist</p></div></div>
<ul className="check-list">
<li>एक trade में पहले से तय risk limit रखें।</li>
<li>Stop-loss और position sizing को समझे बिना setup न लें।</li>
<li>News/event और volatility की जाँच करें।</li>
<li>Demo संकेत को वास्तविक market recommendation न मानें।</li>
</ul>
</section>
</>}
/>
          </div>
          <h3>Sample option-chain layout</h3>
          <div className="table-wrap"><table><thead><tr><th>Strike</th><th>Call OI</th><th>Put OI</th><th>IV</th></tr></thead><tbody>
            <tr><td>ATM - 100</td><td>Demo</td><td>Demo</td><td>—</td></tr>
            <tr className="highlight"><td>ATM</td><td>Demo</td><td>Demo</td><td>—</td></tr>
            <tr><td>ATM + 100</td><td>Demo</td><td>Demo</td><td>—</td></tr>
          </tbody></table></div>
          <p className="muted tiny">यह केवल UI example है। वास्तविक OI, Greeks, PCR और IV के लिए अधिकृत data provider जरूरी है।</p>
        </section>}

        {activeTab === "Modules" && <div className="module-groups">
          {moduleGroups.map(group => <section className="panel" key={group.title}><h2>{group.title}</h2><div className="module-list">{group.items.map((item, i) => <div className="module-item" key={item}><span className="module-number">{String(i + 1).padStart(2, "0")}</span><span>{item}</span><span className="module-state">UI ready</span></div>)}</div></section>)}
          <p className="muted tiny">Module names and navigation structure are present. Advanced calculations, validated historical data and provider connections are still development work.</p>
        </div>}

        {activeTab === "Paper Journal" && <section className="panel">
          <div className="section-head"><div><h2>Paper Journal</h2><p className="muted">अपनी demo observations save करें</p></div><button className="primary-btn" onClick={addPaperNote}>Save observation</button></div>
          {journal.length === 0 ? <p className="muted">अभी कोई observation save नहीं है।</p> : <div className="journal-list">{journal.map(note => <div className="journal-item" key={note.id}><span>{note.text}</span><small>{note.time}</small></div>)}</div>}
        </section>}

        <footer>
          <b>TRADEINTEL AI V4 • Educational build</b>
          <span>Demo / study only • Not investment advice • No broker order execution</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
