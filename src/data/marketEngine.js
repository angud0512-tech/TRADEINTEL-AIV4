
// TRADEINTEL AI V8
// Educational Market Intelligence Engine
// Historical / Synthetic Study Only.
// No live market data, broker connection, or order execution.

// ---------- DATA VALIDATION ----------

function isValidNumber(value) {
  return Number.isFinite(Number(value));
}

function cleanValues(values = []) {
  if (!Array.isArray(values)) return [];
  return values.map(Number);
}

function isValidCandle(candle) {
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
  const v = volume == null ? 0 : Number(volume);

  return (
    o > 0 &&
    h > 0 &&
    l > 0 &&
    c > 0 &&
    v >= 0 &&
    h >= Math.max(o, l, c) &&
    l <= Math.min(o, h, c)
  );
}

// ---------- EMA ----------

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

// ---------- RSI ----------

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

// ---------- MACD ----------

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

// ---------- VWAP ----------

export function calculateVWAP(candles = []) {
  if (!Array.isArray(candles)) return [];

  let totalVolume = 0;
  let totalValue = 0;

  return candles.map(candle => {
    if (!isValidCandle(candle)) return null;

    const typicalPrice =
      (Number(candle.high) +
       Number(candle.low) +
       Number(candle.close)) / 3;

    const volume = Number(candle.volume) || 0;

    totalValue += typicalPrice * volume;
    totalVolume += volume;

    return totalVolume > 0
      ? totalValue / totalVolume
      : null;
  });
}

// ---------- ATR ----------

export function calculateATR(candles = [], period = 14) {
  if (
    !Array.isArray(candles) ||
    !Number.isInteger(period) ||
    period < 1 ||
    candles.length < 2 ||
    !candles.every(isValidCandle)
  ) return [];

  const ranges = candles.map((candle, i) => {
    if (i === 0) {
      return Number(candle.high) - Number(candle.low);
    }

    const previousClose = Number(candles[i - 1].close);
    const high = Number(candle.high);
    const low = Number(candle.low);

    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose)
    );
  });

  return calculateEMA(ranges, period);
}

// ---------- MARKET ANALYSIS ----------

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
      message: "One or more candles contain invalid OHLCV values.",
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

  const last = closes.length - 1;
  const price = closes[last];

  const latestRSI = rsi[rsi.length - 1];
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

  const volatility = latestATR > 0
    ? "MEASURED"
    : "UNKNOWN";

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
      atr: latestATR
    },
    market: {
      trend,
      strength,
      volatility
    },
    disclaimer:
      "Educational analysis only. Not a trading signal."
  };
}

// ---------- 1. MARKET REGIME ----------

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

// ---------- 2. HISTORICAL PRICE ZONES ----------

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

// ---------- 3. SIGNAL CONFLICT ----------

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
    !Number.isFinite(indicators?.vwap) ||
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
    explanation:
      "Indicator agreement is descriptive, not predictive."
  };
}

// ---------- 4. DATA CAUTION ----------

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

  if (indicators.vwap === null ||
      !Number.isFinite(indicators.vwap)) {
    reasons.push("VWAP unavailable");
  }

  if (reasons.length === 0) {
    reasons.push("No basic data-quality warning detected");
  }

  return {
    status: "OK",
    cautionCount: reasons.length,
    reasons,
    disclaimer:
      "Educational data-quality check, not a trading decision."
  };
}

// ---------- 5. MULTI-TIMEFRAME COMPARISON ----------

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
    explanation:
      "Comparative educational summary. Not a forecast."
  };
}
