// TRADEINTEL AI V10
// Historical Chart Pattern Recognition
// Educational / Simulated Data Only

function validCandle(c) {
  return c &&
    Number.isFinite(Number(c.open)) &&
    Number.isFinite(Number(c.high)) &&
    Number.isFinite(Number(c.low)) &&
    Number.isFinite(Number(c.close)) &&
    Number(c.high) >= Math.max(Number(c.open), Number(c.close)) &&
    Number(c.low) <= Math.min(Number(c.open), Number(c.close));
}

export function detectCandlePatterns(candles = []) {
  if (!Array.isArray(candles) || candles.length < 3) {
    return {
      status: "INSUFFICIENT_DATA",
      patterns: []
    };
  }

  if (!candles.every(validCandle)) {
    return {
      status: "INVALID_DATA",
      patterns: []
    };
  }

  const patterns = [];
  const current = candles[candles.length - 1];
  const previous = candles[candles.length - 2];

  const open = Number(current.open);
  const high = Number(current.high);
  const low = Number(current.low);
  const close = Number(current.close);

  const body = Math.abs(close - open);
  const range = high - low;
  const upperWick = high - Math.max(open, close);
  const lowerWick = Math.min(open, close) - low;

  if (range <= 0) {
    return { status: "OK", patterns: [] };
  }

  // Doji
  if (body / range <= 0.10) {
    patterns.push({
      name: "Doji",
      category: "Indecision",
      explanation:
        "Open and close are very close. Historical candle shows indecision."
    });
  }

  // Hammer-like candle
  if (
    lowerWick >= body * 2 &&
    upperWick <= body &&
    body / range <= 0.40
  ) {
    patterns.push({
      name: "Hammer-like",
      category: "Potential bullish reversal shape",
      explanation:
        "Long lower wick with a relatively small body. Context is required."
    });
  }

  // Shooting-star-like candle
  if (
    upperWick >= body * 2 &&
    lowerWick <= body &&
    body / range <= 0.40
  ) {
    patterns.push({
      name: "Shooting-star-like",
      category: "Potential bearish reversal shape",
      explanation:
        "Long upper wick with a relatively small body. Context is required."
    });
  }

  // Bullish engulfing
  const prevOpen = Number(previous.open);
  const prevClose = Number(previous.close);

  if (
    prevClose < prevOpen &&
    close > open &&
    open <= prevClose &&
    close >= prevOpen
  ) {
    patterns.push({
      name: "Bullish Engulfing",
      category: "Bullish candle structure",
      explanation:
        "Current bullish body covers the previous bearish body."
    });
  }

  // Bearish engulfing
  if (
    prevClose > prevOpen &&
    close < open &&
    open >= prevClose &&
    close <= prevOpen
  ) {
    patterns.push({
      name: "Bearish Engulfing",
      category: "Bearish candle structure",
      explanation:
        "Current bearish body covers the previous bullish body."
    });
  }

  return {
    status: "OK",
    patterns,
    patternCount: patterns.length,
    disclaimer:
      "Historical candle shapes are descriptive, not predictive."
  };
}
