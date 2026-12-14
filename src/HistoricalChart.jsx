
import React, { useMemo, useState } from "react";

// ==================================================
// HISTORICAL CHART V18 BETA
// Educational / Historical / Synthetic Data Only
// ==================================================

function calculateEMA(values, period) {
  const result = Array(values.length).fill(null);

  if (values.length < period) return result;

  const multiplier = 2 / (period + 1);

  let previous =
    values.slice(0, period).reduce((sum, value) => sum + value, 0) /
    period;

  result[period - 1] = previous;

  for (let i = period; i < values.length; i++) {
    previous =
      (values[i] - previous) * multiplier + previous;

    result[i] = previous;
  }

  return result;
}

// Session-aware VWAP.
// Resets when the calendar date changes.
// If dates are unavailable, calculates cumulative VWAP.
function calculateVWAP(candles) {
  let cumulativePV = 0;
  let cumulativeVolume = 0;
  let previousDate = null;

  return candles.map(candle => {
    const currentDate = candle.date
      ? String(candle.date).slice(0, 10)
      : null;

    if (
      currentDate &&
      previousDate &&
      currentDate !== previousDate
    ) {
      cumulativePV = 0;
      cumulativeVolume = 0;
    }

    if (currentDate) {
      previousDate = currentDate;
    }

    const typicalPrice =
      (candle.high + candle.low + candle.close) / 3;

    const volume = Math.max(0, candle.volume || 0);

    cumulativePV += typicalPrice * volume;
    cumulativeVolume += volume;

    return cumulativeVolume > 0
      ? cumulativePV / cumulativeVolume
      : candle.close;
  });
}

function calculateRSI(values, period = 14) {
  const result = Array(values.length).fill(null);

  if (values.length <= period) return result;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];

    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }

  let averageGain = gains / period;
  let averageLoss = losses / period;

  function getRSI(gain, loss) {
    if (gain === 0 && loss === 0) return 50;
    if (loss === 0) return 100;

    const rs = gain / loss;
    return 100 - 100 / (1 + rs);
  }

  result[period] = getRSI(averageGain, averageLoss);

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];

    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    averageGain =
      (averageGain * (period - 1) + gain) / period;

    averageLoss =
      (averageLoss * (period - 1) + loss) / period;

    result[i] = getRSI(averageGain, averageLoss);
  }

  return result;
}

function calculateMACD(values) {
  const ema12 = calculateEMA(values, 12);
  const ema26 = calculateEMA(values, 26);

  const macd = values.map((_, index) => {
    if (ema12[index] === null || ema26[index] === null) {
      return null;
    }

    return ema12[index] - ema26[index];
  });

  const validStart = macd.findIndex(value => value !== null);
  const signal = Array(values.length).fill(null);

  if (validStart === -1) {
    return { macd, signal };
  }

  const validMACD = macd.slice(validStart);
  const calculatedSignal = calculateEMA(validMACD, 9);

  calculatedSignal.forEach((value, index) => {
    signal[validStart + index] = value;
  });

  return { macd, signal };
}

function makePath(values, xPosition, yPosition) {
  return values
    .map((value, index) => {
      if (!Number.isFinite(value)) return null;

      return `${xPosition(index)},${yPosition(value)}`;
    })
    .filter(Boolean)
    .join(" ");
}

function safeMin(values) {
  let result = Infinity;

  for (const value of values) {
    if (Number.isFinite(value) && value < result) {
      result = value;
    }
  }

  return result;
}

function safeMax(values) {
  let result = -Infinity;

  for (const value of values) {
    if (Number.isFinite(value) && value > result) {
      result = value;
    }
  }

  return result;
}

