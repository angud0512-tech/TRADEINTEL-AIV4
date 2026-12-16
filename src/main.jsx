
import React, { useMemo, useState, useRef, useEffect } from "react";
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
  resampleHistoricalCandles,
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
import { loadHistoricalCandles, saveHistoricalCandles, clearHistoricalCandles } from "./data/historicalStorage.js";
import { detectCandlePatterns } from "./data/patternEngine.js";
import HistoricalChart from "./HistoricalChart.jsx";

// ==================================================
// 1. CONFIGURATION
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

const timeframeMinutes = {
  "1m": 1,
  "3m": 3,
  "5m": 5,
  "15m": 15,
  "1H": 60,
  "1D": 1440
};

const tabs = [
  "Overview",
  "Live Dashboard",
  "Market Intelligence",
  "Historical Study",
  "Paper Trading",
  "Intelligence",
  "V19 Beta Analytics",
  "Patterns",
  "V19 Intelligence"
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
  "Indicator Observations",
  "Historical Range Study",
  "Chart Pattern Recognition",
  "CSV Data Validation",
  "Rolling Volatility Analysis",
  "Historical Drawdown Analysis",
  "Trend Efficiency Analysis",
  "Historical Volume Intelligence",
  "Dataset Validation V19",
  "Historical Statistics Builder",
  "Market Breadth Intelligence",
  "Sector Rotation Analysis",
  "Options Data Study",
  "Multi-Timeframe Intelligence",
  "Strategy Research Lab",
  "Trade Journal Intelligence"
];

// ==================================================
// 2. HELPERS
// ==================================================

function formatNumber(value, digits = 2) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "N/A";
  }

  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  });
}

function formatPercent(value, digits = 2) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "N/A";
  }

  return `${formatNumber(value, digits)}%`;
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

function StatusLine({ children }) {
  return (
    <div className="status-row">
      <span className="status-dot"></span>
      {children}
    </div>
  );
}

