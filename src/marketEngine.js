
// TRADEINTEL AI V17
// Advanced Historical Market Intelligence Engine
// Educational / Historical / Synthetic Data Only
// No live market data, broker connection, trading signals, or order execution.

// ==================================================
// 1. DATA VALIDATION & HELPERS
// ==================================================

export function isValidNumber(value) {
  return value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value));
}

export function isValidCandle(candle) {
  if (!candle || typeof candle !== "object") return false;

  const { open, high, low, close, volume } = candle;

  if (
    !isValidNumber(open) ||
    !isValidNumber(high) ||
    !isValidNumber(low) ||
    !isValidNumber(close)
  ) return false;

  const o = Number(open);
  const h = Number(high);
  const l = Number(low);
  const c = Number(close);

  const volumeMissing =
    volume === null ||
    volume === undefined ||
    volume === "";

  const v = volumeMissing ? null : Number(volume);

  return (
    o > 0 &&
    h > 0 &&
    l > 0 &&
    c > 0 &&
    (v === null || (Number.isFinite(v) && v >= 0)) &&
    h >= Math.max(o, l, c) &&
    l <= Math.min(o, h, c)
  );
}

function cleanValues(values = []) {
  if (!Array.isArray(values)) return [];

  return values.map(value => {
    if (value === null || value === undefined || value === "") {
      return NaN;
    }
    return Number(value);
  });
}

function validCandleArray(candles) {
  return Array.isArray(candles) && candles.every(isValidCandle);
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function safeMax(values) {
  if (!Array.isArray(values) || !values.length) return null;

  let result = -Infinity;

  for (const value of values) {
    if (Number.isFinite(value) && value > result) {
      result = value;
    }
  }

  return Number.isFinite(result) ? result : null;
}

function safeMin(values) {
  if (!Array.isArray(values) || !values.length) return null;

  let result = Infinity;

  for (const value of values) {
    if (Number.isFinite(value) && value < result) {
      result = value;
    }
  }

  return Number.isFinite(result) ? result : null;
}

function hasVolume(candle) {
  return candle &&
    candle.volume !== null &&
    candle.volume !== undefined &&
    candle.volume !== "" &&
    Number.isFinite(Number(candle.volume)) &&
    Number(candle.volume) >= 0;
}

// Strictly validates ISO calendar dates.
// Also accepts other date strings only when Date.parse can parse them.
function parseDateTimestamp(value) {
  if (value instanceof Date) {
    const timestamp = value.getTime();
    return Number.isFinite(timestamp) ? timestamp : null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const input = value.trim();

  const isoMatch = input.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?)?$/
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
      return null;
    }
  }

  const timestamp = Date.parse(input);

  return Number.isFinite(timestamp) ? timestamp : null;
}

function getSessionKey(date) {
  const timestamp = parseDateTimestamp(date);

  if (timestamp === null) return null;

  if (typeof date === "string") {
    const match = date.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }

  return new Date(timestamp).toISOString().slice(0, 10);
}

function getVolumeValue(candle) {
  return hasVolume(candle) ? Number(candle.volume) : null;
}

// ==================================================
// 2. EMA - SMA SEEDED
// ==================================================

export function calculateEMA(values = [], period = 20) {
  const data = cleanValues(values);

  if (
    !Number.isInteger(period) ||
    period < 1 ||
    data.length < period ||
    !data.every(Number.isFinite)
  ) return [];

  const result = Array(data.length).fill(null);

  let initialSum = 0;

  for (let i = 0; i < period; i++) {
    initialSum += data[i];
  }

  let previous = initialSum / period;
  result[period - 1] = previous;

  const multiplier = 2 / (period + 1);

  for (let i = period; i < data.length; i++) {
    previous =
      (data[i] - previous) * multiplier + previous;

    result[i] = previous;
  }

  return result;
}

// ==================================================
// 3. SMA
// ==================================================

export function calculateSMA(values = [], period = 20) {
  const data = cleanValues(values);

  if (
    !Number.isInteger(period) ||
    period < 1 ||
    data.length < period ||
    !data.every(Number.isFinite)
  ) return [];

  const result = Array(data.length).fill(null);

  let sum = 0;

  for (let i = 0; i < data.length; i++) {
    sum += data[i];

    if (i >= period) {
      sum -= data[i - period];
    }

    if (i >= period - 1) {
      result[i] = sum / period;
    }
  }

  return result;
}

// ==================================================
// 4. RSI - WILDER
// ==================================================

export function calculateRSI(values = [], period = 14) {
  const data = cleanValues(values);

  if (
    !Number.isInteger(period) ||
    period < 1 ||
    data.length <= period ||
    !data.every(Number.isFinite)
  ) return [];

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = data[i] - data[i - 1];

    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  const result = Array(period).fill(null);

  for (let i = period; i < data.length; i++) {
    if (i > period) {
      const change = data[i] - data[i - 1];

      avgGain =
        (avgGain * (period - 1) + Math.max(change, 0)) / period;

      avgLoss =
        (avgLoss * (period - 1) + Math.max(-change, 0)) / period;
    }

    let rsi;

    if (avgGain === 0 && avgLoss === 0) {
      rsi = 50;
    } else if (avgLoss === 0) {
      rsi = 100;
    } else if (avgGain === 0) {
      rsi = 0;
    } else {
      const rs = avgGain / avgLoss;
      rsi = 100 - 100 / (1 + rs);
    }

    result.push(rsi);
  }

  return result;
}

// ==================================================
// 5. MACD - WARM-UP PROTECTED
// ==================================================

