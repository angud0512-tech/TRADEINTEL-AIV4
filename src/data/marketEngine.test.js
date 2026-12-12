
// TRADEINTEL AI V17
// Market Engine Test Suite
// Educational / Historical Data Only

import {
  calculateEMA,
  calculateRSI,
  calculateMACD,
  calculateVWAP,
  calculateATR,
  analyzeMarket,
  detectMarketRegime,
  calculateLiquidityZones,
  detectSignalConflict,
  detectDataCaution,
  compareTimeframes,
  calculateSMA,
  calculateBollingerBands,
  calculateSupportResistance,
  detectSwingPoints,
  analyzeDataQuality,
  compareHistoricalPatterns,
  calculatePerformanceMetrics,
  analyzeHistoricalRange,
  getEngineInfo,
  isValidNumber,
  isValidCandle,
  calculateRollingVolatility,
  analyzeHistoricalDrawdown,
  calculateTrendEfficiency,
  analyzeHistoricalVolume,
  validateHistoricalDataset,
  buildHistoricalStatistics
} from "./marketEngine.js";

// ==========================================
// TEST HELPERS
// ==========================================

let passed = 0;
let failed = 0;

function test(name, callback) {
  try {
    callback();
    passed++;
    console.log("PASSED:", name);
  } catch (error) {
    failed++;
    console.error("FAILED:", name, "-", error.message);
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertFinite(value, message) {
  assert(Number.isFinite(Number(value)), message);
}

// ==========================================
// TEST DATA
// ==========================================

const candles = Array.from({ length: 120 }, (_, i) => {
  const open = 100 + i * 0.5;
  const close = open + Math.sin(i * 0.3) * 2 + 0.3;
  const high = Math.max(open, close) + 1;
  const low = Math.min(open, close) - 1;

  return {
    date: new Date(
      Date.UTC(2026, 0, 1) + i * 60000
    ).toISOString(),
    open,
    high,
    low,
    close,
    volume: 1000 + i * 10
  };
});

const prices = candles.map(candle => candle.close);

const returns = [
  1.2, -0.5, 0.8, -0.3, 1.5,
  -0.7, 0.4, 0.9, -0.2, 0.6
];

const analysis = analyzeMarket(
  candles,
  "TEST HISTORICAL DATA"
);

// ==========================================
// VALIDATION TESTS
// ==========================================

test("Valid number detection", () => {
  assert(isValidNumber(100), "100 should be valid");
});

test("Invalid number detection", () => {
  assert(!isValidNumber(NaN), "NaN should be invalid");
});

test("Null number detection", () => {
  assert(!isValidNumber(null), "Null should be invalid");
});

test("Valid candle detection", () => {
  assert(isValidCandle(candles[0]), "Candle should be valid");
});

test("Invalid candle detection", () => {
  const invalid = {
    open: 100,
    high: 90,
    low: 95,
    close: 105,
    volume: 1000
  };

  assert(!isValidCandle(invalid), "Invalid OHLC should fail");
});

// ==========================================
// INDICATOR TESTS
// ==========================================

test("EMA calculation", () => {
  const result = calculateEMA(prices, 20);

  assert(Array.isArray(result), "EMA should return array");
  assert(result.length === prices.length, "EMA length mismatch");
});

test("RSI calculation", () => {
  const result = calculateRSI(prices);

  assert(result !== undefined, "RSI result missing");
});

test("MACD calculation", () => {
  const result = calculateMACD(prices);

  assert(result !== undefined, "MACD result missing");
});

test("VWAP calculation", () => {
  const result = calculateVWAP(candles);

  assert(result !== undefined, "VWAP result missing");
});

test("ATR calculation", () => {
  const result = calculateATR(candles);

  assert(result !== undefined, "ATR result missing");
});

test("SMA calculation", () => {
  const result = calculateSMA(prices, 20);

  assert(result !== undefined, "SMA result missing");
});

test("Bollinger Bands calculation", () => {
  const result = calculateBollingerBands(prices, 20);

  assert(result !== undefined, "Bollinger result missing");
});

// ==========================================
// MARKET ANALYSIS TESTS
// ==========================================

test("Market analysis", () => {
  assert(analysis !== undefined, "Analysis missing");
  assert(typeof analysis === "object", "Invalid analysis");
});

test("Market regime detection", () => {
  const result = detectMarketRegime(analysis);

  assert(result !== undefined, "Regime result missing");
});

test("Historical price zones", () => {
  const result = calculateLiquidityZones(candles, 30);

  assert(result !== undefined, "Price zones missing");
});

test("Signal conflict detection", () => {
  const result = detectSignalConflict(analysis);

  assert(result !== undefined, "Conflict result missing");
});

test("Data caution detection", () => {
  const result = detectDataCaution(analysis);

  assert(result !== undefined, "Caution result missing");
});

test("Multi-timeframe comparison", () => {
  const analyses = [
    analysis,
    analyzeMarket(candles.slice(0, 80), "TEST"),
    analyzeMarket(candles.slice(20), "TEST")
  ];

  const result = compareTimeframes(analyses);

  assert(result !== undefined, "Timeframe result missing");
});

// ==========================================
// V15 ADVANCED TESTS
// ==========================================

test("Support and resistance calculation", () => {
  const result = calculateSupportResistance(candles, 60);

  assert(result !== undefined, "Support/resistance missing");
});

test("Swing point detection", () => {
  const result = detectSwingPoints(candles, 2);

  assert(result !== undefined, "Swing points missing");
});

test("Data quality analysis", () => {
  const result = analyzeDataQuality(candles);

  assert(result !== undefined, "Data quality missing");
});

test("Historical pattern comparison", () => {
  const result = compareHistoricalPatterns(candles, 30);

  assert(result !== undefined, "Pattern comparison missing");
});

test("Performance metrics", () => {
  const result = calculatePerformanceMetrics(returns);

  assert(result !== undefined, "Performance metrics missing");
});

test("Historical range analysis", () => {
  const result = analyzeHistoricalRange(candles);

  assert(result !== undefined, "Range analysis missing");
});

test("Engine information", () => {
  const result = getEngineInfo();

  assert(result !== undefined, "Engine information missing");
  assert(result.version !== undefined, "Engine version missing");
  assert(result.liveData === false, "Live data must remain disabled");
  assert(result.brokerConnection === false, "Broker connection must remain disabled");
  assert(result.orderExecution === false, "Order execution must remain disabled");
});

// ==========================================
// V17 ADVANCED HISTORICAL TESTS
// ==========================================

test("Rolling volatility calculation", () => {
  const result = calculateRollingVolatility(candles, 20);

  assert(result !== undefined, "Volatility result missing");
  assert(typeof result === "object", "Invalid volatility result");
  assert(Array.isArray(result.values), "Volatility values missing");
  assert(
    result.values.length === candles.length,
    "Volatility length mismatch"
  );
});

test("Historical drawdown analysis", () => {
  const result = analyzeHistoricalDrawdown(candles);

  assert(result !== undefined, "Drawdown result missing");
  assert(typeof result === "object", "Invalid drawdown result");
  assert(Array.isArray(result.values), "Drawdown values missing");
  assert(
    result.values.length === candles.length,
    "Drawdown length mismatch"
  );

  assertFinite(result.maxDrawdown, "Maximum drawdown should be numeric");
});

test("Trend efficiency calculation", () => {
  const result = calculateTrendEfficiency(candles, 20);

  assert(result !== undefined, "Trend efficiency missing");
  assert(typeof result === "object", "Invalid trend efficiency result");
  assert(result.status !== undefined, "Trend efficiency status missing");
});

test("Historical volume analysis", () => {
  const result = analyzeHistoricalVolume(candles, 20);

  assert(result !== undefined, "Volume analysis missing");
  assert(typeof result === "object", "Invalid volume analysis");
  assertFinite(result.latestVolume, "Latest volume should be numeric");
  assertFinite(result.averageVolume, "Average volume should be numeric");
});

test("Historical dataset validation", () => {
  const result = validateHistoricalDataset(candles);

  assert(result !== undefined, "Dataset validation missing");
  assert(typeof result === "object", "Invalid dataset validation");
  assert(result.status !== undefined, "Validation status missing");
  assert(result.valid === candles.length, "Valid candle count mismatch");
  assert(result.invalid === 0, "Valid dataset should have zero invalid candles");
});

test("Historical statistics builder", () => {
  const result = buildHistoricalStatistics(candles);

  assert(result !== undefined, "Historical statistics missing");
  assert(typeof result === "object", "Invalid historical statistics");

  assert(
    result.candleCount === candles.length,
    "Candle count mismatch"
  );

  assert(
    result.totalCandles === candles.length,
    "Total candles mismatch"
  );

  assertFinite(result.highest, "Highest price should be numeric");
  assertFinite(result.lowest, "Lowest price should be numeric");
  assertFinite(result.averageClose, "Average close should be numeric");
  assertFinite(result.averageVolume, "Average volume should be numeric");
});

// ==========================================
// FINAL REPORT
// ==========================================

console.log("");
console.log("==================================");
console.log("TRADEINTEL AI V17 TEST REPORT");
console.log("==================================");
console.log("TOTAL TESTS:", passed + failed);
console.log("PASSED:", passed);
console.log("FAILED:", failed);
console.log("==================================");

if (failed > 0) {
  throw new Error(
    `${failed} test(s) failed. Check the error messages above.`
  );
}

console.log("ALL TESTS PASSED");
console.log("V17 ENGINE TEST COMPLETED");
