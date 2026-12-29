(function (global) {
  "use strict";

  const storage = global.LeetCoinStorage;

  function isValidDateKey(value) {
    return storage.isValidDateKey(value);
  }

  function normalizeGoalSetting(value) {
    const source = value && typeof value === "object" ? value : {};
    const target = Number(source.target);
    return {
      enabled: typeof source.enabled === "boolean" ? source.enabled : false,
      target: Number.isSafeInteger(target) && target > 0 ? target : 0
    };
  }

  function validateBackup(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, message: "The backup must contain a JSON object." };
    }
    if (value.app !== "LeetCoin Guardian" || value.storageKey !== "leetCoinGuardian") {
      return { ok: false, message: "This is not a compatible LeetCoin Guardian backup." };
    }
    if (!value.data || typeof value.data !== "object" || Array.isArray(value.data)) {
      return { ok: false, message: "The backup data is missing or invalid." };
    }

    const data = value.data;
    if (!Array.isArray(data.transactions) || !Array.isArray(data.checkIns)) {
      return { ok: false, message: "Transactions and check-in data must be arrays." };
    }
    if (!data.settings || typeof data.settings !== "object" || Array.isArray(data.settings)) {
      return { ok: false, message: "Backup settings are missing or invalid." };
    }

    const seenDates = new Set();
    const transactions = [];
    for (const record of data.transactions) {
      if (!record || typeof record !== "object") {
        return { ok: false, message: "A transaction record is invalid." };
      }
      if (!isValidDateKey(record.date)) {
        return { ok: false, message: "A transaction contains an invalid date." };
      }
      if (!Number.isSafeInteger(record.amount) || record.amount <= 0) {
        return { ok: false, message: "A transaction amount must be a positive whole number." };
      }
      if (seenDates.has(record.date)) {
        return { ok: false, message: "The backup contains duplicate transaction dates." };
      }
      seenDates.add(record.date);
      transactions.push({
        id: typeof record.id === "string" && record.id
          ? record.id
          : `${record.date}-${storage.cryptoSafeId()}`,
        date: record.date,
        amount: record.amount,
        createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
        updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : new Date().toISOString()
      });
    }

    const checkIns = [];
    const seenCheckIns = new Set();
    for (const date of data.checkIns) {
      if (!isValidDateKey(date)) {
        return { ok: false, message: "A check-in date is invalid." };
      }
      if (seenCheckIns.has(date)) {
        return { ok: false, message: "The backup contains duplicate check-in dates." };
      }
      if (!seenCheckIns.has(date)) {
        seenCheckIns.add(date);
        checkIns.push(date);
      }
    }

    for (const date of transactions.map((record) => record.date)) {
      if (!seenCheckIns.has(date)) {
        seenCheckIns.add(date);
        checkIns.push(date);
      }
    }

    const settings = { ...data.settings };
    if (settings.reminderTime !== undefined &&
      !/^([01]\d|2[0-3]):([0-5]\d)$/.test(settings.reminderTime)) {
      return { ok: false, message: "A reminder time is invalid." };
    }
    settings.reminderTime = settings.reminderTime || "09:00";
    if (settings.reminderEnabled !== undefined &&
      typeof settings.reminderEnabled !== "boolean") {
      return { ok: false, message: "The reminder enabled value is invalid." };
    }
    settings.reminderEnabled = settings.reminderEnabled !== false;
    if (settings.theme !== undefined &&
      !["dark", "light", "system"].includes(settings.theme)) {
      return { ok: false, message: "The theme preference is invalid." };
    }
    settings.theme = settings.theme || "dark";
    const goalTarget = Number(settings.goalTarget);
    if (settings.goalTarget !== undefined &&
      (!Number.isSafeInteger(goalTarget) || goalTarget <= 0)) {
      return { ok: false, message: "The premium goal target is invalid." };
    }
    settings.goalTarget = settings.goalTarget === undefined ? 6000 : goalTarget;
    if (typeof settings.goalName !== "string") settings.goalName = "Premium Subscription";
    const dailyEarning = Number(settings.dailyEarning);
    if (settings.dailyEarning !== undefined &&
      (!Number.isSafeInteger(dailyEarning) || dailyEarning <= 0)) {
      return { ok: false, message: "The daily earning setting is invalid." };
    }
    settings.dailyEarning = settings.dailyEarning === undefined ? 1 : dailyEarning;
    const goalSource = settings.goals && typeof settings.goals === "object" ? settings.goals : {};
    const validatedGoals = {};
    for (const type of ["daily", "weekly", "monthly"]) {
      const source = goalSource[type];
      if (source === undefined) {
        validatedGoals[type] = { enabled: false, target: 0 };
        continue;
      }
      if (!source || typeof source !== "object" ||
        typeof source.enabled !== "boolean" ||
        !Number.isSafeInteger(Number(source.target))) {
        return { ok: false, message: `The ${type} goal setting is invalid.` };
      }
      const target = Number(source.target);
      if (target < 0 || (source.enabled && target <= 0)) {
        return { ok: false, message: `The ${type} goal target is invalid.` };
      }
      validatedGoals[type] = {
        enabled: source.enabled,
        target
      };
    }
    settings.goals = validatedGoals;

    const backupMeta = data.backupMeta && typeof data.backupMeta === "object"
      ? data.backupMeta
      : storage.DEFAULT_DATA.backupMeta;

    return {
      ok: true,
      data: {
        version: 1,
        settings,
        checkIns: checkIns.sort(),
        transactions,
        backupMeta: {
          lastExportAt: typeof backupMeta.lastExportAt === "string" ? backupMeta.lastExportAt : null,
          lastImportAt: typeof backupMeta.lastImportAt === "string" ? backupMeta.lastImportAt : null
        }
      }
    };
  }

  async function createBackup() {
    const data = await storage.getData();
    const now = new Date();
    const dateKey = storage.getLocalDateKey(now);
    const exportPayload = {
      app: "LeetCoin Guardian",
      storageKey: storage.STORAGE_KEY,
      version: 1,
      exportedAt: now.toISOString(),
      data
    };

    const json = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LeetCoin-Guardian-backup-${dateKey}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, message: "Backup downloaded." };
  }

  async function restoreBackup(file) {
    if (!file) return { ok: false, message: "Choose a JSON backup file." };
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, message: "The backup file is too large." };
    }
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch (_error) {
      return { ok: false, message: "The selected file is not valid JSON." };
    }

    const result = validateBackup(parsed);
    if (!result.ok) return result;
    result.data.backupMeta.lastImportAt = new Date().toISOString();
    return { ok: true, message: "Backup is valid and ready to restore.", data: result.data };
  }

  global.LeetCoinBackup = {
    validateBackup,
    createBackup,
    restoreBackup
  };
})(typeof window !== "undefined" ? window : globalThis);