export function calculateMACD(values = []) {
  const data = cleanValues(values);

  if (!data.length || !data.every(Number.isFinite)) {
    return {
      macd: [],
      signal: [],
      histogram: []
    };
  }

  const fast = calculateEMA(data, 12);
  const slow = calculateEMA(data, 26);

  if (!fast.length || !slow.length) {
    return {
      macd: Array(data.length).fill(null),
      signal: Array(data.length).fill(null),
      histogram: Array(data.length).fill(null)
    };
  }

  const macd = Array(data.length).fill(null);
  const signal = Array(data.length).fill(null);
  const histogram = Array(data.length).fill(null);

  for (let i = 0; i < data.length; i++) {
    if (
      Number.isFinite(fast[i]) &&
      Number.isFinite(slow[i])
    ) {
      macd[i] = fast[i] - slow[i];
    }
  }

  const firstValidIndex = macd.findIndex(Number.isFinite);

  if (firstValidIndex === -1) {
    return { macd, signal, histogram };
  }

  const validMACD = macd.slice(firstValidIndex);
  const signalValues = calculateEMA(validMACD, 9);

  signalValues.forEach((value, index) => {
    const originalIndex = firstValidIndex + index;

    if (Number.isFinite(value)) {
      signal[originalIndex] = value;
      histogram[originalIndex] = macd[originalIndex] - value;
    }
  });

  return { macd, signal, histogram };
}

// ==================================================
// 6. SESSION-AWARE VWAP
// ==================================================

export function calculateVWAP(candles = []) {
  if (!Array.isArray(candles)) return [];

  let totalVolume = 0;
  let totalValue = 0;
  let previousSession = null;

  return candles.map(candle => {
    if (!isValidCandle(candle)) {
      totalVolume = 0;
      totalValue = 0;
      previousSession = null;
      return null;
    }

    const session = getSessionKey(candle.date);

    // Without a valid date, session boundaries cannot be established.
    // Do not silently combine undated candles with dated sessions.
    if (session === null) {
      totalVolume = 0;
      totalValue = 0;
      previousSession = null;
      return null;
    }

    if (
      previousSession !== null &&
      session !== previousSession
    ) {
      totalVolume = 0;
      totalValue = 0;
    }

    previousSession = session;

    if (!hasVolume(candle)) return null;

    const typicalPrice = (
      Number(candle.high) +
      Number(candle.low) +
      Number(candle.close)
    ) / 3;

    const volume = Number(candle.volume);

    totalValue += typicalPrice * volume;
    totalVolume += volume;

    return totalVolume > 0
      ? totalValue / totalVolume
      : null;
  });
}

// ==================================================
// 7. ATR - WILDER SMOOTHING
// ==================================================

export function calculateATR(candles = [], period = 14) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(period) ||
    period < 1 ||
    candles.length < period ||
    !candles.every(isValidCandle)
  ) return [];

  const ranges = candles.map((candle, index) => {
    const high = Number(candle.high);
    const low = Number(candle.low);

    if (index === 0) return high - low;

    const previousClose = Number(candles[index - 1].close);

    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose)
    );
  });

  const result = Array(candles.length).fill(null);

  let initialATR = 0;

  for (let i = 0; i < period; i++) {
    initialATR += ranges[i];
  }

  let previousATR = initialATR / period;
  result[period - 1] = previousATR;

  for (let i = period; i < ranges.length; i++) {
    previousATR =
      (previousATR * (period - 1) + ranges[i]) / period;

    result[i] = previousATR;
  }

  return result;
}

// ==================================================
// 8. BOLLINGER BANDS
// ==================================================

export function calculateBollingerBands(
  values = [],
  period = 20,
  multiplier = 2
) {
  const data = cleanValues(values);

  if (
    !Number.isInteger(period) ||
    period < 2 ||
    !Number.isFinite(multiplier) ||
    multiplier <= 0 ||
    data.length < period ||
    !data.every(Number.isFinite)
  ) {
    return { upper: [], middle: [], lower: [] };
  }

  const middle = calculateSMA(data, period);
  const upper = Array(data.length).fill(null);
  const lower = Array(data.length).fill(null);

  data.forEach((_, index) => {
    if (!Number.isFinite(middle[index])) return;

    const slice = data.slice(index - period + 1, index + 1);
    const mean = middle[index];

    const variance = slice.reduce(
      (sum, value) => sum + Math.pow(value - mean, 2),
      0
    ) / period;

    const deviation = Math.sqrt(variance);

    upper[index] = mean + multiplier * deviation;
    lower[index] = mean - multiplier * deviation;
  });

  return { upper, middle, lower };
}

// ==================================================
// 9. MARKET ANALYSIS
// ==================================================

export function analyzeMarket(candles = [], source = "DEMO") {
  if (!Array.isArray(candles) || candles.length < 50) {
    return {
      status: "INSUFFICIENT_DATA",
      message: "At least 50 candles required for the selected indicators.",
      source
    };
  }

  if (!candles.every(isValidCandle)) {
    return {
      status: "INVALID_DATA",
      message: "Invalid OHLCV values detected.",
      source
    };
  }

  const closes = candles.map(c => Number(c.close));

  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const rsi = calculateRSI(closes, 14);
  const macd = calculateMACD(closes);
  const vwap = calculateVWAP(candles);
  const atr = calculateATR(candles, 14);
  const bands = calculateBollingerBands(closes);

  const last = closes.length - 1;
  const price = closes[last];

  const latestRSI = rsi[last];
  const latestVWAP = vwap[last];
  const latestATR = atr[last];
  const latestMACD = macd.histogram[last];

  const requiredValues = [
    price,
    ema20[last],
    ema50[last],
    latestRSI,
    macd.macd[last],
    macd.signal[last],
    latestMACD,
    latestATR
  ];

  if (!requiredValues.every(Number.isFinite)) {
    return {
      status: "INVALID_DATA",
      message: "Indicator calculation returned incomplete values.",
      source
    };
  }

  const aboveEMA20 = price > ema20[last];
  const aboveEMA50 = price > ema50[last];
  const emaBullish = ema20[last] > ema50[last];

  let trend = "NEUTRAL";

  if (aboveEMA20 && aboveEMA50 && emaBullish) {
    trend = "BULLISH";
  } else if (!aboveEMA20 && !aboveEMA50 && !emaBullish) {
    trend = "BEARISH";
  }

  let strength = "MODERATE";

  if (Math.abs(latestRSI - 50) < 5) {
    strength = "WEAK";
  } else if (Math.abs(latestRSI - 50) > 15) {
    strength = "STRONG";
  }

  const volatility = latestATR > 0 ? "MEASURED" : "UNKNOWN";

  return {
    status: "OK",
    source,
    timestamp: new Date().toISOString(),
    price,

    indicators: {
      ema20: ema20[last],
      ema50: ema50[last],
      rsi: latestRSI,
      macd: macd.macd[last],
      macdSignal: macd.signal[last],
      macdHistogram: latestMACD,
      vwap: latestVWAP,
      atr: latestATR,
      bollingerUpper: bands.upper[last],
      bollingerMiddle: bands.middle[last],
      bollingerLower: bands.lower[last]
    },

    market: {
      trend,
      strength,
      volatility
    },

    disclaimer:
      "Educational historical analysis only. Not a trading signal or forecast."
  };
}

