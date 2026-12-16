// TRADEINTEL AI V19 - Local historical CSV persistence.
// Stores only validated historical candles on this device; no network access.

export const HISTORICAL_STORAGE_KEY = "tradeintel.ai.v18.historical-csv.v1";
const MAX_STORED_BYTES = 3 * 1024 * 1024;

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try { return globalThis.localStorage; } catch { return null; }
}

function validCandle(candle) {
  if (!candle || typeof candle !== "object") return false;
  const open = Number(candle.open);
  const high = Number(candle.high);
  const low = Number(candle.low);
  const close = Number(candle.close);
  const volume = candle.volume == null || candle.volume === ""
    ? null
    : Number(candle.volume);

  return [open, high, low, close].every(Number.isFinite) &&
    high >= Math.max(open, close, low) &&
    low <= Math.min(open, close, high) &&
    (volume === null || (Number.isFinite(volume) && volume >= 0));
}

export function saveHistoricalCandles(candles, storage) {
  try {
    storage = resolveStorage(storage);
    if (!storage || !Array.isArray(candles) || candles.length < 30 ||
        !candles.every(validCandle)) {
      return { ok: false, reason: "INVALID_DATA" };
    }

    const payload = JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      candles
    });
    if (new Blob([payload]).size > MAX_STORED_BYTES) {
      return { ok: false, reason: "TOO_LARGE" };
    }

    storage.setItem(HISTORICAL_STORAGE_KEY, payload);
    return { ok: true };
  } catch {
    return { ok: false, reason: "STORAGE_UNAVAILABLE" };
  }
}

export function loadHistoricalCandles(storage) {
  try {
    storage = resolveStorage(storage);
    if (!storage) return null;
    const raw = storage.getItem(HISTORICAL_STORAGE_KEY);
    if (!raw || new Blob([raw]).size > MAX_STORED_BYTES) return null;

    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.candles) ||
        parsed.candles.length < 30 || !parsed.candles.every(validCandle)) {
      return null;
    }
    return {
      candles: parsed.candles,
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : null
    };
  } catch {
    return null;
  }
}

export function clearHistoricalCandles(storage) {
  try {
    storage = resolveStorage(storage);
    storage?.removeItem(HISTORICAL_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
