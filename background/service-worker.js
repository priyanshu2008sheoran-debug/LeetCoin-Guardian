const STORAGE_KEY = "leetCoinGuardian";
const REMINDER_ALARM = "leetCoinDailyReminder";
const NOTIFICATION_ID = "leetCoinDailyReminderNotification";
let schedulingQueue = Promise.resolve();
let lastAlarmExecutionKey = "";

const DEFAULT_DATA = {
  version: 1,
  settings: {
    reminderTime: "09:00",
    reminderEnabled: true,
    theme: "dark",
    goalTarget: 6000,
    goalName: "Premium Subscription",
    dailyEarning: 1
  },
  checkIns: [],
  transactions: [],
  backupMeta: {
    lastExportAt: null,
    lastImportAt: null
  }
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

async function getData() {
  let stored;
  try {
    stored = await chrome.storage.local.get(STORAGE_KEY);
  } catch (error) {
    console.error("[REMINDER] ERROR loading storage:", error);
    return clone(DEFAULT_DATA);
  }
  if (!stored[STORAGE_KEY]) {
    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: clone(DEFAULT_DATA) });
    } catch (error) {
      console.error("[REMINDER] ERROR initializing storage:", error);
    }
    return clone(DEFAULT_DATA);
  }

  const data = stored[STORAGE_KEY];
  data.settings = {
    ...clone(DEFAULT_DATA.settings),
    ...(data.settings && typeof data.settings === "object" ? data.settings : {})
  };
  data.checkIns = Array.isArray(data.checkIns) ? data.checkIns : [];
  data.transactions = Array.isArray(data.transactions) ? data.transactions : [];
  data.backupMeta = {
    ...clone(DEFAULT_DATA.backupMeta),
    ...(data.backupMeta && typeof data.backupMeta === "object" ? data.backupMeta : {})
  };
  if (!validTime(data.settings.reminderTime)) data.settings.reminderTime = "09:00";
  if (typeof data.settings.reminderEnabled !== "boolean") data.settings.reminderEnabled = true;
  console.info("[REMINDER] Settings loaded", {
    localDate: localDateKey(),
    localTime: new Date().toString(),
    reminderEnabled: data.settings.reminderEnabled,
    reminderTime: data.settings.reminderTime
  });
  return data;
}

function getTodayCheckIns(data) {
  const dates = new Set(data.checkIns || []);
  for (const transaction of data.transactions || []) {
    if (transaction && typeof transaction.date === "string") dates.add(transaction.date);
  }
  return dates;
}

async function clearReminderAlarm() {
  try {
    const cleared = await chrome.alarms.clear(REMINDER_ALARM);
    if (!cleared) {
      console.info("[REMINDER] Daily alarm was already absent");
    }
  } catch (error) {
    console.error("[REMINDER] ERROR clearing daily alarm:", error);
  }
}

async function scheduleReminder() {
  const queuedOperation = schedulingQueue.then(async () => {
    const data = await getData();
    if (!data.settings.reminderEnabled) {
      await clearReminderAlarm();
      console.info("[REMINDER] Disabled: daily alarm cleared", {
        alarmName: REMINDER_ALARM,
        localDate: localDateKey(),
        localTime: new Date().toString()
      });
      return false;
    }

    const [hour, minute] = data.settings.reminderTime.split(":").map(Number);
    const now = new Date();
    const next = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      minute,
      0,
      0
    );
    if (next.getTime() <= now.getTime()) {
      next.setDate(next.getDate() + 1);
    }
    console.info("[REMINDER] Saved time", {
      reminderTime: data.settings.reminderTime,
      localDate: localDateKey(now),
      localTime: now.toString()
    });
    console.info("[REMINDER] Calculated next timestamp", {
      timestamp: next.getTime(),
      scheduledDate: next.toString(),
      scheduledInMilliseconds: next.getTime() - now.getTime()
    });

    let existing = null;
    try {
      existing = await chrome.alarms.get(REMINDER_ALARM);
    } catch (error) {
      console.error("[REMINDER] ERROR reading existing alarm:", error);
    }

    const tolerance = 60000;
    if (
      existing &&
      existing.scheduledTime &&
      Math.abs(existing.scheduledTime - next.getTime()) <= tolerance
    ) {
      console.info("[REMINDER] Alarm already matches requested schedule", {
        alarmName: REMINDER_ALARM,
        scheduledTime: existing.scheduledTime,
        scheduledDate: new Date(existing.scheduledTime).toString()
      });
      return true;
    }

    try {
      await chrome.alarms.create(REMINDER_ALARM, { when: next.getTime() });
    } catch (error) {
      console.error("[REMINDER] ERROR creating alarm:", error);
      return false;
    }

    let scheduled = null;
    try {
      scheduled = await chrome.alarms.get(REMINDER_ALARM);
    } catch (error) {
      console.error("[REMINDER] ERROR reading created alarm:", error);
    }
    if (!scheduled) {
      let allAlarms = [];
      try {
        allAlarms = await chrome.alarms.getAll();
      } catch (error) {
        console.error("[REMINDER] ERROR listing alarms after verification failure:", error);
      }
      console.error("[REMINDER] ERROR alarm not found after creation", {
        alarmName: REMINDER_ALARM,
        allAlarms
      });
      return false;
    }

    console.info("[REMINDER] Alarm created", {
      alarmName: REMINDER_ALARM,
      scheduledTime: scheduled.scheduledTime,
      scheduledDate: new Date(scheduled.scheduledTime).toString(),
      scheduledInMilliseconds: scheduled.scheduledTime - Date.now()
    });
    try {
      const allAlarms = await chrome.alarms.getAll();
      console.info("[REMINDER] Alarm reconciliation", {
        alarmNames: allAlarms.map((alarm) => alarm.name),
        dailyAlarm: allAlarms.find((alarm) => alarm.name === REMINDER_ALARM) || null,
        localDate: localDateKey(),
        localTime: new Date().toString()
      });
    } catch (error) {
      console.error("[REMINDER] ERROR listing alarms:", error);
    }
    return true;
  });

  schedulingQueue = queuedOperation.catch((error) => {
    console.error("[REMINDER] ERROR scheduling queue:", error);
  });
  return schedulingQueue;
}

