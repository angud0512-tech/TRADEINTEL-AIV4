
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
  buildHistoricalStatistics,
  inferHistoricalIntervalMinutes,
  resampleHistoricalCandles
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
  if (!condition) throw new Error(message);
}

function assertFinite(value, message) {
  assert(Number.isFinite(value), message);
}

function assertEqual(actual, expected, message) {
  assert(actual === expected, `${message}. Expected ${expected}, received ${actual}`);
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
    date: new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString(),
    open,
    high,
    low,
    close,
    volume: 1000 + i * 10
  };
});

const prices = candles.map(c => c.close);

const returns = [
  1.2, -0.5, 0.8, -0.3, 1.5,
  -0.7, 0.4, 0.9, -0.2, 0.6
];

const analysis = analyzeMarket(candles, "TEST HISTORICAL DATA");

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

test("Empty string number detection", () => {
  assert(!isValidNumber(""), "Empty string should be invalid");
});

test("Numeric string detection", () => {
  assert(isValidNumber("125.5"), "Numeric string should be valid");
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

test("Negative volume rejection", () => {
  const candle = { ...candles[0], volume: -10 };
  assert(!isValidCandle(candle), "Negative volume should fail");
});

test("Zero volume acceptance", () => {
  const candle = { ...candles[0], volume: 0 };
  assert(isValidCandle(candle), "Zero volume should be valid");
});

test("Missing candle rejection", () => {
  assert(!isValidCandle(null), "Null candle should fail");
});

// ==========================================
// INDICATOR TESTS
// ==========================================

test("EMA calculation", () => {
  const result = calculateEMA(prices, 20);
  assert(Array.isArray(result), "EMA should return array");
  assertEqual(result.length, prices.length, "EMA length mismatch");
});

test("EMA invalid period", () => {
  assertEqual(calculateEMA(prices, 0).length, 0, "Invalid EMA period");
});

test("EMA non-finite input", () => {
  assertEqual(calculateEMA([10, NaN, 20], 2).length, 0, "Invalid EMA input");
});

test("RSI calculation", () => {
  const result = calculateRSI(prices);
  assert(Array.isArray(result), "RSI should return array");
  assertEqual(result.length, prices.length, "RSI length mismatch");
});

test("RSI rising prices", () => {
  const result = calculateRSI([10, 11, 12, 13, 14], 3);
  assertEqual(result.length, 5, "RSI output length mismatch");
  assertEqual(result[3], 100, "Rising RSI should equal 100");
});

test("RSI falling prices", () => {
  const result = calculateRSI([14, 13, 12, 11, 10], 3);
  assertEqual(result[3], 0, "Falling RSI should equal 0");
});

test("RSI constant prices", () => {
  const result = calculateRSI([10, 10, 10, 10, 10], 3);
  assertEqual(result[3], 50, "Constant RSI should equal 50");
});

test("RSI insufficient data", () => {
  assertEqual(calculateRSI([10, 11, 12], 3).length, 0, "Insufficient RSI data");
});

test("MACD calculation", () => {
  const result = calculateMACD(prices);
  assertEqual(result.macd.length, prices.length, "MACD length mismatch");
  assertEqual(result.signal.length, prices.length, "Signal length mismatch");
  assertEqual(result.histogram.length, prices.length, "Histogram length mismatch");
});

test("MACD invalid input", () => {
  const result = calculateMACD([10, NaN, 20]);
  assertEqual(result.macd.length, 0, "Invalid MACD should return empty array");
});

test("VWAP calculation", () => {
  const result = calculateVWAP(candles);
  assertEqual(result.length, candles.length, "VWAP length mismatch");
});

test("VWAP zero volume", () => {
  const zeroVolumeCandles = candles.slice(0, 3).map(c => ({
    ...c,
    volume: 0
  }));

  const result = calculateVWAP(zeroVolumeCandles);
  assert(result.every(value => value === null), "Zero-volume VWAP should be null");
});

test("ATR calculation", () => {
  const result = calculateATR(candles);
  assertEqual(result.length, candles.length, "ATR length mismatch");
  assertFinite(result[result.length - 1], "Latest ATR should be finite");
});

test("ATR invalid period", () => {
  assertEqual(calculateATR(candles, 0).length, 0, "Invalid ATR period");
});

test("SMA calculation", () => {
  const result = calculateSMA(prices, 20);
  assertEqual(result.length, prices.length, "SMA length mismatch");
  assert(result[0] === null, "Initial SMA should be null");
});

test("SMA known values", () => {
  const result = calculateSMA([1, 2, 3], 2);
  assertEqual(result[1], 1.5, "First SMA value incorrect");
  assertEqual(result[2], 2.5, "Second SMA value incorrect");
});

test("Bollinger Bands calculation", () => {
  const result = calculateBollingerBands(prices, 20);
  assertEqual(result.upper.length, prices.length, "Upper band length mismatch");
  assertEqual(result.middle.length, prices.length, "Middle band length mismatch");
  assertEqual(result.lower.length, prices.length, "Lower band length mismatch");
});

test("Bollinger invalid period", () => {
  const result = calculateBollingerBands(prices, 1);
  assertEqual(result.upper.length, 0, "Invalid Bollinger period");
});

// ==========================================
// MARKET ANALYSIS TESTS
// ==========================================

test("Market analysis", () => {
  assertEqual(analysis.status, "OK", "Market analysis status");
  assertFinite(analysis.price, "Market price should be finite");
});

test("Insufficient market data", () => {
  const result = analyzeMarket(candles.slice(0, 20));
  assertEqual(result.status, "INSUFFICIENT_DATA", "Insufficient data status");
});

test("Invalid market data", () => {
  const invalid = [...candles];
  invalid[10] = { ...invalid[10], high: 1 };

  const result = analyzeMarket(invalid);
  assertEqual(result.status, "INVALID_DATA", "Invalid data status");
});

test("Market regime detection", () => {
  const result = detectMarketRegime(analysis);
  assertEqual(result.status, "OK", "Regime status");
});

test("Unavailable market regime", () => {
  const result = detectMarketRegime({ status: "INVALID_DATA" });
  assertEqual(result.status, "UNAVAILABLE", "Unavailable regime status");
});

test("Historical price zones", () => {
  const result = calculateLiquidityZones(candles, 30);
  assertEqual(result.status, "OK", "Price zones status");
  assertEqual(result.zones.length, 2, "Price zones count");
});

test("Signal conflict detection", () => {
  const result = detectSignalConflict(analysis);
  assertEqual(result.status, "OK", "Signal conflict status");
});

test("Data caution detection", () => {
  const result = detectDataCaution(analysis);
  assertEqual(result.status, "OK", "Data caution status");
  assertEqual(result.cautionCount, 0, "No-caution count must be zero");
  assertEqual(result.reasons.length, 0, "No-caution reasons must be empty");
});

test("Multi-timeframe comparison", () => {
  const analyses = [
    analysis,
    analyzeMarket(candles.slice(0, 80), "TEST"),
    analyzeMarket(candles.slice(20), "TEST")
  ];

  const result = compareTimeframes(analyses);
  assertEqual(result.status, "OK", "Timeframe comparison status");
});

test("Invalid timeframe input", () => {
  const result = compareTimeframes(null);
  assertEqual(result.status, "UNAVAILABLE", "Invalid timeframe status");
});

// ==========================================
// ADVANCED HISTORICAL TESTS
// ==========================================

test("Support and resistance calculation", () => {
  const result = calculateSupportResistance(candles, 60);
  assertEqual(result.status, "OK", "Support/resistance status");
});

test("Swing point detection", () => {
  const result = detectSwingPoints(candles, 2);
  assertEqual(result.status, "OK", "Swing point status");
});

test("Data quality analysis", () => {
  const result = analyzeDataQuality(candles);
  assertEqual(result.status, "OK", "Data quality status");
  assertEqual(result.invalid, 0, "Invalid candle count");
});

test("Historical pattern comparison", () => {
  const result = compareHistoricalPatterns(candles, 30);
  assertEqual(result.status, "OK", "Pattern comparison status");
});

test("Performance metrics", () => {
  const result = calculatePerformanceMetrics(returns);
  assertEqual(result.status, "OK", "Performance metrics status");
  assertFinite(result.cumulativeReturn, "Cumulative return should be finite");
});

test("Performance metrics invalid input", () => {
  const result = calculatePerformanceMetrics([1, NaN, -1]);
  assertEqual(result.status, "INVALID_DATA", "Invalid performance input");
});

test("Historical range analysis", () => {
  const result = analyzeHistoricalRange(candles);
  assertEqual(result.status, "OK", "Historical range status");
  assertFinite(result.highest, "Highest should be finite");
  assertFinite(result.lowest, "Lowest should be finite");
});

test("Engine information", () => {
  const result = getEngineInfo();

  assertEqual(result.version, "V17", "Engine version");
  assertEqual(result.liveData, false, "Live data must remain disabled");
  assertEqual(result.brokerConnection, false, "Broker connection must remain disabled");
  assertEqual(result.orderExecution, false, "Order execution must remain disabled");
});

// ==========================================
// V17 ADVANCED HISTORICAL TESTS
// ==========================================

test("Rolling volatility calculation", () => {
  const result = calculateRollingVolatility(candles, 20);
  assertEqual(result.status, "OK", "Rolling volatility status");
  assertEqual(result.values.length, candles.length, "Volatility length mismatch");
  assertFinite(result.latest, "Latest volatility should be finite");
});

test("Rolling volatility invalid period", () => {
  const result = calculateRollingVolatility(candles, 1);
  assertEqual(result.status, "INSUFFICIENT_DATA", "Invalid volatility period");
});

test("Historical drawdown analysis", () => {
  const result = analyzeHistoricalDrawdown(candles);
  assertEqual(result.status, "OK", "Drawdown status");
  assertEqual(result.values.length, candles.length, "Drawdown length mismatch");
  assertFinite(result.maxDrawdown, "Maximum drawdown should be finite");
});

test("Drawdown recovery episode", () => {
  const sample = [
    { open: 100, high: 101, low: 99, close: 100, volume: 10 },
    { open: 90, high: 91, low: 89, close: 90, volume: 10 },
    { open: 100, high: 101, low: 99, close: 100, volume: 10 }
  ];

  const result = analyzeHistoricalDrawdown(sample);

  assertEqual(result.status, "OK", "Recovery drawdown status");
  assertEqual(result.episodeCount, 1, "Recovery episode count");
  assertEqual(result.drawdowns[0].recovered, true, "Episode should be recovered");
  assertEqual(result.drawdowns[0].recoveryIndex, 2, "Recovery index");
  assertEqual(result.maxDrawdown, 10, "Maximum drawdown percentage");
});

test("Drawdown active episode", () => {
  const sample = [
    { open: 100, high: 101, low: 99, close: 100, volume: 10 },
    { open: 90, high: 91, low: 89, close: 90, volume: 10 }
  ];

  const result = analyzeHistoricalDrawdown(sample);

  assertEqual(result.episodeCount, 1, "Active episode count");
  assertEqual(result.drawdowns[0].recovered, false, "Episode should remain active");
});

test("Trend efficiency calculation", () => {
  const result = calculateTrendEfficiency(candles, 20);
  assertEqual(result.status, "OK", "Trend efficiency status");
  assertFinite(result.latest, "Latest trend efficiency should be finite");
});

test("Trend efficiency zero movement", () => {
  const sample = Array.from({ length: 4 }, () => ({
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 10
  }));

  const result = calculateTrendEfficiency(sample, 2);
  assertEqual(result.latest, 0, "Flat movement efficiency should be zero");
});

test("Historical volume analysis", () => {
  const result = analyzeHistoricalVolume(candles, 20);
  assertEqual(result.status, "OK", "Volume analysis status");
  assertFinite(result.latestVolume, "Latest volume should be finite");
  assertFinite(result.averageVolume, "Average volume should be finite");
});

test("Historical volume uses previous full period", () => {
  const sample = candles.slice(0, 4).map((candle, index) => ({
    ...candle,
    volume: [10, 20, 30, 40][index]
  }));
  const result = analyzeHistoricalVolume(sample, 2);
  assertEqual(result.averageVolume, 25, "Previous two-candle average");
  assertEqual(result.latestVolume, 40, "Latest candle volume");
  assertEqual(result.volumeRatio, 1.6, "Latest-to-average ratio");
});

test("Historical volume preserves totals when latest volume is missing", () => {
  const sample = candles.slice(0, 4).map((candle, index) => ({
    ...candle,
    volume: index === 3 ? null : [10, 20, 30, 40][index]
  }));
  const result = analyzeHistoricalVolume(sample, 2);
  assertEqual(result.status, "PARTIAL", "Missing latest volume status");
  assertEqual(result.latestVolume, null, "Missing latest volume remains null");
  assertEqual(result.averageVolume, 25, "Previous average remains available");
  assertEqual(result.totalVolume, 60, "Known volume total is preserved");
  assertEqual(result.missingVolumeCount, 1, "Missing volume count");
});

test("Historical volume zero-volume dataset", () => {
  const sample = candles.slice(0, 30).map(c => ({
    ...c,
    volume: 0
  }));

  const result = analyzeHistoricalVolume(sample, 20);

  assertEqual(result.status, "OK", "Zero-volume dataset status");
  assertEqual(result.averageVolume, 0, "Zero average volume");
  assertEqual(result.volumeRatio, null, "Zero-volume ratio should be null");
  assertEqual(result.comparison, "UNAVAILABLE", "Zero-volume comparison");
});

test("Historical dataset validation", () => {
  const result = validateHistoricalDataset(candles);
  assertEqual(result.status, "OK", "Dataset validation status");
  assertEqual(result.valid, candles.length, "Valid candle count");
  assertEqual(result.invalid, 0, "Invalid candle count");
});

test("Historical dataset duplicate dates", () => {
  const sample = [
    { ...candles[0], date: "2026-01-01T10:00:00Z" },
    { ...candles[1], date: "2026-01-01T10:00:00Z" }
  ];

  const result = validateHistoricalDataset(sample);
  assert(result.duplicateDateIndexes.includes(1), "Duplicate date should be detected");
  assertEqual(result.status, "WARNING", "Duplicate date warning");
});

test("Historical dataset out-of-order dates", () => {
  const sample = [
    { ...candles[0], date: "2026-01-02T10:00:00Z" },
    { ...candles[1], date: "2026-01-01T10:00:00Z" }
  ];

  const result = validateHistoricalDataset(sample);
  assert(result.outOfOrderIndexes.includes(1), "Out-of-order date should be detected");
  assertEqual(result.status, "WARNING", "Out-of-order warning");
});

test("Historical dataset invalid date", () => {
  const sample = [
    { ...candles[0], date: "not-a-date" }
  ];

  const result = validateHistoricalDataset(sample);
  assert(result.invalidDateIndexes.includes(0), "Invalid date should be detected");
  assertEqual(result.status, "WARNING", "Invalid date warning");
});

test("Historical dataset missing date", () => {
  const sample = [
    { open: 100, high: 102, low: 99, close: 101, volume: 10 }
  ];

  const result = validateHistoricalDataset(sample);
  assert(result.missingDateIndexes.includes(0), "Missing date should be detected");
});

test("Historical statistics builder", () => {
  const result = buildHistoricalStatistics(candles);

  assertEqual(result.status, "OK", "Historical statistics status");
  assertEqual(result.candleCount, candles.length, "Candle count");
  assertEqual(result.totalCandles, candles.length, "Total candle count");

  assertFinite(result.highest, "Highest price should be finite");
  assertFinite(result.lowest, "Lowest price should be finite");
  assertFinite(result.averageClose, "Average close should be finite");
  assertFinite(result.averageVolume, "Average volume should be finite");
});

test("Historical statistics insufficient data", () => {
  const result = buildHistoricalStatistics(candles.slice(0, 1));
  assertEqual(result.status, "INSUFFICIENT_DATA", "Insufficient statistics status");
});


test("Infer imported CSV source interval", () => {
  const sample = Array.from({ length: 4 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 1, 9, 15 + i)).toISOString(),
    open: 100 + i,
    high: 102 + i,
    low: 99 + i,
    close: 101 + i,
    volume: 10
  }));
  assertEqual(
    inferHistoricalIntervalMinutes(sample),
    1,
    "Source interval should be one minute"
  );
});

