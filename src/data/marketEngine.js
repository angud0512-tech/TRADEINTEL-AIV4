
// TRADEINTEL AI V6
// Educational Market Intelligence Engine
// Synthetic / historical study only.
// No live orders or trading execution.

export function calculateEMA(values = [], period = 20) {
  if (!values.length || period < 1) return [];

  const multiplier = 2 / (period + 1);
  let previous = Number(values[0]);

  return values.map((value, index) => {
    if (index === 0) return previous;
    previous = (Number(value) - previous) * multiplier + previous;
    return previous;
  });
}

export function calculateRSI(values = [], period = 14) {
  if (values.length <= period) return [];

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;
  const result = Array(period).fill(null);

  for (let i = period; i < values.length; i++) {
    if (i > period) {
      const change = values[i] - values[i - 1];
      avgGain = (avgGain * (period - 1) + Math.max(change, 0)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.max(-change, 0)) / period;
    }

    result.push(
      avgLoss === 0 ? 100 :
      100 - 100 / (1 + avgGain / avgLoss)
    );
  }

  return result;
}

export function calculateMACD(values = []) {
  const fast = calculateEMA(values, 12);
  const slow = calculateEMA(values, 26);
  const macd = values.map((_, i) => fast[i] - slow[i]);
  const signal = calculateEMA(macd, 9);

  return {
    macd,
    signal,
    histogram: macd.map((v, i) => v - signal[i])
  };
}

export function calculateVWAP(candles = []) {
  let totalVolume = 0;
  let totalValue = 0;

  return candles.map(candle => {
    const typicalPrice =
      (candle.high + candle.low + candle.close) / 3;

    const volume = Number(candle.volume) || 0;
    totalValue += typicalPrice * volume;
    totalVolume += volume;

    return totalVolume ? totalValue / totalVolume : null;
  });
}

export function calculateATR(candles = [], period = 14) {
  if (candles.length < 2) return [];

  const ranges = candles.map((candle, i) => {
    if (i === 0) return candle.high - candle.low;

    const previousClose = candles[i - 1].close;

    return Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - previousClose),
      Math.abs(candle.low - previousClose)
    );
  });

  return calculateEMA(ranges, period);
}

export function analyzeMarket(candles = [], source = "DEMO") {
  if (!Array.isArray(candles) || candles.length < 30) {
    return {
      status: "INSUFFICIENT_DATA",
      message: "At least 30 candles required.",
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

  const aboveEMA20 = price > ema20[last];
  const aboveEMA50 = price > ema50[last];
  const emaBullish = ema20[last] > ema50[last];

  let trend = "NEUTRAL";

  if (aboveEMA20 && aboveEMA50 && emaBullish) {
    trend = "BULLISH";
  } else if (!aboveEMA20 && !aboveEMA50 && !emaBullish) {
    trend = "BEARISH";
  }

  const latestRSI = rsi[rsi.length - 1];
  const latestMACD = macd.histogram[last];

  let strength = "MODERATE";

  if (Math.abs(latestRSI - 50) < 5) {
    strength = "WEAK";
  } else if (Math.abs(latestRSI - 50) > 15) {
    strength = "STRONG";
  }

  const volatility = atr[last] > 0 ? "MEASURED" : "UNKNOWN";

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
      vwap: vwap[last],
      atr: atr[last]
    },
    market: {
      trend,
      strength,
      volatility
    },
    disclaimer: "Educational analysis only. Not a trading signal."
  };
}

// 1. Market Regime Detector
export function detectMarketRegime(analysis) {
  if (analysis?.status !== "OK") {
    return { status: "UNAVAILABLE", regime: "INSUFFICIENT DATA" };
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

// 2. Price-based Liquidity Map
// These are historical swing zones, NOT actual order-book liquidity.
export function calculateLiquidityZones(candles = [], lookback = 20) {
  if (candles.length < lookback) {
    return { status: "INSUFFICIENT_DATA", zones: [] };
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
    explanation: "Price-derived historical extremes, not confirmed resting orders."
  };
}

// 3. Signal Conflict Detector
export function detectSignalConflict(analysis) {
  if (analysis?.status !== "OK") {
    return { status: "UNAVAILABLE", message: "Insufficient data." };
  }

  const { price, indicators, market } = analysis;
  const observations = [];

  observations.push(
    price > indicators.vwap ? "Price above VWAP" : "Price below VWAP"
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
    price > indicators.vwap,
    indicators.ema20 > indicators.ema50,
    indicators.macdHistogram > 0
  ].filter(Boolean).length;

  const bearishCount = 3 - bullishCount;

  let result = "MIXED OBSERVATIONS";

  if (bullishCount === 3) result = "OBSERVATIONS ALIGNED POSITIVELY";
  if (bearishCount === 3) result = "OBSERVATIONS ALIGNED NEGATIVELY";

  return {
    status: "OK",
    result,
    observations,
    marketTrend: market.trend,
    explanation: "Indicator agreement is descriptive, not predictive."
  };
}

// 4. No-Trade / Data Quality Detector
// Educational caution flags only; not an order instruction.
export function detectDataCaution(analysis) {
  if (analysis?.status !== "OK") {
    return {
      status: "CAUTION",
      reasons: ["Insufficient market data"]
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

  if (reasons.length === 0) {
    reasons.push("No basic data-quality warning detected");
  }

  return {
    status: "OK",
    cautionCount: reasons.length,
    reasons,
    disclaimer: "This is an educational data-quality check, not a trading decision."
  };
}

// 5. Multi-Timeframe Confluence
// Pass separate analyses for each timeframe when available.
export function compareTimeframes(analyses = []) {
  const valid = analyses.filter(item => item?.status === "OK");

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