// ==================================================
// 10. MARKET REGIME
// ==================================================

export function detectMarketRegime(analysis) {
  if (
    analysis?.status !== "OK" ||
    !analysis.market ||
    typeof analysis.market !== "object"
  ) {
    return {
      status: "UNAVAILABLE",
      regime: "INSUFFICIENT DATA"
    };
  }

  const { trend, strength, volatility } = analysis.market;

  if (
    typeof trend !== "string" ||
    typeof strength !== "string" ||
    typeof volatility !== "string"
  ) {
    return {
      status: "UNAVAILABLE",
      regime: "INVALID ANALYSIS"
    };
  }

  let regime = "SIDEWAYS / UNCLEAR";

  if (trend === "BULLISH" && strength === "STRONG") {
    regime = "BULLISH TREND";
  } else if (trend === "BEARISH" && strength === "STRONG") {
    regime = "BEARISH TREND";
  } else if (volatility === "MEASURED" && strength === "WEAK") {
    regime = "LOW MOMENTUM / CHOPPY";
  } else if (trend !== "NEUTRAL") {
    regime = "DEVELOPING TREND";
  }

  return {
    status: "OK",
    regime,
    trend,
    strength,
    volatility
  };
}

// ==================================================
// 11. HISTORICAL PRICE ZONES
// ==================================================

export function calculateLiquidityZones(candles = [], lookback = 20) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(lookback) ||
    lookback < 1 ||
    candles.length < lookback ||
    !candles.every(isValidCandle)
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      zones: []
    };
  }

  const recent = candles.slice(-lookback);

  const high = safeMax(recent.map(c => Number(c.high)));
  const low = safeMin(recent.map(c => Number(c.low)));

  if (high === null || low === null) {
    return { status: "INVALID_DATA", zones: [] };
  }

  return {
    status: "OK",
    zones: [
      {
        name: "Historical High Zone",
        price: high,
        type: "UPPER PRICE EXTREME"
      },
      {
        name: "Historical Low Zone",
        price: low,
        type: "LOWER PRICE EXTREME"
      }
    ],
    explanation:
      "Historical price extremes only. Not actual order-book liquidity."
  };
}

// ==================================================
// 12. SUPPORT AND RESISTANCE
// ==================================================

export function calculateSupportResistance(candles = [], lookback = 60) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(lookback) ||
    lookback < 5 ||
    candles.length < lookback ||
    !candles.every(isValidCandle)
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      support: [],
      resistance: []
    };
  }

  const recent = candles.slice(-lookback);
  const supports = [];
  const resistances = [];

  for (let i = 2; i < recent.length - 2; i++) {
    const low = Number(recent[i].low);
    const high = Number(recent[i].high);

    const isSwingLow =
      low < Number(recent[i - 1].low) &&
      low < Number(recent[i - 2].low) &&
      low < Number(recent[i + 1].low) &&
      low < Number(recent[i + 2].low);

    const isSwingHigh =
      high > Number(recent[i - 1].high) &&
      high > Number(recent[i - 2].high) &&
      high > Number(recent[i + 1].high) &&
      high > Number(recent[i + 2].high);

    if (isSwingLow) supports.push(low);
    if (isSwingHigh) resistances.push(high);
  }

  const currentPrice = Number(recent[recent.length - 1].close);

  return {
    status: "OK",
    currentPrice,
    support: [...new Set(supports)]
      .filter(value => value < currentPrice)
      .sort((a, b) => b - a)
      .slice(0, 5),
    resistance: [...new Set(resistances)]
      .filter(value => value > currentPrice)
      .sort((a, b) => a - b)
      .slice(0, 5),
    explanation:
      "Levels are calculated from historical swing points, not guaranteed price barriers."
  };
}

// ==================================================
// 13. SWING POINTS
// ==================================================

export function detectSwingPoints(candles = [], strength = 2) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(strength) ||
    strength < 1 ||
    candles.length < strength * 2 + 1 ||
    !candles.every(isValidCandle)
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      points: [],
      count: 0
    };
  }

  const points = [];

  for (let i = strength; i < candles.length - strength; i++) {
    const current = candles[i];

    const high = Number(current.high);
    const low = Number(current.low);

    const left = candles.slice(i - strength, i);
    const right = candles.slice(i + 1, i + strength + 1);

    if (
      left.every(c => high > Number(c.high)) &&
      right.every(c => high > Number(c.high))
    ) {
      points.push({
        index: i,
        type: "SWING HIGH",
        price: high
      });
    }

    if (
      left.every(c => low < Number(c.low)) &&
      right.every(c => low < Number(c.low))
    ) {
      points.push({
        index: i,
        type: "SWING LOW",
        price: low
      });
    }
  }

  return {
    status: "OK",
    points,
    count: points.length
  };
}

// ==================================================
// 14. INDICATOR OBSERVATIONS
// ==================================================

