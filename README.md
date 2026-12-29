# 🪙 LeetCoin Guardian

### Never miss a check-in. Keep your streak alive. 🚀

**LeetCoin Guardian** is a productivity-focused Chrome Extension designed to help LeetCode users track their LeetCoins, maintain daily check-in streaks, monitor progress and stay consistent with their coding journey.

What started as a small idea to make daily check-ins easier gradually turned into a complete extension with reminders, analytics, goals, an interactive calendar and local data management.

---

## ✨ Features

### 🪙 LeetCoin Tracking

- Record earned LeetCoins manually.
- Add, edit and delete coin transactions.
- View total coins earned.
- Maintain a detailed transaction history.

### 🔔 Smart Daily Reminders

- Set a preferred daily reminder time.
- Receive Chrome desktop notifications.
- Enable or disable reminders whenever needed.
- Automatically suppress reminders when today's check-in is already recorded.

### 🔥 Streak Tracking

- Track your current check-in streak.
- Keep a record of your longest streak.
- Automatically identify consecutive check-in days.
- Handle missed days and historical check-ins.

### 📅 Interactive Streak Calendar

- Navigate between months.
- View completed and missed check-in days.
- Identify today's date.
- Select dates to view check-in information.
- Explore historical consistency.

### 📊 Analytics Dashboard

- Monitor total coins and unique check-ins.
- View current and longest streaks.
- Track average coins earned per check-in.
- Explore weekly and monthly coin earnings.
- View daily and monthly activity charts.
- Identify your best-performing month.
- Filter analytics by 7, 30 and 90 days, this year and all time.

### 🎯 Goals & Progress

- Set daily, weekly and monthly coin goals.
- Monitor progress with visual progress bars.
- View percentage completion and remaining coins.
- Enable or disable individual goals.
- Automatically update progress when transactions change.

### 💾 Backup & Restore

- Export extension data as a JSON backup.
- Restore previously saved backups.
- Validate imported data before restoration.
- Protect existing information with confirmation before replacing it.

### 🎨 Personalised Themes

- Light theme.
- Dark theme.
- System theme.
- Persistent theme preferences.

---

## 🖥️ Interface Preview

Add your actual project screenshots to the `screenshots/` directory and update the image paths below.

| Dashboard | Streak Calendar |
| --------- | --------------- |
|           |                 |

| Analytics | Goals |
| --------- | ----- |
|           |       |

---

## 🛠️ Tech Stack

| Technology            | Purpose                            |
| --------------------- | ---------------------------------- |
| HTML5                 | Extension interface                |
| CSS3                  | Styling, layouts and themes        |
| JavaScript            | Application logic and interactions |
| Chrome Extension APIs | Storage, alarms and notifications  |
| Manifest V3           | Chrome extension architecture      |
| Chrome Storage        | Local data persistence             |

**Architecture:** Vanilla JavaScript, HTML and CSS. No backend required.

---

## 📂 Project Structure

The project is organised into separate modules for application functionality.

```text
LeetCoin-Guardian/
│
├── manifest.json
├── popup.html
├── popup.css
├── popup.js
│
├── scripts/
│   ├── analytics.js
│   └── ...
│
├── assets/
│   └── icons/
│
├── background/
│   └── service-worker.js
│
├── storage.js
├── coin-tracker.js
├── streak-tracker.js
├── reminders.js
├── backup.js
├── goals.js
├── theme-preload.js
│
├── pages/
│   └── ...
│
├── screenshots/
│   ├── dashboard.png
│   ├── streak-calendar.png
│   ├── analytics.png
│   └── goals.png
│
└── README.md
```

*Note: This is an illustrative structure. Keep the actual filenames and directories consistent with your final release package.*

---

## 🚀 Installation

Currently, LeetCoin Guardian can be installed locally in Chrome using Developer Mode.

### Step 1 — Download the project

Clone the repository:

```bash
git clone https://github.com/YOUR-USERNAME/LeetCoin-Guardian.git
```

Alternatively, download the repository as a ZIP file and extract it.

### Step 2 — Open Chrome Extensions

Navigate to:

```text
chrome://extensions/
```

### Step 3 — Enable Developer Mode

Turn on **Developer mode** using the toggle in the top-right corner.

### Step 4 — Load the Extension

1. Click **Load unpacked**.
2. Select the extracted extension directory containing `manifest.json`.
3. LeetCoin Guardian should now appear in your installed extensions.

### Step 5 — Start Using It

Click the LeetCoin Guardian icon in your Chrome toolbar and explore the dashboard.

---

## 📖 How It Works

1. Complete your daily check-in manually on LeetCode.
2. Open LeetCoin Guardian.
3. Record the coins earned through the transaction interface.
4. Monitor your streak and calendar.
5. Set goals to track your progress.
6. Configure reminders to help maintain consistency.

The extension helps organise and monitor your activity. It does not automatically perform LeetCode check-ins or claim rewards.

---

## 🔐 Privacy & Data Storage

Your data matters.

LeetCoin Guardian is designed around local data storage.

- User information is stored locally using Chrome Storage.
- No application backend is required.
- Coin transactions and check-in records remain under your browser's local extension storage.
- Users can export their information using the backup feature.
- Imported backups are validated before restoration.

**Your coding progress stays under your control.**

---

## 🎓 What I Learned

Building LeetCoin Guardian was a valuable learning experience.

Throughout development, I explored:

- Building Chrome Extensions using Manifest V3.
- Working with browser storage and background service workers.
- Scheduling alarms and handling desktop notifications.
- Managing dates, streak calculations and historical records.
- Developing interactive dashboards and data visualisations.
- Implementing backup and restore functionality.
- Debugging, testing and improving user interfaces.

One of the biggest takeaways was understanding how multiple independent features need to work together to create a reliable application.

---

## 🔮 Future Improvements

Some ideas that could make the project even better:

- Additional analytics and activity insights.
- More customisation options.
- Improved user experience based on feedback.
- Additional productivity features.

---

## 🤝 Feedback & Contributions

Suggestions, feedback and ideas for improvement are always welcome!

If you find an issue or have an idea that could make LeetCoin Guardian better, feel free to open an issue or contribute to the project.

---

## 👨‍💻 Developer

**Priyanshu Sheoran**

B.Tech Computer Science & Engineering Student

Interested in software development, problem-solving, AI and building practical applications.

---

## ⭐ Support

If you find LeetCoin Guardian useful or interesting, consider giving this repository a ⭐ on GitHub.

Every bit of feedback and support is appreciated!

---

\<p align="center">   \<b>Built with curiosity, code and a little consistency. 🚀\</b>   \<br/>   \<i>LeetCoin Guardian — Never miss a check-in. Keep your streak alive.\</i> \</p>
