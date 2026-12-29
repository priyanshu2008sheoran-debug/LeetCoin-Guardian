(function (global) {
  "use strict";

  const storage = global.LeetCoinStorage;

  function normalizeGoalSetting(value) {
    const source = value && typeof value === "object" ? value : {};
    const target = Number(source.target);
    return {
      enabled: typeof source.enabled === "boolean" ? source.enabled : false,
      target: Number.isSafeInteger(target) && target > 0 ? target : 0
    };
  }

  function getPeriodBounds(type, now = new Date()) {
    if (type === "daily") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const end = new Date(start);
      return [storage.getLocalDateKey(start), storage.getLocalDateKey(end)];
    }
    if (type === "weekly") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return [storage.getLocalDateKey(start), storage.getLocalDateKey(end)];
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return [storage.getLocalDateKey(start), storage.getLocalDateKey(end)];
  }

  function getProgress(transactions, type, now = new Date()) {
    const [start, end] = getPeriodBounds(type, now);
    return (transactions || []).reduce((sum, record) => {
      return typeof record.date === "string" && record.date >= start && record.date <= end
        ? sum + Number(record.amount || 0)
        : sum;
    }, 0);
  }

  function getGoalStatus(transactions, setting, type, now = new Date()) {
    const normalized = normalizeGoalSetting(setting);
    const current = getProgress(transactions, type, now);
    const target = normalized.target;
    const remaining = target > 0 ? Math.max(0, target - current) : 0;
    const percentage = target > 0
      ? Math.min(100, Math.max(0, (current / target) * 100))
      : 0;
    return {
      enabled: normalized.enabled,
      target,
      current,
      remaining,
      percentage,
      completed: target > 0 && current >= target
    };
  }

  async function saveGoal(type, enabled, target) {
    if (!["daily", "weekly", "monthly"].includes(type)) {
      return { ok: false, message: "Unknown goal type." };
    }
    const text = String(target ?? "").trim();
    if (!enabled && (!text || text === "0")) {
      const data = await storage.getData();
      data.settings.goals = data.settings.goals || {};
      data.settings.goals[type] = { enabled: false, target: 0 };
      const saved = await storage.setData(data);
      return saved
        ? { ok: true, message: "Goal disabled." }
        : { ok: false, message: "The goal could not be saved." };
    }
    if (!/^\d+$/.test(text)) {
      return { ok: false, message: "Enter a positive whole-number target." };
    }
    const targetNumber = Number(text);
    if (!Number.isSafeInteger(targetNumber) || targetNumber <= 0) {
      return { ok: false, message: "Enter a positive whole-number target." };
    }

    const data = await storage.getData();
    data.settings.goals = data.settings.goals || {};
    data.settings.goals[type] = {
      enabled: Boolean(enabled),
      target: targetNumber
    };
    const saved = await storage.setData(data);
    return saved
      ? { ok: true, message: "Goal saved." }
      : { ok: false, message: "The goal could not be saved." };
  }

  global.LeetCoinGoals = {
    normalizeGoalSetting,
    getPeriodBounds,
    getProgress,
    getGoalStatus,
    saveGoal
  };
})(typeof window !== "undefined" ? window : globalThis);