export function detectSignalConflict(analysis) {
  if (
    analysis?.status !== "OK" ||
    !analysis.indicators ||
    typeof analysis.indicators !== "object" ||
    !analysis.market ||
    typeof analysis.market !== "object"
  ) {
    return {
      status: "UNAVAILABLE",
      message: "Insufficient data."
    };
  }

  const { price, indicators, market } = analysis;

  if (
    !Number.isFinite(price) ||
    !Number.isFinite(indicators.ema20) ||
    !Number.isFinite(indicators.ema50) ||
    !Number.isFinite(indicators.macdHistogram)
  ) {
    return {
      status: "UNAVAILABLE",
      message: "Indicator values are invalid."
    };
  }

  const observations = [];

  observations.push(
    !Number.isFinite(indicators.vwap)
      ? "VWAP unavailable"
      : price > indicators.vwap
        ? "Price above VWAP"
        : "Price below VWAP"
  );

  observations.push(
    indicators.ema20 > indicators.ema50
      ? "EMA structure positive"
      : "EMA structure negative"
  );

  observations.push(
    indicators.macdHistogram > 0
      ? "MACD histogram positive"
      : "MACD histogram negative"
  );

  const vwapAvailable = Number.isFinite(indicators.vwap);

  const bullishCount = [
    vwapAvailable && price > indicators.vwap,
    indicators.ema20 > indicators.ema50,
    indicators.macdHistogram > 0
  ].filter(Boolean).length;

  const bearishCount = [
    vwapAvailable && price < indicators.vwap,
    indicators.ema20 < indicators.ema50,
    indicators.macdHistogram < 0
  ].filter(Boolean).length;

  let result = "MIXED OBSERVATIONS";

  if (bullishCount === 3) {
    result = "OBSERVATIONS ALIGNED POSITIVELY";
  } else if (bearishCount === 3) {
    result = "OBSERVATIONS ALIGNED NEGATIVELY";
  }

  return {
    status: "OK",
    result,
    observations,
    marketTrend:
      typeof market.trend === "string" ? market.trend : "UNKNOWN",
    explanation: "Indicator agreement is descriptive, not predictive."
  };
}

// ==================================================
// 15. DATA CAUTION
// ==================================================

export function detectDataCaution(analysis) {
  if (
    analysis?.status !== "OK" ||
    !analysis.indicators ||
    typeof analysis.indicators !== "object" ||
    !analysis.market ||
    typeof analysis.market !== "object"
  ) {
    const reasons = ["Insufficient or invalid market data"];

    return {
      status: "CAUTION",
      cautionCount: reasons.length,
      reasons,
      message: reasons[0],
      disclaimer: "Educational data-quality check only."
    };
  }

  const reasons = [];
  const { indicators, market } = analysis;

  if (market.trend === "NEUTRAL") {
    reasons.push("Trend direction is unclear");
  }

  if (market.strength === "WEAK") {
    reasons.push("Momentum reading is weak");
  }

  if (!Number.isFinite(indicators.rsi)) {
    reasons.push("RSI data unavailable");
  }

  if (!Number.isFinite(indicators.atr) || indicators.atr <= 0) {
    reasons.push("Volatility measurement unavailable");
  }

  if (!Number.isFinite(indicators.vwap)) {
    reasons.push("VWAP unavailable");
  }

  return {
    status: reasons.length ? "CAUTION" : "OK",
    cautionCount: reasons.length,
    reasons,
    message: reasons.length
      ? "Historical observations require review."
      : "No basic data-quality warning detected",
    disclaimer: "Educational data-quality check only."
  };
}

// ==================================================
// 16. ADVANCED DATA QUALITY
// ==================================================

export function analyzeDataQuality(candles = []) {
  if (!Array.isArray(candles)) {
    return {
      status: "INVALID",
      total: 0,
      valid: 0,
      invalid: 0,
      warnings: ["Input must be an array."],
      qualityPercent: 0
    };
  }

  const warnings = [];
  const invalidIndexes = [];

  candles.forEach((candle, index) => {
    if (!isValidCandle(candle)) {
      invalidIndexes.push(index);
    }
  });

  if (candles.length < 30) {
    warnings.push("Fewer than 30 candles supplied.");
  }

  if (invalidIndexes.length) {
    warnings.push("Invalid OHLCV candles detected.");
  }

  const valid = candles.length - invalidIndexes.length;

  return {
    status: invalidIndexes.length ? "WARNING" : "OK",
    total: candles.length,
    valid,
    invalid: invalidIndexes.length,
    invalidIndexes: invalidIndexes.slice(0, 20),
    warnings,
    qualityPercent: candles.length
      ? round(valid / candles.length * 100, 2)
      : 0,
    disclaimer: "Data quality does not establish market predictability."
  };
}

// ==================================================
// 17. MULTI-TIMEFRAME COMPARISON
// ==================================================

export function compareTimeframes(analyses = []) {
  if (!Array.isArray(analyses)) {
    return {
      status: "UNAVAILABLE",
      message: "Invalid timeframe data."
    };
  }

  const valid = analyses.filter(
    item =>
      item?.status === "OK" &&
      item.market &&
      typeof item.market.trend === "string"
  );

  if (!valid.length) {
    return {
      status: "UNAVAILABLE",
      message: "No timeframe analysis available."
    };
  }

  const trends = valid.map(item => item.market.trend);
  const uniqueTrends = [...new Set(trends)];

  return {
    status: "OK",
    timeframeCount: valid.length,
    trends,
    result: uniqueTrends.length === 1
      ? "TIMEFRAMES SHOW THE SAME TREND LABEL"
      : "TIMEFRAMES SHOW MIXED TREND LABELS",
    explanation: "Comparative educational summary. Not a forecast."
  };
}


// ==================================================
// 17A. HISTORICAL CSV TIMEFRAME RESAMPLING
// ==================================================

export function inferHistoricalIntervalMinutes(candles = []) {
  if (!Array.isArray(candles) || candles.length < 2) return null;

  const timestamps = candles.map(c => {
    if (!c?.date) return null;
    const value = Date.parse(c.date);
    return Number.isFinite(value) ? value : null;
  });

  if (timestamps.some(value => value === null)) return null;

  const gaps = [];
  for (let i = 1; i < timestamps.length; i++) {
    const previous = new Date(timestamps[i - 1]);
    const current = new Date(timestamps[i]);

    // Ignore overnight / date-boundary gaps when inferring bar interval.
    if (previous.toDateString() !== current.toDateString()) continue;

    const minutes = (timestamps[i] - timestamps[i - 1]) / 60000;
    if (minutes > 0) gaps.push(minutes);
  }

  if (!gaps.length) return 1440;
  return Math.min(...gaps);
}

