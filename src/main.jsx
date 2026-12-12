
import React, { useMemo, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

import {
  analyzeMarket,
  detectMarketRegime,
  calculateLiquidityZones,
  calculateSupportResistance,
  detectSwingPoints,
  detectSignalConflict,
  detectDataCaution,
  compareTimeframes,
  analyzeDataQuality,
  compareHistoricalPatterns,
  calculatePerformanceMetrics,
  analyzeHistoricalRange,
  calculateRollingVolatility,
  analyzeHistoricalDrawdown,
  calculateTrendEfficiency,
  analyzeHistoricalVolume,
  validateHistoricalDataset,
  buildHistoricalStatistics,
  getEngineInfo
} from "./data/marketEngine.js";

import { parseHistoricalCSV } from "./data/csvHistory.js";
import { detectCandlePatterns } from "./data/patternEngine.js";
import HistoricalChart from "./HistoricalChart.jsx";

// ==================================================
// CONFIGURATION
// ==================================================

const instruments = [
  "NIFTY",
  "BANKNIFTY",
  "FINNIFTY",
  "MIDCPNIFTY"
];

const timeframes = [
  "1m",
  "3m",
  "5m",
  "15m",
  "1H",
  "1D"
];

const tabs = [
  "Overview",
  "Historical Study",
  "Intelligence",
  "V17 Analytics",
  "Patterns"
];

const modules = [
  "Market Trend Detector",
  "Market Regime Intelligence",
  "Historical Price Zones",
  "Support & Resistance",
  "Swing Point Detection",
  "Multi-Timeframe Comparison",
  "Historical Pattern Comparison",
  "Performance Intelligence",
  "Advanced Risk Statistics",
  "Data Quality Intelligence",
  "Bollinger Bands",
  "RSI & MACD Analysis",
  "VWAP & EMA Analysis",
  "Historical Range Study",
  "Chart Pattern Recognition",
  "CSV Data Validation",
  "Rolling Volatility Analysis",
  "Historical Drawdown Analysis",
  "Trend Efficiency Analysis",
  "Historical Volume Intelligence",
  "Dataset Validation V17",
  "Historical Statistics Builder"
];

// ==================================================
// HELPERS
// ==================================================

function formatNumber(value, digits = 2) {
  return Number.isFinite(Number(value))
    ? Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits
      })
    : "N/A";
}

function Metric({ label, value, note }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value ?? "N/A"}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="panel">
      <div className="section-head">
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function EmptyState({ message }) {
  return <p className="muted">{message}</p>;
}

// ==================================================
// SYNTHETIC DEMO DATA
// ==================================================

function buildDemoCandles(instrument, timeframe) {
  const instrumentSeed = instruments.indexOf(instrument) + 1;
  const timeframeSeed = timeframes.indexOf(timeframe) + 1;

  const basePrice = {
    NIFTY: 24000,
    BANKNIFTY: 52000,
    FINNIFTY: 25000,
    MIDCPNIFTY: 13000
  }[instrument];

  return Array.from({ length: 120 }, (_, i) => {
    const trend =
      Math.sin(i * 0.16 + instrumentSeed) * 35 +
      Math.cos(i * 0.07 + timeframeSeed) * 22 +
      i * 1.8;

    const previousTrend =
      Math.sin((i - 1) * 0.16 + instrumentSeed) * 35 +
      Math.cos((i - 1) * 0.07 + timeframeSeed) * 22 +
      (i - 1) * 1.8;

    const close = basePrice + trend;
    const open = basePrice + previousTrend;
    const spread = 12 + Math.abs(Math.sin(i * 0.4)) * 12;

    return {
      date: new Date(
        Date.UTC(2026, 0, 1) + i * 60000
      ).toISOString(),
      open,
      high: Math.max(open, close) + spread,
      low: Math.min(open, close) - spread,
      close,
      volume: 1000 + Math.round(
        Math.abs(Math.sin(i * 0.23)) * 5000
      )
    };
  });
}

// ==================================================
// MAIN APP
// ==================================================

