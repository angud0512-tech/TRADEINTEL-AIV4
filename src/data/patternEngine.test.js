
// TRADEINTEL AI V16
// Historical Candlestick Pattern Recognition
// Educational / Historical Data Only

function validCandle(c) {
  if (!c || typeof c !== "object") return false;

  const open = Number(c.open);
  const high = Number(c.high);
  const low = Number(c.low);
  const close = Number(c.close);

  return (
    [open, high, low, close].every(Number.isFinite) &&
    open > 0 &&
    high > 0 &&
    low > 0 &&
    close > 0 &&
    high >= Math.max(open, close) &&
    low <= Math.min(open, close) &&
    high >= low
  );
}

function candleMetrics(c) {
  const open = Number(c.open);
  const high = Number(c.high);
  const low = Number(c.low);
  const close = Number(c.close);

  const range = high - low;
  const body = Math.abs(close - open);

  return {
    open,
    high,
    low,
    close,
    range,
    body,
    upperWick: high - Math.max(open, close),
    lowerWick: Math.min(open, close) - low,
    bullish: close > open,
    bearish: close < open,
    bodyRatio: range > 0 ? body / range : 0
  };
}

function addPattern(patterns, name, category, explanation) {
  patterns.push({
    name,
    category,
    explanation
  });
}

export function detectCandlePatterns(candles = []) {
  if (!Array.isArray(candles) || candles.length < 3) {
    return {
      status: "INSUFFICIENT_DATA",
      patterns: [],
      patternCount: 0,
      message: "Minimum 3 historical candles required."
    };
  }

  if (!candles.every(validCandle)) {
    return {
      status: "INVALID_DATA",
      patterns: [],
      patternCount: 0,
      message: "Invalid OHLC candle data detected."
    };
  }

  const patterns = [];

  const current = candleMetrics(candles[candles.length - 1]);
  const previous = candleMetrics(candles[candles.length - 2]);
  const third = candleMetrics(candles[candles.length - 3]);

  if (current.range <= 0) {
    return {
      status: "OK",
      patterns: [],
      patternCount: 0,
      message: "No measurable candle range."
    };
  }

  // 1. Doji
  if (current.bodyRatio <= 0.10) {
    addPattern(
      patterns,
      "Doji",
      "Indecision",
      "Open and close are very close relative to the candle range."
    );
  }

  // 2. Hammer-like
  if (
    current.lowerWick >= current.body * 2 &&
    current.upperWick <= current.body &&
    current.bodyRatio <= 0.40 &&
    current.body > 0
  ) {
    addPattern(
      patterns,
      "Hammer-like",
      "Potential bullish reversal shape",
      "Long lower wick and small body. Prior trend context is required."
    );
  }

  // 3. Shooting Star-like
  if (
    current.upperWick >= current.body * 2 &&
    current.lowerWick <= current.body &&
    current.bodyRatio <= 0.40 &&
    current.body > 0
  ) {
    addPattern(
      patterns,
      "Shooting Star-like",
      "Potential bearish reversal shape",
      "Long upper wick and small body. Prior trend context is required."
    );
  }

  // 4. Bullish Engulfing
  if (
    previous.bearish &&
    current.bullish &&
    current.open <= previous.close &&
    current.close >= previous.open
  ) {
    addPattern(
      patterns,
      "Bullish Engulfing",
      "Bullish candle structure",
      "Current bullish body covers the previous bearish body."
    );
  }

  // 5. Bearish Engulfing
  if (
    previous.bullish &&
    current.bearish &&
    current.open >= previous.close &&
    current.close <= previous.open
  ) {
    addPattern(
      patterns,
      "Bearish Engulfing",
      "Bearish candle structure",
      "Current bearish body covers the previous bullish body."
    );
  }

  // 6. Morning Star
  if (
    third.bearish &&
    third.bodyRatio >= 0.50 &&
    previous.bodyRatio <= 0.30 &&
    current.bullish &&
    current.close > (third.open + third.close) / 2
  ) {
    addPattern(
      patterns,
      "Morning Star",
      "Potential bullish three-candle structure",
      "Bearish candle, small middle body, and bullish recovery candle."
    );
  }

  // 7. Evening Star
  if (
    third.bullish &&
    third.bodyRatio >= 0.50 &&
    previous.bodyRatio <= 0.30 &&
    current.bearish &&
    current.close < (third.open + third.close) / 2
  ) {
    addPattern(
      patterns,
      "Evening Star",
      "Potential bearish three-candle structure",
      "Bullish candle, small middle body, and bearish recovery candle."
    );
  }

  // 8. Piercing Line
  if (
    previous.bearish &&
    current.bullish &&
    current.open < previous.close &&
    current.close > (previous.open + previous.close) / 2 &&
    current.close < previous.open
  ) {
    addPattern(
      patterns,
      "Piercing Line",
      "Potential bullish two-candle structure",
      "Bullish candle closes above the midpoint of the previous bearish body."
    );
  }

  // 9. Dark Cloud Cover
  if (
    previous.bullish &&
    current.bearish &&
    current.open > previous.close &&
    current.close < (previous.open + previous.close) / 2 &&
    current.close > previous.open
  ) {
    addPattern(
      patterns,
      "Dark Cloud Cover",
      "Potential bearish two-candle structure",
      "Bearish candle closes below the midpoint of the previous bullish body."
    );
  }

  // 10. Bullish Harami
  if (
    previous.bearish &&
    current.bullish &&
    current.body < previous.body &&
    current.open >= previous.close &&
    current.close <= previous.open
  ) {
    addPattern(
      patterns,
      "Bullish Harami",
      "Bullish candle structure",
      "Small bullish body is contained inside the previous bearish body."
    );
  }

  // 11. Bearish Harami
  if (
    previous.bullish &&
    current.bearish &&
    current.body < previous.body &&
    current.open >= previous.open &&
    current.close <= previous.close
  ) {
    addPattern(
      patterns,
      "Bearish Harami",
      "Bearish candle structure",
      "Small bearish body is contained inside the previous bullish body."
    );
  }

  return {
    status: "OK",
    patterns,
    patternCount: patterns.length,
    message: patterns.length
      ? "Historical candle structures detected."
      : "No recognized candle structure detected.",
    disclaimer:
      "Patterns describe historical candle shapes only. They are not predictions or trading signals."
  };
}
