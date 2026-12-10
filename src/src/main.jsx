import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const modules = [
    'Market Trend Detector',
    'Order Flow Intelligence',
    'Liquidity Map',
    'Options Intelligence',
    'Multi-Timeframe Analysis',
    'Market Breadth',
    'Strategy & Backtesting Lab',
    'Performance Intelligence',
    'News & Event Intelligence',
    'AI Explanation Engine',
    'Risk Intelligence',
    'Smart Workspace'
  ];

  return (
    <main className="app">
      <header>
        <div className="brand">TRADEINTEL <span>AI</span></div>
        <p>Advanced Market Intelligence Platform</p>
        <small>Educational Demo • Simulated Data</small>
      </header>

      <section className="welcome">
        <h1>Market Dashboard</h1>
        <p>बाजार को समझें, डेटा को पहचानें।</p>
      </section>

      <section className="notice">
        DEMO MODE — यह वास्तविक Live Market Data नहीं है।
      </section>

      <section className="cards">
        <article>
          <small>Market Trend</small>
          <h2>Neutral</h2>
          <p>बाजार की दिशा स्पष्ट नहीं</p>
        </article>
        <article>
          <small>Market Strength</small>
          <h2>Moderate</h2>
          <p>मध्यम मजबूती</p>
        </article>
        <article>
          <small>Volatility</small>
          <h2>Normal</h2>
          <p>सामान्य उतार-चढ़ाव</p>
        </article>
        <article>
          <small>Signal Status</small>
          <h2>No Trade</h2>
          <p>डेमो में स्पष्ट संकेत नहीं</p>
        </article>
      </section>

      <section className="panel">
        <h2>AI Market Explanation</h2>
        <p>
          अभी Demo Data के आधार पर बाजार की दिशा Neutral दिखाई गई है।
          वास्तविक डेटा मिलने पर सभी संकेतों का विश्लेषण किया जाएगा।
        </p>
      </section>

      <section className="panel">
        <h2>12 Intelligence Modules</h2>
        <div className="modules">
          {modules.map((item, index) => (
            <div className="module" key={item}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Additional Intelligence</h2>
        <p>✓ Signal Conflict Detector</p>
        <p>✓ No-Trade Detector</p>
        <p>✓ Prediction vs Reality Tracker</p>
      </section>

      <footer>
        TRADEINTEL AI V4 • Educational & Paper Trading Platform
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
