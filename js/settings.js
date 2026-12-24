
"use strict";

/* =========================================================
   EDUVORA — STUDENT SETTINGS
   File: js/settings.js

   Features:
   1. Appearance and theme settings.
   2. Study preferences and daily goals.
   3. Notification preferences.
   4. Accessibility settings.
   5. Privacy controls.
   6. Password update.
   7. Account sign-out.
   8. Settings export and reset.
   9. Supabase profile preference persistence.

   Expected database:
   - profiles table with a preferences JSONB column.

   Local settings work independently of Supabase.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    profileTable: "profiles",
    storageKey: "eduvora_user_settings",
    defaultTheme: "dark",
    minimumDailyGoal: 15,
    maximumDailyGoal: 1440
  };

  const DEFAULTS = {
    appearance: {
      theme: "dark",
      accentColor: "violet",
      compactMode: false,
      reducedMotion: false,
      fontSize: "medium"
    },

    study: {
      dailyGoalMinutes: 120,
      studyReminder: true,
      reminderTime: "18:00",
      breakReminder: true,
      breakIntervalMinutes: 50,
      autoSaveProgress: true
    },

    notifications: {
      studyReminders: true,
      examReminders: true,
      testResults: true,
      learningUpdates: true,
      accountUpdates: true,
      browserNotifications: false,
      sound: false
    },

    privacy: {
      showProfilePublicly: false,
      shareStudyActivity: false,
      allowAnalytics: true
    },

    accessibility: {
      highContrast: false,
      largerText: false,
      keyboardNavigation: true,
      reduceAnimations: false
    }
  };

  const state = {
    initialized: false,
    saving: false,
    settings: structuredCloneSafe(DEFAULTS),
    userId: null
  };

  const EVENTS = {
    loaded: "eduvora:settingsloaded",
    changed: "eduvora:settingschanged",
    saved: "eduvora:settingssaved",
    reset: "eduvora:settingsreset",
    error: "eduvora:settingserror"
  };

  /* =======================================================
     HELPERS
  ======================================================= */

  function structuredCloneSafe(value) {
    return JSON.parse(JSON.stringify(value));
  }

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

  function getSupabase() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      window.studyverseSupabase ||
      null
    );
  }

  function getNotifications() {
    return (
      window.EDUVORA_NOTIFICATIONS ||
      EDUVORA.notifications ||
      null
    );
  }

  function getTracker() {
    return (
      window.EDUVORA_TRACKER ||
      EDUVORA.tracker ||
      null
    );
  }

  function getApp() {
    return (
      window.EDUVORA_APP ||
      EDUVORA.app ||
      null
    );
  }

  function showMessage(message, type = "info") {
    document.querySelectorAll("[data-settings-message]").forEach((element) => {
      element.textContent = message;
      element.dataset.type = type;
      element.hidden = !message;
    });

    if (type === "error") {
      console.error("[EDUVORA Settings]", message);
    }
  }

  function getNestedValue(object, path) {
    return path.split(".").reduce(
      (current, key) => current?.[key],
      object
    );
  }

  function setNestedValue(object, path, value) {
    const parts = path.split(".");
    let current = object;

    parts.forEach((part, index) => {
      if (index === parts.length - 1) {
        current[part] = value;
        return;
      }

      if (
        !current[part] ||
        typeof current[part] !== "object"
      ) {
        current[part] = {};
      }

      current = current[part];
    });
  }

  function mergeSettings(defaults, supplied) {
    const result = structuredCloneSafe(defaults);

    if (!supplied || typeof supplied !== "object") {
      return result;
    }

    Object.keys(defaults).forEach((section) => {
      if (
        supplied[section] &&
        typeof supplied[section] === "object"
      ) {
        Object.keys(defaults[section]).forEach((key) => {
          if (
            Object.prototype.hasOwnProperty.call(
              supplied[section],
              key
            ) &&
            typeof supplied[section][key] ===
              typeof defaults[section][key]
          ) {
            result[section][key] = supplied[section][key];
          }
        });
      }
    });

    return result;
  }

  function getCurrentUserId() {
    return state.userId;
  }

  async function resolveUser() {
    const supabase = getSupabase();

    if (!supabase?.auth) return null;

    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    const user = data?.session?.user || null;
    if (!user) {
      state.userId = null;
      return null;
    }

    state.userId = user.id;
    return user;
  }

  /* =======================================================
     LOCAL STORAGE
  ======================================================= */

  function loadLocalSettings() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);

      if (!raw) {
        state.settings = structuredCloneSafe(DEFAULTS);
        return state.settings;
      }

      const parsed = JSON.parse(raw);

      state.settings = mergeSettings(DEFAULTS, parsed);

      return state.settings;
    } catch (error) {
      console.warn(
        "[EDUVORA Settings] Local settings unavailable:",
        error
      );

      state.settings = structuredCloneSafe(DEFAULTS);

      return state.settings;
    }
  }

  function saveLocalSettings() {
    try {
      localStorage.setItem(
        CONFIG.storageKey,
        JSON.stringify(state.settings)
      );

      return true;
    } catch (error) {
      console.warn(
        "[EDUVORA Settings] Could not save locally:",
        error
      );

      return false;
    }
  }

  /* =======================================================
     SUPABASE SETTINGS
  ======================================================= */

  async function loadRemoteSettings() {
    const supabase = getSupabase();

    if (!supabase || !state.userId) return null;

    try {
      const { data, error } = await supabase
        .from(CONFIG.profileTable)
        .select("preferences")
        .eq("id", state.userId)
        .maybeSingle();

      if (error) throw error;

      return data?.preferences || null;
    } catch (error) {
      console.warn(
        "[EDUVORA Settings] Remote settings unavailable:",
        error.message
      );

      return null;
    }
  }

  async function saveRemoteSettings() {
    const supabase = getSupabase();

    if (!supabase || !state.userId) {
      return {
        success: false,
        localOnly: true,
        message: "Settings saved locally only."
      };
    }

    try {
      const { error } = await supabase
        .from(CONFIG.profileTable)
        .upsert({
          id: state.userId,
          preferences: state.settings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: "id"
        });

      if (error) throw error;

      return {
        success: true,
        localOnly: false
      };
    } catch (error) {
      console.error(
        "[EDUVORA Settings] Remote save failed:",
        error
      );

      dispatch(EVENTS.error, {
        action: "save",
        message: error.message
      });

      return {
        success: false,
        localOnly: true,
        message: error.message
      };
    }
  }

  /* =======================================================
     APPLY APPEARANCE
  ======================================================= */

  function applyTheme(theme) {
    const validThemes = [
      "dark",
      "light",
      "system"
    ];

    if (!validThemes.includes(theme)) {
      theme = CONFIG.defaultTheme;
    }

    const root = document.documentElement;

    if (theme === "system") {
      const prefersDark = window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;

      root.dataset.theme = prefersDark ? "dark" : "light";
      root.style.colorScheme = prefersDark ? "dark" : "light";
    } else {
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
    }

    const app = getApp();

    if (app?.theme?.set) {
      try {
        app.theme.set(theme);
      } catch (error) {
        console.warn("[EDUVORA Settings] Theme integration:", error);
      }
    }
  }

  function applyAccentColor(color) {
    const colors = {
      violet: "#8b7cff",
      blue: "#4d9dff",
      cyan: "#26c6da",
      green: "#35c98a",
      pink: "#f078bb",
      orange: "#f3a34b"
    };

    const value = colors[color] || colors.violet;

    document.documentElement.style.setProperty(
      "--eduvora-accent",
      value
    );

    document.documentElement.style.setProperty(
      "--primary",
      value
    );
  }

  function applyCompactMode(enabled) {
    document.documentElement.classList.toggle(
      "eduvora-compact-mode",
      Boolean(enabled)
    );
  }

  function applyReducedMotion(enabled) {
    document.documentElement.classList.toggle(
      "eduvora-reduced-motion",
      Boolean(enabled)
    );
  }

  function applyFontSize(size) {
    const sizes = {
      small: "14px",
      medium: "16px",
      large: "18px",
      "extra-large": "20px"
    };

    document.documentElement.style.setProperty(
      "--eduvora-base-font-size",
      sizes[size] || sizes.medium
    );
  }

  function applyAccessibility() {
    const settings = state.settings.accessibility;
    const root = document.documentElement;

    root.classList.toggle(
      "eduvora-high-contrast",
      Boolean(settings.highContrast)
    );

    root.classList.toggle(
      "eduvora-larger-text",
      Boolean(settings.largerText)
    );

    root.classList.toggle(
      "eduvora-keyboard-navigation",
      Boolean(settings.keyboardNavigation)
    );

    root.classList.toggle(
      "eduvora-accessibility-reduced-motion",
      Boolean(settings.reduceAnimations)
    );
  }

  function applyAllSettings() {
    const appearance = state.settings.appearance;

    applyTheme(appearance.theme);
    applyAccentColor(appearance.accentColor);
    applyCompactMode(appearance.compactMode);

    applyReducedMotion(
      appearance.reducedMotion ||
      state.settings.accessibility.reduceAnimations
    );

    applyFontSize(appearance.fontSize);
    applyAccessibility();

    const tracker = getTracker();

    if (tracker?.setDailyGoal) {
      tracker.setDailyGoal(
        state.settings.study.dailyGoalMinutes
      );
    }

    const notifications = getNotifications();

    if (notifications?.updatePreferences) {
      notifications.updatePreferences(
        state.settings.notifications
      );
    }
  }

  /* =======================================================
     RENDER SETTINGS CONTROLS
  ======================================================= */

  function renderControls() {
    document.querySelectorAll("[data-setting]").forEach((element) => {
      const path = element.dataset.setting;

      if (!path) return;

      const value = getNestedValue(state.settings, path);

      if (element.type === "checkbox") {
        element.checked = Boolean(value);
      } else if (value !== undefined && value !== null) {
        element.value = String(value);
      }
    });

    document.querySelectorAll("[data-setting-value]").forEach((element) => {
      const value = getNestedValue(
        state.settings,
        element.dataset.settingValue
      );

      if (value !== undefined) {
        element.textContent = String(value);
      }
    });
  }

  /* =======================================================
     VALIDATE AND UPDATE SETTINGS
  ======================================================= */

  function validateSetting(path, value) {
    if (path === "appearance.theme") {
      return ["dark", "light", "system"].includes(value);
    }

    if (path === "appearance.accentColor") {
      return [
        "violet",
        "blue",
        "cyan",
        "green",
        "pink",
        "orange"
      ].includes(value);
    }

    if (path === "appearance.fontSize") {
      return [
        "small",
        "medium",
        "large",
        "extra-large"
      ].includes(value);
    }

    if (path === "study.dailyGoalMinutes") {
      const number = Number(value);

      return Number.isInteger(number) &&
        number >= CONFIG.minimumDailyGoal &&
        number <= CONFIG.maximumDailyGoal;
    }

    if (path === "study.breakIntervalMinutes") {
      const number = Number(value);

      return Number.isInteger(number) &&
        number >= 5 &&
        number <= 180;
    }

    if (path === "study.reminderTime") {
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    }

    return true;
  }

  function updateSetting(path, value) {
    if (!path || typeof path !== "string") {
      return {
        success: false,
        message: "Invalid setting."
      };
    }

    if (getNestedValue(state.settings, path) === undefined) {
      return {
        success: false,
        message: "Unknown setting."
      };
    }

    if (!validateSetting(path, value)) {
      return {
        success: false,
        message: "Invalid setting value."
      };
    }

    const previousValue = getNestedValue(state.settings, path);

    if (typeof previousValue === "boolean") {
      value = Boolean(value);
    } else if (typeof previousValue === "number") {
      value = Number(value);
    } else {
      value = String(value);
    }

    setNestedValue(state.settings, path, value);

    applyAllSettings();
    saveLocalSettings();
    renderControls();

    dispatch(EVENTS.changed, {
      path,
      value,
      settings: getSettings()
    });

    return {
      success: true,
      path,
      value
    };
  }

  /* =======================================================
     SAVE SETTINGS
  ======================================================= */

  async function saveSettings() {
    if (state.saving) {
      return {
        success: false,
        message: "Settings are already being saved."
      };
    }

    state.saving = true;

    document.querySelectorAll("[data-settings-save]").forEach((button) => {
      button.disabled = true;
      button.textContent = "Saving...";
    });

    try {
      const localSaved = saveLocalSettings();
      const remote = await saveRemoteSettings();

      const success = localSaved || remote.success;

      if (!success) {
        throw new Error("Unable to save settings.");
      }

      dispatch(EVENTS.saved, {
        settings: getSettings(),
        remote: remote.success
      });

      showMessage(
        remote.success
          ? "Your settings have been saved."
          : "Settings saved on this device. Cloud sync is not available yet.",
        remote.success ? "success" : "info"
      );

      return {
        success: true,
        remote: remote.success
      };
    } catch (error) {
      showMessage(
        error.message || "Unable to save your settings.",
        "error"
      );

      return {
        success: false,
        message: error.message
      };
    } finally {
      state.saving = false;

      document.querySelectorAll("[data-settings-save]").forEach((button) => {
        button.disabled = false;
        button.textContent =
          button.dataset.originalText || "Save Settings";
      });
    }
  }

  /* =======================================================
     RESET SETTINGS
  ======================================================= */

  async function resetSettings() {
    state.settings = structuredCloneSafe(DEFAULTS);

    applyAllSettings();
    renderControls();
    saveLocalSettings();

    const result = await saveRemoteSettings();

    dispatch(EVENTS.reset, {
      settings: getSettings()
    });

    showMessage(
      result.success
        ? "Settings have been restored to defaults."
        : "Default settings restored on this device.",
      "success"
    );

    return {
      success: true,
      remote: result.success
    };
  }

  /* =======================================================
     PASSWORD MANAGEMENT
  ======================================================= */

  async function updatePassword(newPassword) {
    const supabase = getSupabase();

    if (!supabase?.auth) {
      return {
        success: false,
        message: "Authentication is not configured."
      };
    }

    if (!newPassword || newPassword.length < 10) {
      return {
        success: false,
        message: "Password must contain at least 10 characters."
      };
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      return {
        success: true,
        message: "Password updated successfully."
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /* =======================================================
     SIGN OUT
  ======================================================= */

  async function signOut() {
    const auth = window.EDUVORA_AUTH || EDUVORA.auth;

    if (auth?.logout) {
      return auth.logout();
    }

    const supabase = getSupabase();

    if (!supabase?.auth) {
      return {
        success: false,
        message: "Authentication is not configured."
      };
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      return {
        success: false,
        message: error.message
      };
    }

    return {
      success: true
    };
  }

  /* =======================================================
     EXPORT SETTINGS
  ======================================================= */

  function exportSettings() {
    const data = JSON.stringify(
      {
        application: "EDUVORA",
        exportedAt: new Date().toISOString(),
        settings: state.settings
      },
      null,
      2
    );

    const blob = new Blob([data], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "eduvora-settings.json";

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);

    return true;
  }

  /* =======================================================
     PASSWORD FORM
  ======================================================= */

  function bindPasswordForm() {
    document.querySelectorAll(
      "[data-password-change-form]"
    ).forEach((form) => {
      if (form.dataset.settingsBound === "true") return;

      form.dataset.settingsBound = "true";

      form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const newPassword =
          form.querySelector("[name='new_password']")?.value || "";

        const confirmPassword =
          form.querySelector("[name='confirm_password']")?.value || "";

        if (newPassword !== confirmPassword) {
          showMessage("Passwords do not match.", "error");
          return;
        }

        const result = await updatePassword(newPassword);

        showMessage(
          result.message,
          result.success ? "success" : "error"
        );

        if (result.success) {
          form.reset();
        }
      });
    });
  }

  /* =======================================================
     UI EVENT BINDING
  ======================================================= */

  function bindSettingsControls() {
    document.querySelectorAll("[data-setting]").forEach((element) => {
      if (element.dataset.settingsBound === "true") return;

      element.dataset.settingsBound = "true";

      const eventName = element.type === "checkbox"
        ? "change"
        : "change";

      element.addEventListener(eventName, () => {
        const path = element.dataset.setting;

        const value = element.type === "checkbox"
          ? element.checked
          : element.value;

        const result = updateSetting(path, value);

        if (!result.success) {
          showMessage(result.message, "error");
          renderControls();
        }
      });
    });

    document.querySelectorAll("[data-settings-save]").forEach((button) => {
      if (button.dataset.settingsBound === "true") return;

      button.dataset.settingsBound = "true";
      button.dataset.originalText =
        button.textContent.trim() || "Save Settings";

      button.addEventListener("click", saveSettings);
    });

    document.querySelectorAll("[data-settings-reset]").forEach((button) => {
      if (button.dataset.settingsBound === "true") return;

      button.dataset.settingsBound = "true";

      button.addEventListener("click", async () => {
        const confirmed = window.confirm(
          "Restore all settings to their default values?"
        );

        if (confirmed) {
          await resetSettings();
        }
      });
    });

    document.querySelectorAll("[data-settings-export]").forEach((button) => {
      if (button.dataset.settingsBound === "true") return;

      button.dataset.settingsBound = "true";
      button.addEventListener("click", exportSettings);
    });

    document.querySelectorAll("[data-settings-signout]").forEach((button) => {
      if (button.dataset.settingsBound === "true") return;

      button.dataset.settingsBound = "true";

      button.addEventListener("click", async () => {
        const confirmed = window.confirm(
          "Are you sure you want to sign out?"
        );

        if (!confirmed) return;

        const result = await signOut();

        if (!result?.success) {
          showMessage(
            result?.message || "Unable to sign out.",
            "error"
          );
        }
      });
    });
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getSettings() {
    return structuredCloneSafe(state.settings);
  }

  function getState() {
    return {
      initialized: state.initialized,
      saving: state.saving,
      userId: state.userId,
      settings: getSettings()
    };
  }

  async function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    loadLocalSettings();

    try {
      const user = await resolveUser();

      if (user) {
        const remote = await loadRemoteSettings();

        if (remote) {
          state.settings = mergeSettings(DEFAULTS, remote);
          saveLocalSettings();
        }
      }
    } catch (error) {
      console.warn(
        "[EDUVORA Settings] Cloud settings could not load:",
        error.message
      );
    }

    applyAllSettings();
    renderControls();

    bindSettingsControls();
    bindPasswordForm();

    dispatch(EVENTS.loaded, {
      settings: getSettings()
    });

    console.info("[EDUVORA Settings] Initialized.");

    return getState();
  }

  function destroy() {
    state.initialized = false;
  }

  const Settings = {
    initialize,
    destroy,

    getSettings,
    getState,

    update: updateSetting,
    save: saveSettings,
    reset: resetSettings,

    apply: applyAllSettings,

    updatePassword,
    signOut,
    export: exportSettings,

    events: EVENTS,
    defaults: structuredCloneSafe(DEFAULTS),
    config: CONFIG
  };

  window.EDUVORA_SETTINGS = Settings;
  EDUVORA.settings = Settings;

  /* =======================================================
     AUTOMATIC INITIALIZATION
  ======================================================= */

  function boot() {
    initialize().catch((error) => {
      console.error(
        "[EDUVORA Settings] Initialization failed:",
        error
      );
    });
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
