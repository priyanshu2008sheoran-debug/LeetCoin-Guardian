# LeetCoin Guardian

**Never miss a check-in. Keep your streak alive.**

LeetCoin Guardian is a Manifest V3 Chrome extension for manually tracking LeetCode daily check-ins and LeetCoin rewards. It is a personal reminder and tracking assistant. It does not claim rewards, automate check-ins or access LeetCode account data.

## Features

- Dashboard with recorded coin totals and today's check-in status
- Positive whole-number coin transaction recording
- Add, edit and delete transaction history
- Current and longest streak calculations
- Monthly completed/missed calendar
- Daily, weekly and monthly analytics
- Daily, weekly and monthly coin goals
- Daily desktop reminder with configurable local time
- Light, dark and system themes
- JSON backup export and validated restore
- 800×600 in-popup workspace navigation

## Screenshots

Add extension screenshots to `screenshots/` and link them here before publishing.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Chrome Manifest V3
- `chrome.storage.local`
- `chrome.alarms`
- `chrome.notifications`

## Installation

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select the `LeetCoin Guardian` project folder containing `manifest.json`.
5. Pin LeetCoin Guardian from the Chrome toolbar if desired.

## Usage

1. Open the extension popup.
2. Visit LeetCode manually and complete the daily check-in.
3. Use **Mark as Checked In** or **Add coins** to record the confirmed reward manually.
4. Use the sidebar to open Dashboard, Analytics, Streak Calendar, Coin History, Goals and Settings.
5. Configure a reminder in Settings. Chrome notifications and desktop notification permissions must be allowed.
6. Export backups from Settings. Restore requires selecting a valid compatible JSON backup and confirming replacement.

## Backup and Restore

Backups contain the extension's `leetCoinGuardian` storage object inside a documented JSON wrapper. Imports validate transaction dates and positive integer amounts, duplicate dates, reminder settings, themes and goal settings before the user confirms replacement.

## Privacy and Data Storage

All data is stored locally through `chrome.storage.local`. The extension does not collect passwords, cookies or authentication tokens. It does not scrape LeetCode, reverse-engineer APIs or simulate unattended check-ins.

## Project Structure

- `popup.html`, `popup.css`, `popup.js`: popup shell and dashboard/workspace UI
- `background/service-worker.js`: reminders, alarms and notifications
- `scripts/storage.js`: normalized local storage
- `scripts/coin-tracker.js`: transaction operations
- `scripts/streak-tracker.js`: streak calculations
- `scripts/analytics.js`: analytics calculations
- `scripts/goals.js`: goal calculations
- `scripts/backup.js`: backup validation and JSON export/import
- `assets/icons/`: extension icons

## Known Limitations

- Coin data is manually confirmed and is not an official LeetCode account balance.
- Desktop notification delivery depends on Chrome and operating-system notification settings.
- Daily reminder delivery must be verified through the Chrome extension service-worker console and a real browser alarm.
- No unattended check-in or reward-claim automation is included.

## Release Testing

Test in an unpacked Chrome profile before publishing:

- Add, edit and delete transactions
- Reopen Chrome and verify persistence
- Switch themes
- Export and restore backups
- Set reminder ON/OFF and time
- Verify the actual daily alarm in the service-worker logs
- Verify the daily notification and click-to-LeetCode behavior
