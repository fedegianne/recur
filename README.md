# Recur

Version 1.0.4 · Offline-first PWA.

**Recur** is a personal recurring expense tracker designed to help you monitor subscriptions, bills, memberships and other regular payments.

Keep track of what you pay, when payments are due and how much your recurring expenses cost over time.

Free, offline-capable and without accounts, advertisements or subscriptions.

## Installation

**[Open Recur](https://fedegianne.github.io/recur/)**

Recur is a Progressive Web App (PWA) that can be installed directly on your device without using an app store.

### iPhone / iPad

1. Open the app link in Safari.
2. Tap the Share button.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App**, if available.
5. Tap **Add**.

### Android

1. Open the app link in Chrome.
2. Tap the three-dot menu.
3. Select **Install app** or **Add to Home screen**.
4. Confirm the installation.

The app can also be used directly from a desktop browser.

## Features

- Recurring and one-time expense tracking.
- Configurable billing frequencies.
- Optional billing dates and expiration dates.
- Expense categories and payment sources.
- Annualized expense estimates.
- Upcoming payment calendar.
- Scheduled and confirmed payment history.
- Individual payment overrides.
- Historical price changes.
- Expense cancellation and resumption.
- Weekly, monthly and annual spending statistics.
- Spending breakdowns by category and payment source.
- Automatic, light and dark appearance modes.
- Offline functionality.
- Local data storage with backup and restore.

## How to use

### Home

View an overview of your recurring expenses and upcoming payments.

Expand the current month section to review expenses scheduled during the month.

### Expenses

Add subscriptions, bills, memberships or other expenses.

Examples include:

| Expense | Frequency |
|---|---|
| Streaming subscription | Monthly |
| Gym membership | Monthly |
| Insurance | Yearly |
| Cleaning service | Weekly |
| Software licence | Custom interval |
| Registration fee | One-time |

Each expense can include its amount, billing schedule, category, payment source and relevant dates.

Payment sources can represent bank accounts, credit cards, PayPal or other payment methods.

Expense details are collapsed by default. Select an expense to expand its information and available actions.

Recurring expenses display their equivalent annual cost, making expenses with different billing frequencies easier to compare.

Record dated price changes to preserve previous payment amounts. Expenses can also be cancelled or resumed.

### Calendar

Browse scheduled payments using the monthly calendar.

Individual payments can be confirmed manually or adjusted when the actual payment differs from its scheduled amount.

Recur does not connect to bank accounts or automatically detect transactions.

### Stats

Review your annual recurring expenses and estimated weekly or monthly costs.

Spending can be broken down independently by:

- Expense category.
- Payment source.

Each breakdown supports weekly, monthly and annual averages.

Scheduled and confirmed yearly payment totals are also available.

### Settings

Customize appearance and manage your data through the backup and restore functions.

## Billing conventions

All monetary amounts are expressed in euros (EUR).

Recurring expense averages convert different billing frequencies into comparable weekly, monthly and annual costs.

Monthly billing dates adjust to the final day of shorter months without permanently shifting future payment dates.

Expenses with unknown billing dates contribute to spending averages but are excluded from scheduled payment forecasts.

Historical payment schedules may be estimated when complete billing information is unavailable.

Use dated price changes rather than editing the original amount to preserve historical costs. Changing an expense's original schedule or payment source can also affect reconstructed historical information.

Resuming a cancelled expense restores its original schedule. Create a new expense if an actual interruption in billing needs to be preserved.

## Data and privacy

All personal records are stored locally on your device using IndexedDB. No personal records are uploaded to an external database.

The app does not require an account and does not automatically synchronize data between devices.

Cloudflare Web Analytics is used to collect aggregate website usage statistics without accessing personal records stored within the app or using tracking cookies.

For further information, see the [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/).

## Backup and restore

Export your expenses, payment history, price changes and settings as a JSON backup file from Settings.

Previously exported files can be imported using Restore JSON. Restoring a backup replaces the current app data.

**Always create a backup before:**

- Removing or reinstalling the app.
- Clearing browser or application storage.
- Changing or resetting your device.

Keep backup files in a safe location, such as iCloud Drive, Google Drive or your computer.

## Emergency backup reminder

Configure emergency backup reminders from Settings → Data and backups.

Available frequencies are:

- Every day.
- Every 7 days (default).
- Every 30 days.
- Never.

A reminder appears when an initial backup is needed or when records have changed and the selected interval has elapsed.

Emergency exports use the fixed filename `recur-emergency.json`, allowing the previous emergency backup to be replaced rather than creating multiple dated files.

Save the file outside the app. Empty emergency exports are prevented.

Both regular and emergency JSON backups can be restored using the same Restore JSON function.

The app cannot automatically overwrite external files or verify that an export has been saved. The displayed export timestamp refers to the export request.

## Code structure

Recur is built using HTML, CSS, vanilla JavaScript, IndexedDB and Service Workers.

No external dependencies or build tools are required.

The source code separates application workflows, billing calculations, local data management and backup functionality.

The service worker, web app manifest and icons provide offline support and installation.

## Updates

After the first successful online launch, the app can be used without an internet connection.

Updates are downloaded automatically when an internet connection is available. Reopening the app may be necessary to activate a new version.

Application updates normally preserve locally stored records.

### v1.0.4

- Added a collapsible current-month overview on Home.
- Added annualized costs to collapsed expense entries.
- Reorganized the Stats page around the annual overview.
- Added independent weekly, monthly and annual breakdowns by category and payment source.
- Simplified statistics filters.

### v1.0.3

- Standardized backup, About and Privacy & Analytics sections.
- Introduced the shared emergency backup interface.
- Improved browser favicon support.

### v1.0.2

- Added optional payment sources.
- Added spending statistics grouped by payment source.
- Preserved compatibility with existing backup files.

### v1.0.1

- Added collapsible expense details.
- Improved expense list readability and interaction.

### v1.0.0

- Initial release with recurring expense management, billing schedules, payment calendar, spending statistics and offline support.