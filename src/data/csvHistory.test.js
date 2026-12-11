
import {
  parseHistoricalCSV
} from "./csvHistory.js";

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
  if (!condition) {
    throw new Error(message);
  }
}

// Generate 30 valid historical candles
const validRows = Array.from(
  { length: 30 },
  (_, i) => {
    const open = 100 + i;
    const close = open + 2;
    const high = close + 1;
    const low = open - 1;

    return [
      `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
      open,
      high,
      low,
      close,
      1000 + i
    ].join(",");
  }
);

const validCSV = [
  "date,open,high,low,close,volume",
  ...validRows
].join("\n");

// 1. Valid CSV
test("Valid 30-row CSV", () => {
  const result = parseHistoricalCSV(validCSV);

  assert(result.status === "OK", "Status should be OK");
  assert(result.validRows === 30, "Should contain 30 valid rows");
  assert(result.candles.length === 30, "Candle count mismatch");
});

// 2. Empty CSV
test("Empty CSV rejection", () => {
  let thrown = false;

  try {
    parseHistoricalCSV("");
  } catch {
    thrown = true;
  }

  assert(thrown, "Empty CSV should throw an error");
});

// 3. Missing required columns
test("Missing required columns", () => {
  let thrown = false;

  try {
    parseHistoricalCSV("date,open,close\n2026-01-01,100,105");
  } catch {
    thrown = true;
  }

  assert(thrown, "Missing columns should throw an error");
});

// 4. Invalid OHLC row
test("Invalid OHLC values", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,90,95,105,1000"
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "INVALID", "Should be INVALID");
  assert(result.invalidRows === 1, "Should detect one invalid row");
});

// 5. Invalid numeric value
test("Invalid numeric value", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,ABC,110,90,105,1000"
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.errorCount === 1, "Should detect numeric error");
});

// 6. Negative volume
test("Negative volume rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,110,90,105,-100"
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "INVALID", "Negative volume should fail");
});

// 7. Missing volume column
test("Optional volume column", () => {
  const csv = [
    "date,open,high,low,close",
    ...validRows.map(row => row.split(",").slice(0, 5).join(","))
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "OK", "CSV without volume should pass");
  assert(result.candles[0].volume === 0, "Volume should default to zero");
});

// 8. Header normalization
test("Header normalization", () => {
  const csv = [
    "Date Time,Open,High,Low,Closing Price,Volume",
    ...validRows
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "OK", "Normalized headers should work");
});

// 9. Duplicate columns
test("Duplicate required columns", () => {
  let thrown = false;

  try {
    parseHistoricalCSV(
      "date,open,o,high,low,close\n2026-01-01,100,100,110,90,105"
    );
  } catch {
    thrown = true;
  }

  assert(thrown, "Duplicate open columns should fail");
});

// 10. Invalid date
test("Invalid date rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "not-a-date,100,110,90,105,1000"
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "INVALID", "Invalid date should fail");
});

// 11. Quoted numeric values
test("Quoted numeric values", () => {
  const csv = [
    "date,open,high,low,close,volume",
    ...validRows.map(row =>
      row.split(",").map((value, index) =>
        index === 1 ? `"${value}"` : value
      ).join(",")
    )
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "OK", "Quoted numbers should work");
});

// 12. Column count mismatch
test("Column count mismatch", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,110,90,105"
  ].join("\n");

  const result = parseHistoricalCSV(csv);

  assert(result.status === "INVALID", "Mismatched columns should fail");
});

// Final report
console.log("");
console.log("================================");
console.log("CSV HISTORY TEST REPORT");
console.log("================================");
console.log("Total:", passed + failed);
console.log("Passed:", passed);
console.log("Failed:", failed);
console.log("================================");

if (failed > 0) {
  throw new Error(`${failed} CSV tests failed.`);
}

console.log("ALL CSV TESTS PASSED");