export function resampleHistoricalCandles(
  candles = [],
  targetMinutes = 1
) {
  const unavailable = message => ({
    status: "UNAVAILABLE",
    message,
    candles: [],
    sourceIntervalMinutes: null,
    targetIntervalMinutes: targetMinutes
  });

  if (!Array.isArray(candles) || candles.length < 2) {
    return unavailable("At least two dated CSV candles are required.");
  }

  if (!Number.isFinite(targetMinutes) || targetMinutes < 1) {
    return unavailable("Invalid target timeframe.");
  }

  const sourceIntervalMinutes =
    inferHistoricalIntervalMinutes(candles);

  if (!sourceIntervalMinutes) {
    return unavailable(
      "CSV timestamps are missing or insufficient to infer the source interval."
    );
  }

  const dated = candles.map(c => ({
    ...c,
    _timestamp: Date.parse(c.date)
  }));

  if (dated.some(c => !Number.isFinite(c._timestamp))) {
    return unavailable("Valid timestamps are required for resampling.");
  }

  if (targetMinutes < sourceIntervalMinutes) {
    return {
      status: "UNAVAILABLE",
      message:
        `CSV source interval is approximately ${sourceIntervalMinutes} minute(s); it cannot be expanded into a finer ${targetMinutes}-minute timeframe.`,
      candles: [],
      sourceIntervalMinutes,
      targetIntervalMinutes: targetMinutes
    };
  }

  if (targetMinutes === sourceIntervalMinutes) {
    return {
      status: "OK",
      message: "Source timeframe retained without resampling.",
      candles: dated.map(({ _timestamp, ...c }) => c),
      sourceIntervalMinutes,
      targetIntervalMinutes: targetMinutes
    };
  }

  const buckets = new Map();

  for (const candle of dated) {
    const date = new Date(candle._timestamp);
    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    let bucketKey;
    let bucketDate;

    if (targetMinutes >= 1440) {
      bucketKey = dateKey;
      bucketDate = new Date(
        date.getFullYear(), date.getMonth(), date.getDate()
      );
    } else {
      // Intraday buckets are anchored to the common 09:15 session start.
      const minutesOfDay =
        date.getHours() * 60 + date.getMinutes();
      const sessionOffset = minutesOfDay - 555;
      const bucketIndex = sessionOffset >= 0
        ? Math.floor(sessionOffset / targetMinutes)
        : -1;
      bucketKey = `${dateKey}:${bucketIndex}`;
      const startMinutes = bucketIndex >= 0
        ? 555 + bucketIndex * targetMinutes
        : 0;
      bucketDate = new Date(date);
      bucketDate.setHours(
        Math.floor(startMinutes / 60),
        startMinutes % 60,
        0,
        0
      );
    }

    if (!buckets.has(bucketKey)) {
      buckets.set(bucketKey, {
        date: bucketDate.toISOString(),
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
        volume: candle.volume !== null &&
          candle.volume !== undefined &&
          candle.volume !== "" &&
          Number.isFinite(Number(candle.volume))
          ? Number(candle.volume)
          : null,
        _volumeAvailable: candle.volume !== null &&
          candle.volume !== undefined &&
          candle.volume !== "" &&
          Number.isFinite(Number(candle.volume))
      });
    } else {
      const bucket = buckets.get(bucketKey);
      bucket.high = Math.max(bucket.high, Number(candle.high));
      bucket.low = Math.min(bucket.low, Number(candle.low));
      bucket.close = Number(candle.close);

      if (
        candle.volume !== null &&
        candle.volume !== undefined &&
        candle.volume !== "" &&
        Number.isFinite(Number(candle.volume))
      ) {
        bucket.volume = (bucket.volume ?? 0) + Number(candle.volume);
      } else {
        bucket._volumeAvailable = false;
      }
    }
  }

  const output = [...buckets.values()]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .map(({ _volumeAvailable, ...candle }) => ({
      ...candle,
      volume: _volumeAvailable ? candle.volume : null
    }));

  return {
    status: "OK",
    message: "Imported CSV resampled into the requested historical timeframe.",
    candles: output,
    sourceIntervalMinutes,
    targetIntervalMinutes: targetMinutes
  };
}

// ==================================================
// 18. HISTORICAL PATTERN COMPARISON
// ==================================================

export function compareHistoricalPatterns(candles = [], lookback = 20) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(lookback) ||
    lookback < 2 ||
    candles.length < lookback + 1 ||
    !candles.every(isValidCandle)
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      comparisons: []
    };
  }

  const comparisons = [];

  for (
    let i = candles.length - lookback;
    i < candles.length - 1;
    i++
  ) {
    const current = candles[i];
    const next = candles[i + 1];

    const currentRange =
      Number(current.high) - Number(current.low);

    const nextRange =
      Number(next.high) - Number(next.low);

    if (currentRange <= 0) continue;

    const body = Math.abs(
      Number(current.close) - Number(current.open)
    );

    comparisons.push({
      index: i,
      bodyRatio: round(body / currentRange, 3),
      range: currentRange,
      nextCandleRange: nextRange,
      nextCloseChange: round(
        Number(next.close) - Number(current.close),
        4
      )
    });
  }

  return {
    status: "OK",
    comparisons,
    count: comparisons.length,
    explanation:
      "Historical candle comparisons describe past observations only."
  };
}

// ==================================================
// 19. HISTORICAL PERFORMANCE METRICS
// ==================================================

