(function (global) {
  "use strict";

  const STORAGE_KEY = "leetCoinGuardian";
  const DEFAULT_DATA = {
    version: 1,
    settings: {
      reminderTime: "09:00",
      reminderEnabled: true,
      theme: "dark",
      goalTarget: 6000,
      goalName: "Premium Subscription",
      dailyEarning: 1,
      goals: {
        daily: { enabled: false, target: 0 },
        weekly: { enabled: false, target: 0 },
        monthly: { enabled: false, target: 0 }
      }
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

  function normalizeGoalSetting(value) {
    const source = value && typeof value === "object" ? value : {};
    const target = Number(source.target);
    return {
      enabled: typeof source.enabled === "boolean" ? source.enabled : false,
      target: Number.isSafeInteger(target) && target > 0 ? target : 0
    };
  }

  function normalizeData(value) {
    const source = value && typeof value === "object" ? value : {};
    const settings = {
      ...clone(DEFAULT_DATA.settings),
      ...(source.settings && typeof source.settings === "object" ? source.settings : {})
    };
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(settings.reminderTime)) {
      settings.reminderTime = "09:00";
    }
    if (typeof settings.reminderEnabled !== "boolean") {
      settings.reminderEnabled = true;
    }
    if (!["dark", "light", "system"].includes(settings.theme)) {
      settings.theme = "dark";
    }
    const goalTarget = Number(settings.goalTarget);
    settings.goalTarget = Number.isSafeInteger(goalTarget) && goalTarget > 0
      ? goalTarget
      : 6000;
    if (typeof settings.goalName !== "string") settings.goalName = "Premium Subscription";
    const dailyEarning = Number(settings.dailyEarning);
    settings.dailyEarning = Number.isSafeInteger(dailyEarning) && dailyEarning > 0
      ? dailyEarning
      : 1;
    const goalSource = settings.goals && typeof settings.goals === "object" ? settings.goals : {};
    settings.goals = {
      daily: normalizeGoalSetting(goalSource.daily),
      weekly: normalizeGoalSetting(goalSource.weekly),
      monthly: normalizeGoalSetting(goalSource.monthly)
    };
    const seenDates = new Set();
    const transactions = [];

    if (Array.isArray(source.transactions)) {
      source.transactions.forEach((item) => {
        if (!item || typeof item !== "object") return;
        const date = isValidDateKey(item.date) ? item.date : null;
        const amount = Number(item.amount);
        if (!date || !Number.isInteger(amount) || amount <= 0 || seenDates.has(date)) return;
        seenDates.add(date);
        transactions.push({
          id: typeof item.id === "string" && item.id ? item.id : `${date}-${cryptoSafeId()}`,
          date,
          amount,
          createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
          updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString()
        });
      });
    }

    const transactionDates = transactions
      .map((item) => item.date)
      .filter((date, index, all) => all.indexOf(date) === index)
      .sort();
    const legacyCheckIns = Array.isArray(source.checkIns)
      ? source.checkIns.filter(isValidDateKey)
      : [];
    const checkIns = transactionDates
      .concat(legacyCheckIns)
      .filter((date, index, all) => all.indexOf(date) === index)
      .sort();

    return {
      version: 1,
      settings,
      checkIns,
      transactions,
      backupMeta: { ...clone(DEFAULT_DATA.backupMeta), ...(source.backupMeta && typeof source.backupMeta === "object" ? source.backupMeta : {}) }
    };
  }

  function isValidDateKey(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  function cryptoSafeId() {
    if (global.crypto?.randomUUID) return global.crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  async function getData() {
    if (!global.chrome?.storage?.local) return clone(DEFAULT_DATA);
    try {
      const stored = await chrome.storage.local.get(STORAGE_KEY);
      if (!stored[STORAGE_KEY]) {
        await chrome.storage.local.set({ [STORAGE_KEY]: clone(DEFAULT_DATA) });
        return clone(DEFAULT_DATA);
      }
      return normalizeData(stored[STORAGE_KEY]);
    } catch (error) {
      console.warn("LeetCoin Guardian could not read local storage:", error);
      return clone(DEFAULT_DATA);
    }
  }

  async function setData(data) {
    if (!global.chrome?.storage?.local) return false;
    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: normalizeData(data) });
      return true;
    } catch (error) {
      console.warn("LeetCoin Guardian could not write local storage:", error);
      return false;
    }
  }

  async function updateSettings(patch) {
    const data = await getData();
    data.settings = { ...data.settings, ...patch };
    await setData(data);
    return data.settings;
  }

  function calculateTotalCoins(transactions) {
    if (!Array.isArray(transactions)) return 0;
    return transactions.reduce((sum, item) => {
      const amount = Number(item?.amount);
      return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);
  }

  global.LeetCoinStorage = {
    STORAGE_KEY,
    DEFAULT_DATA,
    getData,
    setData,
    updateSettings,
    normalizeData,
    calculateTotalCoins,
    isValidDateKey,
    getLocalDateKey,
    cryptoSafeId
  };
})(typeof window !== "undefined" ? window : globalThis);
