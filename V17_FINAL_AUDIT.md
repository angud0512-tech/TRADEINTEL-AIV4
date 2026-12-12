# TRADEINTEL AI V17 — Final Technical Audit

## Scope
This project is an educational historical/synthetic market-data analysis application.
It does not provide live market data, trading signals, broker connectivity, or order execution.

## Changes in this audit package
- Corrected rolling volume comparison to use the previous full `period` candles, excluding the current candle from its baseline.
- Preserved known-volume totals and missing/zero-volume counts when the latest volume is unavailable; partial data is explicitly reported as `PARTIAL`.
- Corrected Data Caution so a clean dataset reports `cautionCount: 0` and an empty `reasons` array.
- Improved the Data Caution UI's no-warning message.
- Tightened CSV validation for impossible ISO calendar dates such as `2026-02-30`.
- Added regression tests for these cases.
- Updated package metadata and browser title to V17.

## Automated test results
- Market Engine: 64 passed, 0 failed.
- CSV History: 22 passed, 0 failed.
- Pattern Engine: 20 passed, 0 failed.
- Total: 106 passed, 0 failed.

## Known limitations
- The Multi-Timeframe Comparison intentionally uses clearly labelled synthetic demo samples. Imported CSV data is not resampled into other timeframes.
- Instrument and timeframe selectors describe the dashboard selection; they do not transform imported CSV candles.
- The displayed performance, pattern, volatility, and indicator values are descriptive statistics of the supplied sample only. They are not predictive accuracy or trading results.
- A complete Vite/Android rebuild was not verified in this audit environment because dependency installation did not finish. Run the repository GitHub Actions workflow after uploading this package to verify the web build and APK build.
