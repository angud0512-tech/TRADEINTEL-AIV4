
import {
  calculateEMA,
  calculateRSI,
  calculateMACD,
  calculateVWAP,
  calculateATR,
  analyzeMarket
} from "./marketEngine.js";

const assert = (condition, message) => {
  if (!condition) throw new Error("FAILED: " + message);
  console.log("PASSED: " + message);
};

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

const ema = calculateEMA(prices, 20);
assert(ema.length === 60, "EMA calculation");

const rsi = calculateRSI(prices, 14);
assert(rsi.length === 60, "RSI calculation");
assert(rsi[59] !== null, "RSI latest value");

const macd = calculateMACD(prices);
assert(macd.histogram.length === 60, "MACD calculation");

const vwap = calculateVWAP(candles);
assert(vwap.length === 60, "VWAP calculation");

const atr = calculateATR(candles, 14);
assert(atr.length === 60, "ATR calculation");

const analysis = analyzeMarket(candles);

assert(analysis.status === "OK", "Market analysis");
assert(analysis.indicators.rsi !== undefined, "RSI output");
assert(analysis.market.trend === "BULLISH", "Trend detection");

console.log("TRADEINTEL AI V5 TESTS COMPLETED");
