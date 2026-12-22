
"use strict";

/* =========================================================
   EDUVORA — NOTIFICATION SYSTEM
   File: js/notifications.js

   Features:
   1. In-app toast notifications.
   2. Notification centre.
   3. Unread notification count.
   4. Mark one/all notifications as read.
   5. Remove notifications.
   6. Browser notification permission.
   7. Notification preferences.
   8. Automatic integration with EDUVORA events.

   Note:
   Notifications are currently maintained in memory.
   Persistent notification storage will be connected
   after the Supabase database schema is created.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    maxNotifications: 100,
    maxToasts: 4,
    toastDuration: 4500,
    browserNotificationsEnabled: true,
    defaultPosition: "top-right"
  };

  const state = {
    initialized: false,
    notifications: [],
    preferences: {
      studyReminders: true,
      examReminders: true,
      testResults: true,
      learningUpdates: true,
      accountUpdates: true,
      browserNotifications: false,
      sound: false
    },
    container: null,
    center: null,
    badge: null,
    toastContainer: null
  };

  const EVENTS = {
    created: "eduvora:notificationcreated",
    read: "eduvora:notificationread",
    cleared: "eduvora:notificationscleared",
    countChanged: "eduvora:notificationcountchanged",
    preferencesChanged: "eduvora:notificationpreferenceschanged"
  };

  /* =======================================================
     HELPERS
  ======================================================= */

  function dispatch(name, detail = {}) {
    window.dispatchEvent(
      new CustomEvent(name, {
        detail: {
          ...detail,
          timestamp: new Date().toISOString()
        }
      })
    );
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return `notification-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
    );
  }

  function formatTime(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function getRelativeTime(value) {
    const date = new Date(value);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (!Number.isFinite(seconds) || seconds < 0) return "Just now";
    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;

    const days = Math.floor(hours / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    });
  }

  function getUnreadCount() {
    return state.notifications.filter(
      (notification) => !notification.read
    ).length;
  }

  function getCategoryIcon(category) {
    const icons = {
      study: "📚",
      exam: "🎓",
      test: "📝",
      result: "🏆",
      learning: "💡",
      account: "👤",
      achievement: "⭐",
      reminder: "⏰",
      system: "🔔",
      success: "✅",
      warning: "⚠️",
      error: "❌"
    };

    return icons[category] || "🔔";
  }

  function isCategoryEnabled(category) {
    const mapping = {
      study: "studyReminders",
      reminder: "studyReminders",
      exam: "examReminders",
      test: "testResults",
      result: "testResults",
      learning: "learningUpdates",
      achievement: "learningUpdates",
      account: "accountUpdates",
      system: "accountUpdates"
    };

    const preference = mapping[category];

    return preference
      ? state.preferences[preference] !== false
      : true;
  }

  /* =======================================================
     DOM CREATION
  ======================================================= */

  function ensureStyles() {
    if (document.getElementById("eduvora-notification-styles")) {
      return;
    }

    const style = document.createElement("style");

    style.id = "eduvora-notification-styles";

    style.textContent = `
      .eduvora-toast-container {
        position: fixed;
        top: 90px;
        right: 22px;
        z-index: 100000;
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: min(390px, calc(100vw - 32px));
        pointer-events: none;
      }

      .eduvora-toast {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 16px;
        border: 1px solid rgba(255,255,255,.12);
        border-radius: 14px;
        background: rgba(18,20,34,.96);
        color: #f7f8ff;
        box-shadow: 0 16px 45px rgba(0,0,0,.35);
        backdrop-filter: blur(18px);
        pointer-events: auto;
        animation: eduvora-toast-in .25s ease both;
      }

      .eduvora-toast.is-leaving {
        animation: eduvora-toast-out .2s ease both;
      }

      .eduvora-toast-icon {
        font-size: 22px;
        line-height: 1.3;
      }

      .eduvora-toast-content {
        flex: 1;
        min-width: 0;
      }

      .eduvora-toast-title {
        margin: 0 0 5px;
        font-size: 14px;
        font-weight: 700;
      }

      .eduvora-toast-message {
        margin: 0;
        color: #c6c9d7;
        font-size: 13px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      .eduvora-toast-close {
        border: 0;
        background: transparent;
        color: #aeb3c4;
        cursor: pointer;
        font-size: 19px;
        line-height: 1;
      }

      .eduvora-toast-close:hover {
        color: white;
      }

      .eduvora-notification-center {
        position: fixed;
        top: 76px;
        right: 20px;
        z-index: 99999;
        width: min(390px, calc(100vw - 28px));
        max-height: min(620px, calc(100vh - 100px));
        display: none;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid rgba(255,255,255,.12);
        border-radius: 18px;
        background: #151827;
        color: #f7f8ff;
        box-shadow: 0 20px 65px rgba(0,0,0,.45);
      }

      .eduvora-notification-center.is-open {
        display: flex;
        animation: eduvora-toast-in .2s ease both;
      }

      .eduvora-notification-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 18px;
        border-bottom: 1px solid rgba(255,255,255,.09);
      }

      .eduvora-notification-heading {
        margin: 0;
        font-size: 16px;
        font-weight: 750;
      }

      .eduvora-notification-actions {
        display: flex;
        gap: 10px;
        align-items: center;
      }

      .eduvora-notification-action {
        padding: 5px 0;
        border: 0;
        background: transparent;
        color: #9da9ff;
        font-size: 12px;
        cursor: pointer;
      }

      .eduvora-notification-list {
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .eduvora-notification-item {
        display: flex;
        gap: 12px;
        padding: 15px 18px;
        border-bottom: 1px solid rgba(255,255,255,.06);
        transition: background .2s ease;
      }

      .eduvora-notification-item:hover {
        background: rgba(255,255,255,.04);
      }

      .eduvora-notification-item.is-unread {
        background: rgba(104,117,255,.08);
      }

      .eduvora-notification-item-icon {
        flex-shrink: 0;
        width: 38px;
        height: 38px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        background: rgba(255,255,255,.07);
        font-size: 19px;
      }

      .eduvora-notification-item-content {
        flex: 1;
        min-width: 0;
      }

      .eduvora-notification-item-title {
        margin: 0 0 5px;
        font-size: 13px;
        font-weight: 700;
      }

      .eduvora-notification-item-message {
        margin: 0;
        color: #b7bdcf;
        font-size: 12px;
        line-height: 1.55;
        overflow-wrap: anywhere;
      }

      .eduvora-notification-item-time {
        display: block;
        margin-top: 7px;
        color: #818aa3;
        font-size: 11px;
      }

      .eduvora-notification-item-controls {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .eduvora-notification-item-controls button {
        padding: 3px;
        border: 0;
        background: transparent;
        color: #9da9ff;
        font-size: 11px;
        cursor: pointer;
      }

      .eduvora-notification-empty {
        padding: 38px 20px;
        text-align: center;
        color: #aab0c4;
      }

      .eduvora-notification-empty-icon {
        display: block;
        margin-bottom: 12px;
        font-size: 34px;
      }

      .eduvora-notification-badge {
        min-width: 18px;
        height: 18px;
        display: inline-grid;
        place-items: center;
        padding: 0 5px;
        border-radius: 999px;
        background: #f04463;
        color: white;
        font-size: 10px;
        font-weight: 800;
      }

      .eduvora-notification-badge[hidden] {
        display: none;
      }

      @keyframes eduvora-toast-in {
        from {
          opacity: 0;
          transform: translateY(-10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes eduvora-toast-out {
        from {
          opacity: 1;
          transform: translateX(0);
        }
        to {
          opacity: 0;
          transform: translateX(20px);
        }
      }

      @media (max-width: 600px) {
        .eduvora-toast-container {
          top: 76px;
          right: 12px;
        }

        .eduvora-notification-center {
          top: 68px;
          right: 10px;
          max-height: calc(100vh - 82px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .eduvora-toast,
        .eduvora-notification-center {
          animation: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function ensureContainers() {
    ensureStyles();

    if (!state.toastContainer) {
      state.toastContainer = document.createElement("div");
      state.toastContainer.className = "eduvora-toast-container";
      state.toastContainer.setAttribute("aria-live", "polite");
      state.toastContainer.setAttribute("aria-atomic", "false");
      document.body.appendChild(state.toastContainer);
    }

    if (!state.center) {
      state.center = document.createElement("section");
      state.center.className = "eduvora-notification-center";
      state.center.setAttribute("aria-label", "Notifications");

      state.center.innerHTML = `
        <div class="eduvora-notification-header">
          <h2 class="eduvora-notification-heading">
            Notifications
          </h2>
          <div class="eduvora-notification-actions">
            <button
              type="button"
              class="eduvora-notification-action"
              data-notification-mark-all
            >
              Mark all read
            </button>
            <button
              type="button"
              class="eduvora-notification-action"
              data-notification-close
              aria-label="Close notifications"
            >
              ✕
            </button>
          </div>
        </div>
        <div class="eduvora-notification-list"
             data-notification-list></div>
      `;

      document.body.appendChild(state.center);
    }

    state.badge = document.querySelector(
      "[data-notification-count]"
    );

    renderCenter();
    updateBadge();
  }

  /* =======================================================
     TOAST NOTIFICATIONS
  ======================================================= */

  function toast(message, type = "info", options = {}) {
    if (!state.toastContainer) ensureContainers();

    const title = options.title || (
      type === "success" ? "Success" :
      type === "error" ? "Something went wrong" :
      type === "warning" ? "Attention" :
      "EDUVORA"
    );

    const icons = {
      success: "✅",
      error: "❌",
      warning: "⚠️",
      info: "🔔"
    };

    const element = document.createElement("div");
    element.className = "eduvora-toast";

    element.innerHTML = `
      <span class="eduvora-toast-icon" aria-hidden="true">
        ${icons[type] || icons.info}
      </span>
      <div class="eduvora-toast-content">
        <p class="eduvora-toast-title">
          ${escapeHTML(title)}
        </p>
        <p class="eduvora-toast-message">
          ${escapeHTML(message)}
        </p>
      </div>
      <button
        type="button"
        class="eduvora-toast-close"
        aria-label="Dismiss notification"
      >×</button>
    `;

    const remove = () => {
      if (!element.isConnected) return;

      element.classList.add("is-leaving");

      setTimeout(() => element.remove(), 220);
    };

    element.querySelector(".eduvora-toast-close")
      .addEventListener("click", remove);

    state.toastContainer.appendChild(element);

    while (
      state.toastContainer.children.length > CONFIG.maxToasts
    ) {
      state.toastContainer.firstElementChild?.remove();
    }

    const duration = options.duration === 0
      ? 0
      : Math.max(1000, Number(options.duration) || CONFIG.toastDuration);

    if (duration > 0) {
      setTimeout(remove, duration);
    }

    return element;
  }

  /* =======================================================
     BROWSER NOTIFICATIONS
  ======================================================= */

  async function requestBrowserPermission() {
    if (!("Notification" in window)) {
      return {
        success: false,
        message: "Browser notifications are not supported."
      };
    }

    if (Notification.permission === "granted") {
      state.preferences.browserNotifications = true;

      return {
        success: true,
        permission: "granted"
      };
    }

    if (Notification.permission === "denied") {
      return {
        success: false,
        permission: "denied",
        message: "Notifications are blocked in browser settings."
      };
    }

    try {
      const permission = await Notification.requestPermission();

      state.preferences.browserNotifications =
        permission === "granted";

      dispatch(EVENTS.preferencesChanged, {
        ...state.preferences
      });

      return {
        success: permission === "granted",
        permission
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  function sendBrowserNotification(notification) {
    if (!CONFIG.browserNotificationsEnabled) return;
    if (!state.preferences.browserNotifications) return;
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    try {
      const browserNotification = new Notification(
        notification.title,
        {
          body: notification.message,
          icon: "assets/eduvora-icon.png",
          tag: notification.id
        }
      );

      browserNotification.onclick = () => {
        window.focus();

        if (notification.url) {
          window.location.href = notification.url;
        }

        browserNotification.close();
      };
    } catch (error) {
      console.warn(
        "[EDUVORA Notifications] Browser notification failed:",
        error
      );
    }
  }

  /* =======================================================
     NOTIFICATION CENTRE
  ======================================================= */

  function createNotification(data = {}) {
    const category = data.category || "system";

    if (!isCategoryEnabled(category)) {
      return null;
    }

    const notification = {
      id: createId(),
      title: String(data.title || "EDUVORA Update"),
      message: String(data.message || ""),
      category,
      type: data.type || "info",
      url: data.url || null,
      read: false,
      createdAt: new Date().toISOString(),
      metadata: data.metadata || {}
    };

    state.notifications.unshift(notification);

    state.notifications = state.notifications.slice(
      0,
      CONFIG.maxNotifications
    );

    renderCenter();
    updateBadge();

    dispatch(EVENTS.created, notification);

    if (data.toast !== false) {
      toast(notification.message, notification.type, {
        title: notification.title,
        duration: data.duration
      });
    }

    sendBrowserNotification(notification);

    return notification;
  }

  function markAsRead(id) {
    const notification = state.notifications.find(
      (item) => item.id === id
    );

    if (!notification) return false;

    notification.read = true;

    renderCenter();
    updateBadge();

    dispatch(EVENTS.read, {
      id,
      notification
    });

    return true;
  }

  function markAllAsRead() {
    state.notifications.forEach((notification) => {
      notification.read = true;
    });

    renderCenter();
    updateBadge();

    dispatch(EVENTS.read, {
      all: true
    });
  }

  function removeNotification(id) {
    const previousLength = state.notifications.length;

    state.notifications = state.notifications.filter(
      (notification) => notification.id !== id
    );

    if (state.notifications.length === previousLength) {
      return false;
    }

    renderCenter();
    updateBadge();

    return true;
  }

  function clearAll() {
    state.notifications = [];

    renderCenter();
    updateBadge();

    dispatch(EVENTS.cleared, {});
  }

  function getNotifications(options = {}) {
    let list = [...state.notifications];

    if (options.unreadOnly) {
      list = list.filter((item) => !item.read);
    }

    if (options.category) {
      list = list.filter(
        (item) => item.category === options.category
      );
    }

    return list;
  }

  function renderCenter() {
    if (!state.center) return;

    const list = state.center.querySelector(
      "[data-notification-list]"
    );

    if (!list) return;

    if (!state.notifications.length) {
      list.innerHTML = `
        <div class="eduvora-notification-empty">
          <span class="eduvora-notification-empty-icon">
            🔔
          </span>
          <strong>You're all caught up!</strong>
          <p>No notifications right now.</p>
        </div>
      `;

      return;
    }

    list.innerHTML = state.notifications.map((item) => `
      <article
        class="eduvora-notification-item ${item.read ? "" : "is-unread"}"
        data-notification-item="${escapeHTML(item.id)}"
      >
        <div class="eduvora-notification-item-icon">
          ${getCategoryIcon(item.category)}
        </div>

        <div class="eduvora-notification-item-content">
          <h3 class="eduvora-notification-item-title">
            ${escapeHTML(item.title)}
          </h3>

          <p class="eduvora-notification-item-message">
            ${escapeHTML(item.message)}
          </p>

          <time class="eduvora-notification-item-time"
                datetime="${escapeHTML(item.createdAt)}">
            ${escapeHTML(getRelativeTime(item.createdAt))}
            · ${escapeHTML(formatTime(item.createdAt))}
          </time>
        </div>

        <div class="eduvora-notification-item-controls">
          ${item.read ? "" : `
            <button
              type="button"
              data-notification-read="${escapeHTML(item.id)}"
            >Read</button>
          `}
          <button
            type="button"
            data-notification-remove="${escapeHTML(item.id)}"
            aria-label="Remove notification"
          >Remove</button>
        </div>
      </article>
    `).join("");
  }

  function updateBadge() {
    const count = getUnreadCount();

    document.querySelectorAll(
      "[data-notification-count]"
    ).forEach((element) => {
      element.textContent = count > 99 ? "99+" : String(count);
      element.hidden = count === 0;
      element.setAttribute(
        "aria-label",
        `${count} unread notifications`
      );
    });

    dispatch(EVENTS.countChanged, {
      count
    });
  }

  function toggleCenter(force) {
    if (!state.center) ensureContainers();

    const shouldOpen = typeof force === "boolean"
      ? force
      : !state.center.classList.contains("is-open");

    state.center.classList.toggle("is-open", shouldOpen);

    if (shouldOpen) {
      renderCenter();
    }

    return shouldOpen;
  }

  /* =======================================================
     PREFERENCES
  ======================================================= */

  function updatePreferences(values = {}) {
    state.preferences = {
      ...state.preferences,
      ...values
    };

    dispatch(EVENTS.preferencesChanged, {
      ...state.preferences
    });

    return getPreferences();
  }

  function getPreferences() {
    return {
      ...state.preferences
    };
  }

  /* =======================================================
     AUTOMATIC EVENT INTEGRATION
  ======================================================= */

  function bindEvent(eventName, handler) {
    window.addEventListener(eventName, handler);
  }

  function bindPlatformEvents() {
    bindEvent("eduvora:studygoalcompleted", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: "Daily goal completed!",
        message: detail.message ||
          "Great work! You've achieved your study goal.",
        category: "achievement",
        type: "success"
      });
    });

    bindEvent("eduvora:topiccompleted", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: "Topic completed",
        message: detail.topicName
          ? `You've completed ${detail.topicName}.`
          : "You've completed a learning topic.",
        category: "learning",
        type: "success",
        toast: true
      });
    });

    bindEvent("eduvora:mocktestsubmitted", () => {
      createNotification({
        title: "Mock test submitted",
        message: "Your test has been submitted successfully.",
        category: "test",
        type: "success"
      });
    });

    bindEvent("eduvora:resultready", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: "Your test result is ready",
        message: detail.message ||
          "Open your results page to review your performance.",
        category: "result",
        type: "success",
        url: detail.url || null
      });
    });

    bindEvent("eduvora:examreminder", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: detail.title || "Exam reminder",
        message: detail.message ||
          "Remember to prepare for your upcoming examination.",
        category: "exam",
        type: "warning"
      });
    });

    bindEvent("eduvora:plannerreminder", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: detail.title || "Study reminder",
        message: detail.message ||
          "It's time to continue your study plan.",
        category: "reminder",
        type: "info"
      });
    });

    bindEvent("eduvora:achievementunlocked", (event) => {
      const detail = event.detail || {};

      createNotification({
        title: detail.title || "Achievement unlocked!",
        message: detail.message ||
          "You've unlocked a new achievement.",
        category: "achievement",
        type: "success"
      });
    });

    bindEvent("eduvora:autherror", (event) => {
      const detail = event.detail || {};

      toast(
        detail.message || "Authentication failed.",
        "error",
        { title: "Account error" }
      );
    });

    bindEvent("eduvora:success", (event) => {
      const detail = event.detail || {};

      toast(
        detail.message || "Action completed successfully.",
        "success"
      );
    });

    bindEvent("eduvora:error", (event) => {
      const detail = event.detail || {};

      toast(
        detail.message || "Something went wrong.",
        "error"
      );
    });
  }

  /* =======================================================
     UI EVENT BINDING
  ======================================================= */

  function bindUIEvents() {
    document.addEventListener("click", (event) => {
      const toggle = event.target.closest(
        "[data-notification-toggle]"
      );

      if (toggle) {
        event.preventDefault();
        toggleCenter();
        return;
      }

      const close = event.target.closest(
        "[data-notification-close]"
      );

      if (close) {
        toggleCenter(false);
        return;
      }

      const markAll = event.target.closest(
        "[data-notification-mark-all]"
      );

      if (markAll) {
        markAllAsRead();
        return;
      }

      const readButton = event.target.closest(
        "[data-notification-read]"
      );

      if (readButton) {
        markAsRead(readButton.dataset.notificationRead);
        return;
      }

      const removeButton = event.target.closest(
        "[data-notification-remove]"
      );

      if (removeButton) {
        removeNotification(
          removeButton.dataset.notificationRemove
        );
        return;
      }

      if (
        state.center &&
        state.center.classList.contains("is-open") &&
        !event.target.closest(".eduvora-notification-center") &&
        !event.target.closest("[data-notification-toggle]")
      ) {
        toggleCenter(false);
      }
    });

    document.addEventListener("change", (event) => {
      const control = event.target.closest(
        "[data-notification-preference]"
      );

      if (!control) return;

      const key = control.dataset.notificationPreference;

      if (!Object.prototype.hasOwnProperty.call(
        state.preferences,
        key
      )) {
        return;
      }

      updatePreferences({
        [key]: Boolean(control.checked)
      });
    });

    document.addEventListener("click", (event) => {
      const clearButton = event.target.closest(
        "[data-notification-clear-all]"
      );

      if (clearButton) {
        clearAll();
      }

      const browserButton = event.target.closest(
        "[data-browser-notifications-enable]"
      );

      if (browserButton) {
        requestBrowserPermission().then((result) => {
          toast(
            result.success
              ? "Browser notifications enabled."
              : result.message || "Could not enable notifications.",
            result.success ? "success" : "warning"
          );
        });
      }
    });
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      total: state.notifications.length,
      unread: getUnreadCount(),
      notifications: getNotifications(),
      preferences: getPreferences()
    };
  }

  function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    ensureContainers();
    bindPlatformEvents();
    bindUIEvents();

    console.info("[EDUVORA Notifications] Initialized.");

    return getState();
  }

  function destroy() {
    state.toastContainer?.remove();
    state.center?.remove();

    state.toastContainer = null;
    state.center = null;
    state.badge = null;

    state.initialized = false;
  }

  const Notifications = {
    initialize,
    destroy,

    toast,
    notify: createNotification,

    getNotifications,
    getUnreadCount,
    getState,

    markAsRead,
    markAllAsRead,
    remove: removeNotification,
    clearAll,

    toggleCenter,

    requestBrowserPermission,
    updatePreferences,
    getPreferences,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_NOTIFICATIONS = Notifications;
  EDUVORA.notifications = Notifications;

  /* =======================================================
     AUTOMATIC INITIALIZATION
  ======================================================= */

  function boot() {
    initialize();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      boot,
      { once: true }
    );
  } else {
    boot();
  }

})();
