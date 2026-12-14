import assert from "node:assert/strict";
import {
  HISTORICAL_STORAGE_KEY,
  saveHistoricalCandles,
  loadHistoricalCandles,
  clearHistoricalCandles
} from "./historicalStorage.js";

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

const storage = new MemoryStorage();
const candles = Array.from({ length: 60 }, (_, i) => ({
  date: `2026-12-01T${String(Math.floor(i / 12) + 9).padStart(2, "0")}:${String((i % 12) * 5).padStart(2, "0")}:00`,
  open: 100 + i,
  high: 102 + i,
  low: 99 + i,
  close: 101 + i,
  volume: 1000 + i
}));

assert.deepEqual(saveHistoricalCandles(candles, storage), { ok: true });
const restored = loadHistoricalCandles(storage);
assert.equal(restored.candles.length, 60);
assert.equal(restored.candles[59].close, 160);
assert.equal(typeof restored.savedAt, "string");

assert.equal(saveHistoricalCandles(candles.slice(0, 29), storage).ok, false);
assert.equal(loadHistoricalCandles(storage).candles.length, 60, "invalid save must not overwrite prior valid data");

const brokenStorage = new MemoryStorage();
brokenStorage.setItem(HISTORICAL_STORAGE_KEY, "not-json");
assert.equal(loadHistoricalCandles(brokenStorage), null);

assert.equal(clearHistoricalCandles(storage), true);
assert.equal(loadHistoricalCandles(storage), null);

console.log("Historical Storage Tests: 6/6 passed");