export function calculatePerformanceMetrics(returns = []) {
  if (
    !Array.isArray(returns) ||
    !returns.length ||
    !returns.every(value =>
      typeof value === "number" && Number.isFinite(value)
    )
  ) {
    return {
      status: "INVALID_DATA",
      message: "Provide a non-empty array of finite historical returns."
    };
  }

  const total = returns.length;
  const positive = returns.filter(value => value > 0).length;
  const negative = returns.filter(value => value < 0).length;
  const flat = total - positive - negative;

  const sum = returns.reduce((a, b) => a + b, 0);
  const average = sum / total;

  const grossPositive = returns
    .filter(value => value > 0)
    .reduce((a, b) => a + b, 0);

  const grossNegative = Math.abs(
    returns
      .filter(value => value < 0)
      .reduce((a, b) => a + b, 0)
  );

  let equity = 100;
  let peak = 100;
  let maxDrawdown = 0;

  returns.forEach(value => {
    equity *= 1 + value / 100;

    if (equity > peak) peak = equity;

    const drawdown = peak > 0
      ? (peak - equity) / peak * 100
      : 0;

    maxDrawdown = Math.max(maxDrawdown, drawdown);
  });

  return {
    status: "OK",
    sampleCount: total,
    positiveCount: positive,
    negativeCount: negative,
    flatCount: flat,
    averageReturn: round(average, 4),
    cumulativeReturn: round(equity - 100, 4),
    positivePercentage: round(positive / total * 100, 2),
    negativePercentage: round(negative / total * 100, 2),
    grossPositive: round(grossPositive, 4),
    grossNegative: round(grossNegative, 4),
    profitFactor: grossNegative > 0
      ? round(grossPositive / grossNegative, 4)
      : grossPositive > 0 ? null : 0,
    maxDrawdown: round(maxDrawdown, 4),
    disclaimer:
      "Historical sample statistics only. Not actual account performance, a forecast, or a promise of future results."
  };
}

// ==================================================
// 20. HISTORICAL RANGE STUDY
// ==================================================

export function analyzeHistoricalRange(candles = []) {
  if (
    !Array.isArray(candles) ||
    candles.length < 2 ||
    !candles.every(isValidCandle)
  ) {
    return {
      status: "INSUFFICIENT_DATA"
    };
  }

  const highest = safeMax(candles.map(c => Number(c.high)));
  const lowest = safeMin(candles.map(c => Number(c.low)));

  if (highest === null || lowest === null) {
    return { status: "INVALID_DATA" };
  }

  const firstClose = Number(candles[0].close);
  const lastClose = Number(candles[candles.length - 1].close);

  const change = firstClose > 0
    ? ((lastClose - firstClose) / firstClose) * 100
    : 0;

  return {
    status: "OK",
    candleCount: candles.length,
    highest,
    lowest,
    firstClose,
    lastClose,
    absoluteRange: highest - lowest,
    historicalChangePercent: round(change, 4),
    disclaimer: "This summarizes the supplied historical sample only."
  };
}

// ==================================================
// 21. V17 ROLLING VOLATILITY
// ==================================================

export function calculateRollingVolatility(candles = [], period = 20) {
  if (
    !validCandleArray(candles) ||
    !Number.isInteger(period) ||
    period < 2 ||
    candles.length <= period
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      values: [],
      latest: null
    };
  }

  const closes = candles.map(c => Number(c.close));

  const returns = closes.slice(1).map((close, index) => {
    const previous = closes[index];
    return previous > 0
      ? (close - previous) / previous * 100
      : null;
  });

  const values = Array(candles.length).fill(null);

  for (let i = period; i < candles.length; i++) {
    const window = returns.slice(i - period, i);

    if (window.some(value => !Number.isFinite(value))) continue;

    const mean =
      window.reduce((sum, value) => sum + value, 0) / period;

    const variance = window.reduce(
      (sum, value) => sum + Math.pow(value - mean, 2),
      0
    ) / period;

    values[i] = round(Math.sqrt(variance), 6);
  }

  const validValues = values.filter(Number.isFinite);

  const latest = validValues.length
    ? validValues[validValues.length - 1]
    : null;

  return {
    status: latest === null ? "INSUFFICIENT_DATA" : "OK",
    period,
    values,
    latest,
    average: validValues.length
      ? round(
          validValues.reduce((a, b) => a + b, 0) /
          validValues.length,
          6
        )
      : null,
    method:
      "Rolling standard deviation of percentage close-to-close changes.",
    disclaimer:
      "Historical volatility is descriptive and does not predict future movement."
  };
}

// ==================================================
// 22. V17 HISTORICAL DRAWDOWN
// ==================================================

export function analyzeHistoricalDrawdown(candles = []) {
  if (!validCandleArray(candles) || candles.length < 2) {
    return {
      status: "INSUFFICIENT_DATA",
      maxDrawdown: null,
      currentDrawdown: null,
      episodeCount: 0,
      values: [],
      drawdowns: []
    };
  }

  let peak = Number(candles[0].close);
  let peakIndex = 0;
  let maxDrawdown = 0;
  let maxDrawdownPeakIndex = 0;
  let maxDrawdownTroughIndex = 0;

  let activeEpisode = null;

  const drawdowns = [];
  const values = [];

  candles.forEach((candle, index) => {
    const close = Number(candle.close);

    if (close >= peak) {
      if (activeEpisode) {
        activeEpisode.recoveryIndex = index;
        activeEpisode.recovered = true;
        drawdowns.push(activeEpisode);
        activeEpisode = null;
      }

      peak = close;
      peakIndex = index;
    }

    const drawdown = peak > 0
      ? ((peak - close) / peak) * 100
      : 0;

    const roundedDrawdown = round(drawdown, 4);
    values.push(roundedDrawdown);

    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
      maxDrawdownPeakIndex = peakIndex;
      maxDrawdownTroughIndex = index;
    }

    if (drawdown > 0 && !activeEpisode) {
      activeEpisode = {
        peakIndex,
        troughIndex: index,
        peakPrice: peak,
        troughPrice: close,
        maxDrawdown: roundedDrawdown,
        recovered: false,
        recoveryIndex: null
      };
    } else if (drawdown > 0 && activeEpisode) {
      if (drawdown > activeEpisode.maxDrawdown) {
        activeEpisode.maxDrawdown = roundedDrawdown;
        activeEpisode.troughIndex = index;
        activeEpisode.troughPrice = close;
      }
    }
  });

  if (activeEpisode) {
    drawdowns.push(activeEpisode);
  }

  return {
    status: "OK",
    maxDrawdown: round(maxDrawdown, 4),
    maxDrawdownPeakIndex,
    maxDrawdownTroughIndex,
    currentDrawdown: values[values.length - 1],
    values,
    episodeCount: drawdowns.length,
    drawdowns,
    disclaimer:
      "Price drawdown is measured from prior closing-price peaks. It is not a portfolio result."
  };
}

// ==================================================
// 23. V17 TREND EFFICIENCY
// ==================================================

