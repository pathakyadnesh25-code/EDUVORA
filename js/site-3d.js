/* =========================================================
   EDUVORA — SITE-WIDE 3D INTERACTION ENGINE
   Shared page depth, ambient 3D and homepage scene controls.
========================================================= */

(function () {
  "use strict";

  if (window.EDUVORA_SITE_3D) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    initialized: false,
    cards: 0,
    sceneControls: 0,
    ambient: false,
    currentScene: "default",
    threeDLoadStarted: false
  };

  function createAmbientLayer() {
    if (document.getElementById("eduvora-3d-background")) {
      return;
    }

    if (document.querySelector(".eduvora-ambient-3d")) {
      state.ambient = true;
      return;
    }

    var layer = document.createElement("div");
    layer.className = "eduvora-ambient-3d";
    layer.setAttribute("aria-hidden", "true");

    var orbOne = document.createElement("span");
    orbOne.className = "eduvora-ambient-orb eduvora-ambient-orb--one";

    var orbTwo = document.createElement("span");
    orbTwo.className = "eduvora-ambient-orb eduvora-ambient-orb--two";

    layer.appendChild(orbOne);
    layer.appendChild(orbTwo);
    document.body.insertBefore(layer, document.body.firstChild);

    state.ambient = true;
  }

  function getCardSelector() {
    return [
      "[data-3d-card]",
      ".exam-card",
      ".platform-card",
      ".learning-step",
      ".dashboard-card",
      ".dashboard-stat-card",
      ".stat-card",
      ".course-card",
      ".subject-card",
      ".chapter-card",
      ".results-card",
      ".answer-review-card",
      ".subject-performance-card",
      ".analytics-card",
      ".planner-card",
      ".profile-card",
      ".settings-card",
      ".pricing-card",
      ".mock-test-card",
      ".test-card",
      ".resource-card",
      ".support-card",
      ".feature-card",
      ".learning-card"
    ].join(",");
  }

  function addCardDepth() {
    var cards = document.querySelectorAll(getCardSelector());

    cards.forEach(function (card) {
      if (card.dataset.eduvora3dReady === "true") return;

      card.dataset.eduvora3dReady = "true";
      card.classList.add("eduvora-3d-card");
      state.cards++;

      if (reducedMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
      }

      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;

        var rotateY = (x - 0.5) * 7;
        var rotateX = (0.5 - y) * 7;

        card.style.setProperty("--eduvora-tilt-x", rotateX.toFixed(2) + "deg");
        card.style.setProperty("--eduvora-tilt-y", rotateY.toFixed(2) + "deg");
      }, { passive: true });

      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--eduvora-tilt-x", "0deg");
        card.style.setProperty("--eduvora-tilt-y", "0deg");
      }, { passive: true });
    });
  }

  function addDepthEntrance() {
    if (reducedMotion || !("IntersectionObserver" in window)) return;

    var elements = document.querySelectorAll(
      "main section, main article, .dashboard-panel, .analytics-panel, .planner-panel, .results-section, .auth-layout, .pricing-grid"
    );

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("eduvora-3d-enter");
        observer.unobserve(entry.target);
      });
    }, {
      threshold: 0.08,
      rootMargin: "0px 0px -35px 0px"
    });

    elements.forEach(function (element) {
      if (element.dataset.eduvoraEntrance === "true") return;
      element.dataset.eduvoraEntrance = "true";
      observer.observe(element);
    });
  }

  function enhanceProgressBars() {
    document.querySelectorAll(
      "[data-result-score-bar], [data-result-accuracy-bar], [role='progressbar'] .progress-fill, .progress-bar-fill"
    ).forEach(function (element) {
      element.classList.add("eduvora-3d-progress");
    });
  }

  function ensureThreeCanvas() {
    if (document.getElementById("eduvora-3d-background")) return false;

    var layer = document.createElement("div");
    layer.id = "eduvora-3d-background";
    layer.className = "eduvora-page-3d-background";
    layer.setAttribute("aria-hidden", "true");

    var canvas = document.createElement("canvas");
    canvas.id = "eduvora-3d-canvas";
    layer.appendChild(canvas);
    document.body.insertBefore(layer, document.body.firstChild);

    return true;
  }

  function loadThreeDEngine() {
    if (state.threeDLoadStarted || window.EDUVORA3D) return;
    state.threeDLoadStarted = true;

    ensureThreeCanvas();

    import("./home-3d.js")
      .then(function () {
        if (window.EDUVORA3D && typeof window.EDUVORA3D.setExamTheme === "function") {
          window.EDUVORA3D.setExamTheme(state.currentScene);
        }
      })
      .catch(function (error) {
        console.error("[EDUVORA 3D] Could not load the shared 3D scene engine:", error);
      });
  }

  function setScene(examId) {
    var supported = [
      "jee-main",
      "jee-advanced",
      "neet-ug",
      "mht-cet-pcm",
      "mht-cet-pcb"
    ];

    var theme = examId === "default" ? "default" :
      (supported.indexOf(examId) !== -1 ? examId : "default");

    state.currentScene = theme;

    if (window.EDUVORA3D && typeof window.EDUVORA3D.setExamTheme === "function") {
      window.EDUVORA3D.setExamTheme(theme);
    }

    document.querySelectorAll("[data-scene-select]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.sceneSelect === theme));
    });

    window.dispatchEvent(new CustomEvent("eduvora:examchange", {
      detail: {
        examination: theme,
        examId: theme
      }
    }));
  }

  function bindSceneControls() {
    var controls = document.getElementById("eduvora-3d-scene-controls");
    if (!controls || controls.dataset.eduvoraBound === "true") return;

    controls.dataset.eduvoraBound = "true";
    state.sceneControls = controls.querySelectorAll("[data-scene-select]").length;

    controls.addEventListener("click", function (event) {
      var button = event.target.closest("[data-scene-select]");
      if (!button) return;

      setScene(button.dataset.sceneSelect);
    });

    function syncSelectedScene(event) {
      var exam = event.detail && (event.detail.examination || event.detail.examId);
      if (!exam) return;

      var allowed = [
        "jee-main",
        "jee-advanced",
        "neet-ug",
        "mht-cet-pcm",
        "mht-cet-pcb"
      ];

      var theme = allowed.indexOf(exam) !== -1 ? exam : "default";

      controls.querySelectorAll("[data-scene-select]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.sceneSelect === theme));
      });
    }

    window.addEventListener("eduvora:examchange", syncSelectedScene);
    window.addEventListener("eduvora:examselected", syncSelectedScene);

    var initial = controls.querySelector('[data-scene-select="jee-main"]');
    if (initial) initial.setAttribute("aria-pressed", "true");
  }

  function init() {
    if (state.initialized || !document.body) return;

    state.initialized = true;
    document.body.classList.add("eduvora-3d-enabled");

    if (!document.getElementById("eduvora-3d-background")) {
      loadThreeDEngine();
    } else {
      // Homepage loads the same engine through its module script.
      window.addEventListener("load", function () {
        if (!window.EDUVORA3D) loadThreeDEngine();
      }, { once: true });
    }

    createAmbientLayer();
    addCardDepth();
    addDepthEntrance();
    enhanceProgressBars();
    bindSceneControls();

    // Apply the homepage's initial JEE Main selection after all engines load.
    window.addEventListener("load", function () {
      var selected = window.EDUVORA_HOME &&
        typeof window.EDUVORA_HOME.getSelectedExam === "function"
          ? window.EDUVORA_HOME.getSelectedExam()
          : "jee-main";
      setScene(selected || "jee-main");
    }, { once: true });

    // Cards may be inserted later by application modules.
    if ("MutationObserver" in window) {
      var observer = new MutationObserver(function () {
        addCardDepth();
        enhanceProgressBars();
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    }

    window.EDUVORA_SITE_3D = {
      getStatus: function () {
        return {
          initialized: state.initialized,
          enhancedCards: state.cards,
          sceneControls: state.sceneControls,
          ambientBackground: state.ambient,
          reducedMotion: reducedMotion
        };
      },
      setScene: setScene,
      refresh: function () {
        addCardDepth();
        addDepthEntrance();
        enhanceProgressBars();
      }
    };

    console.info("[EDUVORA 3D] Site-wide depth effects initialized.", window.EDUVORA_SITE_3D.getStatus());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

})();