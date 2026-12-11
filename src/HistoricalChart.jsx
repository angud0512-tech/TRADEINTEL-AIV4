
import React, { useMemo, useState } from "react";

function calculateEMA(candles, period) {
  const result = [];
  if (!candles.length) return result;
  const multiplier = 2 / (period + 1);
  let ema = Number(candles[0].close);

  candles.forEach((c, i) => {
    const close = Number(c.close);
    ema = i === 0 ? close : close * multiplier + ema * (1 - multiplier);
    result.push(ema);
  });
  return result;
}

function calculateVWAP(candles) {
  let pv = 0;
  let volume = 0;

  return candles.map(c => {
    const h = Number(c.high);
    const l = Number(c.low);
    const close = Number(c.close);
    const v = Number(c.volume) || 0;
    pv += ((h + l + close) / 3) * v;
    volume += v;
    return volume > 0 ? pv / volume : close;
  });
}

function calculateRSI(candles, period = 14) {
  return candles.map((c, i) => {
    if (i < period) return 50;

    let gains = 0;
    let losses = 0;

    for (let j = i - period + 1; j <= i; j++) {
      const change =
        Number(candles[j].close) - Number(candles[j - 1].close);

      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    if (losses === 0) return gains === 0 ? 50 : 100;
    const rs = gains / losses;
    return 100 - 100 / (1 + rs);
  });
}

function calculateMACD(candles) {
  const ema12 = calculateEMA(candles, 12);
  const ema26 = calculateEMA(candles, 26);

  const macd = ema12.map((v, i) => v - ema26[i]);
  const signal = [];
  const multiplier = 2 / 10;
  let current = macd[0] || 0;

  macd.forEach((v, i) => {
    current = i === 0 ? v : v * multiplier + current * (1 - multiplier);
    signal.push(current);
  });

  return {
    macd,
    signal,
    histogram: macd.map((v, i) => v - signal[i])
  };
}

function makePath(values, x, y) {
  return values.map((v, i) =>
    `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`
  ).join(" ");
}

export default function HistoricalChart({ candles = [] }) {
  const [visibleCount, setVisibleCount] = useState(60);

  const data = useMemo(() => {
    if (!Array.isArray(candles) || candles.length < 2) return null;

    const start = Math.max(0, candles.length - visibleCount);
    const visible = candles.slice(start);

    return {
      visible,
      ema20: calculateEMA(candles, 20).slice(start),
      ema50: calculateEMA(candles, 50).slice(start),
      vwap: calculateVWAP(candles).slice(start),
      rsi: calculateRSI(candles).slice(start),
      macd: calculateMACD(candles).macd.slice(start),
      signal: calculateMACD(candles).signal.slice(start),
      histogram: calculateMACD(candles).histogram.slice(start)
    };
  }, [candles, visibleCount]);

  if (!data) {
    return <p className="muted">Chart ke liye kam se kam 2 candles chahiye.</p>;
  }

  const { visible, ema20, ema50, vwap, rsi, macd, signal, histogram } = data;

  const width = 900;
  const left = 65;
  const right = 15;
  const plotWidth = width - left - right;
  const step = plotWidth / visible.length;
  const candleWidth = Math.max(2, Math.min(10, step * 0.58));
  const x = i => left + i * step + step / 2;

  const allPrices = [];
  visible.forEach((c, i) => {
    allPrices.push(
      Number(c.high), Number(c.low), ema20[i], ema50[i], vwap[i]
    );
  });

  const min = Math.min(...allPrices);
  const max = Math.max(...allPrices);
  const range = max - min || 1;
  const priceY = v => 20 + ((max - v) / range) * 290;

  const maxVolume = Math.max(
    1, ...visible.map(c => Number(c.volume) || 0)
  );

  const macdMax = Math.max(
    0.01,
    ...macd.map(Math.abs),
    ...signal.map(Math.abs),
    ...histogram.map(Math.abs)
  );

  const macdY = v => 75 - (v / macdMax) * 60;
  const latest = visible[visible.length - 1];
  const latestIndex = visible.length - 1;

  return (
    <div className="panel historical-chart">
      <div className="section-head">
        <div>
          <h2>Advanced Historical Chart</h2>
          <p className="muted">Candlestick • Technical Indicators • Volume</p>
        </div>
        <span className="data-tag">V9</span>
      </div>

      <div className="chart-legend">
        <span>🟩 Candles</span>
        <span>🔵 EMA 20</span>
        <span>🟠 EMA 50</span>
        <span>🟣 VWAP</span>
      </div>

      <div className="chart-scroll">
        <svg viewBox={`0 0 ${width} 340`} role="img"
          aria-label="Historical candlestick chart">

          {[0, 1, 2, 3, 4].map(i => {
            const value = max - range * i / 4;
            const yy = priceY(value);
            return (
              <g key={i}>
                <line x1={left} y1={yy} x2={width - right} y2={yy}
                  stroke="currentColor" opacity="0.15" strokeDasharray="4 4" />
                <text x={left - 8} y={yy + 4} textAnchor="end"
                  fontSize="12" fill="currentColor">
                  {value.toFixed(0)}
                </text>
              </g>
            );
          })}

          {visible.map((c, i) => {
            const open = Number(c.open);
            const close = Number(c.close);
            const high = Number(c.high);
            const low = Number(c.low);
            const rising = close >= open;
            const color = rising ? "#16a34a" : "#dc2626";
            const bodyTop = priceY(Math.max(open, close));
            const bodyBottom = priceY(Math.min(open, close));

            return (
              <g key={i}>
                <line x1={x(i)} y1={priceY(high)} x2={x(i)}
                  y2={priceY(low)} stroke={color} strokeWidth="1.5" />
                <rect x={x(i) - candleWidth / 2} y={bodyTop}
                  width={candleWidth}
                  height={Math.max(1.5, bodyBottom - bodyTop)}
                  fill={color} />
              </g>
            );
          })}

          <path d={makePath(ema20, x, priceY)}
            fill="none" stroke="#2563eb" strokeWidth="2" />
          <path d={makePath(ema50, x, priceY)}
            fill="none" stroke="#d97706" strokeWidth="2" />
          <path d={makePath(vwap, x, priceY)}
            fill="none" stroke="#9333ea" strokeWidth="2" />

          <text x={left} y="330" fontSize="12" fill="currentColor">Older</text>
          <text x={width - right} y="330" textAnchor="end"
            fontSize="12" fill="currentColor">Latest</text>
        </svg>
      </div>

      <div className="indicator-panel">
        <h3>RSI 14</h3>
        <p className="muted">
          Latest RSI: <b>{rsi[latestIndex].toFixed(2)}</b>
        </p>
        <div className="chart-scroll">
          <svg viewBox={`0 0 ${width} 130`}>
            {[30, 50, 70].map(v => {
              const yy = 110 - v;
              return (
                <g key={v}>
                  <line x1={left} y1={yy} x2={width - right} y2={yy}
                    stroke="currentColor" opacity="0.2"
                    strokeDasharray="4 4" />
                  <text x={left - 8} y={yy + 4} textAnchor="end"
                    fontSize="11" fill="currentColor">{v}</text>
                </g>
              );
            })}
            <path d={makePath(rsi, x, v => 110 - v)}
              fill="none" stroke="#0d9488" strokeWidth="2" />
          </svg>
        </div>
        <p className="muted tiny">Reference levels: 30 / 50 / 70</p>
      </div>

      <div className="indicator-panel">
        <h3>MACD (12, 26, 9)</h3>
        <p className="muted">
          MACD: <b>{macd[latestIndex].toFixed(3)}</b>
          {" "} Signal: <b>{signal[latestIndex].toFixed(3)}</b>
        </p>
        <div className="chart-scroll">
          <svg viewBox={`0 0 ${width} 150`}>
            <line x1={left} y1="75" x2={width - right} y2="75"
              stroke="currentColor" opacity="0.3" />
            {histogram.map((v, i) => (
              <rect key={i}
                x={x(i) - candleWidth / 2}
                y={Math.min(75, macdY(v))}
                width={candleWidth}
                height={Math.max(1, Math.abs(macdY(v) - 75))}
                fill={v >= 0 ? "#16a34a" : "#dc2626"} />
            ))}
            <path d={makePath(macd, x, macdY)}
              fill="none" stroke="#2563eb" strokeWidth="2" />
            <path d={makePath(signal, x, macdY)}
              fill="none" stroke="#d97706" strokeWidth="2" />
          </svg>
        </div>
      </div>

      <div className="indicator-panel">
        <h3>Volume Analysis</h3>
        <p className="muted">
          Latest Volume: <b>{(Number(latest.volume) || 0).toLocaleString()}</b>
        </p>
        <div className="chart-scroll">
          <svg viewBox={`0 0 ${width} 130`}>
            {visible.map((c, i) => {
              const volume = Number(c.volume) || 0;
              const barHeight = volume / maxVolume * 100;
              const rising = Number(c.close) >= Number(c.open);
              return (
                <rect key={i}
                  x={x(i) - candleWidth / 2}
                  y={110 - barHeight}
                  width={candleWidth}
                  height={barHeight}
                  fill={rising ? "#16a34a" : "#dc2626"} />
              );
            })}
          </svg>
        </div>
      </div>

      <div className="chart-controls">
        <button disabled={visibleCount >= candles.length}
          onClick={() => setVisibleCount(c =>
            Math.min(candles.length, c + 30))}>
          Zoom Out
        </button>
        <button disabled={visibleCount <= 30}
          onClick={() => setVisibleCount(c => Math.max(30, c - 30))}>
          Zoom In
        </button>
        <button onClick={() => setVisibleCount(60)}>Reset</button>
      </div>

      <p className="muted tiny">
        Historical / simulated data only. Indicators are educational
        calculations, not live signals or trading instructions.
      </p>
    </div>
  );
}
