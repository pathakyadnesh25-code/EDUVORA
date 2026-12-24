/* EDUVORA — India clock + active website visit timer.
   Active time pauses whenever this tab is hidden or leaves the page.
   sessionStorage carries the total across internal page navigation in this tab. */
(function () {
  "use strict";

  if (window.EDUVORA_SITE_CLOCK) return;

  const STORAGE_KEY = "eduvora:active-visit-ms:v1";
  const TIME_ZONE = "Asia/Kolkata";

  // Display the clock widget only on the site's actual homepage.
  // Visit-time tracking continues on visible inner pages.
  const scriptUrl = document.currentScript && document.currentScript.src;
  const siteRootPath = scriptUrl
    ? new URL("../", scriptUrl).pathname
    : new URL("./", window.location.href).pathname;
  const currentPath = window.location.pathname
    .replace(/index\.html$/i, "")
    .replace(/\/?$/, "/");
  const isHomePage = currentPath === siteRootPath;
  let accumulatedMs = 0;
  let activeSince = null;
  let ticker = null;

  function readStoredTime() {
    try {
      const value = Number(sessionStorage.getItem(STORAGE_KEY));
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveStoredTime() {
    try {
      sessionStorage.setItem(STORAGE_KEY, String(Math.max(0, accumulatedMs)));
    } catch (_) {}
  }

  function formatDuration(milliseconds) {
    const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds]
      .map(value => String(value).padStart(2, "0"))
      .join(":");
  }

  function currentActiveMs() {
    return accumulatedMs + (
      activeSince === null ? 0 : Math.max(0, performance.now() - activeSince)
    );
  }

  function render() {
    const now = new Date();
    const time = document.querySelector("[data-eduvora-clock-time]");
    const date = document.querySelector("[data-eduvora-clock-date]");
    const elapsed = document.querySelector("[data-eduvora-visit-time]");
    const status = document.querySelector("[data-eduvora-visit-status]");

    if (time) {
      time.textContent = new Intl.DateTimeFormat("en-IN", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(now);
    }

    if (date) {
      date.textContent = new Intl.DateTimeFormat("en-IN", {
        timeZone: TIME_ZONE,
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).format(now);
    }

    if (elapsed) elapsed.textContent = formatDuration(currentActiveMs());
    try {
      sessionStorage.setItem(STORAGE_KEY, String(currentActiveMs()));
    } catch (_) {}
    if (status) {
      const active = activeSince !== null && document.visibilityState === "visible";
      status.textContent = active ? "Counting active visit" : "Visit timer paused";
      status.classList.toggle("is-paused", !active);
    }
  }

  function pauseAndSave() {
    if (activeSince !== null) {
      accumulatedMs += Math.max(0, performance.now() - activeSince);
      activeSince = null;
    }
    saveStoredTime();
    if (ticker !== null) {
      clearInterval(ticker);
      ticker = null;
    }
    render();
  }

  function resume() {
    if (document.visibilityState !== "visible" || activeSince !== null) return;
    activeSince = performance.now();
    if (ticker === null) ticker = window.setInterval(render, 1000);
    render();
  }

  function mount() {
    if (!isHomePage) return;
    if (document.getElementById("eduvora-time-widget")) return;

    const style = document.createElement("style");
    style.id = "eduvora-time-widget-styles";
    style.textContent = `
      #eduvora-time-widget{position:fixed;right:18px;bottom:18px;z-index:9998;width:238px;padding:15px 16px;border:1px solid rgba(158,143,255,.28);border-radius:17px;background:rgba(12,13,31,.91);box-shadow:0 14px 40px rgba(0,0,0,.34);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#f7f5ff;font-family:Inter,system-ui,sans-serif;pointer-events:auto}
      #eduvora-time-widget .ev-time-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px;color:#b9b1d5;font-size:10px;font-weight:800;letter-spacing:1.15px;text-transform:uppercase}
      #eduvora-time-widget .ev-live-dot{width:7px;height:7px;display:inline-block;margin-right:6px;border-radius:50%;background:#55dfb0;box-shadow:0 0 10px rgba(85,223,176,.7)}
      #eduvora-time-widget .ev-live-dot.is-paused{background:#a49bbd;box-shadow:none}
      #eduvora-time-widget [data-eduvora-clock-time]{font-size:25px;font-weight:850;letter-spacing:.2px;line-height:1.2;color:#fff}
      #eduvora-time-widget [data-eduvora-clock-date]{margin-top:4px;color:#aaa6c2;font-size:11px}
      #eduvora-time-widget .ev-time-divider{height:1px;margin:11px 0;background:rgba(255,255,255,.1)}
      #eduvora-time-widget .ev-visit-label{color:#aaa6c2;font-size:10px;font-weight:750;letter-spacing:.9px;text-transform:uppercase}
      #eduvora-time-widget [data-eduvora-visit-time]{margin-top:4px;color:#8ce9d0;font-size:21px;font-weight:850;font-variant-numeric:tabular-nums;letter-spacing:1px}
      #eduvora-time-widget [data-eduvora-visit-status]{margin-top:3px;color:#8f8aa7;font-size:10px}
      #eduvora-time-widget [data-eduvora-visit-status].is-paused{color:#b5a8c9}
      @media(max-width:600px){#eduvora-time-widget{right:10px;bottom:10px;width:205px;padding:11px 13px;border-radius:14px}#eduvora-time-widget [data-eduvora-clock-time]{font-size:21px}#eduvora-time-widget [data-eduvora-visit-time]{font-size:18px}}
      @media(prefers-reduced-motion:reduce){#eduvora-time-widget{backdrop-filter:none;-webkit-backdrop-filter:none}}
    `;
    document.head.appendChild(style);

    const widget = document.createElement("aside");
    widget.id = "eduvora-time-widget";
    widget.setAttribute("aria-label", "Current India time and active website visit timer");
    widget.innerHTML = `
      <div class="ev-time-head"><span><i class="ev-live-dot" data-eduvora-visit-dot></i>India Standard Time</span><span>IST</span></div>
      <div data-eduvora-clock-time>--:--:--</div>
      <div data-eduvora-clock-date>Loading date…</div>
      <div class="ev-time-divider"></div>
      <div class="ev-visit-label">Your time on EDUVORA</div>
      <div data-eduvora-visit-time>00:00:00</div>
      <div data-eduvora-visit-status>Starting visit timer…</div>
    `;
    document.body.appendChild(widget);
  }

  function updateStatusDot() {
    const dot = document.querySelector("[data-eduvora-visit-dot]");
    if (dot) dot.classList.toggle("is-paused", activeSince === null);
  }

  function start() {
    accumulatedMs = readStoredTime();
    mount();
    render();
    resume();

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") pauseAndSave();
      else resume();
      updateStatusDot();
    });

    window.addEventListener("pagehide", pauseAndSave);
    window.addEventListener("pageshow", () => {
      mount();
      resume();
      updateStatusDot();
    });
  }

  window.EDUVORA_SITE_CLOCK = {
    getActiveMilliseconds: currentActiveMs,
    pause: pauseAndSave,
    resume,
    formatDuration
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