function createNotification(id, options) {
  return new Promise((resolve) => {
    chrome.notifications.create(id, options, (createdId) => {
      const error = chrome.runtime.lastError;
      if (error) {
        console.error("[REMINDER] ERROR notification creation:", error.message);
        resolve({ ok: false, error: error.message });
        return;
      }
      console.info("[REMINDER] Notification successfully created", {
        notificationId: createdId,
        localDate: localDateKey(),
        localTime: new Date().toString()
      });
      resolve({ ok: true, id: createdId });
    });
  });
}

function getNotificationIconUrl() {
  return chrome.runtime.getURL("assets/icons/icon128.png");
}

async function executeReminder(alarmName) {
  const data = await getData();
  if (!data.settings.reminderEnabled) {
    console.info("[REMINDER] Notification suppressed", {
      reason: "reminders disabled",
      localDate: localDateKey(),
      localTime: new Date().toString()
    });
    return;
  }

  const today = localDateKey();
  const completedToday = getTodayCheckIns(data).has(today);
  console.info("[REMINDER] Checking today's check-in", {
    alarmName,
    today,
    todayCheckInComplete: completedToday
  });

  if (!completedToday) {
    console.info("[REMINDER] Notification requested", {
      notificationId: NOTIFICATION_ID,
      localDate: today,
      localTime: new Date().toString()
    });
    const result = await createNotification(NOTIFICATION_ID, {
      type: "basic",
      iconUrl: getNotificationIconUrl(),
      title: "LeetCoin Guardian",
      message: "Your daily LeetCode check-in is waiting. Keep your streak alive!",
      priority: 1
    });
    if (!result.ok) {
      console.error("[REMINDER] ERROR notification request failed:", result.error);
    }
  } else {
    console.info("[REMINDER] Notification suppressed", {
      reason: "today's check-in is complete",
      today,
      localTime: new Date().toString()
    });
  }

  const rescheduled = await scheduleReminder();
  console.info("[REMINDER] Next alarm scheduled", {
    result: rescheduled,
    localDate: localDateKey(),
    localTime: new Date().toString()
  });
}

async function handleReminderAlarm(alarm) {
  if (alarm.name !== REMINDER_ALARM) return;
  console.info("[REMINDER] Alarm event received", {
    alarmName: alarm.name,
    scheduledTime: alarm.scheduledTime
      ? new Date(alarm.scheduledTime).toString()
      : null
  });
  const executionKey = `${localDateKey()}-${alarm.scheduledTime || alarm.name}`;
  if (lastAlarmExecutionKey === executionKey) {
    console.info("[REMINDER] Notification suppressed", {
      reason: "duplicate alarm execution",
      localDate: localDateKey(),
      localTime: new Date().toString()
    });
    return;
  }
  lastAlarmExecutionKey = executionKey;
  await executeReminder(alarm.name);
}

chrome.runtime.onInstalled.addListener(() => {
  scheduleReminder().catch((error) => {
    console.error("[REMINDER] ERROR on install scheduling:", error);
  });
});

chrome.runtime.onStartup.addListener(() => {
  scheduleReminder().catch((error) => {
    console.error("[REMINDER] ERROR on startup scheduling:", error);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "refreshReminder") {
    scheduleReminder()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        console.error("[REMINDER] ERROR refreshing reminder:", error);
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }
  return false;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== REMINDER_ALARM) {
    console.info("[REMINDER] Ignoring unrelated alarm", {
      alarmName: alarm.name
    });
    return;
  }
  handleReminderAlarm(alarm).catch((error) => {
    console.error("[REMINDER] ERROR alarm handler:", error);
  });
});

chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId !== NOTIFICATION_ID) return;
  chrome.tabs.create({ url: "https://leetcode.com/" });
});

scheduleReminder().catch((error) => {
  console.error("LeetCoin Guardian failed initial reminder scheduling:", error);
});
