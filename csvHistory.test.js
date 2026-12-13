import { parseHistoricalCSV } from "./csvHistory.js";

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

const validRows = Array.from({ length: 30 }, (_, i) => {
  const open = 100 + i;
  const close = open + 2;
  return [
    `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
    open,
    close + 1,
    open - 1,
    close,
    1000 + i,
  ].join(",");
});

const validCSV = ["date,open,high,low,close,volume", ...validRows].join("\n");

// 1
test("Valid 30-row CSV", () => {
  const result = parseHistoricalCSV(validCSV);
  assert(result.status === "OK", "Expected OK");
  assert(result.validRows === 30, "Expected 30 valid rows");
  assert(result.candles.length === 30, "Candle count mismatch");
});

// 2
test("Empty CSV rejection", () => {
  let thrown = false;
  try {
    parseHistoricalCSV("");
  } catch {
    thrown = true;
  }
  assert(thrown, "Empty CSV should throw");
});

// 3
test("Missing required columns", () => {
  let thrown = false;
  try {
    parseHistoricalCSV("date,open,close\n2026-01-01,100,105");
  } catch {
    thrown = true;
  }
  assert(thrown, "Missing columns should throw");
});

// 4
test("Invalid OHLC values", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,90,95,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Expected INVALID");
  assert(result.invalidRows === 1, "Expected one invalid row");
});

// 5
test("Invalid numeric value", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,ABC,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.errorCount === 1, "Expected numeric error");
});

// 6
test("Negative volume rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,110,90,105,-100",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Negative volume should fail");
});

// 7
test("Optional volume column", () => {
  const rows = validRows.map((row) => row.split(",").slice(0, 5).join(","));
  const result = parseHistoricalCSV(
    ["date,open,high,low,close", ...rows].join("\n")
  );
  assert(result.status === "OK", "Missing volume should pass");
  assert(result.candles[0].volume === 0, "Volume should default to zero");
});

// 8
test("Header normalization and aliases", () => {
  const csv = [
    "Date Time,Open,High,Low,Closing Price,Volume",
    ...validRows,
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "OK", "Normalized headers should work");
});

// 9
test("Duplicate required columns", () => {
  let thrown = false;
  try {
    parseHistoricalCSV(
      "date,open,o,high,low,close\n2026-01-01,100,100,110,90,105"
    );
  } catch {
    thrown = true;
  }
  assert(thrown, "Duplicate open columns should throw");
});

// 10
test("Invalid date rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "not-a-date,100,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Invalid date should fail");
});

test("Impossible ISO calendar date rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-02-30,100,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Impossible calendar date should fail");
});

// 11
test("Quoted numeric values", () => {
  const rows = validRows.map((row) => {
    const values = row.split(",");
    values[1] = `"${values[1]}"`;
    return values.join(",");
  });
  const result = parseHistoricalCSV(
    ["date,open,high,low,close,volume", ...rows].join("\n")
  );
  assert(result.status === "OK", "Quoted numbers should work");
});

// 12
test("Column count mismatch", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,100,110,90,105",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Mismatch should fail");
});

// 13
test("UTF-8 BOM support", () => {
  const result = parseHistoricalCSV("\uFEFF" + validCSV);
  assert(result.status === "OK", "BOM should be supported");
});

// 14
test("Quoted comma inside field", () => {
  const csv = [
    "date,open,high,low,close,volume,note",
    ...validRows.map((row) => `${row},"market, data"`),
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "OK", "Quoted comma should work");
});

// 15
test("Escaped quotes inside field", () => {
  const csv = [
    "date,open,high,low,close,volume,note",
    ...validRows.map((row) => `${row},"say ""hello"""`),
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "OK", "Escaped quotes should work");
});

// 16
test("Multiline quoted field", () => {
  const csv = [
    "date,open,high,low,close,volume,note",
    ...validRows.map((row) => `${row},"first line\nsecond line"`),
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "OK", "Multiline field should work");
});

// 17
test("Unclosed quoted field rejection", () => {
  let thrown = false;
  try {
    parseHistoricalCSV(
      "date,open,high,low,close,volume,note\n" +
        '2026-01-01,100,110,90,105,1000,"unfinished'
    );
  } catch {
    thrown = true;
  }
  assert(thrown, "Unclosed quote should throw");
});

// 18
test("Minimum 30 candle validation", () => {
  const csv = [
    "date,open,high,low,close,volume",
    ...validRows.slice(0, 29),
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "29 rows should be INVALID");
  assert(result.validRows === 29, "Expected 29 valid rows");
});

// 19
test("Missing date column is allowed", () => {
  const rows = validRows.map((row) => row.split(",").slice(1).join(","));
  const result = parseHistoricalCSV(
    ["open,high,low,close,volume", ...rows].join("\n")
  );
  assert(result.status === "OK", "Date column is optional");
  assert(result.candles[0].date === "", "Date should be empty");
});

// 20
test("Zero price rejection", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01,0,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.status === "INVALID", "Zero price should fail");
});

// 21
test("Invalid rows are counted", () => {
  const csv = [
    "date,open,high,low,close,volume",
    ...validRows,
    "2026-01-01,ABC,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.validRows === 30, "Valid rows mismatch");
  assert(result.invalidRows === 1, "Invalid rows mismatch");
  assert(result.totalRows === 31, "Total rows mismatch");
});

// 22
test("Impossible ISO calendar date is rejected", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-02-30,100,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.invalidRows === 1, "February 30 must be rejected");
  assert(result.validRows === 0, "Impossible date must not be imported");
});

// 23
test("Valid leap-day timestamp is accepted", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2024-02-29T09:15:00,100,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.validRows === 1, "Valid leap-day timestamp should be accepted");
});

// 24
test("Invalid clock time is rejected", () => {
  const csv = [
    "date,open,high,low,close,volume",
    "2026-01-01T25:61:00,100,110,90,105,1000",
  ].join("\n");
  const result = parseHistoricalCSV(csv);
  assert(result.invalidRows === 1, "Invalid clock time must be rejected");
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
