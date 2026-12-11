
// TRADEINTEL AI V8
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
  compareTimeframes
} from "./marketEngine.js";

let passed = 0;

const assert = (condition, message) => {
  if (!condition) {
    throw new Error("FAILED: " + message);
  }

  passed++;
  console.log("PASSED: " + message);
};

// ---------- TEST DATA ----------

const prices = Array.from(
  { length: 60 },
  (_, i) => 100 + i * 0.5
);

const candles = prices.map((price, i) => ({
  open: price - 0.2,
  high: price + 1,
  low: price - 1,
  close: price,
  volume: 1000 + i * 10
}));

const flatPrices = Array(30).fill(100);

const fallingPrices = Array.from(
  { length: 30 },
  (_, i) => 150 - i
);

// ---------- EMA TESTS ----------

const ema = calculateEMA(prices, 20);

assert(ema.length === 60, "EMA calculation");
assert(Number.isFinite(ema[59]), "EMA latest value");
assert(calculateEMA([], 20).length === 0, "EMA empty data");
assert(calculateEMA(prices, 0).length === 0, "EMA invalid period");

// ---------- RSI TESTS ----------

const rsi = calculateRSI(prices, 14);

assert(rsi.length === 60, "RSI calculation");
assert(rsi[59] !== null, "RSI latest value");
assert(rsi[59] === 100, "RSI rising prices");

const flatRSI = calculateRSI(flatPrices, 14);

assert(flatRSI[29] === 50, "RSI flat market equals 50");

const fallingRSI = calculateRSI(fallingPrices, 14);

assert(fallingRSI[29] === 0, "RSI falling prices equals 0");

// ---------- MACD TESTS ----------

const macd = calculateMACD(prices);

assert(macd.macd.length === 60, "MACD calculation");
assert(macd.signal.length === 60, "MACD signal");
assert(macd.histogram.length === 60, "MACD histogram");

// ---------- VWAP TESTS ----------

const vwap = calculateVWAP(candles);

assert(vwap.length === 60, "VWAP calculation");
assert(Number.isFinite(vwap[59]), "VWAP latest value");

const zeroVolumeCandles = candles.map(c => ({
  ...c,
  volume: 0
}));

const zeroVWAP = calculateVWAP(zeroVolumeCandles);

assert(zeroVWAP.every(v => v === null), "VWAP zero volume handling");

// ---------- ATR TESTS ----------

const atr = calculateATR(candles, 14);

assert(atr.length === 60, "ATR calculation");
assert(Number.isFinite(atr[59]), "ATR latest value");
assert(calculateATR(candles, 0).length === 0, "ATR invalid period");

// ---------- MARKET ANALYSIS TESTS ----------

const analysis = analyzeMarket(candles);

assert(analysis.status === "OK", "Market analysis");
assert(analysis.indicators.rsi !== undefined, "RSI output");
assert(analysis.indicators.ema20 !== undefined, "EMA20 output");
assert(analysis.indicators.ema50 !== undefined, "EMA50 output");
assert(analysis.indicators.atr !== undefined, "ATR output");
assert(analysis.market.trend === "BULLISH", "Trend detection");

const insufficient = analyzeMarket(candles.slice(0, 20));

assert(
  insufficient.status === "INSUFFICIENT_DATA",
  "Insufficient data detection"
);

const invalidCandles = candles.map(c => ({ ...c }));
invalidCandles[10].high = -1;

const invalidAnalysis = analyzeMarket(invalidCandles);

assert(
  invalidAnalysis.status === "INVALID_DATA",
  "Invalid OHLC data detection"
);

// ---------- MARKET REGIME TESTS ----------

const regime = detectMarketRegime(analysis);

assert(regime.status === "OK", "Market regime detector");

assert(
  detectMarketRegime(insufficient).status === "UNAVAILABLE",
  "Regime insufficient data handling"
);

// ---------- HISTORICAL ZONE TESTS ----------

const zones = calculateLiquidityZones(candles, 20);

assert(zones.status === "OK", "Historical price zones");
assert(zones.zones.length === 2, "Two historical zones");

const insufficientZones = calculateLiquidityZones(candles, 100);

assert(
  insufficientZones.status === "INSUFFICIENT_DATA",
  "Zone insufficient data handling"
);

// ---------- SIGNAL CONFLICT TESTS ----------

const conflict = detectSignalConflict(analysis);

assert(conflict.status === "OK", "Signal conflict detector");

assert(
  detectSignalConflict(insufficient).status === "UNAVAILABLE",
  "Signal conflict insufficient data"
);

// ---------- DATA CAUTION TESTS ----------

const caution = detectDataCaution(analysis);

assert(caution.status === "OK", "Data caution detector");

assert(
  detectDataCaution(insufficient).status === "CAUTION",
  "Data caution insufficient data"
);

// ---------- MULTI-TIMEFRAME TESTS ----------

const multiTimeframe = compareTimeframes([
  analysis,
  analysis
]);

assert(
  multiTimeframe.status === "OK",
  "Multi-timeframe comparison"
);

assert(
  multiTimeframe.timeframeCount === 2,
  "Multi-timeframe count"
);

assert(
  compareTimeframes([]).status === "UNAVAILABLE",
  "Empty timeframe handling"
);

// ---------- FINAL RESULT ----------

console.log("--------------------------------");
console.log("TRADEINTEL AI V8 TESTS COMPLETED");
console.log("PASSED TESTS: " + passed);
console.log("--------------------------------");
