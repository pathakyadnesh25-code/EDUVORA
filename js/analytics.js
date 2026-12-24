
"use strict";

/* =========================================================
   EDUVORA — STUDENT ANALYTICS
   File: js/analytics.js

   Features:
   1. Study time analytics.
   2. Daily, weekly and monthly activity.
   3. Chapter completion analytics.
   4. Practice question performance.
   5. PYQ performance.
   6. Mock test analytics.
   7. Accuracy calculations.
   8. Subject-wise performance.
   9. Weak topic identification.
   10. Study progress visualization.
   11. CSV export.
   12. Dashboard event integration.

   Expected tables:
   student_study_sessions
   student_topic_performance
   test_attempts
   test_attempt_answers
   mock_tests
   subjects
   chapters

   SECURITY:
   - Queries are restricted to the authenticated student.
   - RLS must independently enforce student ownership.
   - Do not expose other students' analytics.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    tables: {
      sessions: "study_sessions",
      topics: "student_chapter_progress",
      attempts: "test_attempts",
      answers: "test_attempt_answers",
      tests: "mock_tests",
      subjects: "subjects",
      chapters: "chapters"
    },

    defaultDailyGoalMinutes: 120,

    weakAccuracyThreshold: 50,

    strongAccuracyThreshold: 80,

    recentAttemptsLimit: 30,

    activityDays: 7,

    monthlyDays: 30,

    refreshInterval: 120000
  };

  const EVENTS = {
    initialized: "eduvora:analyticsinitialized",
    loading: "eduvora:analyticsloading",
    loaded: "eduvora:analyticsloaded",
    updated: "eduvora:analyticsupdated",
    error: "eduvora:analyticserror"
  };

  const state = {
    initialized: false,
    loading: false,
    studentId: null,
    data: null,
    lastUpdated: null,
    refreshTimer: null,
    lastError: null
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

  async function getAuthenticatedUser() {
    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Analytics database is unavailable.");
    }

    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    if (!data?.user?.id) {
      throw new Error("Please log in to view your analytics.");
    }

    return data.user;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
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

  function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function percentage(value, total) {
    if (!total) return 0;

    return Math.round((value / total) * 100);
  }

  function getStartOfDay(date = new Date()) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function getDaysAgo(days) {
    const date = getStartOfDay();

    date.setDate(date.getDate() - days);

    return date;
  }

  function formatMinutes(minutes) {
    const total = Math.max(0, Math.round(number(minutes)));

    const hours = Math.floor(total / 60);
    const remaining = total % 60;

    if (hours && remaining) {
      return `${hours}h ${remaining}m`;
    }

    if (hours) return `${hours}h`;

    return `${remaining}m`;
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    });
  }

  function getDateFromRow(row) {
    return (
      row.started_at ||
      row.created_at ||
      row.completed_at ||
      row.updated_at ||
      row.attempted_at ||
      null
    );
  }

  function getSessionMinutes(row) {
    if (row.duration_minutes !== undefined) {
      return number(row.duration_minutes);
    }

    if (row.duration_seconds !== undefined) {
      return number(row.duration_seconds) / 60;
    }

    if (row.duration !== undefined) {
      return number(row.duration) / 60;
    }

    if (row.started_at && row.ended_at) {
      const difference =
        new Date(row.ended_at).getTime() -
        new Date(row.started_at).getTime();

      return Math.max(0, difference / 60000);
    }

    return 0;
  }

  function safeCSV(value) {
    let text = String(value ?? "");

    if (/^[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  /* =======================================================
     DATABASE QUERY HELPERS
  ======================================================= */

  async function fetchStudentRows(table, userId, options = {}) {
    const supabase = getSupabase();

    const {
      select = "*",
      limit = 1000,
      dateColumn = null,
      since = null
    } = options;

    let query = supabase
      .from(table)
      .select(select)
      .eq("student_id", userId);

    if (dateColumn && since) {
      query = query.gte(dateColumn, since.toISOString());
    }

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    return Array.isArray(data) ? data : [];
  }

  async function fetchSessions(userId) {
    const supabase = getSupabase();

    // Read a bounded history rather than downloading an
    // unlimited lifetime activity table.
    const { data, error } = await supabase
      .from(CONFIG.tables.sessions)
      .select(
        "id,student_id,chapter_id,started_at,ended_at,duration_seconds,activity_type,created_at"
      )
      .eq("student_id", userId)
      .gte(
        "started_at",
        getDaysAgo(CONFIG.monthlyDays).toISOString()
      )
      .order("started_at", { ascending: false })
      .limit(2000);

    if (error) throw error;

    return data || [];
  }

  async function fetchTopics(userId) {
    return fetchStudentRows(
      CONFIG.tables.topics,
      userId,
      {
        select: "*",
        limit: 2000
      }
    );
  }

  async function fetchAttempts(userId) {
    return fetchStudentRows(
      CONFIG.tables.attempts,
      userId,
      {
        select: "*",
        limit: CONFIG.recentAttemptsLimit
      }
    );
  }

  async function fetchQuestionPerformance(userId) {
    const supabase = getSupabase();
    const { data: rows, error } = await supabase.from('student_question_performance')
      .select('question_id,attempts_count,correct_count,incorrect_count')
      .eq('student_id', userId).limit(3000);
    if (error) throw error;
    const ids = (rows || []).map(row => row.question_id).filter(Boolean);
    if (!ids.length) return [];
    const { data: questions, error: questionError } = await supabase.from('questions')
      .select('id,question_type').in('id', ids);
    if (questionError) throw questionError;
    const types = new Map((questions || []).map(q => [q.id, q.question_type]));
    return (rows || []).map(row => ({ ...row, question_type: types.get(row.question_id) || 'unknown' }));
  }

  function calculateQuestionTypeAnalytics(rows, type) {
    const selected = rows.filter(row => row.question_type === type);
    const attempts = selected.reduce((sum, row) => sum + number(row.attempts_count), 0);
    const correct = selected.reduce((sum, row) => sum + number(row.correct_count), 0);
    const incorrect = selected.reduce((sum, row) => sum + number(row.incorrect_count), 0);
    return { attempts, correct, incorrect, accuracy: percentage(correct, correct + incorrect) };
  }
  /* =======================================================
     STUDY TIME ANALYTICS
  ======================================================= */

  function calculateStudyTime(sessions) {
    const now = new Date();

    const todayKey = getDateKey(now);
    const weekStart = getDaysAgo(6);
    const monthStart = getDaysAgo(CONFIG.monthlyDays - 1);

    const result = {
      todayMinutes: 0,
      weeklyMinutes: 0,
      monthlyMinutes: 0,
      totalMinutes: 0,
      dailyActivity: []
    };

    const dailyMap = {};

    for (let i = 0; i < CONFIG.activityDays; i++) {
      const date = getDaysAgo(CONFIG.activityDays - 1 - i);
      const key = getDateKey(date);

      dailyMap[key] = {
        date: key,
        label: formatDate(date),
        minutes: 0
      };
    }

    sessions.forEach((session) => {
      const dateValue = getDateFromRow(session);

      if (!dateValue) return;

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return;

      const minutes = getSessionMinutes(session);

      if (minutes <= 0) return;

      result.totalMinutes += minutes;

      if (getDateKey(date) === todayKey) {
        result.todayMinutes += minutes;
      }

      if (date >= weekStart) {
        result.weeklyMinutes += minutes;
      }

      if (date >= monthStart) {
        result.monthlyMinutes += minutes;
      }

      const key = getDateKey(date);

      if (dailyMap[key]) {
        dailyMap[key].minutes += minutes;
      }
    });

    result.dailyActivity = Object.values(dailyMap).map((day) => ({
      ...day,
      minutes: Math.round(day.minutes)
    }));

    result.todayMinutes = Math.round(result.todayMinutes);
    result.weeklyMinutes = Math.round(result.weeklyMinutes);
    result.monthlyMinutes = Math.round(result.monthlyMinutes);
    result.totalMinutes = Math.round(result.totalMinutes);

    return result;
  }

  /* =======================================================
     TOPIC ANALYTICS
  ======================================================= */

  function calculateTopicAnalytics(topics) {
    let completedTopics = 0;
    let totalTopics = 0;

    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalAttempted = 0;

    const subjectMap = {};
    const weakTopics = [];

    topics.forEach((topic) => {
      totalTopics++;

      const isCompleted =
        topic.status === "completed" ||
        number(topic.completion_percent) >= 100;

      if (isCompleted) {
        completedTopics++;
      }

      const correct = number(topic.correct_count ?? 0);
      const incorrect = number(topic.incorrect_count ?? 0);
      const attempted = number(topic.attempts_count ?? (correct + incorrect));

      totalCorrect += correct;
      totalIncorrect += incorrect;
      totalAttempted += attempted;

      const subjectName =
        topic.subject_name ||
        topic.subject ||
        "Chapter progress";

      if (!subjectMap[subjectName]) {
        subjectMap[subjectName] = {
          subject: subjectName,
          totalTopics: 0,
          completedTopics: 0,
          correct: 0,
          incorrect: 0,
          attempted: 0
        };
      }

      const subject = subjectMap[subjectName];

      subject.totalTopics++;
      subject.completedTopics += isCompleted ? 1 : 0;
      subject.correct += correct;
      subject.incorrect += incorrect;
      subject.attempted += attempted;

      const accuracy = percentage(
        correct,
        correct + incorrect
      );

      if (
        attempted > 0 &&
        accuracy < CONFIG.weakAccuracyThreshold
      ) {
        weakTopics.push({
          topicId: topic.topic_id || topic.id,
          topic: topic.chapter_name || topic.topic_name || "Chapter",
          subject: subjectName,
          accuracy,
          attempted
        });
      }
    });

    const subjects = Object.values(subjectMap).map((subject) => ({
      ...subject,
      accuracy: percentage(
        subject.correct,
        subject.correct + subject.incorrect
      ),
      completion: percentage(
        subject.completedTopics,
        subject.totalTopics
      )
    }));

    weakTopics.sort((a, b) => a.accuracy - b.accuracy);

    return {
      completedTopics,
      totalTopics,
      completionPercentage: percentage(
        completedTopics,
        totalTopics
      ),
      correct: totalCorrect,
      incorrect: totalIncorrect,
      attempted: totalAttempted,
      accuracy: percentage(
        totalCorrect,
        totalCorrect + totalIncorrect
      ),
      subjects,
      weakTopics: weakTopics.slice(0, 10)
    };
  }

  /* =======================================================
     MOCK TEST ANALYTICS
  ======================================================= */

  function calculateTestAnalytics(attempts) {
    const validAttempts = attempts.filter((attempt) =>
      ["graded", "completed", "submitted", "auto_submitted"].includes(
        String(attempt.status || "").toLowerCase()
      )
    );

    let totalScore = 0;
    let bestScore = 0;
    let lowestScore = null;

    let totalPercentage = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalUnanswered = 0;

    const history = validAttempts.map((attempt) => {
      const score = number(attempt.marks_obtained ?? attempt.score);
      const maxScore = number(
        attempt.total_marks ??
        attempt.max_score ??
        attempt.maximum_marks
      );

      const percentageValue =
        attempt.percentage !== undefined
          ? number(attempt.percentage)
          : maxScore > 0
            ? percentage(score, maxScore)
            : 0;

      totalScore += score;
      totalPercentage += percentageValue;

      bestScore = Math.max(bestScore, score);

      lowestScore =
        lowestScore === null
          ? score
          : Math.min(lowestScore, score);

      totalCorrect += number(attempt.correct_answers);
      totalIncorrect += number(attempt.incorrect_answers);
      totalUnanswered += number(attempt.unanswered);

      return {
        id: attempt.id,
        score,
        maxScore,
        percentage: percentageValue,
        status: attempt.status,
        date: getDateFromRow(attempt)
      };
    });

    const count = validAttempts.length;

    return {
      totalAttempts: count,
      averageScore: count
        ? Math.round(totalScore / count)
        : 0,
      averagePercentage: count
        ? Math.round(totalPercentage / count)
        : 0,
      bestScore,
      lowestScore: lowestScore ?? 0,
      totalCorrect,
      totalIncorrect,
      totalUnanswered,
      history
    };
  }

  /* =======================================================
     STREAK ANALYTICS
  ======================================================= */

  function calculateStudyStreak(sessions) {
    const activeDays = new Set();

    sessions.forEach((session) => {
      const dateValue = getDateFromRow(session);

      if (!dateValue) return;

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return;

      if (getSessionMinutes(session) > 0) {
        activeDays.add(getDateKey(date));
      }
    });

    let streak = 0;
    const today = getStartOfDay();

    const todayActive = activeDays.has(getDateKey(today));

    const startOffset = todayActive ? 0 : 1;

    for (let i = startOffset; i < 365; i++) {
      const date = new Date(today);

      date.setDate(date.getDate() - i);

      if (!activeDays.has(getDateKey(date))) {
        break;
      }

      streak++;
    }

    return streak;
  }

  /* =======================================================
     BUILD ANALYTICS DATA
  ======================================================= */

  function buildAnalytics(sessions, topics, attempts, questionRows = []) {
    const studyTime = calculateStudyTime(sessions);
    const topicAnalytics = calculateTopicAnalytics(topics);
    const testAnalytics = calculateTestAnalytics(attempts);

    return {
      studyTime,
      topics: topicAnalytics,
      practice: calculateQuestionTypeAnalytics(questionRows, "practice"),
      pyq: calculateQuestionTypeAnalytics(questionRows, "pyq"),
      tests: testAnalytics,
      streak: calculateStudyStreak(sessions),
      generatedAt: new Date().toISOString()
    };
  }

  /* =======================================================
     LOAD ALL ANALYTICS
  ======================================================= */

  async function loadAnalytics() {
    if (state.loading) return state.data;

    state.loading = true;

    dispatch(EVENTS.loading);

    try {
      const user = await getAuthenticatedUser();

      state.studentId = user.id;

      const [
        sessions,
        topics,
        attempts,
        questionRows
      ] = await Promise.all([
        fetchSessions(user.id),
        fetchTopics(user.id),
        fetchAttempts(user.id),
        fetchQuestionPerformance(user.id)
      ]);

      state.data = buildAnalytics(
        sessions,
        topics,
        attempts,
        questionRows
      );

      state.lastUpdated = new Date().toISOString();
      state.lastError = null;

      renderAll();

      dispatch(EVENTS.loaded, {
        analytics: state.data
      });

      return state.data;
    } catch (error) {
      state.lastError = error.message;

      console.error(
        "[EDUVORA Analytics] Loading failed:",
        error.message
      );

      dispatch(EVENTS.error, {
        message: error.message
      });

      return null;
    } finally {
      state.loading = false;
    }
  }

  /* =======================================================
     RENDER STUDY TIME
  ======================================================= */

  function renderStudyTime() {
    if (!state.data) return;

    const study = state.data.studyTime;

    const values = {
      today: formatMinutes(study.todayMinutes),
      weekly: formatMinutes(study.weeklyMinutes),
      monthly: formatMinutes(study.monthlyMinutes),
      total: formatMinutes(study.totalMinutes),
      totalStudyTime: formatMinutes(study.totalMinutes),
      weeklyStudyTime: formatMinutes(study.weeklyMinutes)
    };

    document.querySelectorAll("[data-analytics-time]").forEach(element => {
      const key = element.dataset.analyticsTime || element.dataset.stat;
      if (values[key] !== undefined) element.textContent = values[key];
    });

    const dailyGoal = CONFIG.defaultDailyGoalMinutes;

    const progress = Math.min(
      100,
      percentage(study.todayMinutes, dailyGoal)
    );

    document.querySelectorAll(
      "[data-analytics-daily-progress]"
    ).forEach((element) => {
      element.style.width = `${progress}%`;
      element.setAttribute("aria-valuenow", String(progress));
    });

    document.querySelectorAll(
      "[data-analytics-daily-percentage]"
    ).forEach((element) => {
      element.textContent = `${progress}%`;
    });
  }

  /* =======================================================
     RENDER TOPICS
  ======================================================= */

  function renderTopicAnalytics() {
    if (!state.data) return;

    const topics = state.data.topics;

    const values = {
      completed: topics.completedTopics,
      completedTopics: topics.completedTopics,
      total: topics.totalTopics,
      totalTopics: topics.totalTopics,
      completion: `${topics.completionPercentage}%`,
      accuracy: `${topics.accuracy}%`,
      attempted: topics.attempted,
      correct: topics.correct,
      incorrect: topics.incorrect
    };

    document.querySelectorAll("[data-analytics-topic]").forEach(element => {
      const key = element.dataset.analyticsTopic || element.dataset.stat;
      if (values[key] !== undefined) element.textContent = values[key];
    });

    document.querySelectorAll(
      "[data-analytics-subjects]"
    ).forEach((container) => {
      if (!topics.subjects.length) {
        container.innerHTML =
          "<p>No subject performance data available yet.</p>";

        return;
      }

      container.innerHTML = topics.subjects.map((subject) => `
        <article class="analytics-subject-card">
          <div>
            <strong>${escapeHTML(subject.subject)}</strong>
            <span>${subject.accuracy}% accuracy</span>
          </div>

          <div class="analytics-progress-track">
            <div
              class="analytics-progress-fill"
              style="width:${subject.completion}%"
            ></div>
          </div>

          <small>
            ${subject.completedTopics}/${subject.totalTopics} topics completed
          </small>
        </article>
      `).join("");
    });

    document.querySelectorAll(
      "[data-analytics-weak-topics]"
    ).forEach((container) => {
      if (!topics.weakTopics.length) {
        container.innerHTML =
          "<p>No weak topics identified yet.</p>";

        return;
      }

      container.innerHTML = topics.weakTopics.map((topic) => `
        <article class="analytics-weak-topic">
          <div>
            <strong>${escapeHTML(topic.topic)}</strong>
            <span>${escapeHTML(topic.subject)}</span>
          </div>

          <div>
            <strong>${topic.accuracy}%</strong>
            <small>${topic.attempted} attempts</small>
          </div>
        </article>
      `).join("");
    });
  }

  function renderQuestionTypeAnalytics() {
    if (!state.data) return;
    const format = value => value.attempts + ' attempts · ' + value.correct + ' correct · ' + value.incorrect + ' incorrect · ' + value.accuracy + '% accuracy';
    document.querySelectorAll('[data-progress-practice]').forEach(el => { el.textContent = format(state.data.practice); });
    document.querySelectorAll('[data-progress-pyq]').forEach(el => { el.textContent = format(state.data.pyq); });
  }
  /* =======================================================
     RENDER MOCK TESTS
  ======================================================= */

  function renderTestAnalytics() {
    if (!state.data) return;

    const tests = state.data.tests;

    const values = {
      attempts: tests.totalAttempts,
      average: tests.averageScore,
      percentage: `${tests.averagePercentage}%`,
      best: tests.bestScore,
      lowest: tests.lowestScore
    };

    document.querySelectorAll(
      "[data-analytics-test]"
    ).forEach((element) => {
      const key = element.dataset.analyticsTest;

      if (values[key] !== undefined) {
        element.textContent = values[key];
      }
    });

    document.querySelectorAll(
      "[data-analytics-test-history]"
    ).forEach((container) => {
      if (!tests.history.length) {
        container.innerHTML =
          "<p>No completed mock tests available yet.</p>";

        return;
      }

      container.innerHTML = tests.history.map((attempt) => `
        <article class="analytics-test-row">
          <span>${escapeHTML(
            attempt.date ? formatDate(attempt.date) : "—"
          )}</span>

          <strong>${attempt.score}/${attempt.maxScore}</strong>

          <span>${attempt.percentage}%</span>
        </article>
      `).join("");
    });
  }

  /* =======================================================
     RENDER STREAK
  ======================================================= */

  function renderStreak() {
    if (!state.data) return;

    document.querySelectorAll(
      "[data-analytics-streak]"
    ).forEach((element) => {
      element.textContent = String(state.data.streak);
    });
  }

  /* =======================================================
     RENDER ALL
  ======================================================= */

  function renderAll() {
    if (!state.data) return;

    renderStudyTime();
    renderTopicAnalytics();
    renderQuestionTypeAnalytics();
    renderTestAnalytics();
    renderStreak();

    document.querySelectorAll(
      "[data-analytics-updated]"
    ).forEach((element) => {
      element.textContent = new Date(
        state.lastUpdated
      ).toLocaleTimeString("en-IN");
    });

    dispatch(EVENTS.updated, {
      analytics: state.data
    });
  }

  /* =======================================================
     CSV EXPORT
  ======================================================= */

  function exportCSV() {
    if (!state.data) {
      throw new Error("Load analytics before exporting.");
    }

    const rows = [
      ["EDUVORA Student Analytics"],
      ["Generated", state.data.generatedAt],
      [],
      ["Study Time"],
      ["Today (minutes)", state.data.studyTime.todayMinutes],
      ["Weekly (minutes)", state.data.studyTime.weeklyMinutes],
      ["Monthly (minutes)", state.data.studyTime.monthlyMinutes],
      ["Total (minutes)", state.data.studyTime.totalMinutes],
      [],
      ["Topic Performance"],
      ["Completed Topics", state.data.topics.completedTopics],
      ["Total Topics", state.data.topics.totalTopics],
      ["Accuracy", state.data.topics.accuracy],
      ["Questions Attempted", state.data.topics.attempted],
      [],
      ["Mock Tests"],
      ["Total Attempts", state.data.tests.totalAttempts],
      ["Average Score", state.data.tests.averageScore],
      ["Best Score", state.data.tests.bestScore],
      [],
      ["Subject", "Completed", "Total", "Accuracy"]
    ];

    state.data.topics.subjects.forEach((subject) => {
      rows.push([
        subject.subject,
        subject.completedTopics,
        subject.totalTopics,
        subject.accuracy
      ]);
    });

    const csv = rows.map((row) =>
      row.map(safeCSV).join(",")
    ).join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "eduvora-student-analytics.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  /* =======================================================
     REFRESH CONTROLS
  ======================================================= */

  function startAutoRefresh() {
    if (state.refreshTimer) return;

    state.refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAnalytics();
      }
    }, CONFIG.refreshInterval);
  }

  function stopAutoRefresh() {
    if (state.refreshTimer) {
      clearInterval(state.refreshTimer);
      state.refreshTimer = null;
    }
  }

  function bindControls() {
    document.querySelectorAll(
      "[data-analytics-refresh]"
    ).forEach((button) => {
      if (button.dataset.analyticsBound === "true") return;

      button.dataset.analyticsBound = "true";

      button.addEventListener("click", () => {
        loadAnalytics();
      });
    });

    document.querySelectorAll(
      "[data-analytics-export]"
    ).forEach((button) => {
      if (button.dataset.analyticsBound === "true") return;

      button.dataset.analyticsBound = "true";

      button.addEventListener("click", () => {
        try {
          exportCSV();
        } catch (error) {
          console.error(error);
        }
      });
    });
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      loading: state.loading,
      studentId: state.studentId,
      data: state.data,
      lastUpdated: state.lastUpdated,
      lastError: state.lastError
    };
  }

  async function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.initialized = true;

    bindControls();

    const hasAnalyticsElements = document.querySelector(
      "[data-analytics-time], [data-analytics-topic], [data-analytics-test], [data-analytics-weak-topics]"
    );

    if (hasAnalyticsElements) {
      await loadAnalytics();
      startAutoRefresh();
    }

    dispatch(EVENTS.initialized);

    console.info("[EDUVORA Analytics] Initialized.");

    return getState();
  }

  function destroy() {
    stopAutoRefresh();
    state.initialized = false;
  }

  const Analytics = {
    initialize,
    destroy,

    loadAnalytics,
    buildAnalytics,

    calculateStudyTime,
    calculateTopicAnalytics,
    calculateTestAnalytics,
    calculateStudyStreak,

    renderAll,
    renderStudyTime,
    renderTopicAnalytics,
    renderTestAnalytics,
    renderStreak,

    exportCSV,

    getState,

    config: CONFIG,
    events: EVENTS
  };

  window.EDUVORA_ANALYTICS = Analytics;
  EDUVORA.analytics = Analytics;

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
