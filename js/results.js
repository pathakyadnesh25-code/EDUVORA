
"use strict";

/* =========================================================
   EDUVORA — RESULTS & PERFORMANCE ENGINE
   File: js/results.js

   Features:
   - Individual mock-test results
   - Score and percentage display
   - Correct / incorrect / unanswered summary
   - Accuracy and time analysis
   - Subject-wise performance
   - Question-wise answer review
   - Historical test attempts
   - Performance comparison
   - Secure result retrieval from Supabase

   Expected Supabase tables:
   - test_attempts
   - test_attempt_answers
   - mock_tests
   - mock_test_questions

   Official scores must be calculated and verified
   by a trusted server-side grading process.
========================================================= */

(function () {
  const EDUVORA = window.EDUVORA = window.EDUVORA || {};
  const CONFIG = window.EDUVORA_CONFIG || {};

  const Results = {
    version: "1.0.0",

    tables: {
      attempts: "test_attempts",
      answers: "test_attempt_answers",
      tests: "mock_tests",
      questions: "mock_test_questions_public"
    },

    state: {
      currentAttempt: null,
      currentTest: null,
      answers: [],
      questions: [],
      history: [],
      subjectPerformance: [],
      loading: false,
      error: null,
      initialized: false
    },

    selectors: {
      score: "[data-result-score], #resultScore",
      percentage: "[data-result-percentage]",
      correct: "[data-result-correct]",
      incorrect: "[data-result-incorrect]",
      unanswered: "[data-result-unanswered]",
      accuracy: "[data-result-accuracy]",
      totalQuestions: "[data-result-total-questions]",
      timeTaken: "[data-result-time-taken]",
      testTitle: "[data-result-test-title]",
      testDate: "[data-result-date]",
      history: "[data-result-history], #resultHistory",
      subjectPerformance: "[data-subject-performance]",
      answerReview: "[data-answer-review], #answerReview",
      loading: "[data-results-loading]",
      error: "[data-results-error]",
      resultStatus: "[data-result-status]"
    },

    /* -----------------------------------------------------
       INITIALIZATION
    ----------------------------------------------------- */

    bindEvents() {
      if (this._eventsBound) return;
      this._eventsBound = true;

      // Allow the results page and other modules to request a safe refresh.
      document.addEventListener("click", (event) => {
        const refreshButton = event.target.closest("[data-results-refresh]");
        if (!refreshButton) return;

        event.preventDefault();
        this.refresh();
      });

      document.addEventListener("eduvora:results:refresh", () => {
        this.refresh();
      });
    },

    init() {
      if (this.state.initialized) return this;

      this.bindEvents();
      this.state.initialized = true;

      const params = new URLSearchParams(location.search);

      const attemptId = params.get("attempt");
      const userId = params.get("user");

      if (attemptId) {
        this.loadResult(attemptId);
      } else {
        this.loadHistory(userId);
      }

      return this;
    },

    /* -----------------------------------------------------
       DATABASE
    ----------------------------------------------------- */

    getClient() {
      return (
        window.EDUVORA_SUPABASE ||
        EDUVORA.supabase ||
        null
      );
    },

    getTable(name) {
      const configured =
        CONFIG.database &&
        CONFIG.database.resultTables &&
        CONFIG.database.resultTables[name];

      return configured || this.tables[name];
    },

    async getCurrentUser() {
      const auth = window.EDUVORA_AUTH;

      if (auth && typeof auth.getUser === "function") {
        const result = await auth.getUser();

        if (result && result.id) return result;
        if (result && result.user && result.user.id) {
          return result.user;
        }
      }

      const client = this.getClient();

      if (!client) return null;

      const { data, error } = await client.auth.getUser();

      if (error || !data || !data.user) return null;

      return data.user;
    },

    async requireAuthenticatedUser() {
      const user = await this.getCurrentUser();

      if (!user) {
        this.showError("Please log in to view your test results.");

        if (
          window.EDUVORA_AUTH &&
          typeof window.EDUVORA_AUTH.requireLogin === "function"
        ) {
          window.EDUVORA_AUTH.requireLogin();
        }

        return null;
      }

      return user;
    },

    /* -----------------------------------------------------
       LOAD SINGLE RESULT
    ----------------------------------------------------- */

    async loadResult(attemptId) {
      if (!attemptId) {
        this.showError("No test attempt was selected.");
        return null;
      }

      this.showLoading(true);
      this.clearError();

      try {
        const client = this.getClient();

        if (!client) {
          throw new Error("Supabase is not configured.");
        }

        const user = await this.requireAuthenticatedUser();

        if (!user) return null;

        const { data: attempt, error: attemptError } =
          await client
            .from(this.getTable("attempts"))
            .select("*")
            .eq("id", attemptId)
            .eq("student_id", user.id)
            .maybeSingle();

        if (attemptError) throw attemptError;

        if (!attempt) {
          throw new Error("This result was not found.");
        }

        if (attempt.status !== "graded" && attempt.status !== "completed") {
          this.state.currentAttempt = attempt;
          this.renderPendingResult();

          return attempt;
        }

        this.state.currentAttempt = attempt;

        const [testResult, answerResult] = await Promise.all([
          client
            .from(this.getTable("tests"))
            .select("*")
            .eq("id", attempt.test_id)
            .maybeSingle(),

          client
            .from(this.getTable("answers"))
            .select("*")
            .eq("attempt_id", attempt.id)
        ]);

        if (testResult.error) throw testResult.error;
        if (answerResult.error) throw answerResult.error;

        this.state.currentTest = testResult.data;
        this.state.answers = answerResult.data || [];

        await this.loadQuestionDetails();

        this.renderResult();
        this.renderAnswerReview();
        this.renderSubjectPerformance();

        this.emit("results:loaded", {
          attemptId: attempt.id,
          testId: attempt.test_id
        });

        return attempt;

      } catch (error) {
        this.state.error = error.message;
        this.showError(error.message || "Unable to load result.");

        return null;

      } finally {
        this.showLoading(false);
      }
    },

    async loadQuestionDetails() {
      const client = this.getClient();

      const ids = this.state.answers
        .map(answer => answer.question_id)
        .filter(Boolean);

      if (!ids.length) {
        this.state.questions = [];
        return [];
      }

      const { data, error } = await client
        .from(this.getTable("questions"))
        .select("*")
        .in("id", ids);

      if (error) throw error;

      this.state.questions = data || [];

      return this.state.questions;
    },

    /* -----------------------------------------------------
       SCORE SUMMARY
    ----------------------------------------------------- */

    getSummary() {
      const attempt = this.state.currentAttempt;

      if (!attempt) return null;

      const totalQuestions = Number(
        attempt.total_questions ||
        this.state.questions.length ||
        this.state.answers.length ||
        0
      );

      const correct = Number(attempt.correct_answers || 0);
      const incorrect = Number(attempt.incorrect_answers || 0);
      const unanswered = Number(attempt.unanswered || 0);

      const score = Number(
        attempt.score ??
        attempt.total_score ??
        0
      );

      const maximumMarks = Number(
        attempt.maximum_marks ||
        attempt.total_marks ||
        (this.state.currentTest &&
          this.state.currentTest.total_marks) ||
        0
      );

      const percentage = maximumMarks > 0
        ? Math.round((score / maximumMarks) * 10000) / 100
        : 0;

      const accuracyDenominator = correct + incorrect;

      const accuracy = accuracyDenominator > 0
        ? Math.round((correct / accuracyDenominator) * 10000) / 100
        : 0;

      return {
        totalQuestions,
        correct,
        incorrect,
        unanswered,
        score,
        maximumMarks,
        percentage,
        accuracy,
        timeTakenSeconds: Number(
          attempt.time_taken_seconds || 0
        )
      };
    },

    /* -----------------------------------------------------
       RESULT DISPLAY
    ----------------------------------------------------- */

    renderResult() {
      const attempt = this.state.currentAttempt;
      const test = this.state.currentTest;
      const summary = this.getSummary();

      if (!attempt || !summary) return;

      this.setText(
        this.selectors.score,
        `${summary.score}`
      );

      this.setText(
        this.selectors.percentage,
        `${summary.percentage}%`
      );

      this.setText(this.selectors.correct, summary.correct);
      this.setText(this.selectors.incorrect, summary.incorrect);
      this.setText(this.selectors.unanswered, summary.unanswered);

      this.setText(
        this.selectors.accuracy,
        `${summary.accuracy}%`
      );

      this.setText(
        this.selectors.totalQuestions,
        summary.totalQuestions
      );

      this.setText(
        this.selectors.timeTaken,
        this.formatDuration(summary.timeTakenSeconds)
      );

      this.setText(
        this.selectors.testTitle,
        test && (test.title || test.test_name)
          ? test.title || test.test_name
          : "Mock Test"
      );

      this.setText(
        this.selectors.testDate,
        this.formatDate(attempt.submitted_at)
      );

      this.setText(
        this.selectors.resultStatus,
        "Completed"
      );

      this.renderScoreProgress(summary);

      this.emit("results:rendered", summary);
    },

    renderScoreProgress(summary) {
      document.querySelectorAll("[data-result-score-bar]")
        .forEach(element => {
          element.style.width =
            `${Math.min(100, Math.max(0, summary.percentage))}%`;
        });

      document.querySelectorAll("[data-result-accuracy-bar]")
        .forEach(element => {
          element.style.width =
            `${Math.min(100, Math.max(0, summary.accuracy))}%`;
        });
    },

    renderPendingResult() {
      const container = document.querySelector(
        this.selectors.resultStatus
      );

      if (container) {
        container.textContent =
          "Your test has been submitted. Results are awaiting verification.";
      }

      this.notify(
        "Your result is not ready yet.",
        "info"
      );
    },

    /* -----------------------------------------------------
       ANSWER REVIEW
    ----------------------------------------------------- */

    renderAnswerReview() {
      const container = document.querySelector(
        this.selectors.answerReview
      );

      if (!container) return;

      if (!this.state.answers.length) {
        this.renderEmpty(
          container,
          "Answer review is not available for this attempt."
        );
        return;
      }

      const questionMap = new Map(
        this.state.questions.map(question => [
          String(question.id),
          question
        ])
      );

      container.innerHTML = this.state.answers
        .map((answer, index) => {
          const question = questionMap.get(
            String(answer.question_id)
          );

          if (!question) return "";

          const correct = answer.is_correct === true;

          const status = answer.is_correct === true
            ? "Correct"
            : answer.is_correct === false
              ? "Incorrect"
              : "Unanswered";

          const options = this.getOptions(question);

          const questionText = this.renderSafeContent(
            question.question_text ||
            question.question ||
            ""
          );

          const correctAnswer =
            answer.correct_answer ??
            question.correct_answer ??
            "Not available";

          const explanation =
            answer.explanation ||
            question.explanation ||
            question.solution ||
            "";

          return `
            <article class="answer-review-card">
              <div class="answer-review-card__header">
                <strong>Question ${index + 1}</strong>

                <span class="answer-review-status ${
                  correct ? "is-correct" :
                  answer.is_correct === false ? "is-incorrect" :
                  "is-unanswered"
                }">
                  ${status}
                </span>
              </div>

              <div class="answer-review-card__question">
                ${questionText}
              </div>

              <div class="answer-review-card__options">
                ${options.map((option, optionIndex) => {
                  const text = typeof option === "string"
                    ? option
                    : option && (option.text || option.label || "");

                  const isSelected =
                    answer.selected_option_index === optionIndex;

                  const isCorrectOption =
                    answer.correct_option_index === optionIndex;

                  const classes = [
                    "answer-review-option",
                    isSelected ? "is-selected" : "",
                    isCorrectOption ? "is-correct" : ""
                  ].filter(Boolean).join(" ");

                  return `
                    <div class="${classes}">
                      <span>${String.fromCharCode(65 + optionIndex)}.</span>
                      <span>${this.escapeHTML(text)}</span>
                      ${
                        isSelected
                          ? "<small>Your answer</small>"
                          : ""
                      }
                      ${
                        isCorrectOption
                          ? "<small>Correct answer</small>"
                          : ""
                      }
                    </div>
                  `;
                }).join("")}
              </div>

              <div class="answer-review-card__solution">
                <p>
                  <strong>Correct answer:</strong>
                  ${this.escapeHTML(String(correctAnswer))}
                </p>

                ${
                  explanation
                    ? `<div>${this.renderSafeContent(explanation)}</div>`
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("");
    },

    getOptions(question) {
      if (Array.isArray(question.options)) {
        return question.options;
      }

      if (typeof question.options === "string") {
        try {
          const parsed = JSON.parse(question.options);
          return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
          return [];
        }
      }

      return [
        question.option_a,
        question.option_b,
        question.option_c,
        question.option_d
      ].filter(value => value !== undefined && value !== null);
    },

    /* -----------------------------------------------------
       SUBJECT PERFORMANCE
    ----------------------------------------------------- */

    renderSubjectPerformance() {
      const container = document.querySelector(
        this.selectors.subjectPerformance
      );

      if (!container) return;

      const groups = new Map();

      this.state.answers.forEach(answer => {
        const question = this.state.questions.find(
          item => String(item.id) === String(answer.question_id)
        );

        const subject =
          question && (
            question.subject_name ||
            question.subject ||
            "Other"
          );

        if (!groups.has(subject)) {
          groups.set(subject, {
            subject,
            total: 0,
            correct: 0,
            incorrect: 0,
            unanswered: 0
          });
        }

        const group = groups.get(subject);

        group.total++;

        if (answer.is_correct === true) {
          group.correct++;
        } else if (answer.is_correct === false) {
          group.incorrect++;
        } else {
          group.unanswered++;
        }
      });

      this.state.subjectPerformance = Array.from(groups.values())
        .map(group => ({
          ...group,
          accuracy: group.correct + group.incorrect
            ? Math.round(
                group.correct /
                (group.correct + group.incorrect) *
                100
              )
            : 0
        }));

      if (!this.state.subjectPerformance.length) {
        this.renderEmpty(
          container,
          "Subject-wise analysis is not available."
        );
        return;
      }

      container.innerHTML = this.state.subjectPerformance
        .map(group => `
          <article class="subject-performance-card">
            <div class="subject-performance-card__header">
              <h3>${this.escapeHTML(group.subject)}</h3>
              <strong>${group.accuracy}% accuracy</strong>
            </div>

            <div class="subject-performance-bar">
              <div
                class="subject-performance-bar__fill"
                style="width:${group.accuracy}%">
              </div>
            </div>

            <div class="subject-performance-card__stats">
              <span>Correct: ${group.correct}</span>
              <span>Incorrect: ${group.incorrect}</span>
              <span>Unanswered: ${group.unanswered}</span>
            </div>
          </article>
        `)
        .join("");
    },

    /* -----------------------------------------------------
       TEST HISTORY
    ----------------------------------------------------- */

    async loadHistory() {
      this.showLoading(true);
      this.clearError();

      try {
        const client = this.getClient();

        if (!client) {
          throw new Error("Supabase is not configured.");
        }

        const user = await this.requireAuthenticatedUser();

        if (!user) return [];

        const { data, error } = await client
          .from(this.getTable("attempts"))
          .select("*")
          .eq("student_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50);

        if (error) throw error;

        this.state.history = data || [];

        await this.renderHistory();

        return this.state.history;

      } catch (error) {
        this.showError(error.message || "Unable to load test history.");
        return [];

      } finally {
        this.showLoading(false);
      }
    },

    async renderHistory() {
      const container = document.querySelector(
        this.selectors.history
      );

      if (!container) return;

      if (!this.state.history.length) {
        this.renderEmpty(
          container,
          "You have not completed any mock tests yet."
        );
        return;
      }

      const testIds = [
        ...new Set(
          this.state.history
            .map(attempt => attempt.test_id)
            .filter(Boolean)
        )
      ];

      let tests = [];

      if (testIds.length) {
        const client = this.getClient();

        const { data, error } = await client
          .from(this.getTable("tests"))
          .select("id,title,test_name")
          .in("id", testIds);

        if (error) throw error;

        tests = data || [];
      }

      const testMap = new Map(
        tests.map(test => [
          String(test.id),
          test.title || test.test_name || "Mock Test"
        ])
      );

      container.innerHTML = this.state.history
        .map(attempt => {
          const title = testMap.get(String(attempt.test_id)) ||
            "Mock Test";

          const score = Number(
            attempt.score ??
            attempt.total_score ??
            0
          );

          const status = attempt.status || "in_progress";

          return `
            <article class="result-history-card">
              <div class="result-history-card__info">
                <h3>${this.escapeHTML(title)}</h3>
                <p>${this.formatDate(attempt.submitted_at || attempt.created_at)}</p>
                <span class="result-status">${this.escapeHTML(status)}</span>
              </div>

              <div class="result-history-card__score">
                <strong>${score}</strong>
                <span>Score</span>
              </div>

              <a
                class="btn btn-secondary btn-small"
                href="results.html?attempt=${encodeURIComponent(attempt.id)}">
                View result
              </a>
            </article>
          `;
        })
        .join("");
    },

    /* -----------------------------------------------------
       RESULT COMPARISON
    ----------------------------------------------------- */

    getHistorySummary() {
      const completed = this.state.history.filter(attempt =>
        attempt.status === "graded" ||
        attempt.status === "completed"
      );

      if (!completed.length) {
        return {
          totalTests: 0,
          averageScore: 0,
          bestScore: 0,
          latestScore: 0
        };
      }

      const scores = completed.map(attempt =>
        Number(attempt.score ?? attempt.total_score ?? 0)
      );

      const averageScore = scores.reduce(
        (sum, score) => sum + score,
        0
      ) / scores.length;

      return {
        totalTests: completed.length,
        averageScore: Math.round(averageScore * 100) / 100,
        bestScore: Math.max(...scores),
        latestScore: scores[0]
      };
    },

    /* -----------------------------------------------------
       FORMATTING
    ----------------------------------------------------- */

    formatDuration(seconds) {
      const total = Math.max(0, Number(seconds) || 0);

      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const remaining = total % 60;

      if (hours > 0) {
        return `${hours}h ${minutes}m ${remaining}s`;
      }

      if (minutes > 0) {
        return `${minutes}m ${remaining}s`;
      }

      return `${remaining}s`;
    },

    formatDate(value) {
      if (!value) return "Date unavailable";

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
      }

      return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(date);
    },

    /* -----------------------------------------------------
       UI HELPERS
    ----------------------------------------------------- */

    showLoading(show) {
      this.state.loading = show;

      document.querySelectorAll(this.selectors.loading)
        .forEach(element => {
          element.hidden = !show;
        });
    },

    showError(message) {
      this.state.error = message;

      document.querySelectorAll(this.selectors.error)
        .forEach(element => {
          element.hidden = false;
          element.textContent = message;
        });
    },

    clearError() {
      this.state.error = null;

      document.querySelectorAll(this.selectors.error)
        .forEach(element => {
          element.hidden = true;
          element.textContent = "";
        });
    },

    renderEmpty(container, message) {
      container.innerHTML = `
        <div class="learning-empty-state">
          <h3>No results available</h3>
          <p>${this.escapeHTML(message)}</p>
        </div>
      `;
    },

    setText(selector, value) {
      document.querySelectorAll(selector).forEach(element => {
        element.textContent = value ?? "";
      });
    },

    notify(message, type = "info") {
      if (
        window.EDUVORA_APP &&
        typeof window.EDUVORA_APP.notify === "function"
      ) {
        window.EDUVORA_APP.notify(message, type);
        return;
      }

      document.dispatchEvent(
        new CustomEvent("eduvora:notification", {
          detail: { message, type }
        })
      );
    },

    escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, character => {
        const map = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;"
        };

        return map[character];
      });
    },

    renderSafeContent(content) {
      const template = document.createElement("template");
      template.innerHTML = String(content || "");

      const allowed = new Set([
        "P", "BR", "STRONG", "B", "EM", "I",
        "U", "UL", "OL", "LI", "H2", "H3",
        "H4", "BLOCKQUOTE", "CODE", "PRE",
        "SUB", "SUP", "SPAN", "DIV", "TABLE",
        "THEAD", "TBODY", "TR", "TH", "TD"
      ]);

      const clean = node => {
        Array.from(node.childNodes).forEach(child => {
          if (child.nodeType === Node.COMMENT_NODE) {
            child.remove();
            return;
          }

          if (child.nodeType !== Node.ELEMENT_NODE) return;

          if (!allowed.has(child.tagName)) {
            child.replaceWith(
              document.createTextNode(child.textContent || "")
            );
            return;
          }

          Array.from(child.attributes).forEach(attribute => {
            child.removeAttribute(attribute.name);
          });

          clean(child);
        });
      };

      clean(template.content);

      return template.innerHTML;
    },

    emit(name, detail = {}) {
      document.dispatchEvent(
        new CustomEvent(`eduvora:${name}`, { detail })
      );
    },

    /* -----------------------------------------------------
       PUBLIC API
    ----------------------------------------------------- */

    getState() {
      return {
        currentAttempt: this.state.currentAttempt,
        currentTest: this.state.currentTest,
        answerCount: this.state.answers.length,
        questionCount: this.state.questions.length,
        historyCount: this.state.history.length,
        loading: this.state.loading,
        error: this.state.error,
        subjectPerformance: this.state.subjectPerformance
      };
    },

    getCurrentSummary() {
      return this.getSummary();
    },

    async refresh() {
      const params = new URLSearchParams(location.search);
      const attemptId = params.get("attempt");

      if (attemptId) {
        return this.loadResult(attemptId);
      }

      return this.loadHistory();
    },

    destroy() {
      this.state.initialized = false;
    }
  };

  /* -------------------------------------------------------
     GLOBAL EXPORTS
  ------------------------------------------------------- */

  window.EDUVORA_RESULTS = Results;
  EDUVORA.results = Results;

  /* -------------------------------------------------------
     AUTO INITIALIZATION
  ------------------------------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => Results.init(),
      { once: true }
    );
  } else {
    Results.init();
  }

})();