function DataTable({ headers, children }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map(header => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ==================================================
// 3. SYNTHETIC DEMO DATA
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

  const intervalMinutes = timeframeMinutes[timeframe] || 5;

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
        Date.UTC(2026, 0, 1) +
        i * intervalMinutes * 60000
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
// 4. MAIN APP
// ==================================================

function App() {
  const [restoredCSV] = useState(() => loadHistoricalCandles());
  const [instrument, setInstrument] = useState("NIFTY");
  const [timeframe, setTimeframe] = useState("5m");
  const [mode, setMode] = useState(restoredCSV ? "HISTORICAL" : "DEMO");
  const [historical, setHistorical] = useState(() => restoredCSV?.candles || []);
  const [uploadResult, setUploadResult] = useState(() => restoredCSV ? ({
    status: "OK",
    totalRows: restoredCSV.candles.length,
    validRows: restoredCSV.candles.length,
    invalidRows: 0,
    errorCount: 0,
    errors: [],
    message: "Previously imported CSV restored from this device."
  }) : null);
  const [activeTab, setActiveTab] = useState("Overview");
  const [isReadingCSV, setIsReadingCSV] = useState(false);
  const [demoTick, setDemoTick] = useState(0);
  const [journalText, setJournalText] = useState("");
  const [journalEntries, setJournalEntries] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("tradeintel.ai.v19.study-journal.v1");
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(
        "tradeintel.ai.v19.study-journal.v1",
        JSON.stringify(journalEntries.slice(0, 100))
      );
    } catch {
      // Journal remains usable in memory if local storage is unavailable.
    }
  }, [journalEntries]);

  function saveJournalObservation(event) {
    event.preventDefault();
    const note = journalText.trim();
    if (!note) return;
    setJournalEntries(current => [
      { id: `${Date.now()}-${current.length}`, createdAt: new Date().toISOString(), instrument, timeframe, source, note },
      ...current
    ].slice(0, 100));
    setJournalText("");
  }

  // Clearly labelled simulated ticker: this is NOT an exchange feed.
  useEffect(() => {
    const timer = setInterval(() => setDemoTick(value => value + 1), 2000);
    return () => clearInterval(timer);
  }, []);

  const simulatedPrice = useMemo(() => {
    const base = { NIFTY: 24000, BANKNIFTY: 52000, FINNIFTY: 25000, MIDCPNIFTY: 13000 }[instrument];
    return base + Math.sin(demoTick * 0.7) * 18 + Math.cos(demoTick * 0.23) * 9;
  }, [demoTick, instrument]);

  const csvInputRef = useRef(null);
  const csvReaderRef = useRef(null);

  // ==================================================
  // 5. DATA SOURCE
  // ==================================================

  const demoCandles = useMemo(
    () => buildDemoCandles(instrument, timeframe),
    [instrument, timeframe]
  );

  const isHistoricalMode =
    mode === "HISTORICAL" && historical.length > 0;

  const candles = isHistoricalMode
    ? historical
    : demoCandles;

  const source = isHistoricalMode
    ? "IMPORTED HISTORICAL CSV"
    : "SYNTHETIC DEMO DATA";

  // ==================================================
  // 6. CORE MARKET ENGINE
  // ==================================================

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

  // ==================================================
  // 7. HISTORICAL PATTERN COMPARISON
  // ==================================================

  const patternComparison = useMemo(
    () => compareHistoricalPatterns(candles, 30),
    [candles]
  );

  // ==================================================
  // 8. HISTORICAL RANGE
  // ==================================================

  const rangeStudy = useMemo(
    () => analyzeHistoricalRange(candles),
    [candles]
  );

  // ==================================================
  // 9. HISTORICAL PERFORMANCE STATISTICS
  // ==================================================

  const performance = useMemo(() => {
    const returns = [];

    for (let i = 1; i < candles.length; i++) {
      const previous = Number(candles[i - 1].close);
      const current = Number(candles[i].close);

      if (
        Number.isFinite(previous) &&
        Number.isFinite(current) &&
        previous > 0
      ) {
        returns.push(
          ((current - previous) / previous) * 100
        );
      }
    }

    return calculatePerformanceMetrics(returns);
  }, [candles]);

  // ==================================================
  // 10. V19 BETA HISTORICAL ANALYTICS
  // ==================================================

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

  // ==================================================
  // 11. MULTI-TIMEFRAME COMPARISON
  // ==================================================

  const multiTimeframe = useMemo(() => {
    if (!isHistoricalMode) {
      const analyses = timeframes.map(tf =>
        analyzeMarket(
          buildDemoCandles(instrument, tf),
          `SYNTHETIC DEMO ${tf}`
        )
      );
      const comparison = compareTimeframes(analyses);
      return {
        ...comparison,
        rows: timeframes.map((tf, index) => ({
          timeframe: tf,
          status: analyses[index]?.status || "UNAVAILABLE",
          trend: analyses[index]?.market?.trend || "N/A",
          candleCount: buildDemoCandles(instrument, tf).length
        })),
        dataSource: "SYNTHETIC DEMO DATA",
        note: "Demo mode uses synthetic samples. Imported CSV is not active."
      };
    }

    const analyses = [];
    const rows = timeframes.map(tf => {
      const resampled = resampleHistoricalCandles(
        historical,
        timeframeMinutes[tf]
      );

      const result = resampled.status === "OK"
        ? analyzeMarket(
            resampled.candles,
            `IMPORTED HISTORICAL CSV ${tf}`
          )
        : {
            status: resampled.status,
            message: resampled.message
          };

      analyses.push(result);

      return {
        timeframe: tf,
        status: result.status,
        trend: result.market?.trend || "N/A",
        candleCount: resampled.candles?.length || 0,
        sourceIntervalMinutes: resampled.sourceIntervalMinutes,
        message: result.status === "OK"
          ? resampled.message
          : (result.message || resampled.message)
      };
    });

    const comparison = compareTimeframes(analyses);

    return {
      ...comparison,
      rows,
      dataSource: "IMPORTED HISTORICAL CSV",
      note: "CSV bars are grouped by timestamp into larger timeframes. Finer-than-source timeframes and analyses with fewer than 50 candles are unavailable."
    };
  }, [isHistoricalMode, historical, instrument, timeframe]);

  // ==================================================
  // 12. ENGINE INFORMATION
  // ==================================================

  const engineInfo = useMemo(
    () => getEngineInfo(),
    []
  );

  // ==================================================
  // 13. CSV FILE PICKER
  // ==================================================

  function openCSVPicker() {
    setUploadResult(null);
    setActiveTab("Historical Study");

    if (csvInputRef.current) {
      csvInputRef.current.click();
    } else {
      setUploadResult({
        status: "INVALID",
        message: "CSV file selector is unavailable. Please reload the app."
      });
    }
  }

  // ==================================================
  // 14. CSV IMPORT
  // ==================================================

  function handleCSVUpload(event) {
    const file = event.target.files?.[0];

    if (!file || isReadingCSV) return;

    event.target.value = "";

    // Clear previously imported data before validating a new file.
    // This prevents stale historical candles from remaining active
    // when the newly selected CSV is invalid or cannot be read.
    setHistorical([]);
    setMode("DEMO");
    setUploadResult(null);
    clearHistoricalCandles();

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadResult({
        status: "INVALID",
        message: "Please select a CSV file."
      });
      return;
    }

    setIsReadingCSV(true);

    const reader = new FileReader();
    csvReaderRef.current = reader;

    reader.onload = () => {
      if (csvReaderRef.current !== reader) return;
      try {
        const csvText = String(reader.result || "");

        if (!csvText.trim()) {
          throw new Error("Selected CSV file is empty.");
        }

        const result = parseHistoricalCSV(csvText);

        setUploadResult(result);

        if (
          result.status === "OK" &&
          result.candles?.length
        ) {
          const persistence = saveHistoricalCandles(result.candles);
          setHistorical(result.candles);
          setMode("HISTORICAL");
          setActiveTab("Historical Study");
          if (!persistence.ok) {
            setUploadResult({
              ...result,
              message: `${result.message || "CSV validation successful."} CSV is loaded for this session, but device storage was unavailable; it may not remain after restart.`
            });
          } else {
            setUploadResult({
              ...result,
              message: `${result.message || "CSV validation successful."} CSV saved on this device for the next app launch.`
            });
          }
        }
      } catch (error) {
        setUploadResult({
          status: "INVALID",
          message: error.message || "CSV processing failed."
        });
      } finally {
        if (csvReaderRef.current === reader) {
          csvReaderRef.current = null;
          setIsReadingCSV(false);
        }
      }
    };

    reader.onerror = () => {
      if (csvReaderRef.current !== reader) return;
      csvReaderRef.current = null;
      setUploadResult({
        status: "INVALID",
        message: "Unable to read the selected file."
      });

      setIsReadingCSV(false);
    };

    reader.onabort = () => {
      if (csvReaderRef.current !== reader) return;
      csvReaderRef.current = null;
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

  // ==================================================
  // 15. DEMO MODE
  // ==================================================

  function useDemoData() {
    const activeReader = csvReaderRef.current;
    csvReaderRef.current = null;
    if (activeReader && activeReader.readyState === FileReader.LOADING) {
      activeReader.abort();
    }

    setMode("DEMO");
    setHistorical([]);
    setUploadResult(null);
    clearHistoricalCandles();
    setIsReadingCSV(false);
  }

  // ==================================================
  // 16. DASHBOARD
  // ==================================================

  return (
    <div className="app-shell">

      {/* HEADER */}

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
          EDUCATIONAL V19 BETA
        </span>
      </header>

      <main>

        {/* WELCOME */}

        <div className="welcome">
          <div>
            <p className="eyebrow">
              MARKET INTELLIGENCE SYSTEM
            </p>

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

          {isHistoricalMode && (
            <p className="tiny muted">
              Imported CSV data is not resampled when the instrument
              or timeframe selector changes. CSV files do not identify
              the instrument automatically, so the instrument and timeframe
              selectors are display labels only; they do not change the
              imported candles or their actual source interval.
            </p>
          )}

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

        {/* ==================================================
            OVERVIEW
        ================================================== */}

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

                  <Metric
                    label="EMA 20"
                    value={formatNumber(analysis.indicators.ema20)}
                  />

                  <Metric
                    label="EMA 50"
                    value={formatNumber(analysis.indicators.ema50)}
                  />

                  <Metric
                    label="RSI 14"
                    value={formatNumber(analysis.indicators.rsi)}
                  />

                  <Metric
                    label="VWAP"
                    value={formatNumber(analysis.indicators.vwap)}
                  />

                  <Metric
                    label="MACD"
                    value={formatNumber(analysis.indicators.macd, 3)}
                  />

                  <Metric
                    label="MACD Signal"
                    value={formatNumber(analysis.indicators.macdSignal, 3)}
                  />

                  <Metric
                    label="MACD Histogram"
                    value={formatNumber(analysis.indicators.macdHistogram, 3)}
                  />

                  <Metric
                    label="ATR 14"
                    value={formatNumber(analysis.indicators.atr)}
                  />

                  <Metric
                    label="Bollinger Upper"
                    value={formatNumber(analysis.indicators.bollingerUpper)}
                  />

                  <Metric
                    label="Bollinger Middle"
                    value={formatNumber(analysis.indicators.bollingerMiddle)}
                  />

                  <Metric
                    label="Bollinger Lower"
                    value={formatNumber(analysis.indicators.bollingerLower)}
                  />

                </div>
              ) : (
                <EmptyState message="Indicator data unavailable." />
              )}

            </Section>

            <Section title="Market Explanation">

              <p className="muted">
                {analysis.status === "OK"
                  ? `The supplied ${source.toLowerCase()} has a ${analysis.market.trend.toLowerCase()} trend classification and ${analysis.market.strength.toLowerCase()} momentum description. These are historical observations, not predictions.`
                  : analysis.message}
              </p>

              <StatusLine>
                Data source: {source}
              </StatusLine>

            </Section>

            <Section title="Data Quality Snapshot">

              <div className="metric-grid">

                <Metric
                  label="Quality"
                  value={formatPercent(dataQuality.qualityPercent)}
                />

                <Metric
                  label="Valid Candles"
                  value={dataQuality.valid}
                />

                <Metric
                  label="Invalid Candles"
                  value={dataQuality.invalid}
                />

                <Metric
                  label="Total Candles"
                  value={dataQuality.total}
                />

              </div>

            </Section>

            <HistoricalChart candles={candles} />

          </>
        )}

        {/* ==================================================
            HISTORICAL STUDY
        ================================================== */}

        {activeTab === "Historical Study" && (
          <>

            <Section title="Historical CSV Data Import">

              <p className="muted">
                Import historical OHLCV data in CSV format.
                Minimum 30 valid candles are required by the CSV importer.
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
                  {isReadingCSV
                    ? "Reading CSV..."
                    : "Select CSV File"}
                </button>
              </div>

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
                <>
                  <StatusLine>
                    {uploadResult.message}
                  </StatusLine>

                  <div className="metric-grid">

                    <Metric
                      label="CSV Status"
                      value={uploadResult.status || "UNKNOWN"}
                    />

                    <Metric
                      label="Total Rows"
                      value={uploadResult.totalRows ?? 0}
                    />

                    <Metric
                      label="Valid Rows"
                      value={uploadResult.validRows ?? 0}
                    />

                    <Metric
                      label="Errors"
                      value={uploadResult.errorCount ?? 0}
                    />

                  </div>
                </>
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

                <Metric
                  label="Data Source"
                  value={source}
                />

                <Metric
                  label="Candles"
                  value={candles.length}
                />

                <Metric
                  label="Data Quality"
                  value={formatPercent(dataQuality.qualityPercent)}
                />

                <Metric
                  label="Invalid Rows"
                  value={dataQuality.invalid}
                />

              </div>

            </Section>

            <Section title="Historical Range Study">

              {rangeStudy.status === "OK" ? (
                <div className="metric-grid">

                  <Metric
                    label="Highest Price"
                    value={formatNumber(rangeStudy.highest)}
                  />

                  <Metric
                    label="Lowest Price"
                    value={formatNumber(rangeStudy.lowest)}
                  />

                  <Metric
                    label="Absolute Range"
                    value={formatNumber(rangeStudy.absoluteRange)}
                  />

                  <Metric
                    label="Historical Change"
                    value={formatPercent(rangeStudy.historicalChangePercent)}
                  />

                  <Metric
                    label="First Close"
                    value={formatNumber(rangeStudy.firstClose)}
                  />

                  <Metric
                    label="Last Close"
                    value={formatNumber(rangeStudy.lastClose)}
                  />

                  <Metric
                    label="Candle Count"
                    value={rangeStudy.candleCount}
                  />

                </div>
              ) : (
                <EmptyState message="Insufficient data for historical range study." />
              )}

              <p className="tiny muted">
                Range statistics describe the supplied sample only.
              </p>

            </Section>

            <HistoricalChart candles={candles} />

          </>
        )}

        {/* ==================================================
            INTELLIGENCE
        ================================================== */}

        {activeTab === "Intelligence" && (
          <>

            <Section title="Market Regime Intelligence">

              <div className="metric-grid">

                <Metric
                  label="Regime"
                  value={regime.regime}
                />

                <Metric
                  label="Trend"
                  value={regime.trend || "N/A"}
                />

                <Metric
                  label="Strength"
                  value={regime.strength || "N/A"}
                />

                <Metric
                  label="Volatility"
                  value={regime.volatility || "N/A"}
                />

              </div>

            </Section>

            <Section title="Historical Price Zones">

              {zones.status === "OK" ? (
                <DataTable
                  headers={["Zone", "Historical Price"]}
                >
                  {zones.zones.map(zone => (
                    <tr key={zone.name}>
                      <td>{zone.name}</td>
                      <td>{formatNumber(zone.price)}</td>
                    </tr>
                  ))}
                </DataTable>
              ) : (
                <EmptyState message="Insufficient data for price zones." />
              )}

              <p className="tiny muted">
                Historical extremes are not actual order-book liquidity.
              </p>

            </Section>

            <Section title="Support & Resistance">

              {supportResistance.status === "OK" ? (
                <DataTable
                  headers={["Type", "Historical Level"]}
                >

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

                </DataTable>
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

                <Metric
                  label="Status"
                  value={swingPoints.status}
                />

                <Metric
                  label="Detected Points"
                  value={swingPoints.count ?? 0}
                />

              </div>

              {swingPoints.points?.length > 0 ? (
                <DataTable
                  headers={["Type", "Index", "Price"]}
                >
                  {swingPoints.points.slice(-10).map((point, index) => (
                    <tr key={index}>
                      <td>{point.type}</td>
                      <td>{point.index}</td>
                      <td>{formatNumber(point.price)}</td>
                    </tr>
                  ))}
                </DataTable>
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

              <p className="tiny muted">
                Indicator agreement is descriptive and not predictive.
              </p>

            </Section>

            <Section title="Data Caution">

              <div className="metric-grid">

                <Metric
                  label="Status"
                  value={caution.status}
                />

                <Metric
                  label="Caution Count"
                  value={caution.cautionCount ?? caution.reasons?.length ?? 0}
                />

              </div>

              {caution.reasons?.length > 0 ? (
                <ul className="check-list">
                  {caution.reasons.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  message={caution.message || "No historical caution detected."}
                />
              )}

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

                <Metric
                  label="Status"
                  value={multiTimeframe.status}
                />

              </div>

              {multiTimeframe.rows?.length > 0 && (
                <DataTable
                  headers={["Timeframe", "Status", "Historical Trend", "Candles"]}
                >
                  {multiTimeframe.rows.map(row => (
                    <tr key={row.timeframe}>
                      <td>{row.timeframe}</td>
                      <td>{row.status}</td>
                      <td>{row.trend}</td>
                      <td>{row.candleCount}</td>
                    </tr>
                  ))}
                </DataTable>
              )}

              <p className="tiny muted">
                Data source: {multiTimeframe.dataSource}.
                {multiTimeframe.note}
                {" "}Historical comparison only; not a forecast or trading instruction.
              </p>

            </Section>

          </>
        )}

        {/* ==================================================
            V19 BETA ANALYTICS
        ================================================== */}

        {activeTab === "V19 Beta Analytics" && (
          <>

            <Section title="V19 Rolling Volatility Analysis">

              <div className="metric-grid">

                <Metric
                  label="Status"
                  value={rollingVolatility.status}
                />

                <Metric
                  label="Latest Volatility"
                  value={formatNumber(rollingVolatility.latest, 6)}
                />

                <Metric
                  label="Average Volatility"
                  value={formatNumber(rollingVolatility.average, 6)}
                />

                <Metric
                  label="Period"
                  value={rollingVolatility.period ?? 20}
                />

              </div>

              <p className="tiny muted">
                {rollingVolatility.method ||
                  "Historical percentage-return volatility."}
              </p>

            </Section>

            <Section title="Historical Drawdown Analysis">

              <div className="metric-grid">

                <Metric
                  label="Status"
                  value={drawdownStudy.status}
                />

                <Metric
                  label="Maximum Drawdown"
                  value={formatPercent(drawdownStudy.maxDrawdown, 4)}
                />

                <Metric
                  label="Current Drawdown"
                  value={formatPercent(drawdownStudy.currentDrawdown, 4)}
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

                <Metric
                  label="Status"
                  value={trendEfficiency.status}
                />

                <Metric
                  label="Efficiency Ratio"
                  value={formatNumber(trendEfficiency.latest, 4)}
                />

                <Metric
                  label="Average Efficiency"
                  value={formatNumber(trendEfficiency.average, 4)}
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

                <Metric
                  label="Status"
                  value={volumeStudy.status}
                />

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

                <Metric
                  label="Missing Volume Candles"
                  value={volumeStudy.missingVolumeCount ?? 0}
                />

              </div>

              <p className="tiny muted">
                Missing volume is treated as unavailable, not as a genuine zero.
              </p>

            </Section>

            <Section title="V19 Dataset Validation">

              <div className="metric-grid">

                <Metric
                  label="Validation Status"
                  value={datasetValidation.status}
                />

                <Metric
                  label="Quality Score"
                  value={formatPercent(datasetValidation.qualityPercent, 1)}
                />

                <Metric
                  label="Valid Candles"
                  value={datasetValidation.valid ?? 0}
                />

                <Metric
                  label="Invalid Candles"
                  value={datasetValidation.invalid ?? 0}
                />

                <Metric
                  label="Total Candles"
                  value={datasetValidation.total ?? candles.length}
                />

                <Metric
                  label="Duplicate Timestamps"
                  value={datasetValidation.duplicateDateIndexes?.length ?? 0}
                />

                <Metric
                  label="Out-of-Order Rows"
                  value={datasetValidation.outOfOrderIndexes?.length ?? 0}
                />

                <Metric
                  label="Invalid Dates"
                  value={datasetValidation.invalidDateIndexes?.length ?? 0}
                />

                <Metric
                  label="Missing Dates"
                  value={datasetValidation.missingDateIndexes?.length ?? 0}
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

                <Metric
                  label="Total Volume"
                  value={formatNumber(historicalStatistics.totalVolume, 0)}
                />

                <Metric
                  label="Missing Volume"
                  value={historicalStatistics.missingVolumeCount ?? 0}
                />

                <Metric
                  label="Average Candle Range"
                  value={formatNumber(historicalStatistics.averageCandleRange)}
                />

                <Metric
                  label="Historical Change"
                  value={formatPercent(historicalStatistics.historicalChangePercent)}
                />

                <Metric
                  label="Return Volatility"
                  value={formatNumber(historicalStatistics.returnVolatility, 6)}
                />

              </div>

              <p className="tiny muted">
                Descriptive statistics from the selected historical
                dataset. They do not forecast future prices.
              </p>

            </Section>

            <Section title="Historical Performance Intelligence">

              {performance.status === "OK" ? (
                <div className="metric-grid">

                  <Metric
                    label="Sample Count"
                    value={performance.sampleCount}
                  />

                  <Metric
                    label="Average Return"
                    value={formatPercent(performance.averageReturn, 4)}
                  />

                  <Metric
                    label="Cumulative Sample Change"
                    value={formatPercent(performance.cumulativeReturn, 4)}
                  />

                  <Metric
                    label="Positive Samples"
                    value={performance.positiveCount}
                  />

                  <Metric
                    label="Negative Samples"
                    value={performance.negativeCount}
                  />

                  <Metric
                    label="Flat Samples"
                    value={performance.flatCount}
                  />

                  <Metric
                    label="Positive Sample Percentage"
                    value={formatPercent(performance.positivePercentage)}
                  />

                  <Metric
                    label="Negative Sample Percentage"
                    value={formatPercent(performance.negativePercentage)}
                  />

                  <Metric
                    label="Maximum Sample Drawdown"
                    value={formatPercent(performance.maxDrawdown, 4)}
                  />

                  <Metric
                    label="Gross Positive Changes"
                    value={formatPercent(performance.grossPositive, 4)}
                  />

                  <Metric
                    label="Gross Negative Changes"
                    value={formatPercent(performance.grossNegative, 4)}
                  />

                  <Metric
                    label="Positive / Negative Ratio"
                    value={formatNumber(performance.profitFactor, 4)}
                  />

                </div>
              ) : (
                <EmptyState
                  message={performance.message || "Performance statistics unavailable."}
                />
              )}

              <p className="tiny muted">
                These are compounded historical close-to-close sample
                statistics only. They are not strategy results, actual
                account performance, or predictive accuracy. They exclude
                transaction costs and execution assumptions.
              </p>

            </Section>

            <Section title="V19 Engine Information">

              <div className="metric-grid">

                <Metric
                  label="Engine Version"
                  value={engineInfo.version}
                />

                <Metric
                  label="Live Data"
                  value={engineInfo.liveData ? "YES" : "NO"}
                />

                <Metric
                  label="Broker Connection"
                  value={engineInfo.brokerConnection ? "YES" : "NO"}
                />

                <Metric
                  label="Order Execution"
                  value={engineInfo.orderExecution ? "YES" : "NO"}
                />

                <Metric
                  label="Core Engine Components"
                  value={engineInfo.modules?.length ?? 0}
                />

                <Metric
                  label="Intelligence Directory Modules"
                  value={modules.length}
                />

              </div>

              <p className="tiny muted">
                Core engine components and intelligence-directory modules are separate catalogues.
              </p>

              <p className="muted">
                {engineInfo.disclaimer}
              </p>

            </Section>

          </>
        )}

        {/* ==================================================
            PATTERNS
        ================================================== */}

        {activeTab === "Patterns" && (
          <>

            <Section title="Historical Candle Pattern Recognition">

              <div className="metric-grid">

                <Metric
                  label="Pattern Status"
                  value={patterns.status}
                />

                <Metric
                  label="Patterns Detected"
                  value={
                    patterns.patternCount ??
                    patterns.patterns?.length ??
                    0
                  }
                />

                <Metric
                  label="Data Candles"
                  value={candles.length}
                />

              </div>

              {patterns.patterns?.length > 0 ? (
                patterns.patterns.map((pattern, index) => (
                  <div className="journal-item" key={index}>
                    <div>
                      <strong>{pattern.name}</strong>
                      <p className="muted">
                        {pattern.explanation}
                      </p>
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

            <Section title="Historical Pattern Comparison">

              <div className="metric-grid">

                <Metric
                  label="Comparison Status"
                  value={patternComparison.status}
                />

                <Metric
                  label="Comparisons"
                  value={patternComparison.count ?? 0}
                />

              </div>

              {patternComparison.comparisons?.length > 0 ? (
                <DataTable
                  headers={[
                    "Index",
                    "Body Ratio",
                    "Range",
                    "Next Range",
                    "Next Close Change"
                  ]}
                >
                  {patternComparison.comparisons.slice(-15).map((item, index) => (
                    <tr key={index}>
                      <td>{item.index}</td>
                      <td>{formatNumber(item.bodyRatio, 3)}</td>
                      <td>{formatNumber(item.range)}</td>
                      <td>{formatNumber(item.nextCandleRange)}</td>
                      <td>{formatNumber(item.nextCloseChange)}</td>
                    </tr>
                  ))}
                </DataTable>
              ) : (
                <EmptyState message="Insufficient data for historical pattern comparison." />
              )}

              <p className="tiny muted">
                These comparisons describe past candle measurements.
                They are not predictive pattern probabilities.
              </p>

            </Section>

            <HistoricalChart candles={candles} />

          </>
        )}

        {activeTab === "Live Dashboard" && (
          <Section title="Live Market Dashboard — SIMULATED ONLY">
            <div className="notice">
              SIMULATED DEMO TICKER. Values change automatically for interface testing. This is not current NSE/BSE data and must not be used for trading.
            </div>
            <div className="metric-grid">
              <Metric label={`${instrument} Demo Price`} value={formatNumber(simulatedPrice)} note="Synthetic value — not exchange data" />
              <Metric label="Demo Change" value={formatNumber(Math.sin(demoTick * 0.7) * 18, 2)} note="Artificial movement" />
              <Metric label="Update Counter" value={demoTick} note="One update every 2 seconds" />
              <Metric label="Data Provider" value="SIMULATOR" note="No exchange connection" />
            </div>
            <p className="tiny muted">A real market-data connection is not configured in this build. The dashboard intentionally identifies simulated values.</p>
          </Section>
        )}

        {activeTab === "Market Intelligence" && (
          <>
            <Section title="Market Data Intelligence — Educational">
              <div className="metric-grid">
                <Metric label="Dataset Source" value={source} />
                <Metric label="Data Quality" value={dataQuality?.score != null ? `${formatNumber(dataQuality.score, 0)}%` : "See validation"} />
                <Metric label="Observed Trend" value={analysis?.market?.trend || "N/A"} note="Historical/demo observation only" />
                <Metric label="Regime" value={regime?.label || regime?.regime || "N/A"} />
              </div>
              <p className="tiny muted">This panel describes the selected synthetic or imported historical dataset. It does not generate live trading instructions.</p>
            </Section>
            <HistoricalChart candles={candles} />
          </>
        )}

        {activeTab === "Paper Trading" && (
          <Section title="Paper Trading Simulation">
            <div className="notice">Practice environment only. No broker account, real funds, orders, or exchange execution are connected.</div>
            <div className="metric-grid">
              <Metric label="Practice Balance" value="₹100,000" note="Illustrative starting balance" />
              <Metric label="Execution Mode" value="DISABLED" note="No orders are submitted" />
              <Metric label="Market Data" value="DEMO / HISTORICAL" />
              <Metric label="Purpose" value="Learning" note="Review concepts and record observations" />
            </div>
            <p className="muted">Use this section to study how a hypothetical portfolio ledger works. Live orders and actionable buy/sell prompts are not available.</p>
          </Section>
        )}

        {activeTab === "V19 Intelligence" && (
          <>
            <Section title="24. Market Breadth Intelligence">
              <div className="metric-grid">
                <Metric label="Status" value="DATA REQUIRED" note="Constituent-level advances/declines not present in OHLCV index CSV" />
                <Metric label="Current Dataset" value={source} />
              </div>
              <p className="tiny muted">This module is ready for a separate breadth dataset. It will not infer market breadth from a single index candle series.</p>
            </Section>

            <Section title="25. Sector Rotation Analysis">
              <div className="metric-grid">
                <Metric label="Status" value="DATA REQUIRED" note="Multiple sector time series are required" />
                <Metric label="Sector Series" value="0 supplied" />
              </div>
              <p className="tiny muted">Sector comparisons remain unavailable until historical sector datasets are imported. No sector leadership is fabricated.</p>
            </Section>

            <Section title="26. Options Data Study">
              <div className="metric-grid">
                <Metric label="Status" value="OPTIONS DATA NOT SUPPLIED" />
                <Metric label="Available Fields" value="OHLCV only" />
                <Metric label="Study Scope" value="Educational" />
              </div>
              <p className="tiny muted">The current CSV contains no option-chain, expiry, strike, implied-volatility or Greeks fields. This panel explains the data limitation and does not generate option recommendations.</p>
            </Section>

            <Section title="27. Multi-Timeframe Intelligence">
              <div className="metric-grid">
                <Metric label="Status" value="SINGLE SOURCE INTERVAL" />
                <Metric label="Selected Label" value={timeframe} />
                <Metric label="Actual CSV Interval" value="Not identified" />
                <Metric label="Comparison" value="INSUFFICIENT DATA" />
              </div>
              <p className="tiny muted">Changing the timeframe selector does not resample imported candles. A valid comparison requires separately identified historical intervals.</p>
            </Section>

            <Section title="28. Strategy Research Lab">
              <div className="metric-grid">
                <Metric label="Status" value="RESEARCH ONLY" />
                <Metric label="Historical Samples" value={Math.max(0, candles.length - 1)} />
                <Metric label="Execution" value="DISABLED" />
                <Metric label="Recommendations" value="NONE" />
              </div>
              <p className="tiny muted">This is a research workspace for inspecting historical dataset quality and sample behaviour. Strategy rules, actionable entries/exits, predictive claims and order simulation are intentionally not provided.</p>
            </Section>

            <Section title="29. Trade Journal Intelligence — Study Notes">
              <p className="tiny muted">Record educational observations about the selected historical dataset. Notes are stored locally on this device; no orders or broker activity are recorded.</p>
              <form className="v19-journal-form" onSubmit={saveJournalObservation}>
                <label htmlFor="v19-journal-note">Historical observation</label>
                <textarea id="v19-journal-note" rows="3" maxLength="1000" value={journalText} onChange={event => setJournalText(event.target.value)} placeholder="Write a neutral observation about the dataset..." />
                <button className="primary-btn" type="submit" disabled={!journalText.trim()}>Save Observation</button>
              </form>
              <div className="v19-journal-list">
                <strong>Saved observations: {journalEntries.length}</strong>
                {journalEntries.length === 0 ? (
                  <EmptyState message="No study notes saved yet." />
                ) : journalEntries.map(entry => (
                  <article className="journal-item" key={entry.id}>
                    <strong>{entry.instrument} · {entry.timeframe} · {entry.source}</strong>
                    <p>{entry.note}</p>
                    <small>{new Date(entry.createdAt).toLocaleString()}</small>
                  </article>
                ))}
              </div>
            </Section>
          </>
        )}

        {/* ==================================================
            MODULE DIRECTORY
        ================================================== */}

        <div className="module-groups">

          <Section title="V19 Intelligence Modules">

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

        {/* FOOTER */}

        <footer>
          <b>TRADEINTEL AI V19 BETA</b>

          <span>
            Advanced Historical Market Intelligence Platform
          </span>

          <span>
            Educational / Synthetic / Historical Data Only
          </span>

          <span>
            No live market feed • No broker connection • No order execution
          </span>
        </footer>

      </main>
    </div>
  );
}

// ==================================================
// 17. APP ENTRY
// ==================================================

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