export function calculateTrendEfficiency(candles = [], period = 20) {
  if (
    !validCandleArray(candles) ||
    !Number.isInteger(period) ||
    period < 2 ||
    candles.length <= period
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      values: [],
      latest: null
    };
  }

  const closes = candles.map(c => Number(c.close));
  const values = Array(candles.length).fill(null);

  for (let i = period; i < closes.length; i++) {
    const start = closes[i - period];
    const end = closes[i];

    let pathLength = 0;

    for (let j = i - period + 1; j <= i; j++) {
      pathLength += Math.abs(closes[j] - closes[j - 1]);
    }

    if (pathLength === 0) {
      values[i] = 0;
      continue;
    }

    const netChange = Math.abs(end - start);

    values[i] = round(
      Math.min(1, netChange / pathLength),
      4
    );
  }

  const validValues = values.filter(Number.isFinite);

  const latest = validValues.length
    ? validValues[validValues.length - 1]
    : null;

  let description = "Unavailable";

  if (latest !== null) {
    if (latest >= 0.7) {
      description = "Higher directional efficiency";
    } else if (latest >= 0.35) {
      description = "Moderate directional efficiency";
    } else {
      description = "Lower directional efficiency";
    }
  }

  const first = closes[closes.length - 1 - period];
  const last = closes[closes.length - 1];

  return {
    status: latest === null ? "INSUFFICIENT_DATA" : "OK",
    period,
    values,
    latest,
    average: validValues.length
      ? round(
          validValues.reduce((a, b) => a + b, 0) /
          validValues.length,
          4
        )
      : null,
    direction: last > first
      ? "UPWARD"
      : last < first
        ? "DOWNWARD"
        : "FLAT",
    description,
    disclaimer:
      "Efficiency describes the path of historical prices, not future direction."
  };
}

// ==================================================
// 24. V17 HISTORICAL VOLUME ANALYSIS
// ==================================================

export function analyzeHistoricalVolume(candles = [], period = 20) {
  if (
    !validCandleArray(candles) ||
    !Number.isInteger(period) ||
    period < 1 ||
    candles.length <= period
  ) {
    return {
      status: "INSUFFICIENT_DATA",
      period,
      values: [],
      averageVolume: null,
      latestVolume: null,
      volumeRatio: null,
      comparison: "UNAVAILABLE",
      totalVolume: null,
      zeroVolumeCount: 0,
      missingVolumeCount: 0
    };
  }

  const volumes = candles.map(getVolumeValue);
  const averageSeries = Array(candles.length).fill(null);

  // For each candle, compare its volume with the PREVIOUS `period`
  // candles. The current candle is deliberately excluded.
  for (let i = period; i < candles.length; i++) {
    const window = volumes.slice(i - period, i);

    if (window.some(value => value === null)) continue;

    averageSeries[i] =
      window.reduce((sum, value) => sum + value, 0) / period;
  }

  const latestVolume = volumes[volumes.length - 1];
  const averageVolume = averageSeries[averageSeries.length - 1];
  const knownVolumes = volumes.filter(value => value !== null);
  const missingVolumeCount = volumes.length - knownVolumes.length;
  const totalVolume = knownVolumes.length
    ? knownVolumes.reduce((sum, value) => sum + value, 0)
    : null;
  const zeroVolumeCount = knownVolumes.filter(value => value === 0).length;

  const hasComparableValues =
    latestVolume !== null && Number.isFinite(averageVolume);

  const ratio = hasComparableValues && averageVolume > 0
    ? latestVolume / averageVolume
    : null;

  let comparison = "UNAVAILABLE";

  if (ratio !== null) {
    if (ratio > 1.5) {
      comparison = "ABOVE RECENT AVERAGE";
    } else if (ratio < 0.5) {
      comparison = "BELOW RECENT AVERAGE";
    } else {
      comparison = "NEAR RECENT AVERAGE";
    }
  }

  return {
    status: missingVolumeCount > 0 || !hasComparableValues
      ? "PARTIAL"
      : "OK",
    period,
    values: averageSeries,
    latestVolume,
    averageVolume: Number.isFinite(averageVolume)
      ? round(averageVolume, 2)
      : null,
    volumeRatio: ratio === null ? null : round(ratio, 4),
    comparison,
    totalVolume,
    zeroVolumeCount,
    missingVolumeCount,
    disclaimer:
      "Volume comparisons use the previous complete period. Missing volume is unavailable, not zero."
  };
}

// ==================================================
// 25. V17 ADVANCED DATASET VALIDATION
// ==================================================

