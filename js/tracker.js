
"use strict";

/* =========================================================
   EDUVORA — STUDENT STUDY TRACKER
   File: js/tracker.js

   Responsibilities:
   1. Track active study time.
   2. Pause tracking when the student is idle or away.
   3. Save study sessions to Supabase.
   4. Track chapter/topic learning progress.
   5. Record completed topics.
   6. Calculate daily study time and streaks.
   7. Support daily study goals.
   8. Notify the dashboard when data changes.

   Uses the existing Supabase tables:
   - study_sessions
   - student_chapter_progress
   - student_question_performance
   - student_resource_progress
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    heartbeatInterval: 30000,
    idleTimeout: 120000,
    minimumSaveSeconds: 5,
    maximumSessionSeconds: 60,
    recentActivityDays: 90,
    defaultDailyGoalMinutes: 120,
    sessionTable: "study_sessions",
    chapterProgressTable: "student_chapter_progress",
    questionPerformanceTable: "student_question_performance"
  };

  const EVENTS = {
    started: "eduvora:trackingstarted",
    paused: "eduvora:trackingpaused",
    resumed: "eduvora:trackingresumed",
    saved: "eduvora:studysessionend",
    heartbeat: "eduvora:studyheartbeat",
    progress: "eduvora:topicprogress",
    completed: "eduvora:topiccompleted",
    updated: "eduvora:trackerupdated",
    error: "eduvora:trackererror"
  };

  const state = {
    initialized: false,
    running: false,
    paused: true,
    userId: null,

    sessionStartedAt: null,
    lastHeartbeatAt: null,
    lastActivityAt: Date.now(),

    pendingSeconds: 0,
    totalSessionSeconds: 0,
    todayStudySeconds: 0,

    currentExamId: null,
    currentSubjectId: null,
    currentChapterId: null,
    currentTopicId: null,

    dailyGoalMinutes: CONFIG.defaultDailyGoalMinutes,
    heartbeatTimer: null,
    idleTimer: null,

    saving: false,
    saveQueue: [],
    authSubscription: null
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

  function getSupabase() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      window.studyverseSupabase ||
      null
    );
  }

  function getAuth() {
    return window.EDUVORA_AUTH || EDUVORA.auth || null;
  }

  function getCurrentUserId() {
    const auth = getAuth();

    if (auth && typeof auth.getUser === "function") {
      try {
        const result = auth.getUser();

        if (result && typeof result.then !== "function") {
          if (result.id) return result.id;
          if (result.user && result.user.id) return result.user.id;
          if (result.data && result.data.user) {
            return result.data.user.id;
          }
        }
      } catch (error) {
        console.warn("[EDUVORA Tracker] Auth lookup failed:", error);
      }
    }

    return null;
  }

  async function resolveCurrentUser() {
    const supabase = getSupabase();

    if (!supabase || !supabase.auth) return null;

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data || !data.user) return null;

      return data.user;
    } catch (error) {
      console.warn("[EDUVORA Tracker] Unable to resolve user:", error);
      return null;
    }
  }

  function getCurrentPage() {
    return window.location.pathname || "/";
  }

  function getCurrentExamId() {
    return (
      state.currentExamId ||
      document.documentElement.dataset.examId ||
      document.querySelector("[data-current-exam]")?.dataset.currentExam ||
      document.querySelector("[data-selected-exam]")?.dataset.selectedExam ||
      null
    );
  }

  function getCurrentSubjectId() {
    return (
      state.currentSubjectId ||
      document.documentElement.dataset.subjectId ||
      document.querySelector("[data-current-subject]")?.dataset.currentSubject ||
      null
    );
  }

  function getCurrentChapterId() {
    return (
      state.currentChapterId ||
      document.documentElement.dataset.chapterId ||
      document.querySelector("[data-current-chapter]")?.dataset.currentChapter ||
      null
    );
  }

  function getCurrentTopicId() {
    return (
      state.currentTopicId ||
      document.querySelector("[data-current-topic]")?.dataset.currentTopic ||
      null
    );
  }

  function isPageVisible() {
    return document.visibilityState === "visible";
  }

  function isIdle() {
    return Date.now() - state.lastActivityAt >= CONFIG.idleTimeout;
  }

  function secondsBetween(start, end) {
    return Math.max(0, Math.floor((end - start) / 1000));
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds || 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }

    if (minutes > 0) {
      return `${minutes}m`;
    }

    return `${seconds}s`;
  }

  function todayStartISO() {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date.toISOString();
  }

  function getDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function safeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  /* =======================================================
     USER AND SESSION MANAGEMENT
  ======================================================= */

  async function initializeUser() {
    const user = await resolveCurrentUser();

    if (!user) {
      stopTracking(false);
      state.userId = null;
      return false;
    }

    if (state.userId && state.userId !== user.id) {
      stopTracking(false);
      state.pendingSeconds = 0;
      state.totalSessionSeconds = 0;
    }

    state.userId = user.id;

    return true;
  }

  function startTracking() {
    if (state.running || !state.userId) return;

    if (!isPageVisible()) return;

    state.running = true;
    state.paused = false;
    state.sessionStartedAt = Date.now();
    state.lastHeartbeatAt = Date.now();
    state.lastActivityAt = Date.now();

    state.currentExamId = getCurrentExamId();
    state.currentSubjectId = getCurrentSubjectId();
    state.currentChapterId = getCurrentChapterId();
    state.currentTopicId = getCurrentTopicId();

    clearInterval(state.heartbeatTimer);

    state.heartbeatTimer = setInterval(
      heartbeat,
      CONFIG.heartbeatInterval
    );

    dispatch(EVENTS.started, {
      userId: state.userId,
      page: getCurrentPage()
    });

    updateTrackerUI();
  }

  function pauseTracking() {
    if (!state.running || state.paused) return;

    heartbeat(true);

    state.paused = true;

    dispatch(EVENTS.paused, {
      userId: state.userId,
      totalSessionSeconds: state.totalSessionSeconds
    });

    updateTrackerUI();
  }

  function resumeTracking() {
    if (!state.running || !state.paused) return;

    if (!isPageVisible() || isIdle()) return;

    state.paused = false;
    state.lastHeartbeatAt = Date.now();
    state.lastActivityAt = Date.now();

    dispatch(EVENTS.resumed, {
      userId: state.userId
    });

    updateTrackerUI();
  }

  function stopTracking(save = true) {
    if (!state.running) return;

    if (save && !state.paused) {
      heartbeat(true);
    }

    clearInterval(state.heartbeatTimer);
    state.heartbeatTimer = null;

    state.running = false;
    state.paused = true;
    state.sessionStartedAt = null;
    state.lastHeartbeatAt = null;

    if (save) {
      flushSaveQueue();
    }

    updateTrackerUI();
  }

  /* =======================================================
     ACTIVITY AND HEARTBEAT
  ======================================================= */

  function registerActivity() {
    state.lastActivityAt = Date.now();

    if (!state.userId || !isPageVisible()) return;

    if (!state.running) {
      startTracking();
      return;
    }

    if (state.paused) {
      resumeTracking();
    }
  }

  function heartbeat(force = false) {
    if (!state.running || state.paused) return;

    const now = Date.now();

    // Forced heartbeats are used while pausing; bypass this guard
    // to avoid pauseTracking() recursively calling heartbeat().
    if (!force && (!isPageVisible() || isIdle())) {
      pauseTracking();
      return;
    }

    if (!state.lastHeartbeatAt) {
      state.lastHeartbeatAt = now;
      return;
    }

    const elapsed = secondsBetween(state.lastHeartbeatAt, now);

    if (elapsed <= 0) return;

    const acceptedSeconds = Math.min(
      elapsed,
      CONFIG.maximumSessionSeconds
    );

    state.lastHeartbeatAt = now;

    state.pendingSeconds += acceptedSeconds;
    state.totalSessionSeconds += acceptedSeconds;
    state.todayStudySeconds += acceptedSeconds;

    if (
      state.pendingSeconds >= CONFIG.minimumSaveSeconds ||
      force
    ) {
      queueSessionSave(state.pendingSeconds);
      state.pendingSeconds = 0;
    }

    dispatch(EVENTS.heartbeat, {
      seconds: acceptedSeconds,
      totalSessionSeconds: state.totalSessionSeconds,
      todayStudySeconds: state.todayStudySeconds,
      formattedDuration: formatDuration(state.todayStudySeconds)
    });

    updateTrackerUI();
  }

  function handleVisibilityChange() {
    if (!isPageVisible()) {
      pauseTracking();
      return;
    }

    registerActivity();
  }

  function handlePageExit() {
    if (state.running && !state.paused) {
      heartbeat(true);
    }

    flushSaveQueue();
  }

  /* =======================================================
     SUPABASE SESSION PERSISTENCE
  ======================================================= */

  function queueSessionSave(seconds) {
    const duration = Math.floor(safeNumber(seconds));

    if (!state.userId || duration < 1) return;

    state.saveQueue.push({
      student_id: state.userId,
      started_at: new Date(Date.now() - duration * 1000).toISOString(),
      ended_at: new Date().toISOString(),
      duration_seconds: duration,
      chapter_id: getCurrentChapterId(),
      activity_type: getCurrentPage().includes("mock") ? "practice" : "learning"
    });

    flushSaveQueue();
  }

  async function flushSaveQueue() {
    if (state.saving || !state.saveQueue.length) return;

    const supabase = getSupabase();

    if (!supabase || !state.userId) return;

    state.saving = true;

    try {
      while (state.saveQueue.length) {
        const record = state.saveQueue[0];

        const { error } = await supabase
          .from(CONFIG.sessionTable)
          .insert(record);

        if (error) {
          console.error(
            "[EDUVORA Tracker] Session save failed:",
            error.message
          );

          dispatch(EVENTS.error, {
            type: "session_save",
            message: error.message
          });

          // Keep the failed record for a later retry.
          break;
        }

        state.saveQueue.shift();

        dispatch(EVENTS.saved, {
          durationSeconds: record.duration_seconds,
          record
        });
      }
    } catch (error) {
      console.error("[EDUVORA Tracker] Save error:", error);
    } finally {
      state.saving = false;
      dispatch(EVENTS.updated, getState());
    }
  }

  /* =======================================================
     TOPIC AND CHAPTER PROGRESS
  ======================================================= */

  function setLearningContext(context = {}) {
    state.currentExamId =
      context.examId || state.currentExamId;

    state.currentSubjectId =
      context.subjectId || state.currentSubjectId;

    state.currentChapterId =
      context.chapterId || state.currentChapterId;

    state.currentTopicId =
      context.topicId || state.currentTopicId;

    updateTrackerUI();
  }

  async function recordTopicProgress(data = {}) {
    const supabase = getSupabase();
    if (!state.userId || !supabase) return { success: false, message: 'Please sign in to save learning progress.' };
    const chapterId = data.chapterId || getCurrentChapterId();
    if (!chapterId) return { success: false, message: 'A chapter ID is required.' };
    const progress = Math.min(100, Math.max(0, safeNumber(data.progress ?? data.completion_percent)));
    const completed = Boolean(data.completed || progress >= 100);
    const record = { student_id: state.userId, chapter_id: chapterId, completion_percent: progress, status: completed ? 'completed' : progress > 0 ? 'in_progress' : 'not_started', last_accessed_at: new Date().toISOString(), updated_at: new Date().toISOString(), completed_at: completed ? new Date().toISOString() : null };
    try {
      const { error } = await supabase.from(CONFIG.chapterProgressTable).upsert(record, { onConflict: 'student_id,chapter_id' });
      if (error) throw error;
      dispatch(EVENTS.progress, record);
      if (completed) dispatch(EVENTS.completed, record);
      dispatch(EVENTS.updated, getState());
      return { success: true, data: record };
    } catch (error) {
      console.error('[EDUVORA Tracker] Chapter progress save failed:', error);
      dispatch(EVENTS.error, { type: 'chapter_progress', message: error.message });
      return { success: false, message: error.message };
    }
  }

  async function recordQuestionPerformance(data = {}) {
    const supabase = getSupabase();
    const questionId = data.questionId;
    if (!supabase || !questionId) return { success: false, message: 'A question ID is required.' };
    if (!state.userId) {
      const user = await resolveCurrentUser();
      if (user?.id) state.userId = user.id;
    }
    if (!state.userId) return { success: false, message: 'Sign in to save question progress.' };
    try {
      const { data: existing, error: readError } = await supabase.from(CONFIG.questionPerformanceTable).select('attempts_count,correct_count,incorrect_count').eq('student_id', state.userId).eq('question_id', questionId).maybeSingle();
      if (readError) throw readError;
      const record = { student_id: state.userId, question_id: questionId, attempts_count: safeNumber(existing?.attempts_count) + 1, correct_count: safeNumber(existing?.correct_count) + (data.isCorrect ? 1 : 0), incorrect_count: safeNumber(existing?.incorrect_count) + (data.isCorrect ? 0 : 1), last_attempted_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      const { error } = await supabase.from(CONFIG.questionPerformanceTable).upsert(record, { onConflict: 'student_id,question_id' });
      if (error) throw error;
      dispatch(EVENTS.updated, { questionPerformance: record });
      window.dispatchEvent(new CustomEvent("eduvora:questionperformancesaved", { detail: { questionPerformance: record } }));
      return { success: true, data: record };
    } catch (error) {
      console.error('[EDUVORA Tracker] Question performance save failed:', error);
      dispatch(EVENTS.error, { type: 'question_performance', message: error.message });
      return { success: false, message: error.message };
    }
  }
  async function markTopicComplete(data = {}) {
    return recordTopicProgress({
      ...data,
      progress: 100,
      completed: true
    });
  }

  /* =======================================================
     DAILY GOALS
  ======================================================= */

  function setDailyGoal(minutes) {
    const value = Math.max(
      1,
      Math.floor(safeNumber(minutes))
    );

    state.dailyGoalMinutes = value;

    updateTrackerUI();

    dispatch(EVENTS.updated, {
      ...getState(),
      dailyGoalMinutes: value
    });

    return value;
  }

  function getDailyGoalProgress() {
    const goalSeconds = state.dailyGoalMinutes * 60;

    if (!goalSeconds) return 0;

    return Math.min(
      100,
      Math.round(
        (state.todayStudySeconds / goalSeconds) * 100
      )
    );
  }

  /* =======================================================
     LOAD STUDY STATISTICS
  ======================================================= */

  async function loadTodayStudyTime() {
    const supabase = getSupabase();

    if (!supabase || !state.userId) return 0;

    try {
      const { data, error } = await supabase
        .from(CONFIG.sessionTable)
        .select("duration_seconds")
        .eq("student_id", state.userId)
        .gte("started_at", todayStartISO());

      if (error) throw error;

      const total = (data || []).reduce(
        (sum, row) => sum + safeNumber(row.duration_seconds),
        0
      );

      state.todayStudySeconds = total;

      updateTrackerUI();

      return total;
    } catch (error) {
      console.warn(
        "[EDUVORA Tracker] Could not load today's time:",
        error.message
      );

      return state.todayStudySeconds;
    }
  }

  async function loadRecentActivity() {
    const supabase = getSupabase();

    if (!supabase || !state.userId) {
      return [];
    }

    const since = new Date();

    since.setDate(
      since.getDate() - CONFIG.recentActivityDays
    );

    try {
      const { data, error } = await supabase
        .from(CONFIG.sessionTable)
        .select("started_at,duration_seconds")
        .eq("student_id", state.userId)
        .gte("started_at", since.toISOString())
        .order("started_at", {
          ascending: false
        });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.warn(
        "[EDUVORA Tracker] Activity history unavailable:",
        error.message
      );

      return [];
    }
  }

  async function calculateStreak() {
    const activity = await loadRecentActivity();

    if (!activity.length) return 0;

    const activeDays = new Set();

    activity.forEach((row) => {
      if (
        safeNumber(row.duration_seconds) > 0 &&
        row.started_at
      ) {
        activeDays.add(
          getDateKey(new Date(row.started_at))
        );
      }
    });

    let streak = 0;
    const date = new Date();
    const today = getDateKey(date);

    // A streak may continue from yesterday if the student
    // has not studied yet today.
    if (!activeDays.has(today)) {
      date.setDate(date.getDate() - 1);
    }

    while (activeDays.has(getDateKey(date))) {
      streak += 1;
      date.setDate(date.getDate() - 1);
    }

    return streak;
  }

  async function getWeeklyActivity() {
    const activity = await loadRecentActivity();

    const result = [];
    const totals = {};

    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const key = getDateKey(date);

      totals[key] = 0;

      result.push({
        date: key,
        day: date.toLocaleDateString("en-IN", {
          weekday: "short"
        }),
        seconds: 0
      });
    }

    activity.forEach((row) => {
      if (!row.started_at) return;

      const key = getDateKey(new Date(row.started_at));

      if (Object.prototype.hasOwnProperty.call(totals, key)) {
        totals[key] += safeNumber(row.duration_seconds);
      }
    });

    result.forEach((day) => {
      day.seconds = totals[day.date] || 0;
      day.minutes = Math.round(day.seconds / 60);
    });

    return result;
  }

  async function refreshStatistics() {
    await loadTodayStudyTime();

    const [streak, weeklyActivity] = await Promise.all([
      calculateStreak(),
      getWeeklyActivity()
    ]);

    const result = {
      todayStudySeconds: state.todayStudySeconds,
      todayStudyTime: formatDuration(state.todayStudySeconds),
      dailyGoalMinutes: state.dailyGoalMinutes,
      dailyGoalProgress: getDailyGoalProgress(),
      streak,
      weeklyActivity
    };

    dispatch(EVENTS.updated, result);

    updateTrackerUI();

    return result;
  }

  /* =======================================================
     TRACKER UI
  ======================================================= */

  function updateTrackerUI() {
    const formatted = formatDuration(state.todayStudySeconds);

    document.querySelectorAll(
      "[data-tracker-today-time], [data-stat='todayStudyTime']"
    ).forEach((element) => {
      element.textContent = formatted;
    });

    document.querySelectorAll(
      "[data-tracker-session-time]"
    ).forEach((element) => {
      element.textContent = formatDuration(
        state.totalSessionSeconds
      );
    });

    document.querySelectorAll(
      "[data-tracker-goal-progress], [data-daily-goal-percentage]"
    ).forEach((element) => {
      element.textContent = `${getDailyGoalProgress()}%`;
    });

    document.querySelectorAll(
      "[data-tracker-goal-bar], [data-daily-goal-progress]"
    ).forEach((element) => {
      const percentage = getDailyGoalProgress();

      if (element.tagName === "PROGRESS") {
        element.value = percentage;
      } else {
        element.style.width = `${percentage}%`;
      }

      element.setAttribute(
        "aria-valuenow",
        String(percentage)
      );
    });

    document.querySelectorAll(
      "[data-tracker-goal-minutes]"
    ).forEach((element) => {
      element.textContent = String(state.dailyGoalMinutes);
    });

    document.querySelectorAll(
      "[data-tracker-status]"
    ).forEach((element) => {
      element.textContent = !state.running
        ? "Not tracking"
        : state.paused
          ? "Paused"
          : "Studying";
    });
  }

  /* =======================================================
     EVENT INTEGRATION
  ======================================================= */

  function handleLearningProgress(event) {
    const detail = event.detail || {};

    if (
      detail.topicId ||
      detail.chapterId ||
      detail.progress !== undefined
    ) {
      setLearningContext(detail);

      recordTopicProgress(detail);
    }
  }

  function handleLearningCompleted(event) {
    const detail = event.detail || {};

    if (
      detail.topicId ||
      detail.chapterId
    ) {
      setLearningContext(detail);

      markTopicComplete(detail);
    }
  }

  function handleExamChange(event) {
    const detail = event.detail || {};

    state.currentExamId =
      detail.examId ||
      detail.id ||
      detail.exam?.id ||
      null;

    updateTrackerUI();
  }

  function bindLearningEvents() {
    document.addEventListener("eduvora:learning:progressupdated", event => {
      const detail = event.detail || {};
      if (!detail.chapterId) return;
      setLearningContext({ chapterId: detail.chapterId });
      recordTopicProgress({ chapterId: detail.chapterId, progress: detail.percentage, completed: detail.percentage >= 100 });
    });
    document.addEventListener("eduvora:learning:questionanswered", event => {
      recordQuestionPerformance(event.detail || {});
    });
    window.addEventListener("eduvora:examchange", handleExamChange);
    window.addEventListener("eduvora:studyheartbeat", registerActivity);
    window.addEventListener("eduvora:studysessionend", flushSaveQueue);
  }

  function bindActivityEvents() {
    const events = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
      "click"
    ];

    events.forEach((eventName) => {
      document.addEventListener(
        eventName,
        registerActivity,
        {
          passive: true
        }
      );
    });

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.addEventListener(
      "pagehide",
      handlePageExit
    );

    window.addEventListener(
      "beforeunload",
      handlePageExit
    );

    clearInterval(state.idleTimer);

    state.idleTimer = setInterval(() => {
      if (state.running && !state.paused && isIdle()) {
        pauseTracking();
      }
    }, 10000);
  }

  /* =======================================================
     AUTHENTICATION EVENTS
  ======================================================= */

  function bindAuthEvents() {
    const supabase = getSupabase();

    if (!supabase || !supabase.auth) return;

    const { data } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Defer database work outside the auth callback.
        setTimeout(async () => {
          if (event === "SIGNED_OUT" || !session?.user) {
            stopTracking(false);
            state.userId = null;
            state.todayStudySeconds = 0;
            state.totalSessionSeconds = 0;
            updateTrackerUI();
            return;
          }

          if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "INITIAL_SESSION"
          ) {
            state.userId = session.user.id;

            await loadTodayStudyTime();

            if (isPageVisible()) {
              registerActivity();
            }
          }
        }, 0);
      }
    );

    state.authSubscription = data?.subscription || null;
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      running: state.running,
      paused: state.paused,
      userId: state.userId,

      todayStudySeconds: state.todayStudySeconds,
      todayStudyTime: formatDuration(state.todayStudySeconds),

      totalSessionSeconds: state.totalSessionSeconds,
      totalSessionTime: formatDuration(state.totalSessionSeconds),

      dailyGoalMinutes: state.dailyGoalMinutes,
      dailyGoalProgress: getDailyGoalProgress(),

      currentExamId: getCurrentExamId(),
      currentSubjectId: getCurrentSubjectId(),
      currentChapterId: getCurrentChapterId(),
      currentTopicId: getCurrentTopicId()
    };
  }

  async function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    bindActivityEvents();
    bindLearningEvents();
    bindAuthEvents();

    const user = await resolveCurrentUser();

    if (user) {
      state.userId = user.id;

      await refreshStatistics();

      if (isPageVisible()) {
        startTracking();
      }
    }

    updateTrackerUI();

    console.info("[EDUVORA Tracker] Initialized.");

    return getState();
  }

  function destroy() {
    stopTracking(true);

    clearInterval(state.heartbeatTimer);
    clearInterval(state.idleTimer);

    if (state.authSubscription) {
      state.authSubscription.unsubscribe();
      state.authSubscription = null;
    }

    state.initialized = false;
  }

  const Tracker = {
    initialize,
    start: startTracking,
    pause: pauseTracking,
    resume: resumeTracking,
    stop: stopTracking,

    heartbeat,
    registerActivity,

    setLearningContext,
    recordTopicProgress,
    recordQuestionPerformance,
    markTopicComplete,

    setDailyGoal,
    getDailyGoalProgress,

    loadTodayStudyTime,
    loadRecentActivity,
    calculateStreak,
    getWeeklyActivity,
    refreshStatistics,

    getState,
    formatDuration,
    flushSaveQueue,
    destroy,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_TRACKER = Tracker;
  EDUVORA.tracker = Tracker;

  /* =======================================================
     AUTOMATIC INITIALIZATION
  ======================================================= */

  function boot() {
    initialize().catch((error) => {
      console.error(
        "[EDUVORA Tracker] Initialization failed:",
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
