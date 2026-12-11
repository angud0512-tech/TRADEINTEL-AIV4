
import React, { useMemo, useState } from "react";

function calculateEMA(candles, period) {
  const result = [];
  if (!candles.length) return result;

  const multiplier = 2 / (period + 1);
  let ema = Number(candles[0].close);

  candles.forEach((candle, index) => {
    const close = Number(candle.close);
    ema = index === 0 ? close : close * multiplier + ema * (1 - multiplier);
    result.push(ema);
  });

  return result;
}

function calculateVWAP(candles) {
  let cumulativePV = 0;
  let cumulativeVolume = 0;

  return candles.map(candle => {
    const high = Number(candle.high);
    const low = Number(candle.low);
    const close = Number(candle.close);
    const volume = Number(candle.volume) || 0;

    const typicalPrice = (high + low + close) / 3;
    cumulativePV += typicalPrice * volume;
    cumulativeVolume += volume;

    return cumulativeVolume > 0
      ? cumulativePV / cumulativeVolume
      : close;
  });
}

export default function HistoricalChart({ candles = [] }) {
  const [visibleCount, setVisibleCount] = useState(60);

  const chartData = useMemo(() => {
    if (!Array.isArray(candles) || candles.length < 2) return null;

    const start = Math.max(0, candles.length - visibleCount);
    const visible = candles.slice(start);

    const ema20 = calculateEMA(candles, 20).slice(start);
    const ema50 = calculateEMA(candles, 50).slice(start);
    const vwap = calculateVWAP(candles).slice(start);

    const allValues = [];

    visible.forEach((candle, index) => {
      allValues.push(
        Number(candle.high),
        Number(candle.low),
        ema20[index],
        ema50[index],
        vwap[index]
      );
    });

    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    const padding = Math.max((max - min) * 0.08, 0.01);

    return {
      visible,
      ema20,
      ema50,
      vwap,
      min: min - padding,
      max: max + padding
    };
  }, [candles, visibleCount]);

  if (!chartData) {
    return <p className="muted">Chart ke liye kam se kam 2 candles chahiye.</p>;
  }

  const width = 900;
  const height = 390;
  const left = 65;
  const right = 15;
  const top = 20;
  const bottom = 38;

  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const { visible, ema20, ema50, vwap, min, max } = chartData;
  const range = max - min || 1;
  const step = plotWidth / visible.length;
  const candleWidth = Math.max(2, Math.min(10, step * 0.58));

  const y = value =>
    top + ((max - value) / range) * plotHeight;

  const x = index =>
    left + index * step + step / 2;

  const makePath = values =>
    values.map((value, index) =>
      `${index === 0 ? "M" : "L"} ${x(index)} ${y(value)}`
    ).join(" ");

  const latest = visible[visible.length - 1];

  return (
    <div className="panel historical-chart">
      <div className="section-head">
        <div>
          <h2>Historical Candlestick Chart</h2>
          <p className="muted">CSV historical data • Educational view</p>
        </div>
        <span className="data-tag">V8</span>
      </div>

      <div className="chart-legend">
        <span><i className="legend-candle" /> Candles</span>
        <span><i className="legend-ema20" /> EMA 20</span>
        <span><i className="legend-ema50" /> EMA 50</span>
        <span><i className="legend-vwap" /> VWAP</span>
      </div>

      <div className="chart-scroll">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Historical candlestick chart with EMA 20, EMA 50 and VWAP"
        >
          {[0, 1, 2, 3, 4].map(index => {
            const value = max - (range * index / 4);
            const yy = y(value);

            return (
              <g key={index}>
                <line
                  x1={left}
                  y1={yy}
                  x2={width - right}
                  y2={yy}
                  stroke="currentColor"
                  opacity="0.13"
                  strokeDasharray="4 4"
                />
                <text
                  x={left - 8}
                  y={yy + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="currentColor"
                >
                  {value.toFixed(0)}
                </text>
              </g>
            );
          })}

          {visible.map((candle, index) => {
            const open = Number(candle.open);
            const close = Number(candle.close);
            const high = Number(candle.high);
            const low = Number(candle.low);
            const rising = close >= open;
            const color = rising ? "#16a34a" : "#dc2626";
            const center = x(index);
            const bodyTop = y(Math.max(open, close));
            const bodyBottom = y(Math.min(open, close));
            const bodyHeight = Math.max(1.5, bodyBottom - bodyTop);

            return (
              <g key={index}>
                <line
                  x1={center}
                  y1={y(high)}
                  x2={center}
                  y2={y(low)}
                  stroke={color}
                  strokeWidth="1.5"
                />
                <rect
                  x={center - candleWidth / 2}
                  y={bodyTop}
                  width={candleWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          <path d={makePath(ema20)} fill="none" stroke="#2563eb" strokeWidth="2" />
          <path d={makePath(ema50)} fill="none" stroke="#d97706" strokeWidth="2" />
          <path d={makePath(vwap)} fill="none" stroke="#9333ea" strokeWidth="2" />

          <text
            x={left}
            y={height - 10}
            fontSize="12"
            fill="currentColor"
          >
            Older
          </text>
          <text
            x={width - right}
            y={height - 10}
            textAnchor="end"
            fontSize="12"
            fill="currentColor"
          >
            Latest
          </text>
        </svg>
      </div>

      <div className="chart-controls">
        <button
          disabled={visibleCount >= candles.length}
          onClick={() => setVisibleCount(count =>
            Math.min(candles.length, count + 30)
          )}
        >
          Zoom Out
        </button>

        <button
          disabled={visibleCount <= 30}
          onClick={() => setVisibleCount(count =>
            Math.max(30, count - 30)
          )}
        >
          Zoom In
        </button>

        <button onClick={() => setVisibleCount(60)}>
          Reset
        </button>
      </div>

      <div className="chart-latest">
        Latest Close: <b>{Number(latest.close).toFixed(2)}</b>
        {" "}• Candles shown: <b>{visible.length}</b>
      </div>

      <p className="muted tiny">
        Historical calculations only. EMA and VWAP lines are calculated
        from the imported dataset. This chart does not provide live signals
        or trading instructions.
      </p>
    </div>
  );
}
