(function () {
  "use strict";

  const applyTheme = (theme) => {
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
  };

  if (chrome?.storage?.local) {
    chrome.storage.local.get("leetCoinGuardian").then((stored) => {
      applyTheme(stored.leetCoinGuardian?.settings?.theme || "dark");
    }).catch(() => applyTheme("dark"));
  } else {
    applyTheme("dark");
  }
})();
