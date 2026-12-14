# V18 CSV Persistence Update

- Adds versioned, local-device storage for successfully validated historical CSV candles.
- Restores the saved candles on the next app launch and marks the source as imported historical CSV.
- Selecting a new CSV clears the previous saved dataset before validating the replacement, matching the existing in-session replacement behavior.
- Switching to Demo Data clears the saved CSV intentionally.
- Storage is local to the app/WebView on this device; it is not cloud backup and may be cleared if app data is cleared or the app is uninstalled.
- Includes automated tests for save, restore, invalid input protection, malformed storage, and clear behavior.
