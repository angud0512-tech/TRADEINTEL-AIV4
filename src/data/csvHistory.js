
// TRADEINTEL AI V17
// Historical CSV Import & Validation Engine
// Educational / Historical Data Only
// No live market data or trading execution.

// ==================================================
// 1. HEADER NORMALIZATION
// ==================================================

function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// ==================================================
// 2. CSV RECORD PARSER
// Supports quoted commas, escaped quotes and multiline fields
// ==================================================

function parseCSVRecords(text) {
  const records = [];

  let row = [];
  let value = "";
  let quoted = false;
  let line = 1;
  let recordLine = 1;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if (
      (char === "\n" || char === "\r") &&
      !quoted
    ) {
      row.push(value.trim());

      if (row.some(cell => cell !== "")) {
        records.push({
          values: row,
          line: recordLine
        });
      }

      row = [];
      value = "";

      if (char === "\r" && text[i + 1] === "\n") {
        i++;
      }

      line++;
      recordLine = line;
    } else {
      value += char;

      if (char === "\n") {
        line++;
      }
    }
  }

  if (quoted) {
    throw new Error("CSV mein closing quote missing hai.");
  }

  row.push(value.trim());

  if (row.some(cell => cell !== "")) {
    records.push({
      values: row,
      line: recordLine
    });
  }

  return records;
}

// ==================================================
// 3. DATE VALIDATION
// ==================================================

function isValidDate(value) {
  if (!value) return true;

  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp);
}

// ==================================================
// 4. NUMBER VALIDATION
// ==================================================

function parseNumber(value) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return NaN;
  }

  return Number(String(value).trim());
}

// ==================================================
// 5. MAIN CSV IMPORTER
// ==================================================

export function parseHistoricalCSV(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("CSV file empty hai.");
  }

  const cleanText = text.replace(/^\uFEFF/, "");
  const records = parseCSVRecords(cleanText);

  if (records.length < 2) {
    throw new Error(
      "CSV mein header aur data rows dono hone chahiye."
    );
  }

  // --------------------------------------------------
  // HEADER MAPPING
  // --------------------------------------------------

  const headers = records[0].values.map(normalizeHeader);

  const aliases = {
    date: ["date", "datetime", "timestamp", "time"],
    open: ["open", "o"],
    high: ["high", "h"],
    low: ["low", "l"],
    close: ["close", "closingprice", "c"],
    volume: ["volume", "vol", "v"]
  };

  const columnMap = {};

  Object.keys(aliases).forEach(field => {
    const matches = headers
      .map((header, index) =>
        aliases[field].includes(header) ? index : -1
      )
      .filter(index => index !== -1);

    if (matches.length > 1) {
      throw new Error(
        `CSV mein ${field} ke duplicate columns hain.`
      );
    }

    columnMap[field] =
      matches.length > 0 ? matches[0] : -1;
  });

  // --------------------------------------------------
  // REQUIRED COLUMNS
  // --------------------------------------------------

  const requiredFields = [
    "open",
    "high",
    "low",
    "close"
  ];

  const missingFields = requiredFields.filter(
    field => columnMap[field] === -1
  );

  if (missingFields.length > 0) {
    throw new Error(
      "Required CSV columns missing: " +
      missingFields.join(", ")
    );
  }

  // --------------------------------------------------
  // DATA PROCESSING
  // --------------------------------------------------

  const candles = [];
  const errors = [];

  let missingVolumeRows = 0;
  let zeroVolumeRows = 0;

  records.slice(1).forEach(record => {
    const values = record.values;
    const lineNumber = record.line;

    if (values.length !== headers.length) {
      errors.push(
        `Line ${lineNumber}: Column count mismatch`
      );
      return;
    }

    function getValue(field) {
      const index = columnMap[field];

      return index === -1
        ? undefined
        : values[index];
    }

    // ----------------------------------------------
    // OHLC
    // ----------------------------------------------

    const open = parseNumber(getValue("open"));
    const high = parseNumber(getValue("high"));
    const low = parseNumber(getValue("low"));
    const close = parseNumber(getValue("close"));

    // ----------------------------------------------
    // VOLUME
    // Missing volume remains null, never converted to 0.
    // ----------------------------------------------

    const rawVolume = getValue("volume");

    const volumeMissing =
      rawVolume === undefined ||
      rawVolume === null ||
      String(rawVolume).trim() === "";

    const volume = volumeMissing
      ? null
      : parseNumber(rawVolume);

    // ----------------------------------------------
    // DATE
    // ----------------------------------------------

    const rawDate = getValue("date");

    const date = rawDate
      ? String(rawDate).trim()
      : "";

    // ----------------------------------------------
    // NUMERIC VALIDATION
    // ----------------------------------------------

    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      (!volumeMissing && !Number.isFinite(volume))
    ) {
      errors.push(
        `Line ${lineNumber}: Invalid numeric value`
      );
      return;
    }

    // ----------------------------------------------
    // OHLCV STRUCTURAL VALIDATION
    // ----------------------------------------------

    if (
      open <= 0 ||
      high <= 0 ||
      low <= 0 ||
      close <= 0 ||
      (volume !== null && volume < 0) ||
      high < low ||
      high < open ||
      high < close ||
      low > open ||
      low > close
    ) {
      errors.push(
        `Line ${lineNumber}: Invalid OHLCV values`
      );
      return;
    }

    // ----------------------------------------------
    // DATE VALIDATION
    // ----------------------------------------------

    if (!isValidDate(date)) {
      errors.push(
        `Line ${lineNumber}: Invalid date/time`
      );
      return;
    }

    // ----------------------------------------------
    // VALID CANDLE
    // ----------------------------------------------

    if (volumeMissing) {
      missingVolumeRows++;
    } else if (volume === 0) {
      zeroVolumeRows++;
    }

    candles.push({
      date,
      open,
      high,
      low,
      close,
      volume
    });
  });

  // ==================================================
  // 6. FINAL VALIDATION
  // ==================================================

  const minimumRequiredCandles = 30;

  const enoughCandles =
    candles.length >= minimumRequiredCandles;

  const noErrors = errors.length === 0;

  const status =
    enoughCandles && noErrors
      ? "OK"
      : "INVALID";

  // ==================================================
  // 7. RESULT
  // ==================================================

  return {
    status,

    candles,

    totalRows: records.length - 1,

    validRows: candles.length,

    invalidRows: errors.length,

    errorCount: errors.length,

    missingVolumeRows,

    zeroVolumeRows,

    errors: errors.slice(0, 20),

    message:
      errors.length > 0
        ? "CSV mein invalid rows mili hain."
        : !enoughCandles
          ? `Analysis ke liye minimum ${minimumRequiredCandles} valid candles chahiye.`
          : "CSV validation successful."
  };
}
