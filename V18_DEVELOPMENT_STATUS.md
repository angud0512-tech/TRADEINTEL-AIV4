# TRADEINTEL AI V18 BETA — Source Status

## Included in this corrected source package
- Existing educational / historical V17 functionality retained as the V18 Beta baseline.
- Canonical application source is under `src/` only; duplicate root copies and accidental nested source folders removed.
- Visible app header, analytics tab, chart headings, engine metadata, and footer identify the build as V18 Beta.
- Optional read-only provider response adapter and its tests are correctly located under `src/data/`.
- `npm test` runs market engine, CSV, pattern, and provider adapter suites.
- GitHub Actions runs the complete test suite, Vite build, Capacitor sync, Android debug APK build, and artifact upload.

## Verification performed in this environment
- Market engine: 66 passed, 0 failed.
- CSV history: 25 passed, 0 failed.
- Pattern engine: 20 passed, 0 failed.
- Provider adapter: 8 passed, 0 failed.
- Total: 119 passed, 0 failed.
- Dependency installation timed out in this environment; Vite build and Android APK build were not run locally.

## Important scope statement
This is a corrected V18 Beta baseline, not completion of every previously proposed V18/V50 module. The provider adapter only validates/normalizes data supplied to it and provides a fallback. No provider is configured, and it makes no network request. The app remains synthetic / imported historical educational analysis only: no live market feed, broker connection, order execution, personalized trading signals, or investment recommendations.

A green GitHub Actions run is still required to verify the remote web build and APK artifact. After installation, confirm that the app header and engine metadata show V18 BETA.
