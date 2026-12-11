
// TRADEINTEL AI V15
// Advanced Historical Market Intelligence Engine
// Educational / Historical / Synthetic Data Only
// No live market data, broker connection, or order execution.

// ==================================================
// 1. DATA VALIDATION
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
  const v = volume == null || volume === "" ? 0 : Number(volume);

  return (
    o > 0 &&
    h > 0 &&
    l > 0 &&
    c > 0 &&
    Number.isFinite(v) &&
    v >= 0 &&
    h >= Math.max(o, l, c) &&
    l <= Math.min(o, h, c)
  );
}

function cleanValues(values = []) {
  if (!Array.isArray(values)) return [];
  return values.map(Number);
}

// ==================================================
// 2. EMA
// ==================================================

export function calculateEMA(values = [], period = 20) {
  const data = cleanValues(values);

  if (
    !data.length ||
    !Number.isInteger(period) ||
    period < 1 ||
    !data.every(Number.isFinite)
  ) return [];

  const multiplier = 2 / (period + 1);
  let previous = data[0];

  return data.map((value, index) => {
    if (index === 0) return previous;

    previous = (value - previous) * multiplier + previous;
    return previous;
  });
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

  return data.map((_, index) => {
    if (index < period - 1) return null;

    const slice = data.slice(index - period + 1, index + 1);
    return slice.reduce((sum, value) => sum + value, 0) / period;
  });
}

// ==================================================
// 4. RSI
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
// 5. MACD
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

  const macd = data.map((_, i) => fast[i] - slow[i]);
  const signal = calculateEMA(macd, 9);

  return {
    macd,
    signal,
    histogram: macd.map((value, i) => value - signal[i])
  };
}

// ==================================================
// 6. VWAP
// ==================================================

export function calculateVWAP(candles = []) {
  if (!Array.isArray(candles)) return [];

  let totalVolume = 0;
  let totalValue = 0;

  return candles.map(candle => {
    if (!isValidCandle(candle)) return null;

    const typicalPrice = (
      Number(candle.high) +
      Number(candle.low) +
      Number(candle.close)
    ) / 3;

    const volume = Number(candle.volume) || 0;

    totalValue += typicalPrice * volume;
    totalVolume += volume;

    return totalVolume > 0
      ? totalValue / totalVolume
      : null;
  });
}

// ==================================================
// 7. ATR
// ==================================================

export function calculateATR(candles = [], period = 14) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(period) ||
    period < 1 ||
    candles.length < 2 ||
    !candles.every(isValidCandle)
  ) return [];

  const ranges = candles.map((candle, i) => {
    const high = Number(candle.high);
    const low = Number(candle.low);

    if (i === 0) return high - low;

    const previousClose = Number(candles[i - 1].close);

    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose)
    );
  });

  return calculateEMA(ranges, period);
}

// ==================================================
// 8. BOLLINGER BANDS
// ==================================================

export function calculateBollingerBands(values = [], period = 20, multiplier = 2) {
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
  const upper = [];
  const lower = [];

  data.forEach((_, index) => {
    if (middle[index] === null) {
      upper.push(null);
      lower.push(null);
      return;
    }

    const slice = data.slice(index - period + 1, index + 1);
    const mean = middle[index];

    const variance = slice.reduce(
      (sum, value) => sum + Math.pow(value - mean, 2),
      0
    ) / period;

    const deviation = Math.sqrt(variance);

    upper.push(mean + multiplier * deviation);
    lower.push(mean - multiplier * deviation);
  });

  return { upper, middle, lower };
}

// ==================================================
// 9. MARKET ANALYSIS
// ==================================================