function App() {
  const [instrument, setInstrument] = useState("NIFTY");
  const [timeframe, setTimeframe] = useState("5m");
  const [mode, setMode] = useState("DEMO");
  const [historical, setHistorical] = useState([]);
  const [uploadResult, setUploadResult] = useState(null);
  const [activeTab, setActiveTab] = useState("Overview");
  const [isReadingCSV, setIsReadingCSV] = useState(false);

  // Android-compatible file input reference
  const csvInputRef = useRef(null);

  // ------------------------------------------------
  // DATA SOURCE
  // ------------------------------------------------

  const demoCandles = useMemo(
    () => buildDemoCandles(instrument, timeframe),
    [instrument, timeframe]
  );

  const candles =
    mode === "HISTORICAL" && historical.length
      ? historical
      : demoCandles;

  const source =
    mode === "HISTORICAL" && historical.length
      ? "IMPORTED HISTORICAL CSV"
      : "SYNTHETIC DEMO DATA";

  // ------------------------------------------------
  // EXISTING MARKET ENGINE
  // ------------------------------------------------

  const analysis = useMemo(
    () => analyzeMarket(candles, source),
    [candles, source]
  );

  const regime = useMemo(
    () => detectMarketRegime(analysis),
    [analysis]
  );

  const zones = useMemo(
    () => calculateLiquidityZones(candles, 30),
    [candles]
  );

  const supportResistance = useMemo(
    () => calculateSupportResistance(candles, 60),
    [candles]
  );

  const swingPoints = useMemo(
    () => detectSwingPoints(candles, 2),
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

  const dataQuality = useMemo(
    () => analyzeDataQuality(candles),
    [candles]
  );

  const patterns = useMemo(
    () => detectCandlePatterns(candles),
    [candles]
  );

  const patternComparison = useMemo(
    () => compareHistoricalPatterns(candles, 30),
    [candles]
  );

  const rangeStudy = useMemo(
    () => analyzeHistoricalRange(candles),
    [candles]
  );

  const performance = useMemo(() => {
    const returns = [];

    for (let i = 1; i < candles.length; i++) {
      const previous = Number(candles[i - 1].close);
      const current = Number(candles[i].close);

      if (previous > 0 && Number.isFinite(current)) {
        returns.push(
          ((current - previous) / previous) * 100
        );
      }
    }

    return calculatePerformanceMetrics(returns);
  }, [candles]);

  // ------------------------------------------------
  // V17 HISTORICAL ENGINE
  // ------------------------------------------------

  const rollingVolatility = useMemo(
    () => calculateRollingVolatility(candles, 20),
    [candles]
  );

  const drawdownStudy = useMemo(
    () => analyzeHistoricalDrawdown(candles),
    [candles]
  );

  const trendEfficiency = useMemo(
    () => calculateTrendEfficiency(candles, 20),
    [candles]
  );

  const volumeStudy = useMemo(
    () => analyzeHistoricalVolume(candles, 20),
    [candles]
  );

  const datasetValidation = useMemo(
    () => validateHistoricalDataset(candles),
    [candles]
  );

  const historicalStatistics = useMemo(
    () => buildHistoricalStatistics(candles),
    [candles]
  );

  // ------------------------------------------------
  // MULTI-TIMEFRAME COMPARISON
  // ------------------------------------------------

  const multiTimeframe = useMemo(() => {
    const analyses = timeframes.map(tf => {
      const data = buildDemoCandles(instrument, tf);
      return analyzeMarket(data, "SYNTHETIC DEMO");
    });

    return compareTimeframes(analyses);
  }, [instrument]);

  const engineInfo = useMemo(
    () => getEngineInfo(),
    []
  );

  // ------------------------------------------------
  // CSV FILE PICKER
  // ------------------------------------------------

  function openCSVPicker() {
    setUploadResult(null);
    setActiveTab("Historical Study");

    // Must be triggered directly by a user click
    if (csvInputRef.current) {
      csvInputRef.current.click();
    } else {
      setUploadResult({
        status: "INVALID",
        message: "CSV file selector is unavailable. Please reload the app."
      });
    }
  }

  // ------------------------------------------------
  // CSV IMPORT
  // ------------------------------------------------

  function handleCSVUpload(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    // Reset input so the same file can be selected again
    event.target.value = "";

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadResult({
        status: "INVALID",
        message: "Please select a CSV file."
      });
      return;
    }

    if (isReadingCSV) {
      return;
    }

    setIsReadingCSV(true);

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const csvText = String(reader.result || "");

        if (!csvText.trim()) {
          throw new Error("Selected CSV file is empty.");
        }

        const result = parseHistoricalCSV(csvText);

        setUploadResult(result);

        if (result.status === "OK" && result.candles?.length) {
          setHistorical(result.candles);
          setMode("HISTORICAL");
          setActiveTab("Historical Study");
        }
      } catch (error) {
        setUploadResult({
          status: "INVALID",
          message: error.message || "CSV processing failed."
        });
      } finally {
        setIsReadingCSV(false);
      }
    };

    reader.onerror = () => {
      setUploadResult({
        status: "INVALID",
        message: "Unable to read the selected file."
      });

      setIsReadingCSV(false);
    };

    reader.onabort = () => {
      setUploadResult({
        status: "INVALID",
        message: "CSV file reading was cancelled."
      });

      setIsReadingCSV(false);
    };

    try {
      reader.readAsText(file);
    } catch (error) {
      setUploadResult({
        status: "INVALID",
        message: error.message || "Unable to open CSV file."
      });

      setIsReadingCSV(false);
    }
  }

  function useDemoData() {
    setMode("DEMO");
    setHistorical([]);
    setUploadResult(null);
    setIsReadingCSV(false);
  }

  // ------------------------------------------------
  // DASHBOARD
  // ------------------------------------------------

  return (
    <div className="app-shell">

      <header className="topbar">
        <div>
          <div className="brand">
            TRADEINTEL <b>AI</b>
          </div>
          <div className="subbrand">
            ADVANCED MARKET INTELLIGENCE PLATFORM
          </div>
        </div>

        <span className="demo-pill">
          EDUCATIONAL V17
        </span>
      </header>

      <main>

        <div className="welcome">
          <div>
            <p className="eyebrow">MARKET INTELLIGENCE SYSTEM</p>
            <h1>Market Dashboard</h1>
            <p className="muted">
              Historical market analysis and data intelligence.
            </p>
          </div>

          <div className="mode-switch">
            <button
              className={mode === "DEMO" ? "selected" : ""}
              onClick={useDemoData}
            >
              Demo
            </button>

            <button
              className={mode === "HISTORICAL" ? "selected" : ""}
              onClick={() => {
                if (historical.length) {
                  setMode("HISTORICAL");
                } else {
                  openCSVPicker();
                }
              }}
            >
              CSV
            </button>
          </div>
        </div>

        <div className="notice">
          DEMO / HISTORICAL MODE ONLY. This application does not
          receive live market data, provide trading signals,
          connect to brokers, or execute orders.
        </div>

        {/* MARKET SELECTOR */}

        <Section title="Market Selector">

          <div className="instrument-row">
            {instruments.map(item => (
              <button
                key={item}
                className={
                  instrument === item
                    ? "instrument active"
                    : "instrument"
                }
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
                className={
                  timeframe === item
                    ? "time-btn active"
                    : "time-btn"
                }
                onClick={() => setTimeframe(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="spot-line">
            <span>Last historical close</span>
            <strong>
              {analysis.status === "OK"
                ? formatNumber(analysis.price)
                : "N/A"}
            </strong>
            <small>{source}</small>
          </div>

        </Section>

        {/* NAVIGATION */}

        <nav className="tabs">
          {tabs.map(tab => (
            <button
              key={tab}
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        {/* OVERVIEW */}

        {activeTab === "Overview" && (
          <>
            <Section title="Market Overview">

              {analysis.status === "OK" ? (
                <div className="metric-grid">
                  <Metric
                    label="Market Trend"
                    value={analysis.market.trend}
                    note="Historical trend classification"
                  />

                  <Metric
                    label="Market Strength"
                    value={analysis.market.strength}
                    note="RSI-based description"
                  />

                  <Metric
                    label="Volatility"
                    value={analysis.market.volatility}
                    note="ATR measurement status"
                  />

                  <Metric
                    label="Market Regime"
                    value={regime.regime}
                    note="Historical regime classification"
                  />
                </div>
              ) : (
                <EmptyState message={analysis.message} />
              )}

            </Section>

            <Section title="Indicator Snapshot">

              {analysis.status === "OK" ? (
                <div className="snapshot-grid">
                  <Metric label="EMA 20" value={formatNumber(analysis.indicators.ema20)} />
                  <Metric label="EMA 50" value={formatNumber(analysis.indicators.ema50)} />
                  <Metric label="RSI 14" value={formatNumber(analysis.indicators.rsi)} />
                  <Metric label="VWAP" value={formatNumber(analysis.indicators.vwap)} />
                  <Metric label="MACD" value={formatNumber(analysis.indicators.macd, 3)} />
                  <Metric label="MACD Signal" value={formatNumber(analysis.indicators.macdSignal, 3)} />
                  <Metric label="ATR 14" value={formatNumber(analysis.indicators.atr)} />
                  <Metric label="Bollinger Upper" value={formatNumber(analysis.indicators.bollingerUpper)} />
                  <Metric label="Bollinger Lower" value={formatNumber(analysis.indicators.bollingerLower)} />
                </div>
              ) : (
                <EmptyState message="Indicator data unavailable." />
              )}

            </Section>

            <Section title="Market Explanation">

              <p className="muted">
                {analysis.status === "OK"
                  ? `The supplied ${source.toLowerCase()} currently has a ${analysis.market.trend.toLowerCase()} trend classification and ${analysis.market.strength.toLowerCase()} momentum description. These are historical indicator observations, not predictions.`
                  : analysis.message}
              </p>

              <div className="status-row">
                <span className="status-dot"></span>
                Data source: {source}
              </div>

            </Section>

            <HistoricalChart candles={candles} />
          </>
        )}

        {/* HISTORICAL STUDY */}

        {activeTab === "Historical Study" && (
          <>
            <Section title="Historical CSV Data Import">

              <p className="muted">
                Import historical OHLCV data in CSV format.
                Minimum 30 valid candles are required.
              </p>

              <p className="tiny muted">
                Required columns: Open, High, Low, Close.
                Optional columns: Date, Volume.
              </p>

              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={openCSVPicker}
                  disabled={isReadingCSV}
                >
                  {isReadingCSV ? "Reading CSV..." : "Select CSV File"}
                </button>
              </div>

              {/* Keep native input available as a fallback */}
              <div style={{ marginTop: 12 }}>
                <label>
                  <span className="tiny muted">
                    Or choose a file directly:
                  </span>

                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCSVUpload}
                    disabled={isReadingCSV}
                    style={{
                      display: "block",
                      width: "100%",
                      marginTop: 8
                    }}
                  />
                </label>
              </div>

              <div style={{ marginTop: 12 }}>
                <button
                  className="primary-btn"
                  onClick={useDemoData}
                >
                  Switch to Demo Data
                </button>
              </div>

              {uploadResult && (
                <div className="status-row">
                  <span className="status-dot"></span>
                  {uploadResult.message}
                </div>
              )}

              {uploadResult && (
                <div className="metric-grid">
                  <Metric label="CSV Status" value={uploadResult.status || "UNKNOWN"} />
                  <Metric label="Total Rows" value={uploadResult.totalRows ?? 0} />
                  <Metric label="Valid Rows" value={uploadResult.validRows ?? 0} />
                  <Metric label="Errors" value={uploadResult.errorCount ?? 0} />
                </div>
              )}

              {uploadResult?.errors?.length > 0 && (
                <>
                  <h3>CSV Validation Errors</h3>
                  <ul className="check-list">
                    {uploadResult.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </>
              )}

            </Section>

            <Section title="Historical Data Summary">

              <div className="metric-grid">
                <Metric label="Data Source" value={source} />
                <Metric label="Candles" value={candles.length} />
                <Metric label="Data Quality" value={`${dataQuality.qualityPercent}%`} />
                <Metric label="Invalid Rows" value={dataQuality.invalid} />
              </div>

            </Section>

            <HistoricalChart candles={candles} />
          </>
        )}

        {/* INTELLIGENCE */}

        {activeTab === "Intelligence" && (
          <>
            <Section title="Market Regime Intelligence">

              <div className="metric-grid">
                <Metric label="Regime" value={regime.regime} />
                <Metric label="Trend" value={regime.trend || "N/A"} />
                <Metric label="Strength" value={regime.strength || "N/A"} />
                <Metric label="Volatility" value={regime.volatility || "N/A"} />
              </div>

            </Section>

            <Section title="Historical Price Zones">

              {zones.status === "OK" ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Zone</th>
                        <th>Historical Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zones.zones.map(zone => (
                        <tr key={zone.name}>
                          <td>{zone.name}</td>
                          <td>{formatNumber(zone.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState message="Insufficient data for price zones." />
              )}

              <p className="tiny muted">
                Historical extremes are not actual order-book liquidity.
              </p>

            </Section>

            <Section title="Support & Resistance">

              {supportResistance.status === "OK" ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Historical Level</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supportResistance.support.map((value, index) => (
                        <tr key={`s-${index}`}>
                          <td>Support {index + 1}</td>
                          <td>{formatNumber(value)}</td>
                        </tr>
                      ))}

                      {supportResistance.resistance.map((value, index) => (
                        <tr key={`r-${index}`}>
                          <td>Resistance {index + 1}</td>
                          <td>{formatNumber(value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState message="Insufficient data for support and resistance." />
              )}

              <p className="tiny muted">
                Levels are historical swing-point observations,
                not guaranteed price barriers.
              </p>

            </Section>

            <Section title="Swing Point Detection">

              <div className="metric-grid">
                <Metric label="Status" value={swingPoints.status} />
                <Metric label="Detected Points" value={swingPoints.count ?? 0} />
              </div>

              {swingPoints.points?.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Index</th>
                        <th>Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {swingPoints.points.slice(-10).map((point, index) => (
                        <tr key={index}>
                          <td>{point.type}</td>
                          <td>{point.index}</td>
                          <td>{formatNumber(point.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState message="No swing points detected in this sample." />
              )}

            </Section>

            <Section title="Historical Indicator Comparison">

              <p className="muted">
                {conflict.status === "OK"
                  ? conflict.result
                  : conflict.message}
              </p>

              {conflict.observations?.map((item, index) => (
                <div className="journal-item" key={index}>
                  <span>{item}</span>
                  <small>Observation {index + 1}</small>
                </div>
              ))}

            </Section>

            <Section title="Data Caution">

              <div className="metric-grid">
                <Metric label="Status" value={caution.status} />
                <Metric
                  label="Caution Count"
                  value={caution.cautionCount ?? caution.reasons?.length ?? 0}
                />
              </div>

              <ul className="check-list">
                {caution.reasons?.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>

            </Section>

            <Section title="Multi-Timeframe Comparison">

              <p className="muted">
                {multiTimeframe.status === "OK"
                  ? multiTimeframe.result
                  : multiTimeframe.message}
              </p>

              <div className="metric-grid">
                <Metric
                  label="Timeframes Compared"
                  value={multiTimeframe.timeframeCount ?? 0}
                />
                <Metric label="Status" value={multiTimeframe.status} />
              </div>

              <p className="tiny muted">
                Uses synthetic demo samples for each timeframe.
                It does not compare live market feeds.
              </p>

            </Section>
          </>
        )}

        {/* V17 ANALYTICS */}

        {activeTab === "V17 Analytics" && (
          <>
            <Section title="V17 Rolling Volatility Analysis">

              <div className="metric-grid">
                <Metric label="Status" value={rollingVolatility.status} />
                <Metric
                  label="Latest Volatility"
                  value={formatNumber(rollingVolatility.latest, 4)}
                />
                <Metric
                  label="Average Volatility"
                  value={formatNumber(rollingVolatility.average, 4)}
                />
                <Metric
                  label="Period"
                  value={rollingVolatility.period ?? 20}
                />
              </div>

              <p className="tiny muted">
                {rollingVolatility.method || "Historical percentage-return volatility."}
              </p>

            </Section>

            <Section title="Historical Drawdown Analysis">

              <div className="metric-grid">
                <Metric label="Status" value={drawdownStudy.status} />
                <Metric
                  label="Maximum Drawdown"
                  value={formatNumber(drawdownStudy.maxDrawdown, 4)}
                />
                <Metric
                  label="Current Drawdown"
                  value={formatNumber(drawdownStudy.currentDrawdown, 4)}
                />
                <Metric
                  label="Drawdown Episodes"
                  value={drawdownStudy.episodeCount ?? 0}
                />
              </div>

              <p className="tiny muted">
                Price drawdown is measured from previous historical
                closing peaks. It is not a personal portfolio loss calculation.
              </p>

            </Section>

            <Section title="Trend Efficiency Analysis">

              <div className="metric-grid">
                <Metric label="Status" value={trendEfficiency.status} />

                <Metric
                  label="Efficiency Ratio"
                  value={formatNumber(trendEfficiency.latest, 4)}
                />

                <Metric
                  label="Direction"
                  value={trendEfficiency.direction || "N/A"}
                />

                <Metric
                  label="Description"
                  value={trendEfficiency.description || "N/A"}
                />
              </div>

              <p className="tiny muted">
                Efficiency ratio compares net price movement with
                total movement over the selected historical period.
              </p>

            </Section>

            <Section title="Historical Volume Intelligence">

              <div className="metric-grid">
                <Metric label="Status" value={volumeStudy.status} />
                <Metric
                  label="Latest Volume"
                  value={formatNumber(volumeStudy.latestVolume, 0)}
                />
                <Metric
                  label="Average Volume"
                  value={formatNumber(volumeStudy.averageVolume, 0)}
                />
                <Metric
                  label="Volume Ratio"
                  value={formatNumber(volumeStudy.volumeRatio, 3)}
                />
                <Metric
                  label="Comparison"
                  value={volumeStudy.comparison || "N/A"}
                />
                <Metric
                  label="Total Volume"
                  value={formatNumber(volumeStudy.totalVolume, 0)}
                />
                <Metric
                  label="Zero Volume Candles"
                  value={volumeStudy.zeroVolumeCount ?? 0}
                />
              </div>

            </Section>

            <Section title="V17 Dataset Validation">

              <div className="metric-grid">
                <Metric
                  label="Validation Status"
                  value={datasetValidation.status}
                />
                <Metric
                  label="Quality Score"
                  value={`${formatNumber(datasetValidation.qualityPercent, 1)}%`}
                />
                <Metric
                  label="Valid Candles"
                  value={datasetValidation.valid ?? 0}
                />
                <Metric
                  label="Invalid Candles"
                  value={datasetValidation.invalid ?? 0}
                />
              </div>

              {datasetValidation.warnings?.length > 0 ? (
                <ul className="check-list">
                  {datasetValidation.warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              ) : (
                <EmptyState message="No dataset warnings reported." />
              )}

              <p className="tiny muted">
                Validation checks historical candle structure,
                dates, ordering and duplicate records.
              </p>

            </Section>

            <Section title="Historical Statistics Builder">

              <div className="metric-grid">
                <Metric
                  label="Status"
                  value={historicalStatistics.status}
                />

                <Metric
                  label="Total Candles"
                  value={historicalStatistics.candleCount ?? candles.length}
                />

                <Metric
                  label="Highest Price"
                  value={formatNumber(historicalStatistics.highest)}
                />

                <Metric
                  label="Lowest Price"
                  value={formatNumber(historicalStatistics.lowest)}
                />

                <Metric
                  label="Average Close"
                  value={formatNumber(historicalStatistics.averageClose)}
                />

                <Metric
                  label="Average Volume"
                  value={formatNumber(historicalStatistics.averageVolume, 0)}
                />
              </div>

              <p className="tiny muted">
                Descriptive statistics from the selected historical
                dataset. They do not forecast future prices.
              </p>

            </Section>

            <Section title="V17 Engine Information">

              <div className="metric-grid">
                <Metric label="Engine Version" value={engineInfo.version} />
                <Metric label="Live Data" value={engineInfo.liveData ? "YES" : "NO"} />
                <Metric label="Broker Connection" value={engineInfo.brokerConnection ? "YES" : "NO"} />
                <Metric label="Order Execution" value={engineInfo.orderExecution ? "YES" : "NO"} />
              </div>

              <p className="muted">
                {engineInfo.disclaimer}
              </p>

            </Section>
          </>
        )}

        {/* PATTERNS */}

        {activeTab === "Patterns" && (
          <>
            <Section title="Historical Candle Pattern Recognition">

              <div className="metric-grid">
                <Metric label="Pattern Status" value={patterns.status} />
                <Metric
                  label="Patterns Detected"
                  value={patterns.patternCount ?? patterns.patterns?.length ?? 0}
                />
                <Metric label="Data Candles" value={candles.length} />
              </div>

              {patterns.patterns?.length > 0 ? (
                patterns.patterns.map((pattern, index) => (
                  <div className="journal-item" key={index}>
                    <div>
                      <strong>{pattern.name}</strong>
                      <p className="muted">{pattern.explanation}</p>
                    </div>
                    <small>{pattern.category}</small>
                  </div>
                ))
              ) : (
                <EmptyState message="No recognized candle pattern in the latest sample." />
              )}

              <p className="tiny muted">
                Candle shapes are descriptive historical observations.
                They do not predict future price movements.
              </p>

            </Section>

            <HistoricalChart candles={candles} />
          </>
        )}

        {/* MODULE DIRECTORY */}

        <div className="module-groups">
          <Section title="V17 Intelligence Modules">

            <div className="module-list">
              {modules.map((module, index) => (
                <div className="module-item" key={module}>
                  <span className="module-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span>{module}</span>

                  <span className="module-state">
                    HISTORICAL
                  </span>
                </div>
              ))}
            </div>

          </Section>
        </div>

        <footer>
          <b>TRADEINTEL AI V17</b>
          <span>Advanced Historical Market Intelligence Platform</span>
          <span>Educational / Synthetic / Historical Data Only</span>
          <span>
            No live market feed • No broker connection • No order execution
          </span>
        </footer>

      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
