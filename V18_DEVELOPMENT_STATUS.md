# TRADEINTEL AI V18 BETA — Development Baseline

- Canonical application code is under `src/`.
- The UI and market engine are historical/educational V18 BETA labels based on the existing V17 feature set.
- The optional provider adapter is a data-normalization/fallback utility only; no provider is configured and no network calls are made.
- All four Node test suites are included in `npm test`.
- Full web/Android build remains pending a successful GitHub Actions run.

## Scope and limitations
Synthetic and imported historical data only. No live feed, broker login, order placement, automated execution, or personalized trade signals.
Imported CSV timeframe conversion and the other limitations documented in the prior V17 audit remain applicable.
Do not describe this baseline as the complete planned V18/V50 platform.