export function analyzeMarket(candles = [], source = "DEMO") {
  if (!Array.isArray(candles) || candles.length < 30) {
    return {
      status: "INSUFFICIENT_DATA",
      message: "At least 30 candles required.",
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
      message: "Indicator calculation returned invalid values.",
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

    disclaimer: "Educational analysis only. Not a trading signal."
  };
}

// ==================================================
// 10. MARKET REGIME
// ==================================================

export function detectMarketRegime(analysis) {
  if (analysis?.status !== "OK") {
    return {
      status: "UNAVAILABLE",
      regime: "INSUFFICIENT DATA"
    };
  }

  const { trend, strength, volatility } = analysis.market;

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

  const high = Math.max(...recent.map(c => Number(c.high)));
  const low = Math.min(...recent.map(c => Number(c.low)));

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
      points: []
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
// 14. SIGNAL CONFLICT
// ==================================================

export function detectSignalConflict(analysis) {
  if (analysis?.status !== "OK") {
    return {
      status: "UNAVAILABLE",
      message: "Insufficient data."
    };
  }

  const { price, indicators, market } = analysis;

  if (
    !Number.isFinite(price) ||
    !Number.isFinite(indicators?.ema20) ||
    !Number.isFinite(indicators?.ema50) ||
    !Number.isFinite(indicators?.macdHistogram)
  ) {
    return {
      status: "UNAVAILABLE",
      message: "Indicator values are invalid."
    };
  }

  const observations = [];

  observations.push(
    indicators.vwap === null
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

  const bullishCount = [
    indicators.vwap !== null && price > indicators.vwap,
    indicators.ema20 > indicators.ema50,
    indicators.macdHistogram > 0
  ].filter(Boolean).length;

  const bearishCount = [
    indicators.vwap !== null && price < indicators.vwap,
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
    marketTrend: market.trend,
    explanation: "Indicator agreement is descriptive, not predictive."
  };
}

// ==================================================
// 15. DATA CAUTION
// ==================================================

export function detectDataCaution(analysis) {
  if (analysis?.status !== "OK") {
    return {
      status: "CAUTION",
      reasons: ["Insufficient or invalid market data"]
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

  if (
    indicators.vwap === null ||
    !Number.isFinite(indicators.vwap)
  ) {
    reasons.push("VWAP unavailable");
  }

  if (reasons.length === 0) {
    reasons.push("No basic data-quality warning detected");
  }

  return {
    status: "OK",
    cautionCount: reasons.length,
    reasons,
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
      warnings: ["Input must be an array."]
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
      ? Number((valid / candles.length * 100).toFixed(2))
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

  if (valid.length === 0) {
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

  for (let i = candles.length - lookback; i < candles.length - 1; i++) {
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

    const bodyRatio = body / currentRange;

    comparisons.push({
      index: i,
      bodyRatio: Number(bodyRatio.toFixed(3)),
      range: currentRange,
      nextCandleRange: nextRange,
      nextCloseChange: Number(
        (Number(next.close) - Number(current.close)).toFixed(4)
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
// 19. PERFORMANCE METRICS
// ==================================================

export function calculatePerformanceMetrics(returns = []) {
  if (
    !Array.isArray(returns) ||
    !returns.length ||
    !returns.every(Number.isFinite)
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
    peak = Math.max(peak, equity);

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
    averageReturn: Number(average.toFixed(4)),
    cumulativeReturn: Number((equity - 100).toFixed(4)),
    positivePercentage: Number((positive / total * 100).toFixed(2)),
    negativePercentage: Number((negative / total * 100).toFixed(2)),
    grossPositive: Number(grossPositive.toFixed(4)),
    grossNegative: Number(grossNegative.toFixed(4)),
    profitFactor: grossNegative > 0
      ? Number((grossPositive / grossNegative).toFixed(4))
      : grossPositive > 0 ? null : 0,
    maxDrawdown: Number(maxDrawdown.toFixed(4)),
    disclaimer:
      "Historical return statistics are not a forecast or a promise of future results."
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

  const highs = candles.map(c => Number(c.high));
  const lows = candles.map(c => Number(c.low));
  const closes = candles.map(c => Number(c.close));

  const highest = Math.max(...highs);
  const lowest = Math.min(...lows);
  const firstClose = closes[0];
  const lastClose = closes[closes.length - 1];

  const change = firstClose !== 0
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
    historicalChangePercent: Number(change.toFixed(4)),
    disclaimer: "This summarizes the supplied historical sample only."
  };
}

// ==================================================
// 21. ENGINE INFORMATION
// ==================================================

export function getEngineInfo() {
  return {
    name: "TRADEINTEL AI",
    version: "V15",
    mode: "EDUCATIONAL HISTORICAL STUDY",
    liveData: false,
    brokerConnection: false,
    orderExecution: false,
    modules: [
      "EMA",
      "SMA",
      "RSI",
      "MACD",
      "VWAP",
      "ATR",
      "Bollinger Bands",
      "Market Regime",
      "Historical Price Zones",
      "Support and Resistance",
      "Swing Points",
      "Signal Conflict",
      "Data Quality",
      "Multi-Timeframe Comparison",
      "Historical Pattern Comparison",
      "Performance Metrics",
      "Historical Range Study"
    ],
    disclaimer:
      "No live market data, trading signals, investment advice, or order execution."
  };
}
