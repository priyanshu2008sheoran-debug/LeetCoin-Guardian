(function () {
  "use strict";

  const navigation = [
    ["dashboard", "popup.html", "Dashboard", "<path d=\"M3 12h8V3H3v9zm10 9h8v-9h-8v9zM3 21h8v-6H3v6zm10-18v6h8V3h-8z\"/>"],
    ["analytics", "pages/analytics.html", "Analytics", "<path d=\"M4 20V10h4v10H4zm6 0V4h4v16h-4zm6 0v-7h4v7h-4z\"/>"],
    ["calendar", "pages/calendar.html", "Streak Calendar", "<path d=\"M7 2v3M17 2v3M3.5 9h17M5 4h14a2 2 0 012 2v14H3V6a2 2 0 012-2z\"/>"],
    ["history", "pages/history.html", "Coin History", "<path d=\"M3 6h18M3 12h18M3 18h18\"/><circle cx=\"6\" cy=\"6\" r=\"1\"/><circle cx=\"6\" cy=\"12\" r=\"1\"/><circle cx=\"6\" cy=\"18\" r=\"1\"/>"],
    ["goals", "pages/goals.html", "Goals", "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\"/>"],
    ["settings", "pages/settings.html", "Settings", "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19 12l2-2-2-3-3 1-2-1-1-3H9L8 7 6 8l-3-1-1 3 2 2-1 2-2 2 2 3 3-1 2 1 1 3h4l1-3 2-1 3 1 2-3-2-2z\"/>"]
  ];

  function currentKey() {
    const file = location.pathname.toLowerCase().split("/").pop();
    if (file === "popup.html" || file === "") return "dashboard";
    if (file === "analytics.html") return "analytics";
    if (file === "calendar.html") return "calendar";
    if (file === "history.html") return "history";
    if (file === "goals.html") return "goals";
    if (file === "settings.html") return "settings";
    return "dashboard";
  }

  function openExtensionWorkspace(relativePath) {
    const targetUrl = chrome.runtime.getURL(relativePath);

    chrome.tabs.query({ url: targetUrl }, (tabs) => {
      if (chrome.runtime.lastError) {
        chrome.tabs.create({ url: targetUrl });
        return;
      }
      if (tabs && tabs.length) {
        const tab = tabs[0];
        chrome.tabs.update(tab.id, { active: true });
        if (tab.windowId !== undefined) {
          chrome.windows.update(tab.windowId, { focused: true });
        }
        return;
      }
      chrome.tabs.create({ url: targetUrl });
    });
  }

  function buildSidebar() {
    const sidebar = document.querySelector(".page-sidebar");
    if (!sidebar) return;

    const activeKey = currentKey();
    const navItems = navigation.map(([key, path, label, icon]) => {
      const target = key === "dashboard"
        ? chrome.runtime.getURL("popup.html")
        : chrome.runtime.getURL(path);
      return `<button class="nav-item${key === activeKey ? " active" : ""}" type="button" data-target="${target}" data-relative="${key === "dashboard" ? "popup.html" : path}">
        <span class="nav-icon"><svg viewBox="0 0 24 24">${icon}</svg></span>
        <span>${label}</span>
      </button>`;
    }).join("");

    sidebar.innerHTML = `
      <button class="brand" type="button" data-target="${chrome.runtime.getURL("popup.html")}" data-relative="popup.html" aria-label="Open dashboard">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 2.5l7.2 4.1v8.2L12 21.5l-7.2-6.7V6.6L12 2.5z"/><path d="M12 7l3.6 2.1v4.1L12 15.3l-3.6-2.1V9.1L12 7z"/></svg>
        </span>
        <span class="brand-copy"><strong>LeetCoin</strong><small>GUARDIAN</small></span>
      </button>
      <nav class="nav-list" aria-label="Primary navigation">${navItems}</nav>
      <div class="sidebar-footer"><div class="sync-status"><span></span> All data stored locally</div></div>`;

    sidebar.querySelectorAll("[data-target]").forEach((button) => {
      button.addEventListener("click", () => {
        openExtensionWorkspace(button.dataset.relative);
      });
    });
  }

  buildSidebar();

  chrome.storage.local.get("leetCoinGuardian").then((result) => {
    const theme = result.leetCoinGuardian?.settings?.theme || "dark";
    applyTheme(theme);
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.classList.toggle("active", button.dataset.themeChoice === theme);
      button.addEventListener("click", async () => {
        const nextTheme = button.dataset.themeChoice;
        applyTheme(nextTheme);
        document.querySelectorAll("[data-theme-choice]").forEach((option) => {
          option.classList.toggle("active", option === button);
        });
        const stored = await chrome.storage.local.get("leetCoinGuardian");
        const data = stored.leetCoinGuardian || {};
        data.settings = { ...(data.settings || {}), theme: nextTheme };
        await chrome.storage.local.set({ leetCoinGuardian: data });
      });
    });
  }).catch(() => {});

  function applyTheme(theme) {
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
  }
})();
