
// TRADEINTEL AI V5
// Educational Market Data & Indicator Engine
// No live orders or trading execution.

export function calculateEMA(values = [], period = 20) {
  if (!values.length || period < 1) return [];

  const multiplier = 2 / (period + 1);
  let previous = values[0];

  return values.map((value, index) => {
    if (index === 0) return previous;
    previous = (value - previous) * multiplier + previous;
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
      message: "Analysis ke liye kam se kam 30 candles chahiye.",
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
      volatility: atr[last] > 0 ? "MEASURED" : "UNKNOWN"
    },
    disclaimer: "Educational analysis only. Not a trading signal."
  };
}
