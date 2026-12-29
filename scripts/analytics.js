(function (global) {
  "use strict";

  const storage = global.LeetCoinStorage;

  function getFilteredTransactions(transactions, filter, now = new Date()) {
    const records = Array.isArray(transactions) ? transactions : [];
    if (filter === "all") return records;

    const end = storage.getLocalDateKey(now);
    let start;
    if (filter === "year") {
      start = `${now.getFullYear()}-01-01`;
    } else {
      const days = filter === "30" ? 30 : filter === "90" ? 90 : 7;
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      startDate.setDate(startDate.getDate() - (days - 1));
      start = storage.getLocalDateKey(startDate);
    }
    return records.filter((record) => record.date >= start && record.date <= end);
  }

  function calculateSummary(transactions, checkIns, streak, longest) {
    const totalCoins = (transactions || []).reduce((sum, record) => sum + Number(record.amount || 0), 0);
    const uniqueCheckIns = new Set((checkIns || []).filter((date) => storage.isValidDateKey(date)));
    for (const record of transactions || []) {
      if (storage.isValidDateKey(record.date)) uniqueCheckIns.add(record.date);
    }
    return {
      totalCoins,
      totalCheckIns: uniqueCheckIns.size,
      currentStreak: streak,
      longestStreak: longest,
      averageCoins: uniqueCheckIns.size ? totalCoins / uniqueCheckIns.size : 0
    };
  }

  function getDailySeries(transactions, now = new Date()) {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const dateKey = storage.getLocalDateKey(date);
      const coins = (transactions || [])
        .filter((record) => record.date === dateKey)
        .reduce((sum, record) => sum + Number(record.amount || 0), 0);
      return { date: dateKey, coins };
    });
  }

  function getMonthlySeries(transactions, year) {
    return Array.from({ length: 12 }, (_, index) => {
      const monthKey = `${year}-${String(index + 1).padStart(2, "0")}`;
      const coins = (transactions || [])
        .filter((record) => typeof record.date === "string" && record.date.startsWith(monthKey))
        .reduce((sum, record) => sum + Number(record.amount || 0), 0);
      return { month: monthKey, coins };
    });
  }

  function getActivitySeries(transactions, now = new Date(), filter = "7") {
    let start;
    if (filter === "all") {
      const dates = (transactions || []).map((record) => record.date).filter((date) => storage.isValidDateKey(date)).sort();
      if (dates.length) {
        const [year, month, day] = dates[0].split("-").map(Number);
        start = new Date(year, month - 1, day);
      } else {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      }
    } else {
      if (filter === "year") {
        start = new Date(now.getFullYear(), 0, 1);
      } else {
        const days = filter === "30" ? 30 : filter === "90" ? 90 : 7;
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        start.setDate(start.getDate() - (days - 1));
      }
    }
    const series = [];
    for (let date = new Date(start); date <= now; date.setDate(date.getDate() + 1)) {
      const dateKey = storage.getLocalDateKey(date);
      const count = (transactions || []).filter((record) => record.date === dateKey).length;
      series.push({ date: dateKey, count });
    }
    return series;
  }

  function getBestMonth(transactions) {
    const totals = new Map();
    for (const record of transactions || []) {
      if (typeof record.date !== "string") continue;
      const month = record.date.slice(0, 7);
      totals.set(month, (totals.get(month) || 0) + Number(record.amount || 0));
    }
    let best = null;
    for (const [month, coins] of totals) {
      if (!best || coins > best.coins) best = { month, coins };
    }
    return best;
  }

  global.LeetCoinAnalytics = {
    getFilteredTransactions,
    calculateSummary,
    getDailySeries,
    getMonthlySeries,
    getActivitySeries,
    getBestMonth
  };
})(typeof window !== "undefined" ? window : globalThis);
