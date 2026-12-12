
// TRADEINTEL AI V17
// Candlestick Pattern Engine Test Suite
// Educational / Historical Data Only

import {
  detectCandlePatterns
} from "./patternEngine.js";

let passed = 0;
let failed = 0;

function test(name, callback) {
  try {
    callback();
    passed++;
    console.log("PASSED:", name);
  } catch (error) {
    failed++;
    console.error("FAILED:", name, error.message);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function hasPattern(result, name) {
  return result.patterns.some(pattern => pattern.name === name);
}

// 1. Insufficient data
test("Insufficient data detection", () => {
  const result = detectCandlePatterns([]);
  assert(result.status === "INSUFFICIENT_DATA", "Expected insufficient data");
});

// 2. Less than three candles
test("Minimum candle count", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 }
  ]);
  assert(result.status === "INSUFFICIENT_DATA", "Expected insufficient data");
});

// 3. Invalid candle
test("Invalid OHLC detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 100, high: 90, low: 95, close: 105 }
  ]);
  assert(result.status === "INVALID_DATA", "Invalid OHLC not detected");
});

// 4. Doji
test("Doji detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 100, high: 110, low: 90, close: 100.5 }
  ]);
  assert(hasPattern(result, "Doji"), "Doji not detected");
});

// 5. Hammer-like
test("Hammer-like detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 108, high: 110, low: 95, close: 109 }
  ]);
  assert(hasPattern(result, "Hammer-like"), "Hammer-like not detected");
});

// 6. Shooting Star-like
test("Shooting Star-like detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 109, high: 125, low: 108, close: 110 }
  ]);
  assert(hasPattern(result, "Shooting Star-like"), "Shooting Star-like not detected");
});

// 7. Bullish Engulfing
test("Bullish Engulfing detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 110, high: 112, low: 98, close: 100 },
    { open: 98, high: 115, low: 95, close: 113 }
  ]);
  assert(hasPattern(result, "Bullish Engulfing"), "Bullish Engulfing not detected");
});

// 8. Bearish Engulfing
test("Bearish Engulfing detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 100, high: 112, low: 98, close: 110 },
    { open: 112, high: 115, low: 95, close: 97 }
  ]);
  assert(hasPattern(result, "Bearish Engulfing"), "Bearish Engulfing not detected");
});

// 9. Morning Star
test("Morning Star detection", () => {
  const result = detectCandlePatterns([
    { open: 120, high: 122, low: 98, close: 100 },
    { open: 101, high: 103, low: 99, close: 100 },
    { open: 100, high: 115, low: 99, close: 114 }
  ]);
  assert(hasPattern(result, "Morning Star"), "Morning Star not detected");
});

// 10. Evening Star
test("Evening Star detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 122, low: 98, close: 120 },
    { open: 119, high: 121, low: 117, close: 120 },
    { open: 120, high: 121, low: 105, close: 106 }
  ]);
  assert(hasPattern(result, "Evening Star"), "Evening Star not detected");
});

// 11. Piercing Line
test("Piercing Line detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 110, high: 112, low: 95, close: 100 },
    { open: 98, high: 108, low: 97, close: 106 }
  ]);
  assert(hasPattern(result, "Piercing Line"), "Piercing Line not detected");
});

// 12. Dark Cloud Cover
test("Dark Cloud Cover detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 100, high: 115, low: 98, close: 110 },
    { open: 112, high: 113, low: 102, close: 104 }
  ]);
  assert(hasPattern(result, "Dark Cloud Cover"), "Dark Cloud Cover not detected");
});

// 13. Bullish Harami
test("Bullish Harami detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 110, high: 112, low: 98, close: 100 },
    { open: 105, high: 106, low: 102, close: 104 }
  ]);
  assert(hasPattern(result, "Bullish Harami"), "Bullish Harami not detected");
});

// 14. Bearish Harami
test("Bearish Harami detection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 100, high: 112, low: 98, close: 110 },
    { open: 105, high: 106, low: 102, close: 104 }
  ]);
  assert(hasPattern(result, "Bearish Harami"), "Bearish Harami not detected");
});

// 15. Pattern count consistency
test("Pattern count consistency", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 100, high: 110, low: 90, close: 100.5 }
  ]);
  assert(result.patternCount === result.patterns.length, "Pattern count mismatch");
});

// 16. Invalid array input
test("Invalid array input", () => {
  const result = detectCandlePatterns(null);
  assert(result.status === "INSUFFICIENT_DATA", "Unexpected status");
});

// 17. Non-array input
test("Non-array input", () => {
  const result = detectCandlePatterns("invalid");
  assert(result.status === "INSUFFICIENT_DATA", "Unexpected status");
});

// 18. Flat candle
test("Zero range candle handling", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 100, high: 100, low: 100, close: 100 }
  ]);
  assert(result.status === "OK", "Flat candle should be handled");
  assert(result.patternCount === 0, "Flat candle should not create patterns");
});

// 19. Disclaimer
test("Educational disclaimer exists", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    { open: 100, high: 110, low: 90, close: 100.5 }
  ]);
  assert(typeof result.disclaimer === "string", "Disclaimer missing");
  assert(result.disclaimer.includes("not predictions"), "Disclaimer text mismatch");
});

// 20. Invalid candle object
test("Null candle rejection", () => {
  const result = detectCandlePatterns([
    { open: 100, high: 110, low: 90, close: 105 },
    { open: 105, high: 115, low: 100, close: 110 },
    null
  ]);
  assert(result.status === "INVALID_DATA", "Null candle not rejected");
});

// Final report
console.log("");
console.log("================================");
console.log("PATTERN ENGINE TEST REPORT");
console.log("================================");
console.log("Total:", passed + failed);
console.log("Passed:", passed);
console.log("Failed:", failed);
console.log("================================");

if (failed > 0) {
  throw new Error(`${failed} pattern tests failed.`);
}

console.log("ALL PATTERN TESTS PASSED");
