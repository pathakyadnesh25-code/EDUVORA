/* EDUVORA — lightweight 2D page motion. Intentionally no Three.js/WebGL. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function init() {
    if (reduced || !("IntersectionObserver" in window)) {
      document.querySelectorAll("main section, main article, .dashboard-panel, .analytics-panel, .planner-panel, .results-section, .auth-layout, .pricing-grid")
        .forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var targets = document.querySelectorAll(
      "main section, main article, .dashboard-panel, .analytics-panel, .planner-panel, .results-section, .auth-layout, .pricing-grid"
    );
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -28px 0px" });
    targets.forEach(function (el) {
      if (el.dataset.evMotionReady) return;
      el.dataset.evMotionReady = "true";
      el.classList.add("ev-motion-reveal");
      observer.observe(el);
    });
    document.querySelectorAll(
      ".exam-card, .platform-card, .dashboard-card, .stat-card, .course-card, .subject-card, .chapter-card, .analytics-card, .planner-card, .profile-card, .pricing-card, .mock-test-card, .resource-card, .feature-card"
    ).forEach(function (el) { el.classList.add("ev-motion-card"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();
