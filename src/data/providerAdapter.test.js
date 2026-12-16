import { normalizeProviderCandles, loadReadOnlyMarketData } from "./providerAdapter.js";

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`PASSED: ${name}`); }
  catch (error) { failed++; console.error(`FAILED: ${name} — ${error.message}`); }
}
async function asyncTest(name, fn) {
  try { await fn(); passed++; console.log(`PASSED: ${name}`); }
  catch (error) { failed++; console.error(`FAILED: ${name} — ${error.message}`); }
}
function assert(condition, message) { if (!condition) throw new Error(message); }

const valid = { timestamp: "2026-12-01T09:15:00Z", open: 100, high: 110, low: 95, close: 105, volume: 10 };
test("normalizes valid OHLCV candle", () => {
  const result = normalizeProviderCandles([valid]);
  assert(result.status === "ok" && result.candles.length === 1, "valid candle not accepted");
});
test("rejects non-array provider response", () => {
  assert(normalizeProviderCandles(null).status === "unavailable", "invalid response accepted");
});
test("rejects invalid OHLC relationship", () => {
  const result = normalizeProviderCandles([{ ...valid, high: 99 }]);
  assert(result.status === "unavailable" && result.errors.length === 1, "invalid OHLC accepted");
});
test("rejects negative volume", () => {
  assert(normalizeProviderCandles([{ ...valid, volume: -1 }]).status === "unavailable", "negative volume accepted");
});
test("allows unavailable volume", () => {
  assert(normalizeProviderCandles([{ ...valid, volume: null }]).candles[0].volume === null, "missing volume not preserved");
});

await asyncTest("uses fallback when provider is not configured", async () => {
  const result = await loadReadOnlyMarketData({ fallback: [valid] });
  assert(result.source === "fallback" && result.status === "offline" && result.candles.length === 1, "fallback not used");
});
await asyncTest("uses fallback when provider throws", async () => {
  const result = await loadReadOnlyMarketData({ provider: async () => { throw new Error("offline"); }, fallback: [valid] });
  assert(result.source === "fallback" && result.status === "offline", "provider failure was not isolated");
});
await asyncTest("normalizes provider data without execution capabilities", async () => {
  const result = await loadReadOnlyMarketData({ provider: async () => [valid] });
  assert(result.source === "provider" && result.status === "ok" && result.candles.length === 1, "provider data not normalized");
});

console.log(`\nV19 PROVIDER ADAPTER TEST REPORT\nTOTAL: ${passed + failed}\nPASSED: ${passed}\nFAILED: ${failed}`);
if (failed) process.exitCode = 1;
