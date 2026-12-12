
// TRADEINTEL AI V17
// Historical CSV Import & Validation Engine
// Educational / Historical Data Only
// No live market data or order execution.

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

  const input = String(value).trim();

  // Reject impossible ISO calendar dates instead of allowing Date.parse()
  // to normalize values such as February 30 into a different date.
  const isoMatch = input.match(
    /^(\\d{4})-(\\d{2})-(\\d{2})(?:[T ](\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d+))?)?(Z|[+-]\\d{2}:?\\d{2})?)?$/
  );

  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const hour = Number(isoMatch[4] || 0);
    const minute = Number(isoMatch[5] || 0);
    const second = Number(isoMatch[6] || 0);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));

    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() !== month - 1 ||
      calendarDate.getUTCDate() !== day ||
      hour > 23 ||
      minute > 59 ||
      second > 59
    ) {
      return false;
    }
  }

  return Number.isFinite(Date.parse(input));
}

// ==================================================
// 4. NUMBER PARSER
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

    // OHLC values

    const open = parseNumber(getValue("open"));
    const high = parseNumber(getValue("high"));
    const low = parseNumber(getValue("low"));
    const close = parseNumber(getValue("close"));

    // Volume handling:
    // Missing column = 0 (backward compatibility)
    // Blank cell in existing column = null
    // Actual zero = 0

    const rawVolume = getValue("volume");

    const volumeMissing =
      columnMap.volume !== -1 &&
      (
        rawVolume === undefined ||
        rawVolume === null ||
        String(rawVolume).trim() === ""
      );

    const volume =
      columnMap.volume === -1
        ? 0
        : volumeMissing
          ? null
          : parseNumber(rawVolume);

    // Date handling

    const rawDate = getValue("date");

    const date = rawDate
      ? String(rawDate).trim()
      : "";

    // Numeric validation

    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      (volume !== null && !Number.isFinite(volume))
    ) {
      errors.push(
        `Line ${lineNumber}: Invalid numeric value`
      );
      return;
    }

    // OHLCV validation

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

    // Date validation

    if (!isValidDate(date)) {
      errors.push(
        `Line ${lineNumber}: Invalid date/time`
      );
      return;
    }

    // Volume statistics

    if (volumeMissing) {
      missingVolumeRows++;
    } else if (volume === 0) {
      zeroVolumeRows++;
    }

    // Valid candle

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

  const noErrors =
    errors.length === 0;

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
