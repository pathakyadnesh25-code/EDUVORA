
"use strict";

/* =========================================================
   EDUVORA — MOCK TEST ENGINE
   File: js/mock-test.js

   Features:
   - Published mock-test catalogue
   - Test instructions and duration
   - Securely authenticated test attempts
   - Question navigation
   - Answer selection
   - Mark for review
   - Question palette and status
   - Countdown timer
   - Automatic submission when time expires
   - Result calculation
   - Attempt and answer persistence

   Expected Supabase tables:
   - mock_tests
   - mock_test_questions
   - test_attempts
   - test_attempt_answers

   Important:
   - No sample questions are generated.
   - Correct answers are not rendered before submission.
   - Database RLS and server-side validation are
     required before production deployment.
========================================================= */

(function () {
  const EDUVORA = window.EDUVORA = window.EDUVORA || {};
  const CONFIG = window.EDUVORA_CONFIG || {};

  const MockTest = {
    version: "1.0.0",

    tables: {
      tests: "mock_tests",
      questions: "mock_test_questions_public",
      attempts: "test_attempts",
      answers: "test_attempt_answers"
    },

    state: {
      tests: [],
      test: null,
      questions: [],
      attempt: null,
      answers: {},
      markedForReview: new Set(),
      visited: new Set(),
      currentIndex: 0,
      remainingSeconds: 0,
      startedAt: null,
      timer: null,
      submitting: false,
      submitted: false,
      loading: false,
      initialized: false
    },

    selectors: {
      testList: "[data-mock-test-list], #mockTestList",
      testTitle: "[data-test-title], #testTitle, [data-mock-exam-title]",
      testDescription: "[data-test-description]",
      testDuration: "[data-test-duration]",
      testInstructions: "[data-test-instructions]",
      question: "[data-test-question], #testQuestion, [data-mock-question]",
      questionNumber: "[data-question-number], [data-mock-question-number]",
      questionTotal: "[data-question-total]",
      questionPalette: "[data-question-palette], [data-mock-question-navigation]",
      options: "[data-question-options], #questionOptions, [data-mock-options]",
      timer: "[data-test-timer], #testTimer, [data-mock-timer]",
      progress: "[data-test-progress], [data-mock-exam-progress]",
      answeredCount: "[data-answered-count], [data-mock-answered-count]",
      unansweredCount: "[data-unanswered-count], [data-mock-unanswered-count]",
      reviewCount: "[data-review-count], [data-mock-review-count]",
      result: "[data-test-result], #testResult, [data-mock-submission]",
      loading: "[data-test-loading]",
      error: "[data-test-error]",
      startButton: "[data-start-mock-test]",
      submitButton: "[data-submit-mock-test], [data-mock-submit]",
      previousButton: "[data-question-previous], [data-mock-previous]",
      nextButton: "[data-question-next], [data-mock-next]"
    },

    /* -----------------------------------------------------
       INITIALIZATION
    ----------------------------------------------------- */

    init() {
      if (this.state.initialized) return this;

      this.bindEvents();
      this.state.initialized = true;

      const params = new URLSearchParams(location.search);
      const testId = params.get("test");

      if (testId) {
        this.loadTest(testId);
      } else {
        this.loadTests();
      }

      return this;
    },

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
        CONFIG.database.mockTestTables &&
        CONFIG.database.mockTestTables[name];

      return configured || this.tables[name];
    },

    async isAuthenticated() {
      const auth = window.EDUVORA_AUTH;
      if (auth && typeof auth.isLoggedIn === "function") {
        return Boolean(await auth.isLoggedIn());
      }
      const client = this.getClient();
      if (!client?.auth?.getUser) return false;
      const { data, error } = await client.auth.getUser();
      return !error && Boolean(data?.user);
    },

    /* -----------------------------------------------------
       DATABASE HELPERS
    ----------------------------------------------------- */

    async getPublishedTests() {
      const client = this.getClient();

      if (!client) {
        throw new Error("Supabase is not configured.");
      }

      const { data, error } = await client
        .from(this.getTable("tests"))
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return Array.isArray(data) ? data : [];
    },

    async getTestQuestions(testId) {
      const client = this.getClient();

      if (!client) {
        throw new Error("Supabase is not configured.");
      }

      const { data, error } = await client
        .from(this.getTable("questions"))
        .select("test_id,question_id,question_order,id,question_text,question_format,options,difficulty,marks,negative_marks,language,question_type")
        .eq("test_id", testId)
        .order("question_order", { ascending: true });

      if (error) throw error;

      return Array.isArray(data) ? data : [];
    },

    /* -----------------------------------------------------
       MOCK TEST CATALOGUE
    ----------------------------------------------------- */

    async loadTests() {
      this.showLoading(true);
      this.clearError();

      try {
        this.state.tests = await this.getPublishedTests();
        this.renderTestList();

        return this.state.tests;

      } catch (error) {
        this.showError(error.message || "Unable to load mock tests.");
        return [];

      } finally {
        this.showLoading(false);
      }
    },

    renderTestList() {
      const container = document.querySelector(
        this.selectors.testList
      );

      if (!container) return;

      if (!this.state.tests.length) {
        this.renderEmpty(
          container,
          "No published mock tests are available yet."
        );
        return;
      }

      container.innerHTML = this.state.tests.map(test => {
        const id = this.escapeHTML(String(test.id));

        const title = this.escapeHTML(
          test.title || test.test_name || "Mock Test"
        );

        const description = this.escapeHTML(
          test.description || ""
        );

        const duration = Number(test.duration_minutes || 0);

        const marks = Number(
          test.total_marks || test.maximum_marks || 0
        );

        const questionCount = Number(
          test.total_questions || 0
        );

        return `
          <article class="mock-test-card" data-test-card="${id}">
            <div class="mock-test-card__content">
              <h3>${title}</h3>
              <p>${description}</p>

              <div class="mock-test-card__meta">
                <span>${duration} minutes</span>
                <span>${questionCount} questions</span>
                <span>${marks} marks</span>
              </div>

              <button
                type="button"
                class="btn btn-primary"
                data-open-mock-test="${id}">
                View test
              </button>
            </div>
          </article>
        `;
      }).join("");
    },

    /* -----------------------------------------------------
       LOAD INDIVIDUAL TEST
    ----------------------------------------------------- */

    async loadTest(testId) {
      const client = this.getClient();

      if (!client) {
        this.showError("Supabase is not configured.");
        return null;
      }

      this.showLoading(true);
      this.clearError();

      try {
        const { data: test, error } = await client
          .from(this.getTable("tests"))
          .select("*")
          .eq("id", testId)
          .eq("is_published", true)
          .maybeSingle();

        if (error) throw error;

        if (!test) {
          throw new Error("This mock test is unavailable.");
        }

        const questions = await this.getTestQuestions(testId);

        if (!questions.length) {
          throw new Error("This mock test has no published questions.");
        }

        this.state.test = test;
        this.state.questions = questions;
        this.state.answers = {};
        this.state.markedForReview = new Set();
        this.state.visited = new Set();
        this.state.currentIndex = 0;
        this.state.submitted = false;

        this.state.remainingSeconds =
          Number(test.duration_minutes || 0) * 60;

        this.renderInstructions();

        this.emit("mocktest:loaded", {
          testId,
          questionCount: questions.length
        });

        return test;

      } catch (error) {
        this.showError(error.message || "Unable to load test.");
        return null;

      } finally {
        this.showLoading(false);
      }
    },

    renderInstructions() {
      const test = this.state.test;

      if (!test) return;

      this.setText(
        this.selectors.testTitle,
        test.title || test.test_name || "Mock Test"
      );

      this.setText(
        this.selectors.testDescription,
        test.description || ""
      );

      this.setText(
        this.selectors.testDuration,
        `${test.duration_minutes || 0} minutes`
      );

      const instructions = document.querySelector(
        this.selectors.testInstructions
      );

      if (instructions) {
        const items = Array.isArray(test.instructions)
          ? test.instructions
          : typeof test.instructions === "string"
            ? test.instructions.split("\n").filter(Boolean)
            : [];

        instructions.innerHTML = items.length
          ? `<ul>${items.map(item =>
              `<li>${this.escapeHTML(item)}</li>`
            ).join("")}</ul>`
          : "<p>Read every question carefully before answering.</p>";
      }

      document.querySelectorAll(this.selectors.testList)
        .forEach(element => { element.hidden = true; });

      document.querySelectorAll(this.selectors.startButton)
        .forEach(button => {
          button.disabled = false;
          button.hidden = false;
        });
    },

    /* -----------------------------------------------------
       START TEST
    ----------------------------------------------------- */

    async startTest() {
      if (!this.state.test || !this.state.questions.length) {
        this.notify("Please load a mock test first.", "warning");
        return false;
      }

      if (!(await this.isAuthenticated())) {
        this.notify(
          "Please log in to start and save your mock test.",
          "warning"
        );

        if (
          window.EDUVORA_AUTH &&
          typeof window.EDUVORA_AUTH.requireLogin === "function"
        ) {
          window.EDUVORA_AUTH.requireLogin();
        }

        return false;
      }

      if (this.state.attempt && !this.state.submitted) {
        this.notify("A test attempt is already active.", "warning");
        return false;
      }

      const user = await this.getCurrentUser();

      if (!user) {
        this.notify("Unable to verify your account.", "error");
        return false;
      }

      this.showLoading(true);

      try {
        const client = this.getClient();

        const { data: attemptId, error } = await client.rpc(
          "eduvora_start_mock_test",
          { p_mock_test_id: this.state.test.id }
        );

        if (error) throw error;
        if (!attemptId) throw new Error("The database did not return a test attempt ID.");
        const attempt = {
          id: attemptId,
          student_id: user.id,
          mock_test_id: this.state.test.id,
          status: "in_progress"
        };

        this.state.attempt = attempt;
        this.state.startedAt = Date.now();
        this.state.submitted = false;
        this.state.submitting = false;

        this.state.currentIndex = 0;
        this.state.answers = {};
        this.state.markedForReview = new Set();
        this.state.visited = new Set();

        this.state.remainingSeconds =
          Number(this.state.test.duration_minutes || 0) * 60;

        this.showTestInterface();
        this.renderQuestion();
        this.renderPalette();
        this.startTimer();

        this.emit("mocktest:started", {
          testId: this.state.test.id,
          attemptId: attempt.id
        });

        return true;

      } catch (error) {
        this.showError(
          error.message || "Unable to start your test."
        );
        return false;

      } finally {
        this.showLoading(false);
      }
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

    showTestInterface() {
      document.querySelectorAll("[data-test-instructions-panel], #test-instructions")
        .forEach(element => {
          element.hidden = true;
          element.classList.add("mock-hidden");
        });

      document.querySelectorAll("[data-test-interface], [data-mock-exam]")
        .forEach(element => {
          element.hidden = false;
          element.classList.remove("mock-hidden");
        });
    },

    /* -----------------------------------------------------
       QUESTION RENDERING
    ----------------------------------------------------- */

    getCurrentQuestion() {
      return this.state.questions[this.state.currentIndex] || null;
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

    renderQuestion() {
      const question = this.getCurrentQuestion();

      if (!question) return;

      const questionNumber = this.state.currentIndex + 1;
      const questionId = String(question.id);

      this.state.visited.add(questionId);

      this.setText(
        this.selectors.questionNumber,
        questionNumber
      );

      this.setText(
        this.selectors.questionTotal,
        this.state.questions.length
      );

      const questionContainer = document.querySelector(
        this.selectors.question
      );

      if (questionContainer) {
        questionContainer.innerHTML = this.renderSafeContent(
          question.question_text ||
          question.question ||
          ""
        );
      }

      this.renderOptions(question);
      this.updateNavigationButtons();
      this.renderPalette();
      this.updateStats();

      this.emit("mocktest:questionchanged", {
        questionId,
        questionNumber,
        totalQuestions: this.state.questions.length
      });
    },

    renderOptions(question) {
      const container = document.querySelector(
        this.selectors.options
      );

      if (!container) return;

      const options = this.getOptions(question);
      const questionId = String(question.id);

      if (!options.length) {
        container.innerHTML =
          '<p class="text-muted">No options are available for this question.</p>';
        return;
      }

      const selected = this.state.answers[questionId];

      container.innerHTML = options.map((option, index) => {
        const text = typeof option === "string"
          ? option
          : option && (option.text || option.label || "");

        const checked = Number(selected) === index;

        return `
          <label class="question-option ${checked ? "is-selected" : ""}">
            <input
              type="radio"
              name="mock-answer-${this.escapeHTML(questionId)}"
              value="${index}"
              data-mock-answer="${this.escapeHTML(questionId)}"
              ${checked ? "checked" : ""}>

            <span class="question-option__letter">
              ${String.fromCharCode(65 + index)}
            </span>

            <span class="question-option__text">
              ${this.escapeHTML(text)}
            </span>
          </label>
        `;
      }).join("");
    },

    /* -----------------------------------------------------
       ANSWER SELECTION
    ----------------------------------------------------- */

    selectAnswer(questionId, selectedIndex) {
      if (this.state.submitted) return;

      this.state.answers[String(questionId)] =
        Number(selectedIndex);

      const labels = document.querySelectorAll(
        `[data-mock-answer="${this.escapeSelector(questionId)}"]`
      );

      labels.forEach(input => {
        const label = input.closest(".question-option");

        if (label) {
          label.classList.toggle(
            "is-selected",
            input.checked
          );
        }
      });

      this.renderPalette();
      this.updateStats();

      this.emit("mocktest:answerchanged", {
        attemptId: this.state.attempt && this.state.attempt.id,
        questionId,
        selectedIndex: Number(selectedIndex)
      });
    },

    clearAnswer() {
      const question = this.getCurrentQuestion();

      if (!question) return;

      delete this.state.answers[String(question.id)];

      this.renderOptions(question);
      this.renderPalette();
      this.updateStats();
    },

    /* -----------------------------------------------------
       NAVIGATION
    ----------------------------------------------------- */

    goToQuestion(index) {
      if (this.state.submitted) return;

      if (
        index < 0 ||
        index >= this.state.questions.length
      ) {
        return;
      }

      this.state.currentIndex = index;
      this.renderQuestion();
    },

    nextQuestion() {
      this.goToQuestion(this.state.currentIndex + 1);
    },

    previousQuestion() {
      this.goToQuestion(this.state.currentIndex - 1);
    },

    toggleReview() {
      const question = this.getCurrentQuestion();

      if (!question) return;

      const id = String(question.id);

      if (this.state.markedForReview.has(id)) {
        this.state.markedForReview.delete(id);
      } else {
        this.state.markedForReview.add(id);
      }

      this.renderPalette();
      this.updateStats();

      this.emit("mocktest:reviewchanged", {
        questionId: id,
        marked: this.state.markedForReview.has(id)
      });
    },

    /* -----------------------------------------------------
       QUESTION PALETTE
    ----------------------------------------------------- */

    getQuestionStatus(question) {
      const id = String(question.id);

      const answered =
        this.state.answers[id] !== undefined;

      const review =
        this.state.markedForReview.has(id);

      if (answered && review) return "answered-review";
      if (review) return "review";
      if (answered) return "answered";

      if (this.state.visited.has(id)) return "visited";

      return "unvisited";
    },

    renderPalette() {
      const container = document.querySelector(
        this.selectors.questionPalette
      );

      if (!container) return;

      container.innerHTML = this.state.questions
        .map((question, index) => {
          const status = this.getQuestionStatus(question);

          const active =
            index === this.state.currentIndex;

          return `
            <button
              type="button"
              class="question-palette-item status-${status} ${active ? "active" : ""}"
              data-go-to-question="${index}"
              aria-label="Go to question ${index + 1}">
              ${index + 1}
            </button>
          `;
        })
        .join("");
    },

    updateNavigationButtons() {
      document.querySelectorAll(this.selectors.previousButton)
        .forEach(button => {
          button.disabled = this.state.currentIndex === 0;
        });

      document.querySelectorAll(this.selectors.nextButton)
        .forEach(button => {
          button.disabled =
            this.state.currentIndex ===
            this.state.questions.length - 1;
        });
    },

    updateStats() {
      const total = this.state.questions.length;
      const answered = Object.keys(this.state.answers).length;
      const review = this.state.markedForReview.size;

      this.setText(this.selectors.answeredCount, answered);
      this.setText(
        this.selectors.unansweredCount,
        Math.max(0, total - answered)
      );
      this.setText(this.selectors.reviewCount, review);

      const percentage = total
        ? Math.round((answered / total) * 100)
        : 0;

      document.querySelectorAll(this.selectors.progress)
        .forEach(element => {
          element.style.width = `${percentage}%`;
          element.setAttribute(
            "aria-valuenow",
            String(percentage)
          );
        });
    },

    /* -----------------------------------------------------
       TIMER
    ----------------------------------------------------- */

    startTimer() {
      this.stopTimer();

      this.updateTimerDisplay();

      this.state.timer = window.setInterval(() => {
        if (this.state.submitted) {
          this.stopTimer();
          return;
        }

        this.state.remainingSeconds = Math.max(
          0,
          this.state.remainingSeconds - 1
        );

        this.updateTimerDisplay();

        if (this.state.remainingSeconds <= 0) {
          this.stopTimer();

          this.notify(
            "Time is over. Your test is being submitted.",
            "warning"
          );

          this.submitTest(true);
        }
      }, 1000);
    },

    stopTimer() {
      if (this.state.timer !== null) {
        window.clearInterval(this.state.timer);
        this.state.timer = null;
      }
    },

    updateTimerDisplay() {
      const seconds = Math.max(
        0,
        this.state.remainingSeconds
      );

      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const remaining = seconds % 60;

      const formatted = hours > 0
        ? `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(remaining)}`
        : `${this.pad(minutes)}:${this.pad(remaining)}`;

      this.setText(this.selectors.timer, formatted);

      document.querySelectorAll(this.selectors.timer)
        .forEach(element => {
          element.classList.toggle(
            "is-warning",
            seconds <= 300
          );

          element.classList.toggle(
            "is-danger",
            seconds <= 60
          );
        });

      this.emit("mocktest:timerupdated", {
        remainingSeconds: seconds,
        formatted
      });
    },

    pad(value) {
      return String(value).padStart(2, "0");
    },

    /* -----------------------------------------------------
       SUBMISSION
    ----------------------------------------------------- */

    async submitTest(autoSubmit = false) {
      if (this.state.submitted || this.state.submitting) {
        return false;
      }

      if (!this.state.attempt) {
        this.notify("No active test attempt was found.", "error");
        return false;
      }

      const unanswered =
        this.state.questions.length -
        Object.keys(this.state.answers).length;

      if (!autoSubmit && unanswered > 0) {
        const confirmed = window.confirm(
          `You have ${unanswered} unanswered question(s). Submit your test anyway?`
        );

        if (!confirmed) return false;
      }

      if (!autoSubmit) {
        const confirmed = window.confirm(
          "Are you sure you want to submit this test?"
        );

        if (!confirmed) return false;
      }

      this.state.submitting = true;
      this.showLoading(true);
      this.stopTimer();

      try {
        const client = this.getClient();

        const answerPayload = this.state.questions.map(question => {
          const id = String(question.id);
          const selected = Object.prototype.hasOwnProperty.call(this.state.answers, id)
            ? Number(this.state.answers[id])
            : null;

          return {
            question_id: question.id,
            selected_option_index: selected,
            is_marked_for_review: this.state.markedForReview.has(id)
          };
        });

        const { data: submission, error: submitError } = await client.rpc(
          "eduvora_submit_mock_test",
          {
            p_attempt_id: this.state.attempt.id,
            p_answers: answerPayload
          }
        );

        if (submitError) throw submitError;
        if (!submission || submission.status !== "submitted") {
          throw new Error("The database did not confirm test submission.");
        }

        const updatedAttempt = {
          ...this.state.attempt,
          status: submission.status,
          submitted_at: submission.submitted_at,
          unanswered: submission.unanswered_count
        };

        this.state.submitted = true;
        this.state.submitting = false;
        this.state.attempt = updatedAttempt;

        this.showResultPendingGrading();

        this.emit("mocktest:submitted", {
          attemptId: updatedAttempt.id,
          testId: this.state.test.id,
          submittedAt: submission.submitted_at,
          gradingStatus: submission.grading_status,
          automatic: autoSubmit
        });

        return true;

      } catch (error) {
        this.state.submitting = false;

        this.notify(
          error.message ||
          "Unable to submit your test. Please try again.",
          "error"
        );

        /*
         * Timer remains stopped after an attempted submission.
         * The user can retry submission without losing answers.
         */

        return false;

      } finally {
        this.showLoading(false);
      }
    },

    showResultPendingGrading() {
      document.querySelectorAll("[data-test-interface], [data-mock-exam]")
        .forEach(element => {
          element.hidden = true;
          element.classList.add("mock-hidden");
        });

      const result = document.querySelector(
        this.selectors.result
      );

      if (result) {
        result.hidden = false;
        result.classList.remove("mock-hidden");

        result.innerHTML = `
          <div class="test-result-pending">
            <h2>Test submitted successfully</h2>
            <p>Your answers have been saved.</p>
            <p>Your final score will appear after secure grading.</p>
            <p>
              Attempt ID:
              <strong>${this.escapeHTML(this.state.attempt.id)}</strong>
            </p>
          </div>
        `;
      }
    },

    /* -----------------------------------------------------
       RESULT RETRIEVAL
    ----------------------------------------------------- */

    async loadResult(attemptId) {
      const client = this.getClient();

      if (!client) {
        throw new Error("Supabase is not configured.");
      }

      const { data, error } = await client
        .from(this.getTable("attempts"))
        .select("*")
        .eq("id", attemptId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error("Test result was not found.");
      }

      return data;
    },

    /* -----------------------------------------------------
       EVENT BINDING
    ----------------------------------------------------- */

    bindEvents() {
      document.addEventListener("click", event => {
        const openButton = event.target.closest(
          "[data-open-mock-test]"
        );

        if (openButton) {
          const id = openButton.dataset.openMockTest;

          const url = new URL(
            "mock-tests.html",
            window.location.href
          );

          url.searchParams.set("test", id);

          window.location.href = url.href;
          return;
        }

        if (event.target.closest(this.selectors.startButton)) {
          this.startTest();
          return;
        }

        if (event.target.closest(this.selectors.previousButton)) {
          this.previousQuestion();
          return;
        }

        if (event.target.closest(this.selectors.nextButton)) {
          this.nextQuestion();
          return;
        }

        if (event.target.closest("[data-clear-answer]")) {
          this.clearAnswer();
          return;
        }

        if (event.target.closest("[data-toggle-review]")) {
          this.toggleReview();
          return;
        }

        const paletteButton = event.target.closest(
          "[data-go-to-question]"
        );

        if (paletteButton) {
          this.goToQuestion(
            Number(paletteButton.dataset.goToQuestion)
          );
          return;
        }

        if (event.target.closest(this.selectors.submitButton)) {
          this.submitTest(false);
        }
      });

      document.addEventListener("change", event => {
        const input = event.target.closest("[data-mock-answer]");

        if (!input) return;

        this.selectAnswer(
          input.dataset.mockAnswer,
          input.value
        );
      });

      window.addEventListener("beforeunload", event => {
        if (
          this.state.attempt &&
          !this.state.submitted &&
          !this.state.submitting
        ) {
          event.preventDefault();
          event.returnValue = "";
        }
      });
    },

    /* -----------------------------------------------------
       UI HELPERS
    ----------------------------------------------------- */

    showLoading(show) {
      document.querySelectorAll(this.selectors.loading)
        .forEach(element => {
          element.hidden = !show;
        });
    },

    showError(message) {
      document.querySelectorAll(this.selectors.error)
        .forEach(element => {
          element.hidden = false;
          element.textContent = message;
        });
    },

    clearError() {
      document.querySelectorAll(this.selectors.error)
        .forEach(element => {
          element.hidden = true;
          element.textContent = "";
        });
    },

    renderEmpty(container, message) {
      container.innerHTML = `
        <div class="learning-empty-state">
          <h3>Coming soon</h3>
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

    escapeSelector(value) {
      if (window.CSS && typeof window.CSS.escape === "function") {
        return window.CSS.escape(String(value));
      }

      return String(value).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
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
        test: this.state.test,
        attempt: this.state.attempt,
        questionCount: this.state.questions.length,
        currentIndex: this.state.currentIndex,
        answeredCount: Object.keys(this.state.answers).length,
        reviewCount: this.state.markedForReview.size,
        remainingSeconds: this.state.remainingSeconds,
        submitted: this.state.submitted,
        submitting: this.state.submitting
      };
    },

    async refresh() {
      if (this.state.test && this.state.test.id) {
        return this.loadTest(this.state.test.id);
      }

      return this.loadTests();
    },

    destroy() {
      this.stopTimer();
      this.state.initialized = false;
    }
  };

  /* -------------------------------------------------------
     GLOBAL EXPORTS
  ------------------------------------------------------- */

  window.EDUVORA_MOCK_TEST = MockTest;
  EDUVORA.mockTest = MockTest;

  /* -------------------------------------------------------
     AUTO INITIALIZATION
  ------------------------------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => MockTest.init(),
      { once: true }
    );
  } else {
    MockTest.init();
  }

})();
