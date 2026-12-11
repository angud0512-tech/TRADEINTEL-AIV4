
function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function parseCSVRows(text) {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);

  if (lines.length < 2) {
    throw new Error("CSV mein header aur data rows dono hone chahiye.");
  }

  function splitLine(line) {
    const result = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (quoted && line[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (char === "," && !quoted) {
        result.push(value.trim());
        value = "";
      } else {
        value += char;
      }
    }

    result.push(value.trim());
    return result;
  }

  const headers = splitLine(lines[0]).map(normalizeHeader);

  return lines.slice(1)
    .filter(line => line.trim())
    .map(line => {
      const values = splitLine(line);
      const row = {};

      headers.forEach((header, index) => {
        row[header] = values[index] ?? "";
      });

      return row;
    });
}

export function parseHistoricalCSV(text) {
  const rows = parseCSVRows(text);

  const aliases = {
    date: ["date", "datetime", "timestamp", "time"],
    open: ["open", "o"],
    high: ["high", "h"],
    low: ["low", "l"],
    close: ["close", "closingprice", "c"],
    volume: ["volume", "vol", "v"]
  };

  function getValue(row, field) {
    const key = aliases[field].find(alias =>
      Object.prototype.hasOwnProperty.call(row, alias)
    );

    return key ? row[key] : undefined;
  }

  const candles = [];
  const errors = [];

  rows.forEach((row, index) => {
    const lineNumber = index + 2;

    const open = Number(getValue(row, "open"));
    const high = Number(getValue(row, "high"));
    const low = Number(getValue(row, "low"));
    const close = Number(getValue(row, "close"));
    const rawVolume = getValue(row, "volume");
    const volume = rawVolume === undefined || rawVolume === ""
      ? 0
      : Number(rawVolume);

    const rawDate = getValue(row, "date");
    const date = rawDate ? String(rawDate).trim() : "";

    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      !Number.isFinite(volume)
    ) {
      errors.push(`Line ${lineNumber}: Invalid numeric value`);
      return;
    }

    if (
      open <= 0 || high <= 0 || low <= 0 || close <= 0 ||
      volume < 0 || high < low ||
      high < open || high < close ||
      low > open || low > close
    ) {
      errors.push(`Line ${lineNumber}: Invalid OHLCV values`);
      return;
    }

    if (date && Number.isNaN(Date.parse(date))) {
      errors.push(`Line ${lineNumber}: Invalid date/time`);
      return;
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

  return {
    status: errors.length === 0 && candles.length >= 30
      ? "OK"
      : "INVALID",
    candles,
    totalRows: rows.length,
    validRows: candles.length,
    errors: errors.slice(0, 20),
    errorCount: errors.length,
    message: errors.length
      ? "CSV mein kuch invalid rows hain."
      : candles.length < 30
        ? "Analysis ke liye minimum 30 valid candles chahiye."
        : "CSV validation successful."
  };
}
