(function (global) {
  "use strict";

  const storage = global.LeetCoinStorage;

  function parseLocalDate(dateKey) {
    if (!storage.isValidDateKey(dateKey)) return null;
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function getDateKey(date) {
    return storage.getLocalDateKey(date);
  }

  function getCheckInDates(checkIns, transactions) {
    const dates = new Set();
    for (const key of Array.isArray(checkIns) ? checkIns : []) {
      if (storage.isValidDateKey(key)) dates.add(key);
    }
    for (const record of Array.isArray(transactions) ? transactions : []) {
      if (record && storage.isValidDateKey(record.date)) dates.add(record.date);
    }
    return [...dates].sort();
  }

  function getConsecutiveStreak(checkIns, date = new Date(), transactions) {
    const dates = new Set(getCheckInDates(checkIns, transactions));
    let cursor = parseLocalDate(getDateKey(date));
    if (!cursor) return 0;

    if (!dates.has(getDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;
    while (cursor && dates.has(getDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function getLongestStreak(checkIns, transactions) {
    const dates = getCheckInDates(checkIns, transactions);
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

  global.LeetCoinStreak = {
    getCheckInDates,
    getConsecutiveStreak,
    getLongestStreak,
    parseLocalDate,
    getDateKey
  };
})(typeof window !== "undefined" ? window : globalThis);
