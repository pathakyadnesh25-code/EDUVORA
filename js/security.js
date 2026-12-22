
"use strict";

/* =========================================================
   EDUVORA — SECURITY MANAGEMENT
   File: js/security.js

   Features:
   1. Safe URL validation.
   2. HTML escaping and input sanitization.
   3. Session monitoring.
   4. Authentication state monitoring.
   5. Protected page checks.
   6. Secure redirect validation.
   7. Form security checks.
   8. External link protection.
   9. Suspicious input detection.
   10. Security event logging.

   IMPORTANT:
   Frontend security is supplementary.
   Real security requires:
   - Supabase Row Level Security (RLS).
   - Server-side authorization.
   - Secure backend validation.
   - Payment signature verification.
   - Correct database permissions.
   - HTTPS.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    sessionCheckInterval: 60000,

    maxInputLength: 10000,

    maxUrlLength: 2048,

    allowedProtocols: [
      "https:",
      "http:"
    ],

    blockedProtocols: [
      "javascript:",
      "data:",
      "vbscript:",
      "file:"
    ],

    protectedPagePaths: [
      "dashboard.html",
      "profile.html",
      "settings.html",
      "results.html",
      "student-progress.html",
      "my-progress.html"
    ],

    loginPage: "login.html",

    enableExternalLinkProtection: true,

    enableFormProtection: true,

    enableSessionMonitoring: true,

    enableConsoleWarnings: true
  };

  const EVENTS = {
    initialized: "eduvora:securityinitialized",
    sessionChecked: "eduvora:securitysessionchecked",
    sessionExpired: "eduvora:securitysessionexpired",
    suspiciousInput: "eduvora:securitysuspiciousinput",
    invalidUrl: "eduvora:securityinvalidurl",
    accessDenied: "eduvora:securityaccessdenied",
    error: "eduvora:securityerror"
  };

  const state = {
    initialized: false,
    authenticated: false,
    userId: null,
    monitoring: false,
    lastSessionCheck: null,
    sessionTimer: null,
    lastError: null
  };

  /* =======================================================
     EVENT SYSTEM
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

  /* =======================================================
     BASIC HELPERS
  ======================================================= */

  function getSupabase() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      window.studyverseSupabase ||
      null
    );
  }

  function logWarning(message, details = {}) {
    if (!CONFIG.enableConsoleWarnings) return;

    console.warn(
      "[EDUVORA Security]",
      message,
      details
    );
  }

  function normalizeString(value) {
    return String(value ?? "");
  }

  /* =======================================================
     HTML ESCAPING
  ======================================================= */

  function escapeHTML(value) {
    return normalizeString(value).replace(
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

  /* =======================================================
     INPUT SANITIZATION
  ======================================================= */

  function sanitizeText(value, maxLength = CONFIG.maxInputLength) {
    let text = normalizeString(value);

    text = text
      .replace(/\u0000/g, "")
      .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g, "");

    return text.slice(0, maxLength).trim();
  }

  function sanitizeEmail(value) {
    const email = sanitizeText(value, 254).toLowerCase();

    const valid =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    return valid ? email : "";
  }

  function sanitizePhone(value) {
    return normalizeString(value)
      .replace(/[^\d+]/g, "")
      .slice(0, 20);
  }

  function sanitizeFilename(value) {
    return sanitizeText(value, 150)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/^\.+/, "");
  }

  /* =======================================================
     SUSPICIOUS INPUT DETECTION
  ======================================================= */

  function detectSuspiciousInput(value) {
    const text = normalizeString(value).toLowerCase();

    const patterns = [
      /<script\b/i,
      /javascript\s*:/i,
      /onerror\s*=/i,
      /onload\s*=/i,
      /<iframe\b/i,
      /<object\b/i,
      /<embed\b/i,
      /document\.cookie/i,
      /window\.location/i,
      /union\s+select/i,
      /drop\s+table/i,
      /insert\s+into/i,
      /delete\s+from/i,
      /--\s/
    ];

    const matched = patterns.some(
      (pattern) => pattern.test(text)
    );

    if (matched) {
      dispatch(EVENTS.suspiciousInput, {
        detected: true,
        // Never send raw sensitive input into analytics/logs.
        inputLength: text.length
      });

      logWarning("Potentially unsafe input detected.");
    }

    return matched;
  }

  /* =======================================================
     URL VALIDATION
  ======================================================= */

  function isSafeURL(value, options = {}) {
    const {
      sameOriginOnly = false,
      allowRelative = true
    } = options;

    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > CONFIG.maxUrlLength
    ) {
      return false;
    }

    const input = value.trim();

    if (
      CONFIG.blockedProtocols.some((protocol) =>
        input.toLowerCase().startsWith(protocol)
      )
    ) {
      return false;
    }

    let url;

    try {
      url = new URL(input, window.location.origin);
    } catch {
      return false;
    }

    if (
      !CONFIG.allowedProtocols.includes(url.protocol)
    ) {
      return false;
    }

    if (
      url.username ||
      url.password
    ) {
      return false;
    }

    if (
      sameOriginOnly &&
      url.origin !== window.location.origin
    ) {
      return false;
    }

    if (
      !allowRelative &&
      !/^https?:\/\//i.test(input)
    ) {
      return false;
    }

    return true;
  }

  function safeRedirect(value, fallback = "index.html") {
    if (!isSafeURL(value, { sameOriginOnly: true })) {
      dispatch(EVENTS.invalidUrl, {
        reason: "unsafe_redirect"
      });

      return fallback;
    }

    const url = new URL(value, window.location.origin);

    // Avoid redirecting to a different origin.
    if (url.origin !== window.location.origin) {
      return fallback;
    }

    return url.href;
  }

  function safeOpenExternal(value) {
    if (!isSafeURL(value, {
      sameOriginOnly: false,
      allowRelative: false
    })) {
      dispatch(EVENTS.invalidUrl, {
        reason: "unsafe_external_link"
      });

      return false;
    }

    const url = new URL(value);

    // Only open HTTPS external destinations.
    if (
      url.origin !== window.location.origin &&
      url.protocol !== "https:"
    ) {
      return false;
    }

    window.open(
      url.href,
      "_blank",
      "noopener,noreferrer"
    );

    return true;
  }

  /* =======================================================
     AUTHENTICATION
  ======================================================= */

  async function getSession() {
    const supabase = getSupabase();

    if (!supabase) {
      return null;
    }

    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    return data?.session || null;
  }

  async function checkSession() {
    try {
      const session = await getSession();

      state.authenticated = Boolean(session?.user?.id);
      state.userId = session?.user?.id || null;
      state.lastSessionCheck = new Date().toISOString();

      dispatch(EVENTS.sessionChecked, {
        authenticated: state.authenticated
      });

      return state.authenticated;
    } catch (error) {
      state.lastError = error.message;

      state.authenticated = false;
      state.userId = null;

      dispatch(EVENTS.error, {
        action: "session-check",
        message: error.message
      });

      return false;
    }
  }

  function isAuthenticated() {
    return state.authenticated;
  }

  /* =======================================================
     PROTECTED PAGE CHECK
  ======================================================= */

  function getCurrentPage() {
    return (
      window.location.pathname
        .split("/")
        .filter(Boolean)
        .pop() || "index.html"
    );
  }

  function isProtectedPage() {
    return CONFIG.protectedPagePaths.includes(
      getCurrentPage()
    );
  }

  async function requireAuthentication() {
    if (!isProtectedPage()) {
      return true;
    }

    const authenticated = await checkSession();

    if (authenticated) {
      return true;
    }

    dispatch(EVENTS.accessDenied, {
      page: getCurrentPage(),
      reason: "authentication_required"
    });

    const redirect = encodeURIComponent(
      window.location.pathname +
      window.location.search
    );

    window.location.replace(
      `${CONFIG.loginPage}?next=${redirect}`
    );

    return false;
  }

  /* =======================================================
     SESSION MONITORING
  ======================================================= */

  async function monitorSession() {
    if (state.monitoring) return;

    state.monitoring = true;

    await checkSession();

    if (state.sessionTimer) {
      clearInterval(state.sessionTimer);
    }

    state.sessionTimer = window.setInterval(async () => {
      const wasAuthenticated = state.authenticated;

      const authenticated = await checkSession();

      if (wasAuthenticated && !authenticated) {
        dispatch(EVENTS.sessionExpired, {
          previousUserId: state.userId
        });

        logWarning("User session is no longer active.");
      }
    }, CONFIG.sessionCheckInterval);
  }

  function stopSessionMonitoring() {
    if (state.sessionTimer) {
      clearInterval(state.sessionTimer);
      state.sessionTimer = null;
    }

    state.monitoring = false;
  }

  /* =======================================================
     AUTH STATE LISTENER
  ======================================================= */

  function bindAuthListener() {
    const supabase = getSupabase();

    if (!supabase || state.authListenerBound) {
      return;
    }

    state.authListenerBound = true;

    supabase.auth.onAuthStateChange((event, session) => {
      const wasAuthenticated = state.authenticated;

      state.authenticated = Boolean(session?.user?.id);
      state.userId = session?.user?.id || null;

      if (
        wasAuthenticated &&
        !state.authenticated
      ) {
        dispatch(EVENTS.sessionExpired, {
          event
        });
      }

      if (event === "SIGNED_IN") {
        state.authenticated = true;
      }

      if (event === "SIGNED_OUT") {
        state.authenticated = false;
        state.userId = null;
      }
    });
  }

  /* =======================================================
     EXTERNAL LINK PROTECTION
  ======================================================= */

  function protectExternalLinks() {
    if (!CONFIG.enableExternalLinkProtection) return;

    document.querySelectorAll("a[href]").forEach((link) => {
      if (link.dataset.securityChecked === "true") {
        return;
      }

      link.dataset.securityChecked = "true";

      const href = link.getAttribute("href");

      if (!href || href.startsWith("#")) return;

      if (!isSafeURL(href)) {
        link.removeAttribute("href");

        dispatch(EVENTS.invalidUrl, {
          reason: "invalid_anchor_link"
        });

        return;
      }

      try {
        const url = new URL(href, window.location.origin);

        if (url.origin !== window.location.origin) {
          link.setAttribute("rel", "noopener noreferrer");

          if (link.target === "_blank") {
            link.rel = "noopener noreferrer";
          }
        }
      } catch {
        link.removeAttribute("href");
      }
    });
  }

  /* =======================================================
     FORM PROTECTION
  ======================================================= */

  function protectForms() {
    if (!CONFIG.enableFormProtection) return;

    document.querySelectorAll("form").forEach((form) => {
      if (form.dataset.securityChecked === "true") {
        return;
      }

      form.dataset.securityChecked = "true";

      form.addEventListener("submit", (event) => {
        const fields = form.querySelectorAll(
          "input:not([type='password']):not([type='hidden']), textarea"
        );

        for (const field of fields) {
          const value = field.value;

          if (value.length > CONFIG.maxInputLength) {
            event.preventDefault();

            field.setCustomValidity(
              "This field contains too much text."
            );

            field.reportValidity();

            dispatch(EVENTS.suspiciousInput, {
              field: field.name || field.id || "unknown",
              reason: "input_too_long"
            });

            return;
          }

          field.setCustomValidity("");
        }
      });
    });
  }

  /* =======================================================
     CLICKJACKING AND BROWSER SAFETY
  ======================================================= */

  function checkBrowserEnvironment() {
    const warnings = [];

    if (window.top !== window.self) {
      warnings.push("embedded_frame");
    }

    if (!window.isSecureContext) {
      warnings.push("insecure_context");
    }

    if (warnings.length) {
      logWarning("Browser security conditions need attention.", {
        warnings
      });
    }

    return {
      secureContext: window.isSecureContext,
      embedded: window.top !== window.self,
      warnings
    };
  }

  /* =======================================================
     GLOBAL ERROR MONITORING
  ======================================================= */

  function bindErrorMonitoring() {
    window.addEventListener("error", (event) => {
      dispatch(EVENTS.error, {
        action: "runtime-error",
        message: event.message || "Runtime error"
      });
    });

    window.addEventListener(
      "unhandledrejection",
      (event) => {
        dispatch(EVENTS.error, {
          action: "unhandled-rejection",
          message:
            event.reason?.message ||
            "Unhandled asynchronous error"
        });
      }
    );
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      authenticated: state.authenticated,
      userId: state.userId,
      monitoring: state.monitoring,
      lastSessionCheck: state.lastSessionCheck,
      lastError: state.lastError
    };
  }

  async function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.initialized = true;

    bindErrorMonitoring();
    bindAuthListener();

    protectExternalLinks();
    protectForms();

    checkBrowserEnvironment();

    await checkSession();

    if (CONFIG.enableSessionMonitoring) {
      monitorSession();
    }

    dispatch(EVENTS.initialized, {
      authenticated: state.authenticated
    });

    console.info("[EDUVORA Security] Initialized.");

    return getState();
  }

  function destroy() {
    stopSessionMonitoring();
    state.initialized = false;
  }

  const Security = {
    initialize,
    destroy,

    escapeHTML,
    sanitizeText,
    sanitizeEmail,
    sanitizePhone,
    sanitizeFilename,

    detectSuspiciousInput,

    isSafeURL,
    safeRedirect,
    safeOpenExternal,

    getSession,
    checkSession,
    isAuthenticated,

    isProtectedPage,
    requireAuthentication,

    monitorSession,
    stopSessionMonitoring,

    protectExternalLinks,
    protectForms,

    checkBrowserEnvironment,

    getState,

    config: CONFIG,
    events: EVENTS
  };

  window.EDUVORA_SECURITY = Security;
  EDUVORA.security = Security;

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
