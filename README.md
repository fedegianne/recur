# Recur v1.0.4
Offline-first recurring expenses PWA. No build step or dependencies.

## Deploy
Create a GitHub repository named `recur`. Upload these files to its root, then enable GitHub Pages from main / root. On iPhone open the Pages URL in Safari and choose Share > Add to Home Screen. For local testing run `python3 -m http.server 8000` in this directory and visit http://localhost:8000.

## Data
IndexedDB stores expenses, price changes and individual payment overrides. JSON exports are restore-compatible, including the fixed `recur-emergency.json` backup. Save external copies; browser data can be cleared. No data sync. Restore replaces current data after confirmation. Emergency export uses the shared UltraGYM download workflow. The browser cannot verify that a file was saved.

## Billing conventions
Amounts in EUR; weekly/yearly averages use the mean Gregorian year (365.2425 days). Monthly dates clamp to the last day of shorter months without drifting. A cancellation date is the first day without payments; an end date is inclusive. If billing is unknown, averages still include recurring expenses but forecasts omit them. If an explicit recurring weekday/day/month is given without a start date, historical schedules are estimates; the History view defaults to 12 months. Price change records preserve old scheduled amounts. Editing base amount or schedule can alter reconstructed historical estimates; use Price change for dated price increases. Confirm individual payments manually; no banking integration. Resuming a cancelled expense restores its original schedule, including the cancelled interval. For an actual gap, create a new expense instead.

## Analytics
Uses the existing Cloudflare Web Analytics token; no expense data is transmitted by app code. The beacon is external and may not load offline. The service worker only caches same-origin app assets.

## Checks
JavaScript syntax and billing model assertions checked in Node. iOS installation, sharing and visual layout still need device testing.

## v1.0.1
Expenses are collapsed by default. Tap a name to reveal the original details and actions. Expanded entries remain open during expense-list edits and searches, and reset when navigating away. No database or backup format changes.

## v1.0.2
Optional payment source: choose an existing source or add a name. Sources are reused from existing expenses; unused names are not retained separately. Statistics show weekly, monthly and annual recurring costs by source and can be filtered by source, including scheduled and confirmed payments. Reassigning an expense changes attribution of all its historical payments; no dated source history. Old backups remain compatible; missing sources are treated as not specified. Source names are local data and included in backups.

## v1.0.3
Shared UltraGYM backup UI and device-local fingerprint metadata, separate About and Privacy & Analytics cards, no subscription reminders or persistent-storage requests. Existing backup files remain restore-compatible; emergency export status starts fresh on upgrade. Explicit versioned favicon uses the Recur app icon.

## v1.0.4

- Collapsible current calendar month on Home.
- Annualised expense amounts in compact rows (one-time expenses show actual amount).
- Annual overview first, independent period selectors for category and payment source breakdowns.
- Removed statistics source filter; retained overall scheduled and confirmed yearly totals.
