
"use strict";

/* =========================================================
   EDUVORA — MAIN APPLICATION CONTROLLER
   File: js/app.js
   ========================================================= */

(function () {
  const EDUVORA = window.EDUVORA || {};
  const CONFIG = window.EDUVORA_CONFIG || {};

  const App = {};

  let initialized = false;
  let revealObserver = null;

  const STORAGE_KEYS = {
    theme: "eduvora_theme",
    selectedExam: "eduvora_selected_exam",
    sidebar: "eduvora_sidebar_state"
  };

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */

  function $(selector, parent = document) {
    return parent.querySelector(selector);
  }

  function $$(selector, parent = document) {
    return Array.from(parent.querySelectorAll(selector));
  }

  function dispatch(name, detail = {}) {
    window.dispatchEvent(
      new CustomEvent(name, { detail })
    );
  }

  function getStored(key, fallback = null) {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function setStored(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("EDUVORA storage unavailable:", error);
    }
  }

  function removeStored(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  function safeText(element, value) {
    if (element) element.textContent = value ?? "";
  }

  function getCurrentPage() {
    return location.pathname.split("/").pop() || "index.html";
  }

  function getExamList() {
    if (Array.isArray(CONFIG.examinations)) {
      return CONFIG.examinations;
    }

    if (Array.isArray(CONFIG.exams)) {
      return CONFIG.exams;
    }

    return [];
  }

  function getExam(examId) {
    const helper =
      EDUVORA.helpers &&
      typeof EDUVORA.helpers.getExam === "function"
        ? EDUVORA.helpers.getExam
        : typeof CONFIG.getExam === "function"
          ? CONFIG.getExam
          : null;

    if (helper) {
      return helper.call(EDUVORA.helpers || CONFIG, examId);
    }

    return getExamList().find(exam => exam.id === examId) || null;
  }

  /* ---------------------------------------------------------
     THEME MANAGEMENT
  --------------------------------------------------------- */

  App.theme = {
    get() {
      return getStored(STORAGE_KEYS.theme, "dark");
    },

    set(theme) {
      if (!["dark", "light", "system"].includes(theme)) {
        return false;
      }

      setStored(STORAGE_KEYS.theme, theme);
      this.apply(theme);

      dispatch("eduvora:themechange", { theme });

      return true;
    },

    apply(theme = this.get()) {
      const root = document.documentElement;

      if (theme === "system") {
        const prefersLight = window.matchMedia?.(
          "(prefers-color-scheme: light)"
        ).matches;

        root.dataset.theme = prefersLight ? "light" : "dark";
      } else {
        root.dataset.theme = theme;
      }

      root.style.colorScheme = root.dataset.theme;

      $$("[data-theme-option]").forEach(button => {
        const selected = button.dataset.themeOption === theme;

        button.setAttribute("aria-pressed", String(selected));
        button.classList.toggle("is-active", selected);
      });
    },

    init() {
      this.apply();

      const media = window.matchMedia?.(
        "(prefers-color-scheme: light)"
      );

      media?.addEventListener?.("change", () => {
        if (this.get() === "system") {
          this.apply("system");
        }
      });
    }
  };

  /* ---------------------------------------------------------
     EXAM SELECTION
  --------------------------------------------------------- */

  App.exam = {
    getSelected() {
      return getStored(STORAGE_KEYS.selectedExam, "");
    },

    select(examId) {
      // Database relations use exam UUIDs, while the front-end catalogue
      // uses stable slugs (for example "jee-main"). If a caller passes a
      // database UUID, retain the valid slug from the current page/storage.
      const pageExamId = new URLSearchParams(window.location.search).get("exam");
      const savedExamId = this.getSelected();
      const exam =
        getExam(examId) ||
        getExam(pageExamId) ||
        getExam(savedExamId);

      if (!exam) {
        // A stale UUID must not poison the saved front-end selection.
        if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(examId || ""))) {
          removeStored(STORAGE_KEYS.selectedExam);
          return false;
        }
        console.warn("EDUVORA: Unknown exam:", examId);
        return false;
      }

      setStored(STORAGE_KEYS.selectedExam, exam.id);

      $$("[data-exam-id]").forEach(element => {
        const selected = element.dataset.examId === exam.id;

        element.classList.toggle("is-selected", selected);

        if (
          element.matches("button, [role='button']")
        ) {
          element.setAttribute(
            "aria-pressed",
            String(selected)
          );
        }
      });

      safeText($("#selected-exam-name"), exam.name);

      dispatch("eduvora:examchange", {
        examId: exam.id,
        exam
      });

      return true;
    },

    init() {
      const saved = this.getSelected();

      if (saved && getExam(saved)) {
        this.select(saved);
      }

      $$("[data-exam-id]").forEach(element => {
        if (element.dataset.examBound) return;

        element.dataset.examBound = "true";

        element.addEventListener("click", () => {
          this.select(element.dataset.examId);
        });

        element.addEventListener("keydown", event => {
          if (
            event.key === "Enter" ||
            event.key === " "
          ) {
            if (element.tagName !== "BUTTON") {
              event.preventDefault();
              this.select(element.dataset.examId);
            }
          }
        });
      });
    }
  };

  /* ---------------------------------------------------------
     NAVIGATION
  --------------------------------------------------------- */

  App.navigation = {
    init() {
      const menuButton = $("[data-mobile-menu-toggle], [data-menu-toggle], #mobileMenuToggle");
      const controlledId = menuButton?.getAttribute("aria-controls");
      const menu =
        (controlledId && document.getElementById(controlledId)) ||
        $("[data-mobile-menu], #mobileMenu, .main-navigation");

      if (menuButton && menu) {
        const headerActions = menu.parentElement?.querySelector(".header-actions, .nav-actions");
        if (headerActions) {
          headerActions.querySelectorAll("a[href]").forEach(action => {
            const href = action.getAttribute("href");
            const alreadyListed = Array.from(menu.querySelectorAll("a[href]"))
              .some(link => link.getAttribute("href") === href);
            if (!alreadyListed && href && !href.startsWith("javascript:")) {
              const mobileAction = action.cloneNode(true);
              mobileAction.classList.add("mobile-nav-action");
              mobileAction.removeAttribute("id");
              menu.appendChild(mobileAction);
            }
          });
        }

        if (!menu.id) menu.id = "eduvora-mobile-navigation";
        menuButton.setAttribute("aria-controls", menu.id);
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation menu");

        const closeMenu = () => {
          menu.classList.remove("is-open", "active");
          menuButton.classList.remove("is-active");
          menuButton.setAttribute("aria-expanded", "false");
          menuButton.setAttribute("aria-label", "Open navigation menu");
          document.body.classList.remove("menu-open");
        };

        const openMenu = () => {
          menu.classList.add("is-open");
          menuButton.classList.add("is-active");
          menuButton.setAttribute("aria-expanded", "true");
          menuButton.setAttribute("aria-label", "Close navigation menu");
          document.body.classList.add("menu-open");
        };

        if (!menuButton.dataset.navigationBound) {
          menuButton.dataset.navigationBound = "true";
          menuButton.addEventListener("click", () => {
            menu.classList.contains("is-open") ? closeMenu() : openMenu();
          });
          menu.addEventListener("click", event => {
            if (event.target.closest("a")) closeMenu();
          });
          document.addEventListener("click", event => {
            if (menu.classList.contains("is-open") &&
                !menu.contains(event.target) &&
                !menuButton.contains(event.target)) closeMenu();
          });
          document.addEventListener("keydown", event => {
            if (event.key === "Escape" && menu.classList.contains("is-open")) {
              closeMenu();
              menuButton.focus();
            }
          });
          window.addEventListener("resize", () => {
            if (window.innerWidth > 760) closeMenu();
          });
        }
      }

      const currentPage = getCurrentPage();
      $$("[data-nav-link], .nav-link, .main-navigation a").forEach(link => {
        const href = link.getAttribute("href");
        if (!href) return;
        const target = href.split("?")[0].split("#")[0].replace(/^\.\//, "");
        const active = target === currentPage;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else if (link.getAttribute("aria-current") === "page") {
          link.removeAttribute("aria-current");
        }
      });
    }
  };

  /* ---------------------------------------------------------
     SIDEBAR
  --------------------------------------------------------- */

  App.sidebar = {
    init() {
      const sidebar = $("[data-sidebar], #dashboardSidebar");
      const toggle = $("[data-sidebar-toggle], #sidebarToggle");
      const overlay = $("[data-sidebar-overlay]");

      if (!sidebar || !toggle) return;

      const saved = getStored(STORAGE_KEYS.sidebar, "open");

      if (window.innerWidth > 900) {
        sidebar.classList.toggle("is-collapsed", saved === "closed");
      }

      function closeMobile() {
        sidebar.classList.remove("is-open");
        overlay?.classList.remove("is-visible");
        document.body.classList.remove("sidebar-open");
      }

      toggle.addEventListener("click", () => {
        if (window.innerWidth <= 900) {
          const open = sidebar.classList.toggle("is-open");

          overlay?.classList.toggle("is-visible", open);
          document.body.classList.toggle("sidebar-open", open);
        } else {
          const collapsed = sidebar.classList.toggle("is-collapsed");

          setStored(
            STORAGE_KEYS.sidebar,
            collapsed ? "closed" : "open"
          );
        }
      });

      overlay?.addEventListener("click", closeMobile);

      $$("a", sidebar).forEach(link => {
        link.addEventListener("click", () => {
          if (window.innerWidth <= 900) {
            closeMobile();
          }
        });
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth > 900) {
          closeMobile();
          sidebar.classList.toggle(
            "is-collapsed",
            getStored(STORAGE_KEYS.sidebar, "open") === "closed"
          );
        }
      });
    }
  };

  /* ---------------------------------------------------------
     SCROLL REVEAL
  --------------------------------------------------------- */

  App.reveal = {
    init() {
      const elements = $$(
        ".js-reveal, .js-reveal-left, .js-reveal-right, .js-reveal-scale"
      );

      if (!elements.length) return;

      if (
        !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        elements.forEach(element => {
          element.classList.add("is-visible");
        });

        return;
      }

      revealObserver = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.12,
          rootMargin: "0px 0px -40px 0px"
        }
      );

      elements.forEach(element => {
        revealObserver.observe(element);
      });
    }
  };

  /* ---------------------------------------------------------
     NOTIFICATIONS
  --------------------------------------------------------- */

  App.notify = function (message, options = {}) {
    const type = options.type || "info";
    const duration = Number(options.duration) || 3500;

    let container = $("#eduvora-notifications");

    if (!container) {
      container = document.createElement("div");
      container.id = "eduvora-notifications";
      container.className = "notification-container";
      container.setAttribute("aria-live", "polite");
      container.setAttribute("aria-atomic", "false");

      document.body.appendChild(container);
    }

    const notification = document.createElement("div");
    notification.className = `notification notification-${type}`;
    notification.setAttribute("role", "status");

    const text = document.createElement("span");
    text.textContent = String(message);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "notification-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Dismiss notification");

    close.addEventListener("click", () => {
      notification.remove();
    });

    notification.append(text, close);
    container.appendChild(notification);

    if (duration > 0) {
      window.setTimeout(() => {
        notification.remove();
      }, duration);
    }

    return notification;
  };

  /* ---------------------------------------------------------
     ACCORDIONS
  --------------------------------------------------------- */

  App.accordions = {
    init() {
      $$("[data-accordion-trigger]").forEach(trigger => {
        if (trigger.dataset.accordionBound) return;

        trigger.dataset.accordionBound = "true";

        trigger.addEventListener("click", () => {
          const targetId = trigger.dataset.accordionTrigger;
          const target = document.getElementById(targetId);

          if (!target) return;

          const expanded =
            trigger.getAttribute("aria-expanded") === "true";

          trigger.setAttribute(
            "aria-expanded",
            String(!expanded)
          );

          target.hidden = expanded;
          target.classList.toggle("is-open", !expanded);
        });
      });
    }
  };

  /* ---------------------------------------------------------
     DROPDOWNS
  --------------------------------------------------------- */

  App.dropdowns = {
    init() {
      $$("[data-dropdown-toggle]").forEach(button => {
        if (button.dataset.dropdownBound) return;

        button.dataset.dropdownBound = "true";

        button.addEventListener("click", event => {
          event.stopPropagation();

          const id = button.dataset.dropdownToggle;
          const menu = document.getElementById(id);

          if (!menu) return;

          const open = menu.classList.toggle("is-open");

          button.setAttribute("aria-expanded", String(open));
        });
      });

      document.addEventListener("click", event => {
        $$("[data-dropdown-menu].is-open").forEach(menu => {
          const button = $$("[data-dropdown-toggle]").find(
            item => item.dataset.dropdownToggle === menu.id
          );

          if (
            !menu.contains(event.target) &&
            !button?.contains(event.target)
          ) {
            menu.classList.remove("is-open");
            button?.setAttribute("aria-expanded", "false");
          }
        });
      });
    }
  };

  /* ---------------------------------------------------------
     GLOBAL SEARCH
  --------------------------------------------------------- */

  App.search = {
    init() {
      const input = $("[data-global-search]");

      if (!input || input.dataset.searchBound) return;

      input.dataset.searchBound = "true";

      input.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        const query = input.value.trim();

        if (!query) return;

        dispatch("eduvora:search", { query });
      });
    }
  };

  /* ---------------------------------------------------------
     BACK TO TOP
  --------------------------------------------------------- */

  App.backToTop = {
    init() {
      const button = $("[data-back-to-top]");

      if (!button) return;

      button.addEventListener("click", () => {
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches ? "instant" : "smooth"
        });
      });

      function update() {
        button.classList.toggle(
          "is-visible",
          window.scrollY > 400
        );
      }

      window.addEventListener("scroll", update, {
        passive: true
      });

      update();
    }
  };

  /* ---------------------------------------------------------
     CURRENT YEAR
  --------------------------------------------------------- */

  App.updateYear = function () {
    $$("[data-current-year], #currentYear").forEach(element => {
      element.textContent = new Date().getFullYear();
    });
  };

  /* ---------------------------------------------------------
     GLOBAL EVENT CONNECTIONS
  --------------------------------------------------------- */

  function connectEvents() {
    window.addEventListener("eduvora:examchange", event => {
      const exam = event.detail?.exam;

      if (!exam) return;

      const theme = exam.theme || exam.id;

      if (window.EDUVORA3D?.setExamTheme) {
        window.EDUVORA3D.setExamTheme(theme);
      }

      $$("[data-current-exam-name]").forEach(element => {
        element.textContent = exam.name;
      });
    });

    window.addEventListener("eduvora:authstatechange", event => {
      const user = event.detail?.user || null;

      document.documentElement.classList.toggle(
        "is-authenticated",
        Boolean(user)
      );

      dispatch("eduvora:userchange", { user });
    });

    window.addEventListener("online", () => {
      App.notify("Your internet connection is restored.", {
        type: "success"
      });
    });

    window.addEventListener("offline", () => {
      App.notify("You are offline. Some features may not work.", {
        type: "warning",
        duration: 0
      });
    });
  }

  function ensureSiteClock() {
    if (window.EDUVORA_SITE_CLOCK || document.querySelector("script[data-eduvora-site-clock]")) return;
    const script = document.createElement("script");
    script.src = new URL("js/site-clock.js", document.baseURI).href;
    script.dataset.eduvoraSiteClock = "true";
    script.async = true;
    document.head.appendChild(script);
  }

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  App.init = function () {
    if (initialized) return;

    initialized = true;
    ensureSiteClock();

    App.theme.init();
    App.navigation.init();
    App.sidebar.init();
    App.exam.init();
    App.reveal.init();
    App.accordions.init();
    App.dropdowns.init();
    App.search.init();
    App.backToTop.init();
    App.updateYear();

    connectEvents();

    document.documentElement.classList.add(
      "eduvora-app-ready"
    );

    dispatch("eduvora:appready", {
      page: getCurrentPage()
    });
  };

  App.destroy = function () {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }

    initialized = false;
  };

  /* ---------------------------------------------------------
     PUBLIC API
  --------------------------------------------------------- */

  EDUVORA.app = App;

  window.EDUVORA = EDUVORA;
  window.EDUVORA_APP = App;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", App.init, {
      once: true
    });
  } else {
    App.init();
  }

})();
