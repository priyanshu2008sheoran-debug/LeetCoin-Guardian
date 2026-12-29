(function () {
  "use strict";

  const storage = window.LeetCoinStorage;
  const tracker = window.LeetCoinTracker;
  const streakTracker = window.LeetCoinStreak;
  const reminders = window.LeetCoinReminders;
  const analytics = window.LeetCoinAnalytics;
  const goals = window.LeetCoinGoals;
  const backup = window.LeetCoinBackup;
  const DEFAULT_THEME = "dark";
  let calendarOffset = 0;
  let calendarCompletedDates = [];
  let streakCalendarYear = new Date().getFullYear();
  let streakCalendarMonth = new Date().getMonth();
  let selectedStreakDate = formatDateKey(new Date());

  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function applyTheme(theme) {
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
  }

  if (window.matchMedia) {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    if (typeof systemTheme.addEventListener === "function") {
      systemTheme.addEventListener("change", async () => {
        const data = await storage.getData();
        if (data.settings.theme === "system") applyTheme("system");
      });
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
  }

  function switchView(viewName) {
    const validViews = ["dashboard", "analytics", "calendar", "history", "goals", "settings"];
    const target = validViews.includes(viewName) ? viewName : "dashboard";

    document.querySelectorAll("[data-view-panel]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.viewPanel === target);
    });
    document.querySelectorAll("[data-nav]").forEach((item) => {
      item.classList.toggle("active", item.dataset.nav === target);
    });

    const mainContent = document.querySelector(".main-content");
    if (mainContent) mainContent.scrollTo({ top: 0, behavior: "smooth" });
    if (target === "calendar") renderStreakCalendar();
  }

  function renderCalendar(year, month, completedDates = []) {
    const title = document.getElementById("calendarTitle");
    const grid = document.getElementById("calendarGrid");
    if (!title || !grid) return;

    const date = new Date(year, month, 1);
    title.textContent = date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    grid.replaceChildren();

    const mondayOffset = (date.getDay() + 6) % 7;
    for (let i = 0; i < mondayOffset; i++) {
      const empty = document.createElement("span");
      empty.className = "calendar-day empty";
      grid.appendChild(empty);
    }

    const todayKey = formatDateKey(new Date());
    const days = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= days; day++) {
      const key = formatDateKey(new Date(year, month, day));
      const cell = document.createElement("span");
      cell.textContent = String(day);
      cell.className = "calendar-day";
      if (key === todayKey) cell.classList.add("today");
      if (completedDates.includes(key)) cell.classList.add("completed");
      else if (key < todayKey) cell.classList.add("missed");
      grid.appendChild(cell);
    }
  }

  function renderWeeklyChart(transactions = []) {
    const chart = document.getElementById("activityChart");
    if (!chart) return;
    chart.replaceChildren();
    const labels = ["M", "T", "W", "T", "F", "S", "S"];
    const today = new Date();
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const amounts = labels.map((_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const key = tracker.getDateKey(date);
      return transactions
        .filter((record) => record.date === key)
        .reduce((sum, record) => sum + Number(record.amount || 0), 0);
    });
    const maxAmount = Math.max(1, ...amounts);

    labels.forEach((label, index) => {
      const column = document.createElement("div");
      column.className = "bar-column";
      if (index === ((today.getDay() + 6) % 7)) column.classList.add("current");
      const height = amounts[index] > 0
        ? Math.max(12, Math.round((amounts[index] / maxAmount) * 58))
        : 3;
      column.innerHTML =
        `<div class="bar-track"><div class="bar-fill"></div></div><span>${label}</span>`;
      chart.appendChild(column);
      column.querySelector(".bar-fill").style.height = `${height}px`;
    });
  }

  function formatSelectedDate(dateKey) {
    if (!storage.isValidDateKey(dateKey)) return "Selected date";
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  async function renderStreakCalendar() {
    if (!storage) return;
    const data = await storage.getData();
    const checkIns = streakTracker
      ? streakTracker.getCheckInDates(data.checkIns, data.transactions)
      : [...new Set([...(data.checkIns || []), ...data.transactions.map((record) => record.date)])];
    const checkInSet = new Set(checkIns);
    const todayKey = storage.getLocalDateKey();
    const title = document.getElementById("streakCalendarTitle");
    const grid = document.getElementById("streakCalendarGrid");
    if (!title || !grid) return;

    const monthDate = new Date(streakCalendarYear, streakCalendarMonth, 1);
    title.textContent = monthDate.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric"
    });
    grid.replaceChildren();

    const mondayOffset = (monthDate.getDay() + 6) % 7;
    for (let index = 0; index < mondayOffset; index++) {
      const empty = document.createElement("button");
      empty.type = "button";
      empty.className = "streak-calendar-day empty";
      empty.disabled = true;
      grid.appendChild(empty);
    }

    const daysInMonth = new Date(streakCalendarYear, streakCalendarMonth + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = storage.getLocalDateKey(
        new Date(streakCalendarYear, streakCalendarMonth, day)
      );
      const button = document.createElement("button");
      button.type = "button";
      button.className = "streak-calendar-day";
      button.textContent = String(day);
      button.dataset.date = dateKey;
      button.setAttribute("aria-label", formatSelectedDate(dateKey));

      if (checkInSet.has(dateKey)) button.classList.add("completed");
      else if (dateKey < todayKey) button.classList.add("missed");
      else if (dateKey > todayKey) button.classList.add("future");
      if (dateKey === todayKey) button.classList.add("today");
      if (dateKey === selectedStreakDate) button.classList.add("selected");

      button.addEventListener("click", () => {
        selectedStreakDate = dateKey;
        renderStreakCalendar();
      });
      grid.appendChild(button);
    }

    const monthPrefix = `${streakCalendarYear}-${String(streakCalendarMonth + 1).padStart(2, "0")}`;
    const completedCount = checkIns.filter((date) => date.startsWith(monthPrefix)).length;
    let missedCount = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = storage.getLocalDateKey(
        new Date(streakCalendarYear, streakCalendarMonth, day)
      );
      if (dateKey < todayKey && !checkInSet.has(dateKey)) missedCount++;
    }

    const currentStreak = streakTracker
      ? streakTracker.getConsecutiveStreak(data.checkIns, new Date(), data.transactions)
      : 0;
    const longestStreak = streakTracker
      ? streakTracker.getLongestStreak(data.checkIns, data.transactions)
      : 0;
    document.getElementById("calendarCurrentStreak").textContent =
      `${currentStreak} ${currentStreak === 1 ? "day" : "days"}`;
    document.getElementById("calendarLongestStreak").textContent =
      `${longestStreak} ${longestStreak === 1 ? "day" : "days"}`;
    document.getElementById("calendarCompletedCount").textContent =
      `${completedCount} ${completedCount === 1 ? "day" : "days"}`;
    document.getElementById("calendarMissedCount").textContent =
      `${missedCount} ${missedCount === 1 ? "day" : "days"}`;

    renderSelectedStreakDate(data, checkInSet);
  }

  function renderSelectedStreakDate(data, checkInSet) {
    const title = document.getElementById("selectedDateTitle");
    const status = document.getElementById("selectedDateStatus");
    const details = document.getElementById("selectedDateDetails");
    if (!title || !status || !details) return;

    title.textContent = formatSelectedDate(selectedStreakDate);
    const todayKey = storage.getLocalDateKey();
    const completed = checkInSet.has(selectedStreakDate);
    status.className = "selected-date-status";
    details.replaceChildren();

    if (completed) {
      status.classList.add("completed");
      status.textContent = "Check-in completed.";
      const records = data.transactions.filter((record) => record.date === selectedStreakDate);
      const coinTotal = records.reduce((sum, record) => sum + Number(record.amount || 0), 0);
      if (records.length) {
        const amount = document.createElement("strong");
        amount.textContent = `+${coinLabel(coinTotal)}`;
        const recordCount = document.createElement("span");
        recordCount.textContent = `${records.length} ${records.length === 1 ? "transaction" : "transactions"} recorded`;
        details.append(amount, recordCount);
      } else {
        details.textContent = "Completed check-in date from the existing check-in record.";
      }
    } else if (selectedStreakDate < todayKey) {
      status.classList.add("missed");
      status.textContent = "Missed day. No check-in was recorded.";
    } else if (selectedStreakDate === todayKey) {
      status.textContent = "Today. No check-in has been recorded yet.";
    } else {
      status.textContent = "Future date. No check-in recorded.";
    }
  }

  async function initialize() {
    const data = storage ? await storage.getData() : null;
    const preference = data?.settings?.theme || DEFAULT_THEME;
    applyTheme(preference);
    document.getElementById("dashboardGreeting").textContent = getLocalGreeting();
    renderCalendar(new Date().getFullYear(), new Date().getMonth());
    renderWeeklyChart();

    if (storage) {
      await refreshStoredData();
      await renderStreakCalendar();
    }

    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.classList.toggle("active", button.dataset.themeChoice === preference);
    });

    document.getElementById("analyticsFilter").addEventListener("change", async () => {
      const data = await storage.getData();
      await renderAnalytics(data);
    });
    await initializeReminderSettings();
  }

  async function initializeReminderSettings() {
    if (!storage || !reminders) return;
    const data = await storage.getData();
    const enabled = data.settings.reminderEnabled !== false;
    const time = reminders.isValidTime(data.settings.reminderTime)
      ? data.settings.reminderTime
      : "09:00";
    const toggle = document.getElementById("reminderToggle");
    const timeInput = document.getElementById("reminderTime");
    const savedTime = document.getElementById("savedReminderTime");
    const status = document.getElementById("reminderStatus");

    toggle.classList.toggle("on", enabled);
    toggle.setAttribute("aria-checked", String(enabled));
    timeInput.value = time;
    timeInput.disabled = !enabled;
    savedTime.textContent = `Saved: ${reminders.formatTime(time)}`;
    status.textContent = enabled ? "ON" : "OFF";
  }

  async function saveReminderSettings(enabled, time) {
    const confirmation = document.getElementById("reminderConfirmation");
    const result = await reminders.saveReminderSettings(enabled, time);
    confirmation.textContent = result.message;
    confirmation.style.color = result.ok ? "var(--green)" : "#f28b8b";
    if (result.ok) await initializeReminderSettings();
  }

  function formatDisplayDate(dateKey) {
    if (!storage.isValidDateKey(dateKey)) return "Unknown date";
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function coinLabel(amount) {
    const value = Number(amount) || 0;
    return `${value.toLocaleString()} ${value === 1 ? "coin" : "coins"}`;
  }

  function getLocalGreeting(date = new Date()) {
    const hour = date.getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    if (hour >= 17 && hour < 21) return "Good evening";
    return "Good night";
  }

  function renderVerticalChart(container, series, labelKey, valueKey, maxLabels = 7) {
    if (!container) return;
    container.replaceChildren();
    const visible = series.length > maxLabels
      ? series.filter((_, index) => index % Math.ceil(series.length / maxLabels) === 0)
      : series;
    const max = Math.max(1, ...visible.map((item) => Number(item[valueKey] || 0)));
    visible.forEach((item) => {
      const value = Number(item[valueKey] || 0);
      const height = value > 0 ? Math.max(10, Math.round((value / max) * 70)) : 3;
      const column = document.createElement("div");
      column.className = "chart-column";
      column.innerHTML = `<div class="chart-bar-track"><div class="chart-bar"></div></div><span></span>`;
      column.querySelector(".chart-bar").style.height = `${height}px`;
      let label = item[labelKey];
      if (labelKey === "month") label = label.split("-")[1];
      if (labelKey === "date") label = label.slice(5);
      column.querySelector("span").textContent = label;
      container.appendChild(column);
    });
  }

  async function renderAnalytics(data) {
    if (!analytics) return;
    const filter = document.getElementById("analyticsFilter")?.value || "7";
    const filtered = analytics.getFilteredTransactions(data.transactions, filter);
    const currentStreak = streakTracker
      ? streakTracker.getConsecutiveStreak(data.checkIns, new Date(), data.transactions)
      : 0;
    const longestStreak = streakTracker
      ? streakTracker.getLongestStreak(data.checkIns, data.transactions)
      : 0;
    const summary = analytics.calculateSummary(filtered, data.checkIns, currentStreak, longestStreak);
    const week = analytics.getDailySeries(filtered);
    const year = new Date().getFullYear();
    const months = analytics.getMonthlySeries(data.transactions, year);
    const activity = analytics.getActivitySeries(filtered, new Date(), filter);
    const best = analytics.getBestMonth(data.transactions);

    document.getElementById("analyticsTotalCoins").textContent = coinLabel(summary.totalCoins);
    document.getElementById("analyticsTotalCheckIns").textContent = String(summary.totalCheckIns);
    document.getElementById("analyticsCurrentStreak").textContent =
      `${summary.currentStreak} ${summary.currentStreak === 1 ? "day" : "days"}`;
    document.getElementById("analyticsLongestStreak").textContent =
      `${summary.longestStreak} ${summary.longestStreak === 1 ? "day" : "days"}`;
    document.getElementById("analyticsAverageCoins").textContent =
      `${summary.averageCoins.toFixed(1)} ${Math.abs(summary.averageCoins - 1) < 0.05 ? "coin" : "coins"}`;

    if (best) {
      const [bestYear, bestMonth] = best.month.split("-");
      const monthName = new Date(Number(bestYear), Number(bestMonth) - 1, 1)
        .toLocaleDateString(undefined, { month: "short", year: "numeric" });
      document.getElementById("analyticsBestMonth").textContent = `${monthName} — ${coinLabel(best.coins)}`;
    } else {
      document.getElementById("analyticsBestMonth").textContent = "None";
    }

    const weeklyTotal = week.reduce((sum, item) => sum + item.coins, 0);
    const monthlyTotal = months.reduce((sum, item) => sum + item.coins, 0);
    document.getElementById("analyticsWeeklyTotal").textContent =
      `${coinLabel(weeklyTotal)} this week`;
    document.getElementById("analyticsMonthlyTotal").textContent =
      `${coinLabel(monthlyTotal)} this year`;
    document.getElementById("analyticsActivityCount").textContent =
      `${summary.totalCheckIns} ${summary.totalCheckIns === 1 ? "check-in" : "check-ins"}`;

    renderVerticalChart(document.getElementById("dailyCoinChart"), week, "date", "coins", 7);
    renderVerticalChart(document.getElementById("monthlyCoinChart"), months, "month", "coins", 12);

    const activityContainer = document.getElementById("activityLineChart");
    activityContainer.replaceChildren();
    const activityMax = Math.max(1, ...activity.map((item) => item.count));
    activity.forEach((item) => {
      const dot = document.createElement("span");
      dot.className = "activity-dot";
      dot.style.height = `${item.count > 0 ? Math.max(10, Math.round((item.count / activityMax) * 62)) : 3}px`;
      dot.title = `${item.date}: ${item.count} transaction${item.count === 1 ? "" : "s"}`;
      activityContainer.appendChild(dot);
    });
  }

  async function renderGoals(data) {
    if (!goals) return;
    const goalSettings = data.settings.goals || {};
    document.querySelectorAll(".goal-setting-card").forEach((card) => {
      const type = card.dataset.goalType;
      const setting = goals.normalizeGoalSetting(goalSettings[type]);
      const status = goals.getGoalStatus(data.transactions, setting, type);
      const toggle = card.querySelector(".goal-toggle");
      const input = card.querySelector(".goal-target-input");

      toggle.classList.toggle("on", setting.enabled);
      toggle.setAttribute("aria-checked", String(setting.enabled));
      input.value = setting.target > 0 ? String(setting.target) : "";

      card.querySelector(".goal-current").textContent = coinLabel(status.current);
      card.querySelector(".goal-percentage").textContent =
        status.target > 0 ? `${status.percentage.toFixed(1)}%` : "0%";
      card.querySelector(".goal-progress-fill").style.width = `${status.percentage}%`;
      card.querySelector(".goal-remaining").textContent =
        `${coinLabel(status.remaining)} remaining`;
      const complete = card.querySelector(".goal-complete");
      complete.textContent = status.completed ? "Completed" : (setting.enabled ? "In progress" : "Disabled");
      complete.classList.toggle("completed", status.completed);

      toggle.onclick = async () => {
        const target = Number(input.value);
        if (!toggle.classList.contains("on") && (!Number.isSafeInteger(target) || target <= 0)) {
          showToast("Enter a positive whole-number target first.");
          return;
        }
        const result = await goals.saveGoal(type, !toggle.classList.contains("on"), target || 0);
        if (!result.ok) {
          showToast(result.message);
          return;
        }
        await refreshStoredData();
        showToast(result.message);
      };

      card.querySelector(".goal-save").onclick = async () => {
        const result = await goals.saveGoal(type, toggle.classList.contains("on"), input.value);
        if (!result.ok) {
          showToast(result.message);
          return;
        }
        await refreshStoredData();
        showToast(result.message);
      };
    });
  }

  async function refreshStoredData() {
    const data = await storage.getData();
    const transactions = tracker ? tracker.getSortedRecords(data.transactions) : data.transactions;
    const totalCoins = storage.calculateTotalCoins(data.transactions);
    const monthlyCoins = tracker ? tracker.getMonthlyTotal(data.transactions) : 0;
    const latest = transactions[0] || null;

    const currentStreak = tracker
      ? (streakTracker
          ? streakTracker.getConsecutiveStreak(data.checkIns, new Date(), data.transactions)
          : tracker.getConsecutiveStreak(data.checkIns))
      : 0;
    const longestStreak = tracker
      ? (streakTracker
          ? streakTracker.getLongestStreak(data.checkIns, data.transactions)
          : tracker.getLongestStreak(data.checkIns))
      : 0;
    const target = Number(data.settings.goalTarget || 6000);
    const remaining = Math.max(0, target - totalCoins);
    const progress = target > 0
      ? Math.min(100, Math.max(0, (totalCoins / target) * 100))
      : 0;

    document.getElementById("totalCoins").textContent = totalCoins.toLocaleString();
    document.getElementById("coinUnit").textContent = totalCoins === 1 ? "coin" : "coins";
    document.getElementById("monthlyCoins").textContent = monthlyCoins.toLocaleString();
    document.getElementById("monthlyCoinUnit").textContent =
      monthlyCoins === 1 ? "coin" : "coins";
    document.getElementById("goalTarget").textContent =
      `${target.toLocaleString()} coins`;
    document.getElementById("goalCoins").textContent = coinLabel(totalCoins);
    document.getElementById("goalRemaining").textContent =
      `${remaining.toLocaleString()} ${remaining === 1 ? "coin" : "coins"} remaining`;
    document.getElementById("goalPercent").textContent =
      totalCoins > 0 && target > 0
        ? `${progress.toFixed(1)}%`
        : "0%";
    document.getElementById("goalProgress").style.width = `${progress}%`;
    document.getElementById("currentStreak").textContent = String(currentStreak);
    document.getElementById("streakUnit").textContent =
      currentStreak === 1 ? "day" : "days";
    document.getElementById("longestStreak").textContent =
      `${longestStreak} ${longestStreak === 1 ? "day" : "days"}`;
    document.getElementById("totalCheckIns").textContent =
      `${data.checkIns.length} check-in ${data.checkIns.length === 1 ? "day" : "days"}`;
    document.getElementById("latestCheckIn").textContent =
      latest ? `Latest ${formatDisplayDate(latest.date)}` : "No check-ins yet";

    const todayKey = storage.getLocalDateKey();
    const todayStatus = document.getElementById("todayStatus");
    const markedToday = data.checkIns.includes(todayKey);
    todayStatus.className = `status-pill ${markedToday ? "completed" : "pending"}`;
    todayStatus.innerHTML = `<span></span> ${markedToday ? "Completed" : "Pending"}`;

    const markCheckInButton = document.getElementById("markCheckIn");
    markCheckInButton.disabled = markedToday;
    markCheckInButton.classList.toggle("completed", markedToday);
    markCheckInButton.innerHTML = markedToday
      ? `<svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg> Checked In Today`
      : `<svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg> Mark as Checked In`;

    const calendarDate = new Date();
    calendarDate.setDate(1);
    calendarDate.setMonth(calendarDate.getMonth() + calendarOffset);
    renderCalendar(calendarDate.getFullYear(), calendarDate.getMonth(), data.checkIns);
    renderWeeklyChart(data.transactions);
    calendarCompletedDates = [...data.checkIns];

    renderRecentTransactions(transactions);
    renderHistory(transactions);
    await renderAnalytics(data);
    await renderGoals(data);
    await renderStreakCalendar();
  }

  function renderRecentTransactions(transactions) {
    const list = document.getElementById("transactionList");
    if (!transactions.length) {
      list.innerHTML =
        '<div class="empty-state"><span class="empty-icon">LC</span><p>No recorded rewards yet</p><small>Your confirmed +1 check-ins will appear here.</small></div>';
      return;
    }

    list.innerHTML = transactions.slice(0, 4).map((record) =>
      `<div class="transaction-row">
        <div class="transaction-info"><span class="coin-badge">LC</span><span class="transaction-date">${formatDisplayDate(record.date)}</span></div>
        <span class="transaction-amount">+${coinLabel(record.amount)}</span>
      </div>`
    ).join("");
  }

  function renderHistory(transactions) {
    const list = document.getElementById("historyList");
    document.getElementById("historyCount").textContent =
      `${transactions.length} ${transactions.length === 1 ? "record" : "records"}`;

    if (!transactions.length) {
      list.innerHTML =
        '<div class="history-empty"><div><span class="coin-badge">LC</span><p>No recorded rewards yet.</p></div></div>';
      return;
    }

    list.innerHTML = transactions.map((record) =>
      `<div class="history-row" data-record-id="${record.id}">
        <div class="history-record"><strong>${formatDisplayDate(record.date)}</strong><span>Manually confirmed record</span></div>
        <span class="history-amount">+${coinLabel(record.amount)}</span>
        <div class="history-actions">
          <button class="history-action" type="button" data-edit-record="${record.id}">Edit</button>
          <button class="history-action delete" type="button" data-delete-record="${record.id}">Delete</button>
        </div>
      </div>`
    ).join("");

    list.querySelectorAll("[data-edit-record]").forEach((button) => {
      button.addEventListener("click", () => openRecordDialog(button.dataset.editRecord));
    });
    list.querySelectorAll("[data-delete-record]").forEach((button) => {
      button.addEventListener("click", () => openDeleteDialog(button.dataset.deleteRecord));
    });
  }

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  document.getElementById("openLeetCode").addEventListener("click", () => {
    chrome.tabs.create({ url: "https://leetcode.com/" });
  });

  async function openRecordDialog(recordId = "") {
    const dialog = document.getElementById("recordDialog");
    const title = document.getElementById("recordDialogTitle");
    const idField = document.getElementById("recordId");
    const amountField = document.getElementById("recordAmount");
    const dateField = document.getElementById("recordDate");
    const errorField = document.getElementById("recordError");
    errorField.textContent = "";

    if (recordId) {
      const data = await storage.getData();
      const record = data.transactions.find((item) => item.id === recordId);
      if (!record) {
        showToast("The coin record could not be found.");
        return;
      }
      title.textContent = "Edit coins";
      idField.value = record.id;
      amountField.value = String(record.amount);
      dateField.value = record.date;
    } else {
      title.textContent = "Add coins";
      idField.value = "";
      amountField.value = "1";
      dateField.value = storage.getLocalDateKey();
    }
    dialog.showModal();
  }

  async function openDeleteDialog(recordId) {
    const data = await storage.getData();
    const record = data.transactions.find((item) => item.id === recordId);
    if (!record) {
      showToast("The coin record could not be found.");
      return;
    }
    document.getElementById("deleteId").value = record.id;
    document.getElementById("deleteCopy").textContent =
      `${coinLabel(record.amount)} from ${formatDisplayDate(record.date)} will be permanently removed.`;
    document.getElementById("deleteDialog").showModal();
  }

  document.getElementById("openAddCoins").addEventListener("click", () => openRecordDialog());
  document.getElementById("historyAddCoins").addEventListener("click", () => openRecordDialog());

  document.getElementById("closeRecordDialog").addEventListener("click", () => {
    document.getElementById("recordDialog").close();
  });
  document.getElementById("cancelRecord").addEventListener("click", () => {
    document.getElementById("recordDialog").close();
  });
  document.getElementById("cancelDelete").addEventListener("click", () => {
    document.getElementById("deleteDialog").close();
  });

  document.getElementById("recordForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.getElementById("recordId").value;
    const amount = document.getElementById("recordAmount").value;
    const date = document.getElementById("recordDate").value;
    const result = id
      ? await tracker.editRecord(id, date, amount)
      : await tracker.addRecord(date, amount);

    if (!result.ok) {
      document.getElementById("recordError").textContent = result.message;
      showToast(result.message);
      return;
    }

    document.getElementById("recordDialog").close();
    await refreshStoredData();
    showToast(result.message);
  });

  document.getElementById("deleteForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.getElementById("deleteId").value;
    const result = await tracker.deleteRecord(id);
    document.getElementById("deleteDialog").close();
    if (!result.ok) {
      showToast(result.message);
      return;
    }
    await refreshStoredData();
    showToast(result.message);
  });

  document.getElementById("markCheckIn").addEventListener("click", async () => {
    const today = storage.getLocalDateKey();
    const result = await tracker.addRecord(today, 1);
    if (!result.ok) {
      showToast(result.message);
      return;
    }
    await refreshStoredData();
    showToast("Today's check-in was recorded.");
  });

  document.getElementById("themeQuickToggle").addEventListener("click", async () => {
    const current = document.documentElement.dataset.theme;
    const next = current === "light" ? "dark" : "light";
    applyTheme(next);
    if (storage) await storage.updateSettings({ theme: next });
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.classList.toggle("active", button.dataset.themeChoice === next);
    });
    showToast(`${next === "light" ? "Light" : "Dark"} theme enabled`);
  });

  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", async () => {
      const next = button.dataset.themeChoice;
      applyTheme(next);
      if (storage) await storage.updateSettings({ theme: next });
      document.querySelectorAll("[data-theme-choice]").forEach((option) => {
        option.classList.toggle("active", option === button);
      });
    });
  });

  document.getElementById("reminderToggle").addEventListener("click", async () => {
    const toggle = document.getElementById("reminderToggle");
    const enabled = toggle.getAttribute("aria-checked") !== "true";
    const time = document.getElementById("reminderTime").value;
    await saveReminderSettings(enabled, time);
  });

  document.getElementById("reminderTime").addEventListener("change", async (event) => {
    const enabled = document.getElementById("reminderToggle").getAttribute("aria-checked") === "true";
    await saveReminderSettings(enabled, event.target.value);
  });

  document.getElementById("exportBackup").addEventListener("click", async () => {
    const message = document.getElementById("backupMessage");
    if (!backup) {
      message.textContent = "Backup functionality is unavailable.";
      message.style.color = "#f28b8b";
      return;
    }
    const result = await backup.createBackup();
    message.textContent = result.message;
    message.style.color = result.ok ? "var(--green)" : "#f28b8b";
  });

  document.getElementById("selectBackup").addEventListener("click", () => {
    document.getElementById("backupFile").click();
  });

  let pendingRestore = null;
  document.getElementById("backupFile").addEventListener("change", async (event) => {
    const message = document.getElementById("backupMessage");
    const file = event.target.files && event.target.files[0];
    if (!file || !backup) return;
    const result = await backup.restoreBackup(file);
    event.target.value = "";
    if (!result.ok) {
      message.textContent = result.message;
      message.style.color = "#f28b8b";
      return;
    }
    pendingRestore = result.data;
    document.getElementById("restoreDialog").showModal();
  });

  document.getElementById("cancelRestore").addEventListener("click", () => {
    pendingRestore = null;
    document.getElementById("restoreDialog").close();
  });

  document.getElementById("restoreForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.getElementById("backupMessage");
    if (!pendingRestore) {
      document.getElementById("restoreDialog").close();
      return;
    }

    const saved = await storage.setData(pendingRestore);
    document.getElementById("restoreDialog").close();
    if (!saved) {
      message.textContent = "The backup could not replace existing data.";
      message.style.color = "#f28b8b";
      pendingRestore = null;
      return;
    }

    pendingRestore = null;
    applyTheme((await storage.getData()).settings.theme);
    await refreshStoredData();
    await initializeReminderSettings();
    if (chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: "refreshReminder" });
    }
    message.textContent = "Backup restored successfully.";
    message.style.color = "var(--green)";
  });


  document.getElementById("prevMonth").addEventListener("click", () => {
    calendarOffset--;
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() + calendarOffset);
    renderCalendar(date.getFullYear(), date.getMonth(), calendarCompletedDates);
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    calendarOffset++;
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() + calendarOffset);
    renderCalendar(date.getFullYear(), date.getMonth(), calendarCompletedDates);
  });

  document.getElementById("streakPrevMonth").addEventListener("click", () => {
    streakCalendarMonth--;
    if (streakCalendarMonth < 0) {
      streakCalendarMonth = 11;
      streakCalendarYear--;
    }
    const firstKey = storage.getLocalDateKey(
      new Date(streakCalendarYear, streakCalendarMonth, 1)
    );
    selectedStreakDate = firstKey;
    renderStreakCalendar();
  });
  document.getElementById("streakNextMonth").addEventListener("click", () => {
    streakCalendarMonth++;
    if (streakCalendarMonth > 11) {
      streakCalendarMonth = 0;
      streakCalendarYear++;
    }
    const firstKey = storage.getLocalDateKey(
      new Date(streakCalendarYear, streakCalendarMonth, 1)
    );
    selectedStreakDate = firstKey;
    renderStreakCalendar();
  });

  initialize();
})();