export function validateHistoricalDataset(candles = []) {
  if (!Array.isArray(candles)) {
    return {
      status: "INVALID",
      total: 0,
      valid: 0,
      invalid: 0,
      warnings: ["Input must be an array."],
      errors: ["Input must be an array."],
      qualityPercent: 0
    };
  }

  const warnings = [];
  const errors = [];

  const invalidIndexes = [];
  const missingDateIndexes = [];
  const duplicateDateIndexes = [];
  const invalidDateIndexes = [];
  const outOfOrderIndexes = [];

  const seenDates = new Set();
  let previousTimestamp = null;

  candles.forEach((candle, index) => {
    if (!isValidCandle(candle)) {
      invalidIndexes.push(index);
      errors.push(`Invalid OHLCV values at index ${index}.`);
    }

    if (!candle || typeof candle !== "object") return;

    if (
      candle.date === null ||
      candle.date === undefined ||
      candle.date === ""
    ) {
      missingDateIndexes.push(index);
      return;
    }

    const timestamp = parseDateTimestamp(candle.date);

    if (timestamp === null) {
      invalidDateIndexes.push(index);
      warnings.push(`Invalid calendar date or timestamp at index ${index}.`);
      return;
    }

    if (seenDates.has(timestamp)) {
      duplicateDateIndexes.push(index);
    }

    seenDates.add(timestamp);

    if (
      previousTimestamp !== null &&
      timestamp < previousTimestamp
    ) {
      outOfOrderIndexes.push(index);
    }

    previousTimestamp = timestamp;
  });

  if (missingDateIndexes.length) {
    warnings.push("Some candles do not contain dates.");
  }

  if (duplicateDateIndexes.length) {
    warnings.push("Duplicate timestamps detected.");
  }

  if (outOfOrderIndexes.length) {
    warnings.push("Dates are not in chronological order.");
  }

  if (invalidDateIndexes.length) {
    warnings.push("Some dates are invalid or could not be parsed.");
  }

  if (candles.length < 30) {
    warnings.push("Fewer than 30 candles supplied.");
  }

  // If every candle has no date, treat the date field as unavailable
  // rather than marking the entire dataset invalid.
  const allDatesMissing =
    candles.length > 0 &&
    missingDateIndexes.length === candles.length;

  const issueIndexes = new Set([
    ...invalidIndexes,
    ...invalidDateIndexes,
    ...duplicateDateIndexes,
    ...outOfOrderIndexes,
    ...(
      allDatesMissing
        ? []
        : missingDateIndexes
    )
  ]);

  const valid = candles.length - issueIndexes.size;
  const invalid = issueIndexes.size;

  const hasIssues = invalid > 0;

  return {
    status: hasIssues ? "WARNING" : "OK",
    total: candles.length,
    valid,
    invalid,
    invalidIndexes: invalidIndexes.slice(0, 50),
    missingDateIndexes: missingDateIndexes.slice(0, 50),
    duplicateDateIndexes: duplicateDateIndexes.slice(0, 50),
    invalidDateIndexes: invalidDateIndexes.slice(0, 50),
    outOfOrderIndexes: outOfOrderIndexes.slice(0, 50),
    warnings,
    errors,
    qualityPercent: candles.length
      ? round(valid / candles.length * 100, 2)
      : 0,
    disclaimer:
      "Validation identifies structural issues. It does not verify the authenticity of market data."
  };
}

// ==================================================
// 26. V17 HISTORICAL STATISTICS DASHBOARD
// ==================================================

export function buildHistoricalStatistics(candles = []) {
  if (!validCandleArray(candles) || candles.length < 2) {
    return {
      status: "INSUFFICIENT_DATA",
      message: "At least two valid candles are required."
    };
  }

  const closes = candles.map(c => Number(c.close));
  const volumes = candles.map(getVolumeValue);

  let highest = -Infinity;
  let lowest = Infinity;
  let totalRange = 0;

  for (const candle of candles) {
    const high = Number(candle.high);
    const low = Number(candle.low);

    if (high > highest) highest = high;
    if (low < lowest) lowest = low;

    totalRange += high - low;
  }

  const firstClose = closes[0];
  const lastClose = closes[closes.length - 1];

  const averageClose =
    closes.reduce((sum, value) => sum + value, 0) / closes.length;

  const returns = closes.slice(1).map((close, index) => {
    const previous = closes[index];

    return previous > 0
      ? ((close - previous) / previous) * 100
      : 0;
  });

  const averageReturn =
    returns.reduce((sum, value) => sum + value, 0) / returns.length;

  const returnVariance =
    returns.reduce(
      (sum, value) => sum + Math.pow(value - averageReturn, 2),
      0
    ) / returns.length;

  const knownVolumes = volumes.filter(value => value !== null);

  const averageVolume = knownVolumes.length
    ? knownVolumes.reduce((sum, value) => sum + value, 0) /
      knownVolumes.length
    : null;

  const positiveReturns = returns.filter(value => value > 0).length;
  const negativeReturns = returns.filter(value => value < 0).length;
  const flatReturns = returns.length - positiveReturns - negativeReturns;

  const rangePercent = lowest > 0
    ? ((highest - lowest) / lowest) * 100
    : null;

  const changePercent = firstClose > 0
    ? ((lastClose - firstClose) / firstClose) * 100
    : null;

  return {
    status: "OK",
    candleCount: candles.length,
    totalCandles: candles.length,

    firstClose,
    lastClose,
    highest,
    lowest,
    averageClose: round(averageClose, 4),

    absoluteRange: highest - lowest,
    rangePercent:
      rangePercent === null ? null : round(rangePercent, 4),

    historicalChangePercent:
      changePercent === null ? null : round(changePercent, 4),

    averageReturn: round(averageReturn, 6),
    returnVolatility: round(Math.sqrt(returnVariance), 6),

    averageVolume:
      averageVolume === null ? null : round(averageVolume, 2),

    totalVolume: knownVolumes.length
      ? knownVolumes.reduce((sum, value) => sum + value, 0)
      : null,

    missingVolumeCount: volumes.filter(value => value === null).length,

    positiveReturnCount: positiveReturns,
    negativeReturnCount: negativeReturns,
    flatReturnCount: flatReturns,

    positiveReturnPercent:
      round((positiveReturns / returns.length) * 100, 2),

    negativeReturnPercent:
      round((negativeReturns / returns.length) * 100, 2),

    averageCandleRange: round(totalRange / candles.length, 4),

    dataQuality: analyzeDataQuality(candles),

    disclaimer:
      "Descriptive statistics of the supplied historical sample only. Not a forecast."
  };
}

// ==================================================
// 27. ENGINE INFORMATION
// ==================================================

export function getEngineInfo() {
  return {
    name: "TRADEINTEL AI",
    version: "V17",
    mode: "EDUCATIONAL HISTORICAL STUDY",
    liveData: false,
    brokerConnection: false,
    orderExecution: false,

    modules: [
      "EMA - SMA Seeded",
      "SMA",
      "RSI - Wilder",
      "MACD - Warm-up Protected",
      "Session-Aware VWAP",
      "ATR - Wilder Smoothing",
      "Bollinger Bands",
      "Market Regime",
      "Historical Price Zones",
      "Support and Resistance",
      "Swing Points",
      "Indicator Observations",
      "Data Quality",
      "Multi-Timeframe Comparison",
      "Historical Pattern Comparison",
      "Historical Performance Metrics",
      "Historical Range Study",
      "Rolling Volatility Analysis",
      "Historical Drawdown Analysis",
      "Trend Efficiency Measurement",
      "Historical Volume Analysis",
      "Advanced Dataset Validation",
      "Historical Statistics Dashboard"
    ],

    disclaimer:
      "No live market data, trading signals, investment advice, broker connection, or order execution."
  };
}
