(function (global) {
  "use strict";

  function isValidTime(value) {
    if (typeof value !== "string") return false;
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    return Boolean(match);
  }

  function formatTime(time) {
    if (!isValidTime(time)) return "9:00 AM";
    const [hour, minute] = time.split(":").map(Number);
    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
  }

  function getNextReminderDate(time) {
    if (!isValidTime(time)) time = "09:00";
    const [hour, minute] = time.split(":").map(Number);
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
    if (next.getTime() <= now.getTime()) {
      next.setDate(next.getDate() + 1);
    }
    return next;
  }

  async function saveReminderSettings(enabled, time) {
    if (!isValidTime(time)) return { ok: false, message: "Choose a valid reminder time." };
    await global.LeetCoinStorage.updateSettings({
      reminderEnabled: Boolean(enabled),
      reminderTime: time
    });

    if (global.chrome?.runtime?.sendMessage) {
      await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "refreshReminder" }, () => {
          void chrome.runtime.lastError;
          resolve();
        });
      });
    }
    return { ok: true, message: "Reminder settings saved." };
  }

  global.LeetCoinReminders = {
    isValidTime,
    formatTime,
    getNextReminderDate,
    saveReminderSettings
  };
})(typeof window !== "undefined" ? window : globalThis);
