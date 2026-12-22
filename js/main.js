
"use strict";

/* =========================================================
   EDUVORA — MAIN APPLICATION ENTRY POINT
   File: js/main.js

   PURPOSE:
   Central controller for the complete EDUVORA platform.

   RESPONSIBILITIES:
   1. Initialize application modules.
   2. Manage startup sequence.
   3. Check authentication state.
   4. Initialize the 3D homepage engine.
   5. Initialize examination and learning modules.
   6. Initialize dashboard and student analytics.
   7. Initialize mock tests and results.
   8. Initialize study tracker and planner.
   9. Initialize notifications and profile.
   10. Initialize subscription and payment modules.
   11. Initialize support and security.
   12. Initialize accessibility and performance.
   13. Handle global application events.
   14. Manage page lifecycle.
   15. Provide a unified EDUVORA API.

   IMPORTANT:
   Load this file AFTER all other required scripts.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    name: "EDUVORA",

    version: "1.0.0",

    environment: "production",

    debug: false,

    startupTimeout: 15000,

    modules: [
      "config",
      "supabase",
      "security",
      "auth",
      "app",
      "exam",
      "learning",
      "dashboard",
      "mockTest",
      "results",
      "tracker",
      "planner",
      "notifications",
      "profile",
      "settings",
      "search",
      "subscription",
      "payment",
      "support",
      "analytics",
      "accessibility",
      "performance"
    ]
  };

  const state = {
    initialized: false,
    initializing: false,
    ready: false,
    failed: false,
    startTime: null,
    readyTime: null,
    errors: [],
    initializedModules: [],
    failedModules: []
  };

  /* =======================================================
     MODULE REGISTRY
  ======================================================= */

  const MODULES = [
    {
      name: "security",
      get: () => EDUVORA.security,
      required: false
    },
    {
      name: "auth",
      get: () => EDUVORA.auth,
      required: false
    },
    {
      name: "app",
      get: () => EDUVORA.app,
      required: false
    },
    {
      name: "exam",
      get: () => EDUVORA.exam,
      required: false
    },
    {
      name: "learning",
      get: () => EDUVORA.learning,
      required: false
    },
    {
      name: "dashboard",
      get: () => EDUVORA.dashboard,
      required: false
    },
    {
      name: "mockTest",
      get: () => EDUVORA.mockTest,
      required: false
    },
    {
      name: "results",
      get: () => EDUVORA.results,
      required: false
    },
    {
      name: "tracker",
      get: () => EDUVORA.tracker,
      required: false
    },
    {
      name: "planner",
      get: () => EDUVORA.planner,
      required: false
    },
    {
      name: "notifications",
      get: () => EDUVORA.notifications,
      required: false
    },
    {
      name: "profile",
      get: () => EDUVORA.profile,
      required: false
    },
    {
      name: "settings",
      get: () => EDUVORA.settings,
      required: false
    },
    {
      name: "search",
      get: () => EDUVORA.search,
      required: false
    },
    {
      name: "subscription",
      get: () => EDUVORA.subscription,
      required: false
    },
    {
      name: "payment",
      get: () => EDUVORA.payment,
      required: false
    },
    {
      name: "support",
      get: () => EDUVORA.support,
      required: false
    },
    {
      name: "analytics",
      get: () => EDUVORA.analytics,
      required: false
    },
    {
      name: "accessibility",
      get: () => EDUVORA.accessibility,
      required: false
    },
    {
      name: "performance",
      get: () => EDUVORA.performance,
      required: false
    }
  ];

  /* =======================================================
     LOGGING
  ======================================================= */

  function log(...args) {
    if (CONFIG.debug) {
      console.log("[EDUVORA]", ...args);
    }
  }

  function warn(...args) {
    console.warn("[EDUVORA]", ...args);
  }

  function error(...args) {
    console.error("[EDUVORA]", ...args);
  }

  /* =======================================================
     EVENT SYSTEM
  ======================================================= */

  function emit(name, detail = {}) {
    window.dispatchEvent(
      new CustomEvent(`eduvora:${name}`, {
        detail: {
          application: CONFIG.name,
          version: CONFIG.version,
          ...detail,
          timestamp: new Date().toISOString()
        }
      })
    );
  }

  function on(name, callback, options = {}) {
    if (typeof callback !== "function") {
      return () => {};
    }

    const eventName = name.startsWith("eduvora:")
      ? name
      : `eduvora:${name}`;

    window.addEventListener(
      eventName,
      callback,
      options
    );

    return () => {
      window.removeEventListener(
        eventName,
        callback,
        options
      );
    };
  }

  /* =======================================================
     MODULE INITIALIZATION
  ======================================================= */

  async function initializeModule(moduleInfo) {
    const module = moduleInfo.get();

    if (!module) {
      if (moduleInfo.required) {
        throw new Error(
          `Required module missing: ${moduleInfo.name}`
        );
      }

      log(`Module unavailable: ${moduleInfo.name}`);

      return {
        name: moduleInfo.name,
        status: "unavailable"
      };
    }

    if (typeof module.initialize === "function") {
      await module.initialize();
    }

    state.initializedModules.push(moduleInfo.name);

    log(`Initialized: ${moduleInfo.name}`);

    return {
      name: moduleInfo.name,
      status: "initialized"
    };
  }

  async function initializeModules() {
    const results = [];

    for (const moduleInfo of MODULES) {
      try {
        const result = await initializeModule(moduleInfo);

        results.push(result);
      } catch (moduleError) {
        state.failedModules.push(moduleInfo.name);

        state.errors.push({
          module: moduleInfo.name,
          message: moduleError.message,
          timestamp: new Date().toISOString()
        });

        error(
          `Module initialization failed: ${moduleInfo.name}`,
          moduleError
        );

        results.push({
          name: moduleInfo.name,
          status: "failed",
          message: moduleError.message
        });

        if (moduleInfo.required) {
          throw moduleError;
        }
      }
    }

    return results;
  }

  /* =======================================================
     HOME 3D ENGINE
  ======================================================= */

  function initialize3DExperience() {
    const engine = window.EDUVORA3D;

    if (!engine) {
      log("3D engine not available on this page.");

      return false;
    }

    try {
      const examId = localStorage.getItem(
        "eduvora_selected_exam"
      );

      if (
        examId &&
        typeof engine.setExamTheme === "function"
      ) {
        engine.setExamTheme(examId);
      }

      return true;
    } catch (engineError) {
      warn("3D initialization warning:", engineError.message);

      return false;
    }
  }

  /* =======================================================
     AUTHENTICATION STATE
  ======================================================= */

  async function checkAuthentication() {
    const auth = EDUVORA.auth;

    if (!auth || typeof auth.getSession !== "function") {
      return {
        available: false,
        authenticated: false,
        user: null
      };
    }

    try {
      const session = await auth.getSession();

      const user =
        session?.user ||
        session?.data?.session?.user ||
        null;

      return {
        available: true,
        authenticated: Boolean(user),
        user
      };
    } catch (authError) {
      warn(
        "Authentication status unavailable:",
        authError.message
      );

      return {
        available: true,
        authenticated: false,
        user: null
      };
    }
  }

  /* =======================================================
     PAGE CONTEXT
  ======================================================= */

  function getPageContext() {
    const pathname = window.location.pathname;

    const filename = pathname
      .split("/")
      .filter(Boolean)
      .pop() || "index.html";

    return {
      pathname,
      filename,
      search: window.location.search,
      hash: window.location.hash,
      isHomepage:
        filename === "index.html" ||
        filename === "",
      isDashboard:
        filename.includes("dashboard"),
      isExamPage:
        filename.includes("exam"),
      isLearningPage:
        filename.includes("chapter") ||
        filename.includes("learning") ||
        filename.includes("notes"),
      isMockTestPage:
        filename.includes("mock-test") ||
        filename.includes("test")
    };
  }

  /* =======================================================
     GLOBAL ERROR HANDLING
  ======================================================= */

  function initializeErrorHandling() {
    window.addEventListener("error", (event) => {
      const item = {
        type: "javascript",
        message: event.message || "Unknown error",
        filename: event.filename || "",
        line: event.lineno || 0,
        column: event.colno || 0,
        timestamp: new Date().toISOString()
      };

      state.errors.push(item);

      if (state.errors.length > 100) {
        state.errors.shift();
      }

      emit("applicationerror", item);
    });

    window.addEventListener(
      "unhandledrejection",
      (event) => {
        const reason = event.reason;

        const item = {
          type: "promise",
          message:
            reason?.message ||
            String(reason || "Unhandled promise rejection"),
          timestamp: new Date().toISOString()
        };

        state.errors.push(item);

        if (state.errors.length > 100) {
          state.errors.shift();
        }

        emit("applicationerror", item);
      }
    );
  }

  /* =======================================================
     ONLINE / OFFLINE STATE
  ======================================================= */

  function initializeNetworkHandling() {
    window.addEventListener("online", () => {
      document.documentElement.classList.remove(
        "eduvora-offline"
      );

      emit("networkonline");

      if (EDUVORA.notifications?.show) {
        EDUVORA.notifications.show(
          "Connection restored",
          "You are back online."
        );
      }
    });

    window.addEventListener("offline", () => {
      document.documentElement.classList.add(
        "eduvora-offline"
      );

      emit("networkoffline");
    });

    if (!navigator.onLine) {
      document.documentElement.classList.add(
        "eduvora-offline"
      );
    }
  }

  /* =======================================================
     APPLICATION READY
  ======================================================= */

  function showApplicationReady() {
    document.documentElement.classList.add(
      "eduvora-app-ready"
    );

    document.documentElement.dataset.eduvoraReady = "true";

    const loader = document.querySelector(
      "[data-app-loader], #appLoader"
    );

    if (loader) {
      loader.classList.add("is-hidden");

      loader.setAttribute("aria-hidden", "true");
    }

    emit("ready", {
      duration: state.readyTime - state.startTime,
      initializedModules: [...state.initializedModules],
      failedModules: [...state.failedModules]
    });
  }

  /* =======================================================
     APPLICATION STARTUP
  ======================================================= */

  async function initialize() {
    if (state.initialized || state.initializing) {
      return getState();
    }

    state.initializing = true;
    state.startTime = Date.now();

    emit("initializing");

    try {
      initializeErrorHandling();

      initializeNetworkHandling();

      const moduleResults = await initializeModules();

      const authState = await checkAuthentication();

      initialize3DExperience();

      state.initialized = true;
      state.ready = true;
      state.readyTime = Date.now();

      showApplicationReady();

      emit("initialized", {
        modules: moduleResults,
        authentication: {
          available: authState.available,
          authenticated: authState.authenticated
        },
        page: getPageContext()
      });

      log(
        `Application ready in ${state.readyTime - state.startTime}ms`
      );

      return getState();
    } catch (startupError) {
      state.failed = true;

      state.errors.push({
        type: "startup",
        message: startupError.message,
        timestamp: new Date().toISOString()
      });

      error("Application startup failed:", startupError);

      emit("startupfailed", {
        message: startupError.message
      });

      return getState();
    } finally {
      state.initializing = false;

      // Hide the application loader even if an optional
      // module fails, so the student is not stuck.
      if (!state.failed) {
        showApplicationReady();
      }
    }
  }

  /* =======================================================
     REFRESH / REINITIALIZATION
  ======================================================= */

  async function refresh() {
    emit("refreshing");

    const authState = await checkAuthentication();

    if (EDUVORA.dashboard?.loadDashboard) {
      await EDUVORA.dashboard.loadDashboard();
    }

    if (EDUVORA.analytics?.loadAnalytics) {
      await EDUVORA.analytics.loadAnalytics();
    }

    emit("refreshed", {
      authenticated: authState.authenticated
    });

    return getState();
  }

  /* =======================================================
     CLEANUP
  ======================================================= */

  function destroy() {
    MODULES.slice().reverse().forEach((moduleInfo) => {
      try {
        const module = moduleInfo.get();

        if (module && typeof module.destroy === "function") {
          module.destroy();
        }
      } catch (moduleError) {
        warn(
          `Cleanup failed for ${moduleInfo.name}:`,
          moduleError.message
        );
      }
    });

    state.initialized = false;
    state.ready = false;
    state.initializing = false;

    document.documentElement.classList.remove(
      "eduvora-app-ready"
    );

    delete document.documentElement.dataset.eduvoraReady;

    emit("destroyed");
  }

  /* =======================================================
     APPLICATION STATUS
  ======================================================= */

  function getState() {
    return {
      name: CONFIG.name,
      version: CONFIG.version,

      initialized: state.initialized,
      initializing: state.initializing,
      ready: state.ready,
      failed: state.failed,

      startTime: state.startTime,
      readyTime: state.readyTime,

      initializedModules: [
        ...state.initializedModules
      ],

      failedModules: [
        ...state.failedModules
      ],

      errors: [
        ...state.errors
      ],

      page: getPageContext()
    };
  }

  function getModuleStatus() {
    return MODULES.map((moduleInfo) => {
      const module = moduleInfo.get();

      return {
        name: moduleInfo.name,
        available: Boolean(module),
        initialized: state.initializedModules.includes(
          moduleInfo.name
        ),
        failed: state.failedModules.includes(
          moduleInfo.name
        )
      };
    });
  }

  /* =======================================================
     PUBLIC APPLICATION API
  ======================================================= */

  const App = {
    initialize,
    refresh,
    destroy,

    getState,
    getModuleStatus,
    getPageContext,

    checkAuthentication,

    on,
    emit,

    config: CONFIG
  };

  window.EDUVORA_MAIN = App;
  EDUVORA.main = App;

  /* =======================================================
     AUTOMATIC STARTUP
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
