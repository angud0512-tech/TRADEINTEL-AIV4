# TRADEINTEL AI V18 Beta — Cleanup and Retry Report

## Changes in this package
- Kept the active Vite entry point at `src/main.jsx` and stylesheet at `src/style.css`.
- Removed stale duplicate source copies from the repository root, obsolete duplicate engine copies under `src/`, the accidental `src/src/style.css`, and embedded ZIP archives.
- Updated market-engine and pattern-engine headers to V18 Beta.
- Clarified that CSV imports do not infer the instrument and that instrument/timeframe selectors do not alter the imported CSV candles.
- Fixed a CSV import race: switching back to Demo now invalidates/aborts an in-progress FileReader so a late file-read callback cannot unexpectedly switch the app back to Historical mode.
- Guarded CSV reader callbacks so stale/aborted readers cannot overwrite the current UI state.

## Verification performed
- `npm test`: 119 passed, 0 failed (66 market engine, 25 CSV, 20 pattern, 8 provider adapter).
- Relative import-path check: no missing local imports found in `src/main.jsx` and `src/HistoricalChart.jsx`.
- ZIP integrity check: performed after packaging.
- Vite production build: NOT verified. Dependency installation did not complete within the available execution window; this is not a passing build result.
- Android APK build: NOT run. A fresh GitHub Actions run is still required to produce and verify the APK.

## Known limitations
- Educational / synthetic / imported historical data only.
- No live market feed, broker connection, trading signals, or order execution.
- Provider adapter is unit-tested but is not integrated into the dashboard.
- Unit tests do not replace browser/device UI integration testing.
- Imported CSV files do not carry a verified instrument identity unless the user supplies that metadata separately; selectors are descriptive only for imported data.