function formatValue(value, digits = 2) {
  return Number.isFinite(value)
    ? value.toFixed(digits)
    : "N/A";
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function HistoricalChart({ candles = [] }) {
  const [zoom, setZoom] = useState(1);

  const data = useMemo(() => {
    if (!Array.isArray(candles)) return [];

    return candles
      .filter(candle => {
        if (!candle) return false;

        const open = Number(candle.open);
        const high = Number(candle.high);
        const low = Number(candle.low);
        const close = Number(candle.close);

        return (
          Number.isFinite(open) &&
          Number.isFinite(high) &&
          Number.isFinite(low) &&
          Number.isFinite(close) &&
          open > 0 &&
          high > 0 &&
          low > 0 &&
          close > 0 &&
          high >= Math.max(open, close) &&
          low <= Math.min(open, close) &&
          high > low
        );
      })
      .map(candle => ({
        ...candle,
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
        volume: Math.max(0, Number(candle.volume) || 0)
      }));
  }, [candles]);

  const indicators = useMemo(() => {
    const closes = data.map(candle => candle.close);

    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);
    const vwap = calculateVWAP(data);
    const rsi = calculateRSI(closes);
    const macd = calculateMACD(closes);

    return {
      ema20,
      ema50,
      vwap,
      rsi,
      macd: macd.macd,
      signal: macd.signal
    };
  }, [data]);

  if (data.length < 2) {
    return (
      <section className="panel historical-chart">
        <h2>V18 Beta Historical Chart</h2>
        <p className="muted">
          At least 2 valid candles are required to display the chart.
        </p>
      </section>
    );
  }

  const visibleCount = Math.max(
    2,
    Math.min(data.length, Math.round(70 / zoom))
  );

  const visibleData = data.slice(-visibleCount);
  const startIndex = data.length - visibleCount;

  const chartHeight = 250;
  const volumeHeight = 45;
  const topPadding = 15;
  const bottomPadding = 10;

  const candleWidth = Math.max(5, 9 * zoom);
  const gap = Math.max(2, 4 * zoom);
  const step = candleWidth + gap;

  const chartWidth = Math.max(
    320,
    visibleCount * step + 30
  );

  const prices = [];

  for (const candle of visibleData) {
    prices.push(candle.high, candle.low);
  }

  const overlayValues = [
    ...indicators.ema20.slice(startIndex),
    ...indicators.ema50.slice(startIndex),
    ...indicators.vwap.slice(startIndex)
  ];

  const minimum = Math.min(
    safeMin(prices),
    safeMin(overlayValues)
  );

  const maximum = Math.max(
    safeMax(prices),
    safeMax(overlayValues)
  );

  const safeMinimum = Number.isFinite(minimum) ? minimum : 0;
  const safeMaximum = Number.isFinite(maximum)
    ? maximum
    : safeMinimum + 1;

  const pricePadding =
    (safeMaximum - safeMinimum) * 0.08 || 1;

  const minPrice = safeMinimum - pricePadding;
  const maxPrice = safeMaximum + pricePadding;

  const yPosition = value =>
    topPadding +
    ((maxPrice - value) / (maxPrice - minPrice)) *
      (chartHeight - topPadding - bottomPadding);

  const xPosition = index =>
    15 + index * step + candleWidth / 2;

  const maxVolume = Math.max(
    1,
    safeMax(visibleData.map(candle => candle.volume))
  );

  const volumeY = value =>
    chartHeight +
    volumeHeight -
    (value / maxVolume) * volumeHeight;

  const ema20Path = makePath(
    indicators.ema20.slice(startIndex),
    xPosition,
    yPosition
  );

  const ema50Path = makePath(
    indicators.ema50.slice(startIndex),
    xPosition,
    yPosition
  );

  const vwapPath = makePath(
    indicators.vwap.slice(startIndex),
    xPosition,
    yPosition
  );

  const lastIndex = data.length - 1;

  const latestRSI = indicators.rsi[lastIndex];
  const latestMACD = indicators.macd[lastIndex];
  const latestSignal = indicators.signal[lastIndex];

  const latestEMA20 = indicators.ema20[lastIndex];
  const latestEMA50 = indicators.ema50[lastIndex];
  const latestVWAP = indicators.vwap[lastIndex];

  const latestClose = data[lastIndex].close;

  const dateLabel = data[lastIndex].date
    ? String(data[lastIndex].date).slice(0, 19).replace("T", " ")
    : "Date unavailable";

  return (
    <section className="panel historical-chart">

      <div className="section-head">
        <div>
          <h2>V18 Beta Advanced Historical Chart</h2>
          <p className="muted">
            Candlesticks, EMA, session VWAP and volume
          </p>
        </div>

        <span className="data-tag">
          HISTORICAL
        </span>
      </div>

      <div className="chart-controls">
        <button
          className="primary-btn"
          onClick={() =>
            setZoom(value => Math.min(3, value + 0.25))
          }
        >
          Zoom In +
        </button>

        <button
          className="primary-btn"
          onClick={() =>
            setZoom(value => Math.max(0.5, value - 0.25))
          }
        >
          Zoom Out -
        </button>

        <button
          className="primary-btn"
          onClick={() => setZoom(1)}
        >
          Reset
        </button>
      </div>

      <div className="chart-legend">
        <span>🟢 Bullish Candle</span>
        <span>🔴 Bearish Candle</span>
        <span>EMA 20</span>
        <span>EMA 50</span>
        <span>VWAP</span>
      </div>

      <div className="chart-scroll">
        <svg
          width={chartWidth}
          height={chartHeight + volumeHeight + 15}
          viewBox={`0 0 ${chartWidth} ${chartHeight + volumeHeight + 15}`}
          role="img"
          aria-label="Historical candlestick chart with EMA, VWAP and volume"
        >

          {[0, 1, 2, 3, 4].map(line => {
            const y =
              topPadding +
              (line / 4) *
                (chartHeight - topPadding - bottomPadding);

            const price =
              maxPrice -
              (line / 4) * (maxPrice - minPrice);

            return (
              <g key={line}>
                <line
                  x1="0"
                  y1={y}
                  x2={chartWidth}
                  y2={y}
                  stroke="#34465d"
                  strokeDasharray="4 4"
                  strokeWidth="0.7"
                />

                <text
                  x={chartWidth - 4}
                  y={y - 4}
                  fill="#9db0c8"
                  fontSize="9"
                  textAnchor="end"
                >
                  {price.toFixed(1)}
                </text>
              </g>
            );
          })}

          {visibleData.map((candle, index) => {
            const x = xPosition(index);
            const bullish = candle.close >= candle.open;
            const color = bullish ? "#22c55e" : "#ef4444";

            const openY = yPosition(candle.open);
            const closeY = yPosition(candle.close);
            const highY = yPosition(candle.high);
            const lowY = yPosition(candle.low);

            const bodyY = Math.min(openY, closeY);
            const bodyHeight = Math.max(
              1.5,
              Math.abs(openY - closeY)
            );

            return (
              <g key={startIndex + index}>
                <line
                  x1={x}
                  y1={highY}
                  x2={x}
                  y2={lowY}
                  stroke={color}
                  strokeWidth="1.3"
                />

                <rect
                  x={x - candleWidth / 2}
                  y={bodyY}
                  width={candleWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="0.5"
                >
                  <title>
                    Open: {candle.open.toFixed(2)}
                    {" | "}
                    High: {candle.high.toFixed(2)}
                    {" | "}
                    Low: {candle.low.toFixed(2)}
                    {" | "}
                    Close: {candle.close.toFixed(2)}
                  </title>
                </rect>
              </g>
            );
          })}

          <polyline
            points={ema20Path}
            fill="none"
            stroke="#facc15"
            strokeWidth="1.6"
          />

          <polyline
            points={ema50Path}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.6"
          />

          <polyline
            points={vwapPath}
            fill="none"
            stroke="#c084fc"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />

          <line
            x1="0"
            y1={chartHeight}
            x2={chartWidth}
            y2={chartHeight}
            stroke="#52657d"
          />

          {visibleData.map((candle, index) => {
            const x = xPosition(index);
            const bullish = candle.close >= candle.open;

            const height =
              (candle.volume / maxVolume) * volumeHeight;

            return (
              <rect
                key={`volume-${startIndex + index}`}
                x={x - candleWidth / 2}
                y={volumeY(candle.volume)}
                width={candleWidth}
                height={height}
                fill={bullish ? "#22c55e" : "#ef4444"}
                opacity="0.65"
              />
            );
          })}

        </svg>
      </div>

      <div className="indicator-panel">
        <h3>Latest Indicator Values</h3>

        <div className="snapshot-grid">

          <div className="metric">
            <span>Last Close</span>
            <strong>{formatValue(latestClose)}</strong>
          </div>

          <div className="metric">
            <span>EMA 20</span>
            <strong>{formatValue(latestEMA20)}</strong>
          </div>

          <div className="metric">
            <span>EMA 50</span>
            <strong>{formatValue(latestEMA50)}</strong>
          </div>

          <div className="metric">
            <span>VWAP</span>
            <strong>{formatValue(latestVWAP)}</strong>
          </div>

          <div className="metric">
            <span>RSI 14</span>
            <strong>{formatValue(latestRSI)}</strong>
          </div>

          <div className="metric">
            <span>MACD</span>
            <strong>{formatValue(latestMACD, 3)}</strong>
          </div>

          <div className="metric">
            <span>MACD Signal</span>
            <strong>{formatValue(latestSignal, 3)}</strong>
          </div>

          <div className="metric">
            <span>Visible Candles</span>
            <strong>{visibleCount}</strong>
          </div>

        </div>
      </div>

      <div className="status-row">
        <span className="status-dot"></span>

        RSI Description:{" "}
        {latestRSI === null
          ? "Insufficient data"
          : latestRSI >= 70
          ? "Higher historical momentum reading"
          : latestRSI <= 30
          ? "Lower historical momentum reading"
          : "Middle RSI range"}
      </div>

      <p className="tiny muted">
        Latest data date: {dateLabel}
      </p>

      <p className="tiny muted">
        Chart uses supplied historical or synthetic candles.
        VWAP resets when the calendar date changes.
        Indicators are descriptive calculations, not forecasts
        or trading instructions.
      </p>

    </section>
  );
}
