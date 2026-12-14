// TRADEINTEL AI V18 — optional, read-only market data adapter.
// No API keys, network calls, broker access, or order execution belong in this client module.

const REQUIRED_FIELDS = ["timestamp", "open", "high", "low", "close"];

export function normalizeProviderCandles(input) {
  if (!Array.isArray(input)) {
    return { status: "unavailable", candles: [], errors: ["Provider response must be an array."] };
  }

  const candles = [];
  const errors = [];
  input.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      errors.push(`Row ${index + 1}: invalid candle object.`);
      return;
    }
    const candle = {
      timestamp: String(item.timestamp ?? item.time ?? "").trim(),
      open: Number(item.open ?? item.Open),
      high: Number(item.high ?? item.High),
      low: Number(item.low ?? item.Low),
      close: Number(item.close ?? item.Close),
      volume: item.volume == null && item.Volume == null ? null : Number(item.volume ?? item.Volume)
    };
    const missing = REQUIRED_FIELDS.filter((field) => field === "timestamp" ? !candle.timestamp : !Number.isFinite(candle[field]));
    if (missing.length) {
      errors.push(`Row ${index + 1}: missing or invalid ${missing.join(", ")}.`);
      return;
    }
    if (candle.high < Math.max(candle.open, candle.close, candle.low) || candle.low > Math.min(candle.open, candle.close, candle.high)) {
      errors.push(`Row ${index + 1}: invalid OHLC relationship.`);
      return;
    }
    if (candle.volume !== null && (!Number.isFinite(candle.volume) || candle.volume < 0)) {
      errors.push(`Row ${index + 1}: invalid volume.`);
      return;
    }
    candles.push(candle);
  });

  return {
    status: candles.length ? (errors.length ? "partial" : "ok") : "unavailable",
    candles,
    errors
  };
}

export async function loadReadOnlyMarketData({ provider, request, fallback = [] } = {}) {
  if (typeof provider !== "function") {
    return { source: "fallback", status: "offline", candles: fallback, warning: "No data provider configured; using fallback data." };
  }
  try {
    const response = await provider(request);
    const normalized = normalizeProviderCandles(response);
    if (normalized.status === "unavailable") {
      return { source: "fallback", status: "offline", candles: fallback, warning: "Provider data unavailable; using fallback data.", errors: normalized.errors };
    }
    return { source: "provider", ...normalized, warning: normalized.errors.length ? "Some provider rows were rejected." : null };
  } catch {
    return { source: "fallback", status: "offline", candles: fallback, warning: "Provider unavailable; app remains in fallback mode." };
  }
}
