
"use strict";

/* =========================================================
   EDUVORA — STUDENT DASHBOARD
   File: js/dashboard.js

   Requires:
   - js/config.js
   - js/supabase-client.js
   - js/auth.js
   - js/app.js

   Database tables are connected progressively.
   ========================================================= */

(function () {
  const EDUVORA = window.EDUVORA || {};
  const Dashboard = {};

  let initialized = false;
  let currentUser = null;
  let refreshTimer = null;
  let activityStartedAt = null;
  let heartbeatTimer = null;

  const state = {
    profile: null,
    studyStats: null,
    subjectProgress: [],
    recentActivity: [],
    weakTopics: [],
    achievements: [],
    weeklyActivity: [],
    loading: false,
    error: null
  };

  const CONFIG = {
    dailyGoalMinutes: 120,
    refreshInterval: 60000,
    heartbeatInterval: 30000,
    minimumActivitySeconds: 10
  };

  /* ---------------------------------------------------------
     DOM HELPERS
  --------------------------------------------------------- */

  function $(selector, parent = document) {
    return parent.querySelector(selector);
  }

  function $$(selector, parent = document) {
    return Array.from(parent.querySelectorAll(selector));
  }

  function setText(selector, value) {
    $$(selector).forEach(element => {
      element.textContent = value ?? "";
    });
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[character]
    );
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("en-IN").format(
      Math.max(0, Number(value) || 0)
    );
  }

  function formatDuration(minutes) {
    const total = Math.max(0, Math.floor(Number(minutes) || 0));
    const hours = Math.floor(total / 60);
    const remaining = total % 60;

    if (hours === 0) return `${remaining} min`;

    return remaining
      ? `${hours}h ${remaining}m`
      : `${hours}h`;
  }

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function formatRelativeDate(value) {
    if (!value) return "Recently";

    const date = new Date(value);
    const difference = Date.now() - date.getTime();

    if (Number.isNaN(date.getTime())) return "Recently";

    const minutes = Math.floor(difference / 60000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);

    if (days === 1) return "Yesterday";

    if (days < 7) return `${days} days ago`;

    return formatDate(value);
  }

  function showNotification(message, type = "info") {
    if (window.EDUVORA_APP?.notify) {
      window.EDUVORA_APP.notify(message, { type });
    } else {
      console.info(message);
    }
  }

  function dispatch(name, detail = {}) {
    window.dispatchEvent(
      new CustomEvent(name, { detail })
    );
  }

  /* ---------------------------------------------------------
     SUPABASE CONNECTION
  --------------------------------------------------------- */

  function getClient() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      null
    );
  }

  function isDatabaseAvailable() {
    return Boolean(getClient()?.from);
  }

  async function getAuthenticatedUser() {
    if (window.EDUVORA_AUTH?.getUser) {
      return await window.EDUVORA_AUTH.getUser();
    }

    const client = getClient();

    if (!client?.auth) {
      throw new Error("Authentication service is unavailable.");
    }

    const { data, error } = await client.auth.getUser();

    if (error) throw error;

    return data.user || null;
  }

  async function fetchRows(table, options = {}) {
    const client = getClient();

    if (!client?.from) {
      throw new Error("Database connection is unavailable.");
    }

    let query = client
      .from(table)
      .select(options.select || "*");

    if (options.userId) {
      query = query.eq("student_id", options.userId);
    }

    if (options.order) {
      query = query.order(
        options.order.column,
        { ascending: options.order.ascending ?? false }
      );
    }

    if (options.limit) {
      query = query.limit(options.limit);
    }

    if (options.filters) {
      for (const filter of options.filters) {
        query = query[filter.operator](
          filter.column,
          filter.value
        );
      }
    }

    const { data, error } = await query;

    if (error) throw error;

    return data || [];
  }

  /* ---------------------------------------------------------
     PROFILE
  --------------------------------------------------------- */

  async function loadProfile(user) {
    const client = getClient();

    const metadata = user.user_metadata || {};

    const fallback = {
      id: user.id,
      full_name:
        metadata.full_name ||
        metadata.name ||
        user.email?.split("@")[0] ||
        "Student",
      email: user.email || "",
      avatar_url: metadata.avatar_url || null,
      created_at: user.created_at || null
    };

    if (!client?.from) {
      return fallback;
    }

    try {
      const { data, error } = await client
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;

      return data ? { ...fallback, ...data } : fallback;
    } catch (error) {
      console.warn("EDUVORA profile loading:", error);
      return fallback;
    }
  }

  function renderProfile(profile) {
    if (!profile) return;

    const name =
      profile.full_name ||
      profile.name ||
      "Student";

    setText(
      "[data-student-name], #studentName, #welcomeName",
      name
    );

    setText(
      "[data-student-email], #studentEmail",
      profile.email
    );

    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join("");

    setText(
      "[data-student-initials], #studentInitials",
      initials || "S"
    );

    $$("[data-student-avatar]").forEach(element => {
      if (profile.avatar_url) {
        element.src = profile.avatar_url;
        element.alt = `${name} profile picture`;
        element.hidden = false;
      } else {
        element.hidden = true;
      }
    });

    const joined = profile.created_at;

    setText(
      "[data-student-joined]",
      joined ? formatDate(joined) : "New member"
    );
  }

  /* ---------------------------------------------------------
     STUDY STATISTICS
  --------------------------------------------------------- */

  async function loadStudyStats(userId) {
    const client = getClient();

    if (!client?.from) {
      return {
        totalMinutes: 0,
        todayMinutes: 0,
        weeklyMinutes: 0,
        monthlyMinutes: 0,
        streak: 0
      };
    }

    try {
      const plans = await fetchRows(
        "student_study_sessions",
        {
          userId,
          select: "*"
        }
      );

      const performance = await fetchRows(
        "student_topic_performance",
        {
          userId,
          select: "*"
        }
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - 6);

      const monthStart = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      );

      let todayMinutes = 0;
      let weeklyMinutes = 0;
      let monthlyMinutes = 0;
      let totalMinutes = 0;

      for (const plan of plans) {
        const minutes = Math.max(
          0,
          Number(
            plan.duration_minutes ??
            (Number.isFinite(Number(plan.duration_seconds))
              ? Number(plan.duration_seconds) / 60
              : plan.study_time_minutes ?? plan.total_minutes ?? 0)
          )
        );

        totalMinutes += minutes;

        const dateValue =
          plan.started_at ||
          plan.study_date ||
          plan.session_date ||
          plan.created_at;

        if (!dateValue) continue;

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) continue;

        date.setHours(0, 0, 0, 0);

        if (date.getTime() === today.getTime()) {
          todayMinutes += minutes;
        }

        if (date >= weekStart && date <= today) {
          weeklyMinutes += minutes;
        }

        if (date >= monthStart && date <= today) {
          monthlyMinutes += minutes;
        }
      }

      const streak = calculateStreak(plans);

      return {
        totalMinutes,
        todayMinutes,
        weeklyMinutes,
        monthlyMinutes,
        completedTopics: performance.filter(
          item => item.is_completed === true
        ).length,
        streak
      };
    } catch (error) {
      console.warn("EDUVORA study statistics:", error);

      return {
        totalMinutes: 0,
        todayMinutes: 0,
        weeklyMinutes: 0,
        monthlyMinutes: 0,
        streak: 0
      };
    }
  }

  function calculateStreak(plans) {
    const dates = new Set();

    plans.forEach(plan => {
      const value =
        plan.started_at ||
        plan.study_date ||
        plan.session_date ||
        plan.created_at;

      if (!value) return;

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) return;

      dates.add(
        `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      );
    });

    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    const todayKey =
      `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;

    if (!dates.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;

    while (true) {
      const key =
        `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;

      if (!dates.has(key)) break;

      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return streak;
  }

  /* ---------------------------------------------------------
     SUBJECT PROGRESS
  --------------------------------------------------------- */

  async function loadSubjectProgress(userId) {
    const client = getClient();

    if (!client?.from) return [];

    try {
      const rows = await fetchRows(
        "student_topic_performance",
        {
          userId,
          select: "*",
          order: {
            column: "updated_at",
            ascending: false
          }
        }
      );

      const grouped = new Map();

      rows.forEach(row => {
        const subject =
          row.subject_name ||
          row.subject ||
          "Other";

        if (!grouped.has(subject)) {
          grouped.set(subject, {
            subject,
            total: 0,
            completed: 0,
            scoreTotal: 0,
            scoreCount: 0
          });
        }

        const item = grouped.get(subject);

        item.total++;

        if (row.is_completed) {
          item.completed++;
        }

        const score = Number(
          row.accuracy ??
          row.score_percentage ??
          row.performance_percentage
        );

        if (Number.isFinite(score)) {
          item.scoreTotal += score;
          item.scoreCount++;
        }
      });

      return Array.from(grouped.values()).map(item => ({
        ...item,
        percentage: item.total
          ? Math.round((item.completed / item.total) * 100)
          : 0,
        averageScore: item.scoreCount
          ? Math.round(item.scoreTotal / item.scoreCount)
          : null
      }));
    } catch (error) {
      console.warn("EDUVORA subject progress:", error);
      return [];
    }
  }

  function renderSubjectProgress(items) {
    const container = $("[data-subject-progress]");

    if (!container) return;

    if (!items.length) {
      container.innerHTML = `
        <div class="dashboard-empty">
          <p>Your subject progress will appear here.</p>
          <span>Start learning to build your progress report.</span>
        </div>
      `;
      return;
    }

    container.innerHTML = items.map(item => `
      <article class="subject-progress-item">
        <div class="subject-progress-heading">
          <strong>${escapeHTML(item.subject)}</strong>
          <span>${item.percentage}%</span>
        </div>
        <div class="progress-track">
          <div
            class="progress-fill"
            style="width:${Math.min(100, item.percentage)}%"
            role="progressbar"
            aria-valuenow="${item.percentage}"
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>
        <div class="subject-progress-meta">
          <span>${item.completed} completed</span>
          <span>${item.total} tracked topics</span>
        </div>
      </article>
    `).join("");
  }

  /* ---------------------------------------------------------
     RECENT ACTIVITY
  --------------------------------------------------------- */

  async function loadRecentActivity(userId) {
    const client = getClient();

    if (!client?.from) return [];

    const tables = [
      "student_study_plans",
      "test_attempts"
    ];

    const results = [];

    for (const table of tables) {
      try {
        const rows = await fetchRows(table, {
          userId,
          select: "*",
          order: {
            column: "created_at",
            ascending: false
          },
          limit: 8
        });

        rows.forEach(row => {
          results.push({
            ...row,
            activityType:
              table === "test_attempts"
                ? "mock"
                : "study",
            activityDate:
              row.created_at ||
              row.study_date ||
              row.started_at
          });
        });
      } catch (error) {
        console.warn(
          `EDUVORA activity table ${table}:`,
          error.message
        );
      }
    }

    return results
      .sort((a, b) =>
        new Date(b.activityDate || 0) -
        new Date(a.activityDate || 0)
      )
      .slice(0, 10);
  }

  function renderRecentActivity(items) {
    const container = $("[data-recent-activity]");

    if (!container) return;

    if (!items.length) {
      container.innerHTML = `
        <div class="dashboard-empty">
          <p>No recent activity yet.</p>
          <span>Your learning activity will appear here.</span>
        </div>
      `;
      return;
    }

    container.innerHTML = items.map(item => {
      const isMock = item.activityType === "mock";

      const title = isMock
        ? item.test_name || item.title || "Mock test"
        : item.title || item.topic_name || "Study session";

      const subtitle = isMock
        ? "Test activity"
        : "Learning activity";

      return `
        <article class="activity-item">
          <div class="activity-icon">
            ${isMock ? "📝" : "📚"}
          </div>
          <div class="activity-content">
            <strong>${escapeHTML(title)}</strong>
            <span>${subtitle}</span>
          </div>
          <time>${formatRelativeDate(item.activityDate)}</time>
        </article>
      `;
    }).join("");
  }

  /* ---------------------------------------------------------
     WEAK TOPICS
  --------------------------------------------------------- */

  async function loadWeakTopics(userId) {
    const client = getClient();

    if (!client?.from) return [];

    try {
      const rows = await fetchRows(
        "student_topic_performance",
        {
          userId,
          select: "*",
          order: {
            column: "updated_at",
            ascending: false
          }
        }
      );

      return rows
        .map(row => ({
          name:
            row.topic_name ||
            row.chapter_name ||
            row.topic ||
            "Untitled topic",
          subject: row.subject_name || row.subject || "",
          score: Number(
            row.accuracy ??
            row.score_percentage ??
            row.performance_percentage
          )
        }))
        .filter(item =>
          Number.isFinite(item.score) &&
          item.score < 60
        )
        .sort((a, b) => a.score - b.score)
        .slice(0, 5);
    } catch (error) {
      console.warn("EDUVORA weak topics:", error);
      return [];
    }
  }

  function renderWeakTopics(items) {
    const container = $("[data-weak-topics]");

    if (!container) return;

    if (!items.length) {
      container.innerHTML = `
        <div class="dashboard-empty">
          <p>No weak topics identified yet.</p>
          <span>Practice questions and tests to identify improvement areas.</span>
        </div>
      `;
      return;
    }

    container.innerHTML = items.map(item => `
      <article class="weak-topic-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <span>${escapeHTML(item.subject)}</span>
        </div>
        <span class="weak-topic-score">${Math.round(item.score)}%</span>
      </article>
    `).join("");
  }

  /* ---------------------------------------------------------
     WEEKLY STUDY CHART
  --------------------------------------------------------- */

  function buildWeeklyActivity(plans) {
    const days = [];

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      days.push({
        date,
        label: date.toLocaleDateString("en-IN", {
          weekday: "short"
        }),
        minutes: 0
      });
    }

    plans.forEach(plan => {
      const value =
        plan.study_date ||
        plan.session_date ||
        plan.created_at;

      if (!value) return;

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) return;

      const day = days.find(item =>
        item.date.toDateString() === date.toDateString()
      );

      if (day) {
        day.minutes += Math.max(
          0,
          Number(
            plan.study_time_minutes ??
            plan.duration_minutes ??
            plan.total_minutes ??
            0
          )
        );
      }
    });

    return days;
  }

  function renderWeeklyActivity(days) {
    const container = $("[data-weekly-activity]");

    if (!container) return;

    const max = Math.max(
      60,
      ...days.map(day => day.minutes)
    );

    container.innerHTML = days.map(day => {
      const height = Math.min(
        100,
        (day.minutes / max) * 100
      );

      return `
        <div class="weekly-activity-day">
          <div class="weekly-activity-bar-area">
            <div
              class="weekly-activity-bar"
              style="height:${height}%"
              title="${formatDuration(day.minutes)}"
            ></div>
          </div>
          <span>${escapeHTML(day.label)}</span>
          <small>${day.minutes ? formatDuration(day.minutes) : "—"}</small>
        </div>
      `;
    }).join("");
  }

  /* ---------------------------------------------------------
     DASHBOARD STAT CARDS
  --------------------------------------------------------- */

  function renderStats(stats) {
    const values = {
      totalStudyTime: formatDuration(stats.totalMinutes),
      todayStudyTime: formatDuration(stats.todayMinutes),
      weeklyStudyTime: formatDuration(stats.weeklyMinutes),
      monthlyStudyTime: formatDuration(stats.monthlyMinutes),
      studyStreak: `${stats.streak || 0} days`,
      completedTopics: formatNumber(stats.completedTopics || 0)
    };

    Object.entries(values).forEach(([key, value]) => {
      setText(`[data-stat="${key}"]`, value);
    });

    const goal = CONFIG.dailyGoalMinutes;

    const percentage = Math.min(
      100,
      Math.round((stats.todayMinutes / goal) * 100)
    );

    $$("[data-daily-goal-progress]").forEach(element => {
      element.style.width = `${percentage}%`;
      element.setAttribute("aria-valuenow", percentage);
    });

    setText(
      "[data-daily-goal-percentage]",
      `${percentage}%`
    );

    setText(
      "[data-daily-goal-time]",
      `${formatDuration(stats.todayMinutes)} / ${formatDuration(goal)}`
    );

    setText(
      "[data-daily-goal-remaining]",
      stats.todayMinutes >= goal
        ? "Daily goal achieved!"
        : `${formatDuration(goal - stats.todayMinutes)} remaining`
    );
  }

  /* ---------------------------------------------------------
     STUDY SESSION TRACKING
  --------------------------------------------------------- */

  function isPageVisible() {
    return document.visibilityState === "visible";
  }

  function startStudySession() {
    if (activityStartedAt || !currentUser) return;

    activityStartedAt = Date.now();

    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
    }

    heartbeatTimer = setInterval(() => {
      if (!isPageVisible()) return;

      dispatch("eduvora:studyheartbeat", {
        userId: currentUser.id,
        elapsedSeconds: Math.floor(
          (Date.now() - activityStartedAt) / 1000
        )
      });
    }, CONFIG.heartbeatInterval);
  }

  function stopStudySession() {
    if (!activityStartedAt) return;

    const elapsedSeconds = Math.floor(
      (Date.now() - activityStartedAt) / 1000
    );

    if (elapsedSeconds >= CONFIG.minimumActivitySeconds) {
      dispatch("eduvora:studysessionend", {
        userId: currentUser?.id || null,
        elapsedSeconds,
        endedAt: new Date().toISOString()
      });
    }

    activityStartedAt = null;

    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function bindStudyTracking() {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        stopStudySession();
      } else {
        startStudySession();
      }
    });

    window.addEventListener("pagehide", stopStudySession);

    window.addEventListener("beforeunload", stopStudySession);

    startStudySession();
  }

  /* ---------------------------------------------------------
     LOAD DASHBOARD DATA
  --------------------------------------------------------- */

  async function loadDashboardData() {
    if (state.loading) return;

    state.loading = true;
    state.error = null;

    try {
      currentUser = await getAuthenticatedUser();

      if (!currentUser) {
        throw new Error("Please log in to view your dashboard.");
      }

      state.profile = await loadProfile(currentUser);

      const [
        stats,
        subjectProgress,
        recentActivity,
        weakTopics
      ] = await Promise.all([
        loadStudyStats(currentUser.id),
        loadSubjectProgress(currentUser.id),
        loadRecentActivity(currentUser.id),
        loadWeakTopics(currentUser.id)
      ]);

      state.studyStats = stats;
      state.subjectProgress = subjectProgress;
      state.recentActivity = recentActivity;
      state.weakTopics = weakTopics;

      renderProfile(state.profile);
      renderStats(stats);
      renderSubjectProgress(subjectProgress);
      renderRecentActivity(recentActivity);
      renderWeakTopics(weakTopics);

      const client = getClient();

      if (client?.from) {
        try {
          const plans = await fetchRows(
            "student_study_plans",
            {
              userId: currentUser.id,
              select: "*",
              order: {
                column: "created_at",
                ascending: false
              },
              limit: 100
            }
          );

          state.weeklyActivity = buildWeeklyActivity(plans);
          renderWeeklyActivity(state.weeklyActivity);
        } catch (error) {
          console.warn("EDUVORA weekly activity:", error);
        }
      }

      dispatch("eduvora:dashboardloaded", {
        user: currentUser,
        stats,
        subjectProgress
      });

      return state;
    } catch (error) {
      state.error = error;

      console.error("EDUVORA dashboard loading:", error);

      const message =
        error.message || "Unable to load dashboard information.";

      $$("[data-dashboard-error]").forEach(element => {
        element.textContent = message;
        element.hidden = false;
      });

      return null;
    } finally {
      state.loading = false;
    }
  }

  /* ---------------------------------------------------------
     REFRESH
  --------------------------------------------------------- */

  Dashboard.refresh = async function () {
    return await loadDashboardData();
  };

  Dashboard.startAutoRefresh = function () {
    if (refreshTimer) clearInterval(refreshTimer);

    refreshTimer = setInterval(() => {
      if (isPageVisible()) {
        loadDashboardData();
      }
    }, CONFIG.refreshInterval);
  };

  Dashboard.stopAutoRefresh = function () {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  };

  /* ---------------------------------------------------------
     EVENT BINDINGS
  --------------------------------------------------------- */

  function bindRefreshButton() {
    $$("[data-dashboard-refresh]").forEach(button => {
      if (button.dataset.dashboardBound) return;

      button.dataset.dashboardBound = "true";

      button.addEventListener("click", async () => {
        button.disabled = true;

        try {
          await Dashboard.refresh();
          showNotification("Dashboard updated.", "success");
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  function bindGoalUpdates() {
    $$("[data-daily-goal]").forEach(input => {
      input.addEventListener("change", () => {
        const value = Number(input.value);

        if (
          Number.isFinite(value) &&
          value >= 15 &&
          value <= 1440
        ) {
          CONFIG.dailyGoalMinutes = value;
          setText(
            "[data-daily-goal-label]",
            formatDuration(value)
          );

          if (state.studyStats) {
            renderStats(state.studyStats);
          }
        }
      });
    });
  }

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  Dashboard.init = async function () {
    if (initialized) return;

    initialized = true;

    if (!isDatabaseAvailable()) {
      console.warn(
        "EDUVORA: Supabase is not connected. Dashboard data cannot be loaded yet."
      );
    }

    bindRefreshButton();
    bindGoalUpdates();

    await loadDashboardData();

    bindStudyTracking();
    Dashboard.startAutoRefresh();
  };

  Dashboard.destroy = function () {
    Dashboard.stopAutoRefresh();
    stopStudySession();

    initialized = false;
  };

  /* ---------------------------------------------------------
     PUBLIC API
  --------------------------------------------------------- */

  Dashboard.getState = function () {
    return {
      ...state,
      subjectProgress: [...state.subjectProgress],
      recentActivity: [...state.recentActivity],
      weakTopics: [...state.weakTopics]
    };
  };

  Dashboard.getCurrentUser = function () {
    return currentUser;
  };

  Dashboard.formatDuration = formatDuration;

  EDUVORA.dashboard = Dashboard;

  window.EDUVORA = EDUVORA;
  window.EDUVORA_DASHBOARD = Dashboard;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      if (
        document.querySelector(
          "[data-dashboard], #studentDashboard"
        )
      ) {
        Dashboard.init();
      }
    }, { once: true });
  } else if (
    document.querySelector(
      "[data-dashboard], #studentDashboard"
    )
  ) {
    Dashboard.init();
  }

})();
