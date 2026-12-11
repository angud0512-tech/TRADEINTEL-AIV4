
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

function candle(open, high, low, close) {
  return {
    open,
    high,
    low,
    close,
    volume: 1000
  };
}

function detect(lastThree) {
  return detectCandlePatterns(lastThree);
}

function hasPattern(result, name) {
  return result.patterns.some(
    pattern => pattern.name === name
  );
}

// 1. Insufficient data
test("Insufficient data detection", () => {
  const result = detectCandlePatterns([]);

  assert(
    result.status === "INSUFFICIENT_DATA",
    "Expected insufficient data"
  );
});

// 2. Invalid candle
test("Invalid OHLC detection", () => {
  const result = detect([
    candle(100, 90, 95, 105),
    candle(100, 110, 90, 105),
    candle(100, 110, 90, 105)
  ]);

  assert(
    result.status === "INVALID_DATA",
    "Expected invalid data"
  );
});

// 3. Doji
test("Doji detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 105, 95, 102),
    candle(100, 110, 90, 100.5)
  ]);

  assert(hasPattern(result, "Doji"), "Doji not detected");
});

// 4. Hammer-like
test("Hammer-like detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 105, 95, 102),
    candle(104, 105, 90, 103)
  ]);

  assert(
    hasPattern(result, "Hammer-like"),
    "Hammer-like not detected"
  );
});

// 5. Shooting Star-like
test("Shooting Star-like detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 105, 95, 102),
    candle(101, 115, 100, 102)
  ]);

  assert(
    hasPattern(result, "Shooting Star-like"),
    "Shooting Star-like not detected"
  );
});

// 6. Bullish Engulfing
test("Bullish Engulfing detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(110, 111, 99, 100),
    candle(99, 112, 98, 111)
  ]);

  assert(
    hasPattern(result, "Bullish Engulfing"),
    "Bullish Engulfing not detected"
  );
});

// 7. Bearish Engulfing
test("Bearish Engulfing detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 111, 99, 110),
    candle(111, 112, 98, 99)
  ]);

  assert(
    hasPattern(result, "Bearish Engulfing"),
    "Bearish Engulfing not detected"
  );
});

// 8. Morning Star
test("Morning Star detection", () => {
  const result = detect([
    candle(110, 111, 99, 100),
    candle(100, 102, 98, 99),
    candle(99, 111, 98, 110)
  ]);

  assert(
    hasPattern(result, "Morning Star"),
    "Morning Star not detected"
  );
});

// 9. Evening Star
test("Evening Star detection", () => {
  const result = detect([
    candle(100, 111, 99, 110),
    candle(110, 112, 108, 111),
    candle(111, 112, 99, 100)
  ]);

  assert(
    hasPattern(result, "Evening Star"),
    "Evening Star not detected"
  );
});

// 10. Piercing Line
test("Piercing Line detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(110, 111, 99, 100),
    candle(98, 108, 97, 106)
  ]);

  assert(
    hasPattern(result, "Piercing Line"),
    "Piercing Line not detected"
  );
});

// 11. Dark Cloud Cover
test("Dark Cloud Cover detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 111, 99, 110),
    candle(112, 113, 103, 104)
  ]);

  assert(
    hasPattern(result, "Dark Cloud Cover"),
    "Dark Cloud Cover not detected"
  );
});

// 12. Bullish Harami
test("Bullish Harami detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(110, 111, 99, 100),
    candle(104, 105, 102, 106)
  ]);

  assert(
    hasPattern(result, "Bullish Harami"),
    "Bullish Harami not detected"
  );
});

// 13. Bearish Harami
test("Bearish Harami detection", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 111, 99, 110),
    candle(106, 108, 104, 105)
  ]);

  assert(
    hasPattern(result, "Bearish Harami"),
    "Bearish Harami not detected"
  );
});

// 14. Result structure
test("Result structure validation", () => {
  const result = detect([
    candle(100, 105, 95, 102),
    candle(100, 105, 95, 102),
    candle(100, 105, 95, 103)
  ]);

  assert(Array.isArray(result.patterns), "Patterns must be an array");
  assert(
    result.patternCount === result.patterns.length,
    "Pattern count mismatch"
  );
  assert(
    typeof result.disclaimer === "string",
    "Disclaimer missing"
  );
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
