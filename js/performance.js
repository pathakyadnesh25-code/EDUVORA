
"use strict";

/* =========================================================
   EDUVORA — PERFORMANCE ENGINE
   File: js/performance.js

   FEATURES:
   1. Core Web Vitals monitoring.
   2. Page loading measurements.
   3. JavaScript error-aware performance reporting.
   4. Lazy loading images and iframes.
   5. Responsive image loading support.
   6. Network connection awareness.
   7. Resource loading diagnostics.
   8. Long task monitoring.
   9. Memory monitoring where supported.
   10. Visibility-aware monitoring.
   11. Performance event reporting.
   12. Safe local cache helpers.
   13. Image loading optimization.
   14. Performance dashboard integration.

   IMPORTANT:
   This is a client-side performance layer.
   Actual 10,000-user scalability requires backend
   architecture, database indexing, caching infrastructure,
   CDN configuration and load testing.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    version: "1.0.0",

    selectors: {
      lazyImages: "img[data-src]",
      lazyBackgrounds: "[data-bg-src]",
      lazyIframes: "iframe[data-src]"
    },

    lazyLoading: {
      rootMargin: "250px 0px",
      threshold: 0.01
    },

    cache: {
      prefix: "eduvora_cache_",
      defaultTTL: 300000,
      maxValueLength: 100000
    },

    metrics: {
      reportInterval: 30000,
      maxResourceEntries: 300,
      maxLongTaskEntries: 100
    },

    thresholds: {
      lcpGood: 2500,
      inpGood: 200,
      clsGood: 0.1,
      fcpGood: 1800,
      ttfbGood: 800
    }
  };

  const state = {
    initialized: false,
    observers: [],
    lazyObserver: null,
    resourceObserver: null,
    longTaskObserver: null,
    metrics: {
      lcp: null,
      inp: null,
      cls: 0,
      fcp: null,
      ttfb: null,
      loadTime: null,
      domReady: null,
      longTasks: 0,
      resourceCount: 0,
      failedResources: 0
    },
    resources: [],
    longTasks: [],
    reportTimer: null,
    network: {},
    lastReport: null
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

  function isFiniteNumber(value) {
    return Number.isFinite(Number(value));
  }

  function round(value, decimals = 2) {
    if (!isFiniteNumber(value)) return null;

    const multiplier = Math.pow(10, decimals);

    return Math.round(Number(value) * multiplier) / multiplier;
  }

  function getConnection() {
    return (
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection ||
      null
    );
  }

  function getNetworkInformation() {
    const connection = getConnection();

    if (!connection) {
      return {
        supported: false,
        effectiveType: "unknown",
        downlink: null,
        rtt: null,
        saveData: false
      };
    }

    return {
      supported: true,
      effectiveType: connection.effectiveType || "unknown",
      downlink: connection.downlink ?? null,
      rtt: connection.rtt ?? null,
      saveData: Boolean(connection.saveData)
    };
  }

  function shouldReduceHeavyAssets() {
    const network = getNetworkInformation();

    return (
      network.saveData ||
      network.effectiveType === "slow-2g" ||
      network.effectiveType === "2g"
    );
  }

  function getPerformance() {
    return window.performance || null;
  }

  function getNavigationEntry() {
    const performance = getPerformance();

    if (!performance?.getEntriesByType) return null;

    return performance.getEntriesByType("navigation")[0] || null;
  }

  /* =======================================================
     PAGE TIMING
  ======================================================= */

  function collectPageTiming() {
    const navigation = getNavigationEntry();

    if (!navigation) {
      return null;
    }

    const timing = {
      dns: round(
        navigation.domainLookupEnd -
        navigation.domainLookupStart
      ),

      connection: round(
        navigation.connectEnd -
        navigation.connectStart
      ),

      request: round(
        navigation.responseStart -
        navigation.requestStart
      ),

      response: round(
        navigation.responseEnd -
        navigation.responseStart
      ),

      domProcessing: round(
        navigation.domInteractive -
        navigation.responseEnd
      ),

      domReady: round(
        navigation.domContentLoadedEventEnd -
        navigation.startTime
      ),

      loadTime: round(
        navigation.loadEventEnd -
        navigation.startTime
      ),

      transferSize: navigation.transferSize ?? null,

      encodedBodySize: navigation.encodedBodySize ?? null,

      decodedBodySize: navigation.decodedBodySize ?? null
    };

    state.metrics.ttfb = round(
      navigation.responseStart - navigation.requestStart
    );

    state.metrics.domReady = timing.domReady;

    if (navigation.loadEventEnd > 0) {
      state.metrics.loadTime = timing.loadTime;
    }

    return timing;
  }

  /* =======================================================
     CORE WEB VITALS
  ======================================================= */

  function observePerformanceEntry(type, callback, options = {}) {
    if (!("PerformanceObserver" in window)) {
      return null;
    }

    try {
      const observer = new PerformanceObserver((list) => {
        callback(list.getEntries());
      });

      observer.observe({
        type,
        buffered: true,
        ...options
      });

      state.observers.push(observer);

      return observer;
    } catch (error) {
      return null;
    }
  }

  function initializeLCP() {
    observePerformanceEntry("largest-contentful-paint", (entries) => {
      const latest = entries[entries.length - 1];

      if (!latest) return;

      state.metrics.lcp = round(latest.startTime);
    });
  }

  function initializeCLS() {
    let clsValue = 0;

    observePerformanceEntry("layout-shift", (entries) => {
      entries.forEach((entry) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      });

      state.metrics.cls = round(clsValue, 4);
    });
  }

  function initializeINP() {
    let worstInteraction = 0;

    observePerformanceEntry("event", (entries) => {
      entries.forEach((entry) => {
        if (entry.interactionId) {
          worstInteraction = Math.max(
            worstInteraction,
            entry.duration
          );
        }
      });

      state.metrics.inp = round(worstInteraction);
    }, {
      durationThreshold: 40
    });
  }

  function initializeFCP() {
    observePerformanceEntry("paint", (entries) => {
      const entry = entries.find(
        (item) => item.name === "first-contentful-paint"
      );

      if (entry) {
        state.metrics.fcp = round(entry.startTime);
      }
    });
  }

  function initializeCoreWebVitals() {
    initializeLCP();
    initializeCLS();
    initializeINP();
    initializeFCP();
  }

  /* =======================================================
     RESOURCE MONITORING
  ======================================================= */

  function initializeResourceMonitoring() {
    observePerformanceEntry("resource", (entries) => {
      entries.forEach((entry) => {
        state.metrics.resourceCount++;

        if (
          state.resources.length >=
          CONFIG.metrics.maxResourceEntries
        ) {
          state.resources.shift();
        }

        const resource = {
          name: entry.name,
          type: entry.initiatorType,
          duration: round(entry.duration),
          transferSize: entry.transferSize ?? null,
          decodedBodySize: entry.decodedBodySize ?? null
        };

        state.resources.push(resource);

        if (
          entry.responseStatus &&
          entry.responseStatus >= 400
        ) {
          state.metrics.failedResources++;
        }
      });
    });
  }

  function getResourceSummary() {
    const resources = state.resources;

    const summary = {
      total: state.metrics.resourceCount,
      failed: state.metrics.failedResources,
      images: 0,
      scripts: 0,
      stylesheets: 0,
      fonts: 0,
      totalTransferSize: 0,
      slowResources: []
    };

    resources.forEach((resource) => {
      switch (resource.type) {
        case "img":
          summary.images++;
          break;

        case "script":
          summary.scripts++;
          break;

        case "link":
          summary.stylesheets++;
          break;

        default:
          break;
      }

      if (resource.transferSize) {
        summary.totalTransferSize += resource.transferSize;
      }

      if (resource.duration > 1000) {
        summary.slowResources.push(resource);
      }
    });

    summary.totalTransferSize = round(
      summary.totalTransferSize / 1024
    );

    return summary;
  }

  /* =======================================================
     LONG TASK MONITORING
  ======================================================= */

  function initializeLongTaskMonitoring() {
    observePerformanceEntry("longtask", (entries) => {
      entries.forEach((entry) => {
        state.metrics.longTasks++;

        if (
          state.longTasks.length >=
          CONFIG.metrics.maxLongTaskEntries
        ) {
          state.longTasks.shift();
        }

        state.longTasks.push({
          startTime: round(entry.startTime),
          duration: round(entry.duration)
        });
      });
    });
  }

  /* =======================================================
     MEMORY MONITORING
  ======================================================= */

  function getMemoryInformation() {
    const memory = performance.memory;

    if (!memory) {
      return {
        supported: false,
        usedJSHeapMB: null,
        totalJSHeapMB: null,
        heapLimitMB: null
      };
    }

    return {
      supported: true,
      usedJSHeapMB: round(
        memory.usedJSHeapSize / 1048576
      ),

      totalJSHeapMB: round(
        memory.totalJSHeapSize / 1048576
      ),

      heapLimitMB: round(
        memory.jsHeapSizeLimit / 1048576
      )
    };
  }

  /* =======================================================
     LAZY LOADING
  ======================================================= */

  function loadLazyElement(element) {
    if (!element || element.dataset.eduvoraLoaded === "true") {
      return;
    }

    if (element.matches("img[data-src], iframe[data-src]")) {
      const source = element.dataset.src;

      if (!source) return;

      element.src = source;

      if (
        element.tagName === "IMG" &&
        element.dataset.srcset
      ) {
        element.srcset = element.dataset.srcset;
      }

      if (
        element.tagName === "IMG" &&
        element.dataset.sizes
      ) {
        element.sizes = element.dataset.sizes;
      }

      element.dataset.eduvoraLoaded = "true";

      element.addEventListener(
        "load",
        () => {
          element.classList.add("eduvora-asset-loaded");
        },
        { once: true }
      );

      element.addEventListener(
        "error",
        () => {
          element.classList.add("eduvora-asset-error");

          dispatch("eduvora:asseterror", {
            source,
            elementType: element.tagName.toLowerCase()
          });
        },
        { once: true }
      );

      return;
    }

    if (element.matches("[data-bg-src]")) {
      const source = element.dataset.bgSrc;

      if (!source) return;

      // Only allow HTTP(S) image URLs.
      try {
        const url = new URL(source, window.location.href);

        if (!["http:", "https:"].includes(url.protocol)) {
          return;
        }

        element.style.backgroundImage = `url("${url.href.replace(/["\\\n\r]/g, "")}")`;

        element.dataset.eduvoraLoaded = "true";
      } catch (error) {
        console.warn(
          "[EDUVORA Performance] Invalid background image URL."
        );
      }
    }
  }

  function initializeLazyLoading() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(
        `${CONFIG.selectors.lazyImages}, ${CONFIG.selectors.lazyBackgrounds}, ${CONFIG.selectors.lazyIframes}`
      ).forEach(loadLazyElement);

      return;
    }

    state.lazyObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          loadLazyElement(entry.target);

          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: CONFIG.lazyLoading.rootMargin,
        threshold: CONFIG.lazyLoading.threshold
      }
    );

    observeLazyElements(document);
  }

  function observeLazyElements(root) {
    if (!root) return;

    const selector = [
      CONFIG.selectors.lazyImages,
      CONFIG.selectors.lazyBackgrounds,
      CONFIG.selectors.lazyIframes
    ].join(",");

    const elements = [];

    if (root.matches?.(selector)) {
      elements.push(root);
    }

    elements.push(...(root.querySelectorAll?.(selector) || []));

    elements.forEach((element) => {
      if (element.dataset.eduvoraLoaded === "true") return;

      if (state.lazyObserver) {
        state.lazyObserver.observe(element);
      } else {
        loadLazyElement(element);
      }
    });
  }

  /* =======================================================
     IMAGE OPTIMIZATION
  ======================================================= */

  function optimizeImages() {
    document.querySelectorAll("img").forEach((image) => {
      if (!image.hasAttribute("loading")) {
        image.loading = "lazy";
      }

      if (!image.hasAttribute("decoding")) {
        image.decoding = "async";
      }

      // The first likely hero image should be eager-loaded
      // rather than delayed behind lazy loading.
      if (
        image.closest(
          ".hero, .hero-content, [data-priority-image]"
        ) ||
        image.dataset.priority === "high"
      ) {
        image.loading = "eager";
        image.fetchPriority = "high";
      }
    });
  }

  /* =======================================================
     CONNECTION AWARENESS
  ======================================================= */

  function applyConnectionOptimizations() {
    const network = getNetworkInformation();

    state.network = network;

    document.documentElement.classList.toggle(
      "eduvora-data-saver",
      network.saveData
    );

    document.documentElement.classList.toggle(
      "eduvora-slow-connection",
      shouldReduceHeavyAssets()
    );

    dispatch("eduvora:networkchange", {
      network
    });

    return network;
  }

  function bindConnectionEvents() {
    const connection = getConnection();

    if (!connection) return;

    connection.addEventListener?.(
      "change",
      applyConnectionOptimizations
    );
  }

  /* =======================================================
     CACHE HELPERS
  ======================================================= */

  function cacheKey(key) {
    return CONFIG.cache.prefix + String(key);
  }

  function cacheSet(key, value, ttl = CONFIG.cache.defaultTTL) {
    try {
      const serialized = JSON.stringify({
        value,
        expiresAt: Date.now() + Math.max(0, ttl)
      });

      if (
        serialized.length >
        CONFIG.cache.maxValueLength
      ) {
        return false;
      }

      localStorage.setItem(cacheKey(key), serialized);

      return true;
    } catch (error) {
      return false;
    }
  }

  function cacheGet(key) {
    try {
      const raw = localStorage.getItem(cacheKey(key));

      if (!raw) return null;

      const cached = JSON.parse(raw);

      if (
        !cached ||
        typeof cached.expiresAt !== "number" ||
        cached.expiresAt <= Date.now()
      ) {
        localStorage.removeItem(cacheKey(key));

        return null;
      }

      return cached.value;
    } catch (error) {
      return null;
    }
  }

  function cacheRemove(key) {
    try {
      localStorage.removeItem(cacheKey(key));

      return true;
    } catch (error) {
      return false;
    }
  }

  function cacheClear() {
    try {
      const keys = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key?.startsWith(CONFIG.cache.prefix)) {
          keys.push(key);
        }
      }

      keys.forEach((key) => {
        localStorage.removeItem(key);
      });

      return true;
    } catch (error) {
      return false;
    }
  }

  /* =======================================================
     PERFORMANCE SCORE
  ======================================================= */

  function rateMetric(value, good, needsImprovement) {
    if (value === null || value === undefined) {
      return "unavailable";
    }

    if (value <= good) return "good";

    if (value <= needsImprovement) {
      return "needs-improvement";
    }

    return "poor";
  }

  function getPerformanceRatings() {
    return {
      lcp: rateMetric(
        state.metrics.lcp,
        2500,
        4000
      ),

      inp: rateMetric(
        state.metrics.inp,
        200,
        500
      ),

      cls: rateMetric(
        state.metrics.cls,
        0.1,
        0.25
      ),

      fcp: rateMetric(
        state.metrics.fcp,
        1800,
        3000
      ),

      ttfb: rateMetric(
        state.metrics.ttfb,
        800,
        1800
      )
    };
  }

  function calculatePerformanceScore() {
    const ratings = getPerformanceRatings();

    const available = Object.values(ratings).filter(
      (value) => value !== "unavailable"
    );

    if (!available.length) return null;

    const scoreMap = {
      good: 100,
      "needs-improvement": 60,
      poor: 20
    };

    const total = available.reduce(
      (sum, rating) => sum + scoreMap[rating],
      0
    );

    return Math.round(total / available.length);
  }

  /* =======================================================
     COLLECT FULL REPORT
  ======================================================= */

  function getReport() {
    collectPageTiming();

    return {
      version: CONFIG.version,

      page: window.location.pathname,

      generatedAt: new Date().toISOString(),

      metrics: { ...state.metrics },

      ratings: getPerformanceRatings(),

      score: calculatePerformanceScore(),

      timing: collectPageTiming(),

      resources: getResourceSummary(),

      network: getNetworkInformation(),

      memory: getMemoryInformation(),

      longTasks: state.longTasks.slice(),

      visibilityState: document.visibilityState
    };
  }

  /* =======================================================
     RENDER PERFORMANCE DATA
  ======================================================= */

  function renderMetrics() {
    const report = getReport();

    document.querySelectorAll(
      "[data-performance-metric]"
    ).forEach((element) => {
      const key = element.dataset.performanceMetric;

      const value = report.metrics[key];

      element.textContent =
        value === null || value === undefined
          ? "Unavailable"
          : `${value}${key === "cls" ? "" : " ms"}`;
    });

    document.querySelectorAll(
      "[data-performance-score]"
    ).forEach((element) => {
      element.textContent =
        report.score === null
          ? "Unavailable"
          : `${report.score}/100`;
    });

    document.querySelectorAll(
      "[data-performance-rating]"
    ).forEach((element) => {
      const key = element.dataset.performanceRating;

      element.textContent =
        report.ratings[key] || "Unavailable";
    });

    document.querySelectorAll(
      "[data-performance-network]"
    ).forEach((element) => {
      element.textContent = report.network.effectiveType;
    });

    return report;
  }

  /* =======================================================
     REPORTING
  ======================================================= */

  function reportPerformance() {
    const report = getReport();

    state.lastReport = report;

    dispatch("eduvora:performancereport", {
      report
    });

    return report;
  }

  function startReporting() {
    if (state.reportTimer) return;

    state.reportTimer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;

      const report = reportPerformance();

      renderMetrics();

      console.debug(
        "[EDUVORA Performance]",
        report.score === null
          ? "Metrics collected"
          : `Score: ${report.score}/100`
      );
    }, CONFIG.metrics.reportInterval);
  }

  function stopReporting() {
    if (state.reportTimer) {
      clearInterval(state.reportTimer);
      state.reportTimer = null;
    }
  }

  /* =======================================================
     EVENT HANDLERS
  ======================================================= */

  function bindPageEvents() {
    window.addEventListener("load", () => {
      collectPageTiming();
      renderMetrics();
      reportPerformance();
    }, { once: true });

    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.visibilityState === "visible") {
          collectPageTiming();
          renderMetrics();
        }
      }
    );

    window.addEventListener("online", () => {
      applyConnectionOptimizations();
    });

    window.addEventListener("offline", () => {
      state.network = {
        ...getNetworkInformation(),
        effectiveType: "offline"
      };

      dispatch("eduvora:networkchange", {
        network: state.network
      });
    });

    document.addEventListener(
      "click",
      (event) => {
        const button = event.target.closest(
          "[data-performance-refresh]"
        );

        if (!button) return;

        renderMetrics();
        reportPerformance();
      }
    );
  }

  /* =======================================================
     DYNAMIC CONTENT SUPPORT
  ======================================================= */

  function initializeDynamicContentObserver() {
    if (!("MutationObserver" in window)) return;

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;

          observeLazyElements(node);

          if (node.matches?.("img") || node.querySelector?.("img")) {
            optimizeImages();
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    state.observers.push(observer);
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      metrics: { ...state.metrics },
      network: { ...state.network },
      score: calculatePerformanceScore(),
      lastReport: state.lastReport
    };
  }

  function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.initialized = true;

    initializeCoreWebVitals();

    initializeResourceMonitoring();

    initializeLongTaskMonitoring();

    initializeLazyLoading();

    optimizeImages();

    applyConnectionOptimizations();

    bindConnectionEvents();

    bindPageEvents();

    initializeDynamicContentObserver();

    collectPageTiming();

    startReporting();

    dispatch("eduvora:performanceinitialized");

    console.info(
      "[EDUVORA Performance] Initialized."
    );

    return getState();
  }

  function destroy() {
    stopReporting();

    state.observers.forEach((observer) => {
      observer.disconnect();
    });

    state.observers = [];

    if (state.lazyObserver) {
      state.lazyObserver.disconnect();
      state.lazyObserver = null;
    }

    state.initialized = false;
  }

  const PerformanceEngine = {
    initialize,
    destroy,

    getState,
    getReport,

    collectPageTiming,
    getResourceSummary,
    getMemoryInformation,
    getNetworkInformation,

    getPerformanceRatings,
    calculatePerformanceScore,

    renderMetrics,
    reportPerformance,

    observeLazyElements,
    loadLazyElement,
    optimizeImages,

    applyConnectionOptimizations,

    cache: {
      set: cacheSet,
      get: cacheGet,
      remove: cacheRemove,
      clear: cacheClear
    },

    config: CONFIG
  };

  window.EDUVORA_PERFORMANCE = PerformanceEngine;
  EDUVORA.performance = PerformanceEngine;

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