test("Resample imported CSV OHLCV into three-minute candles", () => {
  const sample = Array.from({ length: 6 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 1, 9, 15 + i)).toISOString(),
    open: 100 + i,
    high: 102 + i,
    low: 99 + i,
    close: 101 + i,
    volume: 10
  }));
  const result = resampleHistoricalCandles(sample, 3);
  assertEqual(result.status, "OK", "Resampling status");
  assertEqual(result.candles.length, 2, "Three-minute candle count");
  assertEqual(result.candles[0].open, 100, "First bucket open");
  assertEqual(result.candles[0].high, 104, "First bucket high");
  assertEqual(result.candles[0].low, 99, "First bucket low");
  assertEqual(result.candles[0].close, 103, "First bucket close");
  assertEqual(result.candles[0].volume, 30, "First bucket volume");
});

test("Do not expand imported CSV into a finer timeframe", () => {
  const sample = Array.from({ length: 4 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 1, 9, 15 + i * 5)).toISOString(),
    open: 100,
    high: 102,
    low: 99,
    close: 101,
    volume: 10
  }));
  const result = resampleHistoricalCandles(sample, 1);
  assertEqual(result.status, "UNAVAILABLE", "Finer timeframe status");
  assertEqual(result.candles.length, 0, "No fabricated finer candles");
});

test("Resampling requires valid timestamps", () => {
  const result = resampleHistoricalCandles([
    { open: 1, high: 2, low: 0, close: 1, volume: 1 },
    { open: 1, high: 2, low: 0, close: 1, volume: 1 }
  ], 5);
  assertEqual(result.status, "UNAVAILABLE", "Missing timestamp status");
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
