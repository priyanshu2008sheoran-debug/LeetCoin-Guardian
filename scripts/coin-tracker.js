(function (global) {
  "use strict";

  const storage = global.LeetCoinStorage;

  function validateAmount(value) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return { valid: false, message: "Enter a positive whole number." };
    const amount = Number(text);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return { valid: false, message: "Enter a positive whole number." };
    }
    return { valid: true, amount };
  }

  function syncCheckIns(data) {
    const dates = new Set(Array.isArray(data.checkIns) ? data.checkIns : []);
    for (const record of data.transactions || []) {
      if (storage.isValidDateKey(record.date)) dates.add(record.date);
    }
    data.checkIns = [...dates].sort();
  }

  async function addRecord(date, amount) {
    if (!storage.isValidDateKey(date)) return { ok: false, message: "Choose a valid date." };
    const amountResult = validateAmount(amount);
    if (!amountResult.valid) return amountResult;

    const data = await storage.getData();
    if (data.checkIns.includes(date) || data.transactions.some((item) => item.date === date)) {
      return { ok: false, message: "A coin record already exists for this date." };
    }

    const now = new Date().toISOString();
    data.transactions.push({
      id: storage.cryptoSafeId(),
      date,
      amount: amountResult.amount,
      createdAt: now,
      updatedAt: now
    });
    syncCheckIns(data);

    const saved = await storage.setData(data);
    return saved
      ? { ok: true, message: "Coin record saved." }
      : { ok: false, message: "The coin record could not be saved." };
  }

  async function editRecord(id, date, amount) {
    if (!storage.isValidDateKey(date)) return { ok: false, message: "Choose a valid date." };
    const amountResult = validateAmount(amount);
    if (!amountResult.valid) return amountResult;

    const data = await storage.getData();
    const record = data.transactions.find((item) => item.id === id);
    if (!record) return { ok: false, message: "The coin record could not be found." };
    if (data.transactions.some((item) => item.id !== id && item.date === date)) {
      return { ok: false, message: "A coin record already exists for this date." };
    }

    const previousDate = record.date;
    record.date = date;
    record.amount = amountResult.amount;
    record.updatedAt = new Date().toISOString();
    syncCheckIns(data);
    if (!data.transactions.some((item) => item.date === previousDate)) {
      data.checkIns = data.checkIns.filter((key) => key !== previousDate);
    }

    const saved = await storage.setData(data);
    return saved
      ? { ok: true, message: "Coin record updated." }
      : { ok: false, message: "The coin record could not be updated." };
  }

  async function deleteRecord(id) {
    const data = await storage.getData();
    const originalLength = data.transactions.length;
    const record = data.transactions.find((item) => item.id === id);
    data.transactions = data.transactions.filter((item) => item.id !== id);
    if (data.transactions.length === originalLength) {
      return { ok: false, message: "The coin record could not be found." };
    }
    if (record && !data.transactions.some((item) => item.date === record.date)) {
      data.checkIns = (data.checkIns || []).filter((key) => key !== record.date);
    }

    const saved = await storage.setData(data);
    return saved
      ? { ok: true, message: "Coin record deleted." }
      : { ok: false, message: "The coin record could not be deleted." };
  }

  function getSortedRecords(transactions) {
    return [...(transactions || [])].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function getMonthlyTotal(transactions, date = new Date()) {
    const prefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return (transactions || []).reduce((sum, item) => {
      return typeof item.date === "string" && item.date.startsWith(prefix)
        ? sum + Number(item.amount || 0)
        : sum;
    }, 0);
  }

  function parseLocalDate(dateKey) {
    if (!storage.isValidDateKey(dateKey)) return null;
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function getDateKey(date) {
    return storage.getLocalDateKey(date);
  }

  function getConsecutiveStreak(checkIns, date = new Date()) {
    const dates = new Set((checkIns || []).filter((key) => storage.isValidDateKey(key)));
    let cursor = parseLocalDate(getDateKey(date));
    let streak = 0;

    if (!dates.has(getDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (cursor && dates.has(getDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function getLongestStreak(checkIns) {
    const dates = [...new Set((checkIns || []).filter((key) => storage.isValidDateKey(key)))].sort();
    if (!dates.length) return 0;

    let longest = 1;
    let current = 1;
    for (let index = 1; index < dates.length; index++) {
      const previous = parseLocalDate(dates[index - 1]);
      const next = parseLocalDate(dates[index]);
      previous.setDate(previous.getDate() + 1);
      if (getDateKey(previous) === dates[index]) {
        current++;
      } else {
        current = 1;
      }
      longest = Math.max(longest, current);
    }
    return longest;
  }

  global.LeetCoinTracker = {
    validateAmount,
    addRecord,
    editRecord,
    deleteRecord,
    getSortedRecords,
    getMonthlyTotal,
    getConsecutiveStreak,
    getLongestStreak,
    parseLocalDate,
    getDateKey
  };
})(typeof window !== "undefined" ? window : globalThis);
