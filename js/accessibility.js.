
"use strict";

/* =========================================================
   EDUVORA — ACCESSIBILITY ENGINE
   File: js/accessibility.js

   FEATURES:
   1. High contrast mode.
   2. Adjustable font size.
   3. Reduced motion support.
   4. Keyboard navigation.
   5. Visible keyboard focus.
   6. Screen-reader announcements.
   7. Skip-to-content support.
   8. Accessible dropdowns.
   9. Accessible mobile navigation.
   10. Accessible modal handling.
   11. Image alternative-text checks.
   12. Form accessibility improvements.
   13. Accessible status messages.
   14. Persistent accessibility preferences.

   Integrates with:
   - EDUVORA.settings
   - EDUVORA.config
   - EDUVORA.app

   IMPORTANT:
   Accessibility features supplement, but do not replace,
   proper semantic HTML, keyboard testing and screen-reader
   testing.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    storageKey: "eduvora_accessibility_preferences",

    fontSizes: {
      small: "14px",
      normal: "16px",
      large: "18px",
      extraLarge: "20px"
    },

    defaultPreferences: {
      highContrast: false,
      fontSize: "normal",
      reducedMotion: false,
      keyboardNavigation: true,
      underlineLinks: false,
      readableFont: false
    },

    selectors: {
      content: [
        "main",
        "#main-content",
        "[data-main-content]"
      ],

      navigation: [
        "[data-mobile-nav]",
        ".mobile-navigation",
        ".main-navigation"
      ],

      modal: [
        "[role='dialog']",
        "[data-modal]"
      ]
    }
  };

  const state = {
    initialized: false,
    preferences: { ...CONFIG.defaultPreferences },
    keyboardUser: false,
    previousFocus: null,
    activeModal: null,
    observer: null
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

  function safeParse(value) {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  function getValidFontSize(value) {
    return Object.prototype.hasOwnProperty.call(
      CONFIG.fontSizes,
      value
    )
      ? value
      : "normal";
  }

  function mergePreferences(saved) {
    const result = {
      ...CONFIG.defaultPreferences,
      ...(saved && typeof saved === "object" ? saved : {})
    };

    result.highContrast = Boolean(result.highContrast);
    result.reducedMotion = Boolean(result.reducedMotion);
    result.keyboardNavigation = Boolean(result.keyboardNavigation);
    result.underlineLinks = Boolean(result.underlineLinks);
    result.readableFont = Boolean(result.readableFont);

    result.fontSize = getValidFontSize(result.fontSize);

    return result;
  }

  function loadPreferences() {
    try {
      const saved = localStorage.getItem(CONFIG.storageKey);

      return mergePreferences(
        saved ? safeParse(saved) : null
      );
    } catch (error) {
      console.warn(
        "[EDUVORA Accessibility] Could not load preferences.",
        error
      );

      return { ...CONFIG.defaultPreferences };
    }
  }

  function savePreferences() {
    try {
      localStorage.setItem(
        CONFIG.storageKey,
        JSON.stringify(state.preferences)
      );

      return true;
    } catch (error) {
      console.warn(
        "[EDUVORA Accessibility] Could not save preferences.",
        error
      );

      return false;
    }
  }

  function getFocusableElements(container) {
    if (!container) return [];

    return Array.from(
      container.querySelectorAll(`
        a[href],
        area[href],
        button:not([disabled]),
        input:not([disabled]),
        select:not([disabled]),
        textarea:not([disabled]),
        iframe,
        object,
        embed,
        [contenteditable="true"],
        [tabindex]:not([tabindex="-1"])
      `)
    ).filter((element) => {
      return (
        element.getAttribute("aria-hidden") !== "true" &&
        element.getAttribute("tabindex") !== "-1" &&
        element.getClientRects().length > 0
      );
    });
  }

  /* =======================================================
     SCREEN READER ANNOUNCEMENTS
  ======================================================= */

  function getLiveRegion() {
    let region = document.getElementById(
      "eduvora-accessibility-live-region"
    );

    if (!region) {
      region = document.createElement("div");

      region.id = "eduvora-accessibility-live-region";
      region.setAttribute("role", "status");
      region.setAttribute("aria-live", "polite");
      region.setAttribute("aria-atomic", "true");

      Object.assign(region.style, {
        position: "absolute",
        width: "1px",
        height: "1px",
        padding: "0",
        margin: "-1px",
        overflow: "hidden",
        clip: "rect(0, 0, 0, 0)",
        whiteSpace: "nowrap",
        border: "0"
      });

      document.body.appendChild(region);
    }

    return region;
  }

  function announce(message, priority = "polite") {
    if (!message) return;

    const region = getLiveRegion();

    region.setAttribute("aria-live", priority);

    region.textContent = "";

    window.setTimeout(() => {
      region.textContent = String(message);
    }, 30);
  }

  /* =======================================================
     APPLY ACCESSIBILITY PREFERENCES
  ======================================================= */

  function applyPreferences() {
    const root = document.documentElement;
    const preferences = state.preferences;

    root.classList.toggle(
      "eduvora-high-contrast",
      preferences.highContrast
    );

    root.classList.toggle(
      "eduvora-reduced-motion",
      preferences.reducedMotion
    );

    root.classList.toggle(
      "eduvora-underline-links",
      preferences.underlineLinks
    );

    root.classList.toggle(
      "eduvora-readable-font",
      preferences.readableFont
    );

    root.dataset.eduvoraFontSize = preferences.fontSize;

    root.style.setProperty(
      "--eduvora-accessibility-font-size",
      CONFIG.fontSizes[preferences.fontSize]
    );

    if (preferences.reducedMotion) {
      root.style.setProperty(
        "scroll-behavior",
        "auto",
        "important"
      );
    } else {
      root.style.removeProperty("scroll-behavior");
    }

    syncControls();

    dispatch("eduvora:accessibilitychange", {
      preferences: { ...preferences }
    });
  }

  /* =======================================================
     UPDATE PREFERENCES
  ======================================================= */

  function updatePreference(key, value) {
    if (
      !Object.prototype.hasOwnProperty.call(
        state.preferences,
        key
      )
    ) {
      return false;
    }

    if (key === "fontSize") {
      value = getValidFontSize(value);
    } else {
      value = Boolean(value);
    }

    state.preferences[key] = value;

    savePreferences();
    applyPreferences();

    announce(
      `${key.replace(/([A-Z])/g, " $1")} updated.`
    );

    return true;
  }

  function setHighContrast(enabled) {
    return updatePreference("highContrast", enabled);
  }

  function setReducedMotion(enabled) {
    return updatePreference("reducedMotion", enabled);
  }

  function setFontSize(size) {
    return updatePreference("fontSize", size);
  }

  function setKeyboardNavigation(enabled) {
    return updatePreference("keyboardNavigation", enabled);
  }

  function setUnderlineLinks(enabled) {
    return updatePreference("underlineLinks", enabled);
  }

  function setReadableFont(enabled) {
    return updatePreference("readableFont", enabled);
  }

  function resetPreferences() {
    state.preferences = {
      ...CONFIG.defaultPreferences
    };

    savePreferences();
    applyPreferences();

    announce("Accessibility settings restored to defaults.");

    return getPreferences();
  }

  function getPreferences() {
    return { ...state.preferences };
  }

  /* =======================================================
     SYNC ACCESSIBILITY CONTROLS
  ======================================================= */

  function syncControls() {
    document.querySelectorAll(
      "[data-accessibility-setting]"
    ).forEach((control) => {
      const key = control.dataset.accessibilitySetting;

      if (
        !Object.prototype.hasOwnProperty.call(
          state.preferences,
          key
        )
      ) {
        return;
      }

      const value = state.preferences[key];

      if (control.type === "checkbox") {
        control.checked = Boolean(value);
      } else {
        control.value = String(value);
      }

      control.setAttribute(
        "aria-checked",
        String(Boolean(value))
      );
    });
  }

  /* =======================================================
     BIND ACCESSIBILITY SETTINGS
  ======================================================= */

  function bindSettingsControls() {
    document.querySelectorAll(
      "[data-accessibility-setting]"
    ).forEach((control) => {
      if (control.dataset.accessibilityBound === "true") {
        return;
      }

      control.dataset.accessibilityBound = "true";

      const key = control.dataset.accessibilitySetting;

      control.addEventListener("change", () => {
        if (
          !Object.prototype.hasOwnProperty.call(
            state.preferences,
            key
          )
        ) {
          return;
        }

        if (key === "fontSize") {
          setFontSize(control.value);
        } else {
          updatePreference(key, control.checked);
        }
      });
    });

    document.querySelectorAll(
      "[data-accessibility-action]"
    ).forEach((button) => {
      if (button.dataset.accessibilityBound === "true") {
        return;
      }

      button.dataset.accessibilityBound = "true";

      button.addEventListener("click", () => {
        const action = button.dataset.accessibilityAction;

        if (action === "reset") {
          resetPreferences();
        }

        if (action === "increase-font") {
          increaseFontSize();
        }

        if (action === "decrease-font") {
          decreaseFontSize();
        }

        if (action === "toggle-contrast") {
          setHighContrast(!state.preferences.highContrast);
        }

        if (action === "toggle-motion") {
          setReducedMotion(!state.preferences.reducedMotion);
        }
      });
    });

    syncControls();
  }

  /* =======================================================
     FONT SIZE CONTROLS
  ======================================================= */

  function increaseFontSize() {
    const sizes = Object.keys(CONFIG.fontSizes);

    const current = sizes.indexOf(
      state.preferences.fontSize
    );

    const next = Math.min(current + 1, sizes.length - 1);

    return setFontSize(sizes[next]);
  }

  function decreaseFontSize() {
    const sizes = Object.keys(CONFIG.fontSizes);

    const current = sizes.indexOf(
      state.preferences.fontSize
    );

    const next = Math.max(current - 1, 0);

    return setFontSize(sizes[next]);
  }

  /* =======================================================
     KEYBOARD NAVIGATION
  ======================================================= */

  function bindKeyboardNavigation() {
    document.addEventListener(
      "keydown",
      (event) => {
        state.keyboardUser = true;

        document.documentElement.classList.add(
          "eduvora-keyboard-user"
        );

        if (event.key === "Escape") {
          closeActiveModal();
          closeAccessibleMenus();
        }

        if (
          event.key === "Tab" &&
          state.activeModal
        ) {
          trapModalFocus(event);
        }
      },
      true
    );

    document.addEventListener(
      "pointerdown",
      () => {
        state.keyboardUser = false;

        document.documentElement.classList.remove(
          "eduvora-keyboard-user"
        );
      },
      true
    );

    document.addEventListener(
      "click",
      (event) => {
        const target = event.target.closest(
          "[data-accessible-toggle]"
        );

        if (!target) return;

        const menuId = target.dataset.accessibleToggle;

        const menu = document.getElementById(menuId);

        if (!menu) return;

        const isOpen =
          target.getAttribute("aria-expanded") === "true";

        target.setAttribute(
          "aria-expanded",
          String(!isOpen)
        );

        menu.hidden = isOpen;

        if (!isOpen) {
          const first = getFocusableElements(menu)[0];

          if (first) first.focus();
        }
      }
    );
  }

  function closeAccessibleMenus() {
    document.querySelectorAll(
      "[data-accessible-toggle][aria-expanded='true']"
    ).forEach((button) => {
      const menuId = button.dataset.accessibleToggle;

      const menu = document.getElementById(menuId);

      button.setAttribute("aria-expanded", "false");

      if (menu) menu.hidden = true;
    });
  }

  /* =======================================================
     SKIP TO MAIN CONTENT
  ======================================================= */

  function createSkipLink() {
    if (document.getElementById("eduvora-skip-link")) {
      return;
    }

    const skip = document.createElement("a");

    skip.id = "eduvora-skip-link";
    skip.href = "#main-content";
    skip.className = "eduvora-skip-link";
    skip.textContent = "Skip to main content";

    Object.assign(skip.style, {
      position: "absolute",
      top: "8px",
      left: "-9999px",
      zIndex: "999999",
      padding: "12px 18px",
      background: "#ffffff",
      color: "#111111",
      border: "2px solid currentColor",
      borderRadius: "6px",
      fontWeight: "700"
    });

    skip.addEventListener("focus", () => {
      skip.style.left = "8px";
    });

    skip.addEventListener("blur", () => {
      skip.style.left = "-9999px";
    });

    skip.addEventListener("click", (event) => {
      const main = document.querySelector(
        "#main-content, main, [data-main-content]"
      );

      if (!main) return;

      event.preventDefault();

      if (!main.hasAttribute("tabindex")) {
        main.setAttribute("tabindex", "-1");
      }

      main.focus();

      main.scrollIntoView({
        behavior: state.preferences.reducedMotion
          ? "auto"
          : "smooth",
        block: "start"
      });
    });

    document.body.prepend(skip);
  }

  /* =======================================================
     ACCESSIBLE MODALS
  ======================================================= */

  function openModal(modal) {
    const element =
      typeof modal === "string"
        ? document.querySelector(modal)
        : modal;

    if (!element) return false;

    state.previousFocus = document.activeElement;
    state.activeModal = element;

    element.hidden = false;

    element.setAttribute("aria-modal", "true");

    if (!element.hasAttribute("role")) {
      element.setAttribute("role", "dialog");
    }

    if (!element.hasAttribute("tabindex")) {
      element.setAttribute("tabindex", "-1");
    }

    const focusable = getFocusableElements(element);

    if (focusable.length) {
      focusable[0].focus();
    } else {
      element.focus();
    }

    return true;
  }

  function closeModal(modal) {
    const element =
      typeof modal === "string"
        ? document.querySelector(modal)
        : modal || state.activeModal;

    if (!element) return false;

    element.hidden = true;
    element.removeAttribute("aria-modal");

    if (state.activeModal === element) {
      state.activeModal = null;

      if (
        state.previousFocus &&
        typeof state.previousFocus.focus === "function"
      ) {
        state.previousFocus.focus();
      }

      state.previousFocus = null;
    }

    return true;
  }

  function closeActiveModal() {
    if (!state.activeModal) return;

    closeModal(state.activeModal);
  }

  function trapModalFocus(event) {
    const modal = state.activeModal;

    if (!modal) return;

    const elements = getFocusableElements(modal);

    if (!elements.length) {
      event.preventDefault();
      modal.focus();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (
      event.shiftKey &&
      document.activeElement === first
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  /* =======================================================
     ACCESSIBLE FORM SUPPORT
  ======================================================= */

  function improveFormAccessibility() {
    document.querySelectorAll("input, select, textarea").forEach(
      (field) => {
        if (
          field.type === "hidden" ||
          field.type === "submit" ||
          field.type === "button"
        ) {
          return;
        }

        if (
          field.id &&
          !field.hasAttribute("aria-label") &&
          !field.hasAttribute("aria-labelledby")
        ) {
          const label = document.querySelector(
            `label[for="${CSS.escape(field.id)}"]`
          );

          if (label) {
            field.setAttribute(
              "aria-labelledby",
              label.id || createLabelId(label)
            );
          }
        }

        if (field.required) {
          field.setAttribute("aria-required", "true");
        }

        if (field.disabled) {
          field.setAttribute("aria-disabled", "true");
        }
      }
    );
  }

  function createLabelId(label) {
    if (!label.id) {
      label.id = `eduvora-label-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
    }

    return label.id;
  }

  /* =======================================================
     ACCESSIBLE IMAGE CHECKS
  ======================================================= */

  function checkImages() {
    document.querySelectorAll("img").forEach((image) => {
      if (
        !image.hasAttribute("alt") &&
        !image.closest("[aria-hidden='true']")
      ) {
        console.warn(
          "[EDUVORA Accessibility] Image missing alt text:",
          image
        );
      }
    });
  }

  /* =======================================================
     ACCESSIBLE MOBILE NAVIGATION
  ======================================================= */

  function bindMobileNavigation() {
    document.querySelectorAll(
      "[data-mobile-menu-toggle]"
    ).forEach((button) => {
      if (button.dataset.accessibilityBound === "true") {
        return;
      }

      button.dataset.accessibilityBound = "true";

      const targetId = button.dataset.mobileMenuToggle;

      const menu = document.getElementById(targetId);

      if (!menu) return;

      button.setAttribute("aria-controls", targetId);

      if (!button.hasAttribute("aria-expanded")) {
        button.setAttribute("aria-expanded", "false");
      }

      button.addEventListener("click", () => {
        const expanded =
          button.getAttribute("aria-expanded") === "true";

        button.setAttribute(
          "aria-expanded",
          String(!expanded)
        );

        menu.hidden = expanded;

        if (!expanded) {
          const first = getFocusableElements(menu)[0];

          if (first) first.focus();
        }
      });
    });
  }

  /* =======================================================
     ACCESSIBILITY OBSERVER
  ======================================================= */

  function observeDynamicContent() {
    if (!("MutationObserver" in window)) return;

    if (state.observer) {
      state.observer.disconnect();
    }

    state.observer = new MutationObserver((mutations) => {
      let needsFormCheck = false;
      let needsImageCheck = false;
      let needsControlBinding = false;

      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;

          if (
            node.matches?.(
              "input,select,textarea,form"
            ) ||
            node.querySelector?.(
              "input,select,textarea,form"
            )
          ) {
            needsFormCheck = true;
          }

          if (
            node.matches?.("img") ||
            node.querySelector?.("img")
          ) {
            needsImageCheck = true;
          }

          if (
            node.matches?.(
              "[data-accessibility-setting], [data-accessibility-action], [data-mobile-menu-toggle]"
            ) ||
            node.querySelector?.(
              "[data-accessibility-setting], [data-accessibility-action], [data-mobile-menu-toggle]"
            )
          ) {
            needsControlBinding = true;
          }
        });
      });

      if (needsFormCheck) improveFormAccessibility();
      if (needsImageCheck) checkImages();

      if (needsControlBinding) {
        bindSettingsControls();
        bindMobileNavigation();
      }
    });

    state.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /* =======================================================
     ACCESSIBILITY AUDIT
  ======================================================= */

  function runBasicAudit() {
    const issues = [];

    if (
      !document.querySelector(
        "main, #main-content, [data-main-content]"
      )
    ) {
      issues.push({
        type: "structure",
        message: "Main content landmark is missing."
      });
    }

    document.querySelectorAll("img").forEach((image) => {
      if (
        !image.hasAttribute("alt") &&
        !image.closest("[aria-hidden='true']")
      ) {
        issues.push({
          type: "image",
          message: "Image is missing alternative text."
        });
      }
    });

    document.querySelectorAll("button").forEach((button) => {
      const hasText = Boolean(
        button.textContent.trim()
      );

      const hasAccessibleName =
        button.hasAttribute("aria-label") ||
        button.hasAttribute("aria-labelledby") ||
        hasText ||
        Boolean(button.querySelector("img[alt]"));

      if (!hasAccessibleName) {
        issues.push({
          type: "button",
          message: "Button is missing an accessible name."
        });
      }
    });

    document.querySelectorAll("a").forEach((link) => {
      if (
        !link.textContent.trim() &&
        !link.hasAttribute("aria-label") &&
        !link.hasAttribute("aria-labelledby") &&
        !link.querySelector("img[alt]")
      ) {
        issues.push({
          type: "link",
          message: "Link is missing an accessible name."
        });
      }
    });

    document.querySelectorAll("input,select,textarea").forEach(
      (field) => {
        if (
          field.type === "hidden" ||
          field.type === "submit" ||
          field.type === "button"
        ) {
          return;
        }

        const hasLabel =
          field.labels?.length > 0 ||
          field.hasAttribute("aria-label") ||
          field.hasAttribute("aria-labelledby");

        if (!hasLabel) {
          issues.push({
            type: "form",
            message: "Form field is missing an accessible label."
          });
        }
      }
    );

    return {
      passed: issues.length === 0,
      issueCount: issues.length,
      issues
    };
  }

  /* =======================================================
     SETTINGS INTEGRATION
  ======================================================= */

  function syncWithSettingsModule() {
    const settings = EDUVORA.settings;

    if (
      !settings ||
      typeof settings.getSettings !== "function"
    ) {
      return;
    }

    try {
      const saved = settings.getSettings();

      const accessibility = saved?.accessibility;

      if (!accessibility) return;

      state.preferences = mergePreferences({
        highContrast: accessibility.highContrast,
        fontSize: accessibility.fontSize,
        reducedMotion: accessibility.reduceAnimations,
        keyboardNavigation: accessibility.keyboardNavigation
      });

      savePreferences();
      applyPreferences();
    } catch (error) {
      console.warn(
        "[EDUVORA Accessibility] Settings sync skipped:",
        error.message
      );
    }
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      keyboardUser: state.keyboardUser,
      activeModal: Boolean(state.activeModal),
      preferences: getPreferences()
    };
  }

  function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.preferences = loadPreferences();

    applyPreferences();

    createSkipLink();

    bindSettingsControls();
    bindKeyboardNavigation();
    bindMobileNavigation();

    improveFormAccessibility();
    checkImages();

    observeDynamicContent();

    syncWithSettingsModule();

    state.initialized = true;

    dispatch("eduvora:accessibilityinitialized", {
      preferences: getPreferences()
    });

    console.info(
      "[EDUVORA Accessibility] Initialized."
    );

    return getState();
  }

  function destroy() {
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }

    closeActiveModal();

    state.initialized = false;
  }

  const Accessibility = {
    initialize,
    destroy,

    getState,
    getPreferences,

    updatePreference,
    setHighContrast,
    setReducedMotion,
    setFontSize,
    setKeyboardNavigation,
    setUnderlineLinks,
    setReadableFont,

    increaseFontSize,
    decreaseFontSize,

    resetPreferences,

    announce,

    openModal,
    closeModal,
    closeActiveModal,

    getFocusableElements,

    runBasicAudit,

    applyPreferences,
    syncControls,

    config: CONFIG
  };

  window.EDUVORA_ACCESSIBILITY = Accessibility;
  EDUVORA.accessibility = Accessibility;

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
