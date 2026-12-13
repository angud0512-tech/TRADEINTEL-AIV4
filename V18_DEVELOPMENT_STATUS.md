# TRADEINTEL AI V18 — Development Baseline

## What is included in this package
- Existing V17 educational/historical application retained as the working UI baseline.
- Canonical source tree under `src/`; redundant root-level copies and the accidental `src/src/` folder removed.
- Optional read-only provider adapter at `src/data/providerAdapter.js`.
- Provider response normalization and graceful fallback behavior.
- Dedicated provider adapter tests, included in `npm test` and Android CI.

## Non-critical dependency guarantees
- No provider is required to start or use the existing app.
- If no provider is configured or a provider fails, the adapter returns fallback data and an offline status.
- No API keys are stored in browser or Android client code. A future provider must be integrated through a secure server-side proxy.
- This baseline makes no network requests and does not claim to provide live market data.

## Safety and scope
Educational, historical, synthetic, read-only market data only. No broker login, order placement, automated execution, personalized trade signals, or investment recommendations.

## Verification
The source-level test suites can run with Node.js. A full Vite/Android build still requires dependency installation and must be confirmed by GitHub Actions. Do not treat a passing unit-test run as proof of a successful APK build.

## Next implementation stages
1. Provider selection and licensing review.
2. Secure backend proxy and provider health monitoring.
3. Optional modules added behind feature flags with local fallback.
4. Web and Android integration tests.
5. Release build and device verification.
