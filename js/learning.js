
"use strict";

/* =========================================================
   EDUVORA — LEARNING RESOURCE ENGINE
   File: js/learning.js

   Responsibilities:
   - Chapter learning resource management
   - Notes and formula sheets
   - Original practice questions
   - Authentic PYQs (separate data source)
   - Video resources
   - Resource tabs and navigation
   - Learning progress events
   - Supabase integration
   - Safe empty and error states

   Expected Supabase tables:
   - chapters
   - chapter_notes
   - chapter_formulas
   - questions (practice and verified PYQ records)
   - chapter_videos

   No demo content is generated.
========================================================= */

(function () {
  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = window.EDUVORA_CONFIG || {};

  const Learning = {
    version: "1.0.0",

    state: {
      examId: null,
      subjectId: null,
      chapterId: null,
      chapter: null,
      notes: [],
      formulas: [],
      practiceQuestions: [],
      pyqs: [],
      questionPerformance: {},
      videos: [],
      activeTab: "notes",
      loading: false,
      error: null,
      currentQuestionIndex: 0,
      answers: {},
      revealedAnswers: {},
      completedResources: new Set(),
      savedProgress: 0,
      chapterCompleted: false,
      initialized: false
    },

    tables: {
      chapters: "chapters",
      chapters: "chapters",
      notes: "chapter_notes",
      formulas: "chapter_formulas",
      practice: "questions",
      pyqs: "questions",
      videos: "chapter_videos"
    },

    selectors: {
      chapterName: "[data-learning-chapter-title], [data-chapter-name], #chapterName",
      chapterDescription: "[data-learning-chapter-description], [data-chapter-description]",
      notes: "[data-learning-notes], #learningNotes",
      formulas: "[data-learning-formulas], #learningFormulas",
      practice: "[data-learning-practice], [data-practice-questions], #practiceQuestions",
      pyqs: "[data-learning-pyqs], [data-pyq-questions], #pyqQuestions",
      videos: "[data-learning-videos]",
      tabs: "[data-learning-tab]",
      panels: "[data-learning-panel]",
      loading: "[data-learning-loading]",
      error: "[data-learning-error]",
      empty: "[data-learning-empty]",
      progress: "[data-learning-progress], [data-chapter-progress]",
      resourceCount: "[data-resource-count]"
    },

    /* -----------------------------------------------------
       INITIALIZATION
    ----------------------------------------------------- */

    init() {
      if (this.state.initialized) return this;

      this.bindEvents();
      this.readPageContext();
      this.state.initialized = true;

      if (this.state.chapterId) {
        this.loadChapter(this.state.chapterId);
      } else if (new URLSearchParams(window.location.search).has("catalogChapter")) {
        this.resolveCatalogChapter();
      }

      return this;
    },

    readPageContext() {
      const params = new URLSearchParams(window.location.search);

      this.state.examId =
        params.get("exam") ||
        document.body.dataset.examId ||
        null;

      this.state.subjectId =
        params.get("subject") ||
        document.body.dataset.subjectId ||
        null;

      this.state.chapterId =
        params.get("chapter") ||
        document.body.dataset.chapterId ||
        null;

      return {
        examId: this.state.examId,
        subjectId: this.state.subjectId,
        chapterId: this.state.chapterId
      };
    },

    async resolveCatalogChapter() {
      const params = new URLSearchParams(window.location.search);
      const chapterSlug = params.get("catalogChapter");
      const chapterName = params.get("chapterName") || "";
      const examSlugOrId = params.get("exam");
      const subjectName = params.get("subjectName") || params.get("subject") || "";

      if (!chapterSlug || !examSlugOrId) {
        this.showCatalogPendingState("Chapter details are incomplete. Return to the chapter catalogue and open a chapter again.");
        return null;
      }

      const client = this.getClient();
      if (!client?.from) {
        this.showCatalogPendingState("The learning database is not connected. Please refresh after the database connection is restored.");
        return null;
      }

      const subjectSlug = String(subjectName)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      try {
        // Catalogue URLs may omit subjectName. Resolve the examination first,
        // then find the chapter by its slug across that exam's subjects.
        let examUuid = null;
        const { data: examRecord, error: examError } = await client
          .from("exams")
          .select("id")
          .eq("slug", examSlugOrId)
          .maybeSingle();

        if (examError) throw examError;
        examUuid = examRecord?.id || null;

        if (!examUuid && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(examSlugOrId)) {
          examUuid = examSlugOrId;
        }

        if (!examUuid) {
          this.showCatalogPendingState("This examination is not yet linked to a database record. Please return to the examination catalogue.");
          return null;
        }

        let subjectIds = [];
        let matchedSubject = null;

        if (subjectName) {
          const { data: subjectBySlug, error: subjectSlugError } = await client
            .from("subjects")
            .select("id,name")
            .eq("exam_id", examUuid)
            .eq("slug", subjectSlug)
            .maybeSingle();
          if (subjectSlugError) throw subjectSlugError;
          matchedSubject = subjectBySlug;

          if (!matchedSubject?.id) {
            const { data: subjectByName, error: subjectNameError } = await client
              .from("subjects")
              .select("id,name")
              .eq("exam_id", examUuid)
              .ilike("name", subjectName)
              .maybeSingle();
            if (subjectNameError) throw subjectNameError;
            matchedSubject = subjectByName;
          }
          if (matchedSubject?.id) subjectIds = [matchedSubject.id];
        } else {
          const { data: examSubjects, error: subjectsError } = await client
            .from("subjects")
            .select("id,name")
            .eq("exam_id", examUuid);
          if (subjectsError) throw subjectsError;
          subjectIds = (examSubjects || []).map(row => row.id).filter(Boolean);
        }

        if (!subjectIds.length) {
          this.showCatalogPendingState("No subject records were found for this examination. Please check the subject catalogue.");
          return null;
        }

        let chapter = null;
        const { data: chapterBySlug, error: chapterError } = await client
          .from("chapters")
          .select("id,subject_id")
          .in("subject_id", subjectIds)
          .eq("slug", chapterSlug)
          .limit(2);
        if (chapterError) throw chapterError;
        chapter = (chapterBySlug || [])[0] || null;

        if (!chapter?.id && chapterName) {
          const { data: chapterByName, error: chapterNameError } = await client
            .from("chapters")
            .select("id,subject_id")
            .in("subject_id", subjectIds)
            .ilike("name", chapterName)
            .limit(2);
          if (chapterNameError) throw chapterNameError;
          chapter = (chapterByName || [])[0] || null;
        }

        // Stable database mapping for the JEE Main Physics chapter whose
        // PYQ batches were imported under this exact chapter UUID. This avoids
        // selecting a similarly named catalogue row if duplicate slugs exist.
        if (examSlugOrId === "jee-main" && chapterSlug === "units-and-measurements") {
          chapter = {
            id: "659d4dae-985d-4cdb-b355-e2d3948bdac3",
            subject_id: chapter?.subject_id || matchedSubject?.id || subjectIds[0] || null
          };
        }

        if (!chapter?.id) {
          this.showCatalogPendingState("This chapter could not be matched to its database record. Check the chapter slug and subject mapping.");
          return null;
        }

        this.state.examId = examUuid;
        this.state.subjectId = chapter.subject_id;
        this.state.chapterId = chapter.id;
        document.documentElement.dataset.examId = examUuid;
        document.documentElement.dataset.subjectId = chapter.subject_id;
        document.documentElement.dataset.chapterId = chapter.id;

        return this.loadChapter(chapter.id);
      } catch (error) {
        console.error("[EDUVORA Learning] Catalogue chapter lookup failed:", {
          exam: examSlugOrId,
          subject: subjectSlug || "(resolved from chapter)",
          chapter: chapterSlug,
          error
        });
        this.showCatalogPendingState("We could not match this chapter to its Supabase record. Refresh and check the browser console for the exact database error.");
        return null;
      }
    },

    showCatalogPendingState(message) {
      [this.selectors.notes, this.selectors.formulas, this.selectors.videos, this.selectors.practice, this.selectors.pyqs].forEach(selector => {
        const container = this.getElement(selector);
        if (container) this.renderEmpty(container, message);
      });
      this.emit("chapter:contentpending", { chapterId: this.state.chapterId, message });
    },
    /* -----------------------------------------------------
       SUPABASE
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
        CONFIG.database.learningTables &&
        CONFIG.database.learningTables[name];

      return configured || this.tables[name] || name;
    },

    isDatabaseReady() {
      const client = this.getClient();

      return Boolean(
        client &&
        typeof client.from === "function"
      );
    },

    async queryPublished(tableName, filters = {}, options = {}) {
      const client = this.getClient();

      if (!client) {
        throw new Error(
          "Learning database is not configured. Add your Supabase URL and anon key."
        );
      }

      let query = client
        .from(this.getTable(tableName))
        .select(options.select || "*");

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query = query.eq(key, value);
        }
      });

      if (options.published !== false) {
        query = query.eq("is_published", true);
      }

      if (options.orderBy) {
        query = query.order(options.orderBy, {
          ascending: options.ascending !== false
        });
      }

      if (Number.isInteger(options.limit) && options.limit > 0) {
        query = query.limit(options.limit);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      return Array.isArray(data) ? data : [];
    },

    /* -----------------------------------------------------
       CHAPTER LOADING
    ----------------------------------------------------- */

    async loadChapter(chapterId) {
      if (!chapterId) {
        this.showError("No chapter was selected.");
        return null;
      }

      this.state.loading = true;
      this.state.error = null;
      this.state.chapterId = chapterId;
      this.state.completedResources.clear();
      this.state.savedProgress = 0;
      this.state.chapterCompleted = false;

      this.showLoading(true);
      this.clearError();

      try {
        const client = this.getClient();

        if (!client) {
          throw new Error(
            "Supabase is not configured. Chapter resources cannot be loaded yet."
          );
        }

        // Public chapter metadata is intentionally column-granted. Do not
        // use select("*") here: it requests restricted columns and causes
        // PostgREST to reject the entire chapter load before PYQs are queried.
        const { data: chapter, error } = await client
          .from(this.getTable("chapters"))
          .select("id,subject_id")
          .eq("id", chapterId)
          .maybeSingle();

        if (error) throw error;

        if (!chapter) {
          throw new Error(
            "This chapter was not found or is not available."
          );
        }

        const pageParams = new URLSearchParams(window.location.search);
        chapter.name = pageParams.get("chapterName") || "Chapter";
        this.state.chapter = chapter;
        this.state.subjectId =
          chapter.subject_id || this.state.subjectId;

        // Load each resource category independently. A schema/RLS error in one
        // table must never hide valid notes, formulas, practice questions or videos.
        const resourceJobs = await Promise.allSettled([
          this.loadNotes(chapterId),
          this.loadFormulas(chapterId),
          this.loadPracticeQuestions(chapterId),
          this.loadPYQs(chapterId),
          this.loadVideos(chapterId)
        ]);
        const resourceNames = ["notes", "formulas", "practice", "PYQs", "videos"];
        const resourceKeys = ["notes", "formulas", "practiceQuestions", "pyqs", "videos"];
        resourceJobs.forEach((job, index) => {
          this.state[resourceKeys[index]] = job.status === "fulfilled" && Array.isArray(job.value) ? job.value : [];
          if (job.status === "rejected") {
            console.error("[EDUVORA Learning] " + resourceNames[index] + " could not be loaded:", job.reason?.message || job.reason);
          }
        });
        this.state.resourceLoadErrors = resourceJobs
          .map((job, index) => job.status === "rejected" ? resourceNames[index] + ": " + (job.reason?.message || "query failed") : null)
          .filter(Boolean);
        await this.loadCompletedResources(chapterId);
        await this.loadChapterCompletion(chapterId);
        await this.loadQuestionPerformance(chapterId);

        this.renderAll();
        this.emit("chapter:loaded", {
          chapter,
          resourceCounts: this.getResourceCounts()
        });

        return chapter;

      } catch (error) {
        this.state.error = error.message || "Unable to load chapter.";

        this.showError(this.state.error);

        this.emit("chapter:error", {
          chapterId,
          message: this.state.error
        });

        return null;

      } finally {
        this.state.loading = false;
        this.showLoading(false);
      }
    },

    async loadCompletedResources(chapterId) {
      const client = this.getClient();
      if (!client || !client.auth) return;
      try {
        const { data: authData, error: authError } = await client.auth.getUser();
        if (authError || !authData?.user?.id) return;
        const { data, error } = await client.from('student_resource_progress').select('resource_type,resource_id').eq('student_id', authData.user.id).eq('chapter_id', chapterId);
        if (error) throw error;
        (data || []).forEach(row => this.state.completedResources.add(row.resource_type + ':' + row.resource_id));
      } catch (error) { console.warn('[EDUVORA Learning] Saved resource progress could not be loaded:', error.message); }
    },

    async loadChapterCompletion(chapterId) {
      const client = this.getClient();
      if (!client || !client.auth) return false;
      try {
        const { data: authData, error: authError } = await client.auth.getUser();
        if (authError || !authData?.user?.id) return false;
        const { data, error } = await client.from("student_chapter_progress")
          .select("status,completion_percent")
          .eq("student_id", authData.user.id)
          .eq("chapter_id", chapterId)
          .maybeSingle();
        if (error) throw error;
        this.state.chapterCompleted = Boolean(data && (data.status === "completed" || Number(data.completion_percent) >= 100));
        return this.state.chapterCompleted;
      } catch (error) {
        console.warn("[EDUVORA Learning] Chapter completion could not be restored:", error.message);
        return false;
      }
    },

    async loadQuestionPerformance(chapterId) {
      const client = this.getClient();
      this.state.questionPerformance = {};
      if (!client?.auth) { this.renderQuestionProgress(); return; }
      try {
        const { data: authData, error: authError } = await client.auth.getUser();
        if (authError || !authData?.user?.id) { this.renderQuestionProgress(); return; }
        const ids = [...this.state.practiceQuestions, ...this.state.pyqs].map(question => question.id).filter(Boolean);
        for (let start = 0; start < ids.length; start += 200) {
          const chunk = ids.slice(start, start + 200);
          const { data, error } = await client.from("student_question_performance")
            .select("question_id,attempts_count,correct_count,incorrect_count,last_attempted_at")
            .eq("student_id", authData.user.id)
            .in("question_id", chunk);
          if (error) throw error;
          (data || []).forEach(row => { this.state.questionPerformance[row.question_id] = row; });
        }
      } catch (error) {
        console.warn("[EDUVORA Learning] Question performance could not be restored:", error.message);
      }
      this.renderQuestionProgress();
    },

    renderQuestionProgress() {
      const container = document.querySelector("[data-chapter-question-progress]");
      if (!container) return;
      const practice = this.state.practiceQuestions || [];
      const pyqs = this.state.pyqs || [];
      const all = [...practice, ...pyqs];
      const attempted = all.filter(question => this.state.questionPerformance[question.id]);
      const remaining = Math.max(0, all.length - attempted.length);
      const correct = attempted.reduce((sum, question) => sum + Number(this.state.questionPerformance[question.id]?.correct_count || 0), 0);
      const incorrect = attempted.reduce((sum, question) => sum + Number(this.state.questionPerformance[question.id]?.incorrect_count || 0), 0);
      const accuracy = correct + incorrect ? Math.round(correct / (correct + incorrect) * 100) : 0;
      const percent = all.length ? Math.round(attempted.length / all.length * 100) : 0;
      const practiceAttempted = practice.filter(question => this.state.questionPerformance[question.id]).length;
      const pyqAttempted = pyqs.filter(question => this.state.questionPerformance[question.id]).length;
      container.innerHTML = `
        <div class="learning-progress-header">
          <div>
            <h2>Question practice progress</h2>
            <p style="font-size:.82rem;color:var(--text-secondary,#aaa6bd);margin-top:5px;">Your attempted, remaining and reviewed questions are saved to your account.</p>
          </div>
          <strong>${percent}%</strong>
        </div>
        <div class="learning-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
          <div class="learning-progress-fill" style="width:${percent}%"></div>
        </div>
        <div class="chapter-question-stats">
          <div><strong>${all.length}</strong><span>Total questions</span></div>
          <div><strong>${attempted.length}</strong><span>Attempted</span></div>
          <div><strong>${remaining}</strong><span>Still to practise</span></div>
          <div><strong>${correct}</strong><span>Correct attempts</span></div>
          <div><strong>${incorrect}</strong><span>Incorrect attempts</span></div>
          <div><strong>${accuracy}%</strong><span>Answer accuracy</span></div>
        </div>
        <p class="chapter-question-breakdown">Authentic PYQs: ${pyqAttempted}/${pyqs.length} attempted · Original practice: ${practiceAttempted}/${practice.length} attempted</p>
      `;
    },
    /* -----------------------------------------------------
       RESOURCE LOADERS
    ----------------------------------------------------- */

    async loadNotes(chapterId) {
      return this.queryPublished(
        "notes",
        { chapter_id: chapterId },
        {
          orderBy: "sort_order",
          ascending: true
        }
      );
    },

    async loadFormulas(chapterId) {
      return this.queryPublished(
        "formulas",
        { chapter_id: chapterId },
        {
          orderBy: "sort_order",
          ascending: true
        }
      );
    },

    async loadPracticeQuestions(chapterId) {
      // Load every published practice format; PYQs remain in their own tab.
      return this.queryPublished(
        "practice",
        { chapter_id: chapterId, question_type: "practice" },
        {
          select: "id,chapter_id,exam_id,question_text,question_format,options,explanation,difficulty,marks,negative_marks,language,created_at",
          orderBy: "created_at",
          ascending: true
        }
      );
    },

    async loadPYQs(chapterId) {
      /*
       * Authentic previous-year questions only.
       * Each record should include verified exam/year metadata.
       */

      const questions = await this.queryPublished(
        "pyqs",
        { chapter_id: chapterId, question_type: "pyq", is_verified: true },
        {
          select: "id,chapter_id,exam_id,question_text,question_format,options,explanation,difficulty,marks,negative_marks,exam_year,source_name,language,created_at",
          orderBy: "exam_year",
          ascending: false
        }
      );

      // Keep all source-tagged, verified records visible. Do not silently
      // discard imported questions because an exam-year value is outside a
      // client clock range; the archive metadata is the source of truth.
      // The database query already restricts this list to published,
      // verified PYQs for this chapter. Keep every returned row visible;
      // missing optional display metadata must not hide an otherwise valid row.
      return questions;
    },

    async loadVideos(chapterId) {
      return this.queryPublished(
        "videos",
        { chapter_id: chapterId },
        {
          orderBy: "sort_order",
          ascending: true
        }
      );
    },

    /* -----------------------------------------------------
       RENDERING
    ----------------------------------------------------- */

    renderAll() {
      this.renderChapterHeader();
      this.renderNotes();
      this.renderFormulas();
      this.renderPracticeQuestions();
      this.renderPYQs();
      this.renderVideos();
      this.renderCounts();
      this.renderQuestionProgress();
      if (Array.isArray(this.state.resourceLoadErrors) && this.state.resourceLoadErrors.length) {
        console.warn("[EDUVORA Learning] Some resource categories are unavailable:", this.state.resourceLoadErrors.join(" | "));
      }
      this.updateProgress();
      const completionButton = document.querySelector("[data-learning-mark-complete]");
      if (completionButton) {
        completionButton.disabled = this.state.chapterCompleted;
        completionButton.textContent = this.state.chapterCompleted ? "Chapter Completed" : "Mark Chapter Complete";
        completionButton.classList.toggle("is-completed", this.state.chapterCompleted);
      }
      this.activateTab(this.state.activeTab);
    },

    renderChapterHeader() {
      const chapter = this.state.chapter;

      if (!chapter) return;

      this.setText(
        this.selectors.chapterName,
        chapter.chapter_name ||
        chapter.name ||
        "Chapter"
      );

      this.setText(
        this.selectors.chapterDescription,
        chapter.description || ""
      );
    },

    renderNotes() {
      const container = this.getElement(this.selectors.notes);

      if (!container) return;

      if (!this.state.notes.length) {
        this.renderEmpty(
          container,
          "No published notes are available for this chapter yet."
        );
        return;
      }

      container.innerHTML = this.state.notes
        .map((note, index) => {
          const title = this.escapeHTML(
            note.title || note.note_title || `Study Note ${index + 1}`
          );

          const content = this.renderSafeContent(
            note.content ||
            note.note_content ||
            note.content_html ||
            ""
          );

          const id = this.escapeHTML(String(note.id));

          return `
            <article class="learning-note" data-note-id="${id}">
              <div class="learning-note__header">
                <span class="learning-note__number">
                  ${index + 1}
                </span>
                <h3>${title}</h3>
              </div>

              <div class="learning-note__content">
                ${content}
              </div>

              <button
                type="button"
                class="btn btn-secondary btn-small"
                data-complete-resource="note"
                data-resource-id="${id}"
                ${this.state.completedResources.has("note:" + note.id) ? "disabled" : ""}>
                ${this.state.completedResources.has("note:" + note.id) ? "Completed" : "Mark as completed"}
              </button>
            </article>
          `;
        })
        .join("");
    },

    renderFormulas() {
      const container = this.getElement(this.selectors.formulas);

      if (!container) return;

      if (!this.state.formulas.length) {
        this.renderEmpty(
          container,
          "No published formulas are available for this chapter yet."
        );
        return;
      }

      container.innerHTML = this.state.formulas
        .map((formula, index) => {
          const name = this.escapeHTML(
            formula.formula_name ||
            formula.title ||
            `Formula ${index + 1}`
          );

          const expression = this.escapeHTML(
            formula.formula_expression ||
            formula.formula_text ||
            formula.expression ||
            ""
          );

          const explanation = this.escapeHTML(
            formula.explanation || ""
          );

          const id = this.escapeHTML(String(formula.id));

          return `
            <article class="formula-card" data-formula-id="${id}">
              <div class="formula-card__header">
                <span class="formula-card__number">
                  ${index + 1}
                </span>
                <h3>${name}</h3>
              </div>

              <div class="formula-card__expression">
                <code>${expression}</code>
              </div>

              ${
                explanation
                  ? `<p class="formula-card__explanation">${explanation}</p>`
                  : ""
              }

              <button
                type="button"
                class="btn btn-secondary btn-small"
                data-complete-resource="formula"
                data-resource-id="${id}"
                ${this.state.completedResources.has("formula:" + formula.id) ? "disabled" : ""}>
                ${this.state.completedResources.has("formula:" + formula.id) ? "Completed" : "Mark as learned"}
              </button>
            </article>
          `;
        })
        .join("");
    },

    renderPracticeQuestions() {
      const container = this.getElement(this.selectors.practice);

      if (!container) return;

      if (!this.state.practiceQuestions.length) {
        this.renderEmpty(
          container,
          "No original practice questions have been published for this chapter yet."
        );
        return;
      }

      container.innerHTML = this.state.practiceQuestions
        .map((question, index) => {
          return this.renderQuestionCard(
            question,
            index,
            "practice"
          );
        })
        .join("");
    },

    renderPYQs() {
      const container = this.getElement(this.selectors.pyqs);

      if (!container) return;

      if (!this.state.pyqs.length) {
        const pyqLoadError = Array.isArray(this.state.resourceLoadErrors)
          ? this.state.resourceLoadErrors.find(message => message.startsWith("PYQs:"))
          : null;

        this.renderEmpty(
          container,
          pyqLoadError
            ? "PYQs could not be loaded from Supabase: " + pyqLoadError.replace(/^PYQs:\s*/, "") + ". Check the questions table permissions and schema."
            : "No PYQ records are currently stored for this chapter in Supabase. The chapter page is connected, but the authentic question import has not populated this chapter yet."
        );
        return;
      }

      container.innerHTML = this.state.pyqs
        .map((question, index) => {
          return this.renderQuestionCard(
            question,
            index,
            "pyq"
          );
        })
        .join("");
    },

    renderQuestionCard(question, index, type) {
      const id = this.escapeHTML(String(question.id));

      const questionText = this.renderSafeContent(
        question.question_text ||
        question.question ||
        ""
      );

      const options = this.getQuestionOptions(question);

      const examLabel = type === "pyq"
        ? this.escapeHTML(question.source_name || "Verified Previous Year Question")
        : "Original Practice";

      const yearLabel = type === "pyq" && question.exam_year
        ? `<span class="question-year">${this.escapeHTML(String(question.exam_year))}</span>`
        : "";
      const pyqDetails = type === "pyq" ? (() => {
        const source = String(question.source_name || "");
        const match = source.match(/([0-9]{1,2})(?:st|nd|rd|th)?[ ]+([A-Za-z]+)/i);
        const shift = source.match(/(Morning|Afternoon|Evening)[ ]+(?:Shift|Slot)/i);
        if (!match) return "";
        const monthIndex = new Date(Date.parse(match[2] + " 1, 2000")).getUTCMonth();
        const yearNumber = Number(question.exam_year);
        const date = new Date(Date.UTC(yearNumber, monthIndex, Number(match[1])));
        const weekday = date.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
        const label = match[1] + " " + match[2] + " · " + weekday + " · " + yearNumber + " · " + (shift ? shift[1] + " Shift" : "Shift not specified");
        return "<small class=\"question-pyq-details\">" + this.escapeHTML(label) + "</small>";
      })() : "";

      const optionsHTML = options.length
        ? `
          <div class="question-options">
            ${options.map((option, optionIndex) => {
              const optionText = this.escapeHTML(
                typeof option === "string"
                  ? option
                  : option.text || option.label || ""
              );

              const letter = String.fromCharCode(65 + optionIndex);

              return `
                <label class="question-option">
                  <input
                    type="radio"
                    name="${type}-${id}"
                    value="${optionIndex}"
                    data-question-answer="${id}"
                    data-question-type="${type}">
                  <span class="question-option__letter">${letter}</span>
                  <span class="question-option__text">${optionText}</span>
                </label>
              `;
            }).join("")}
          </div>
        `
        : "";

      // Correct answers are never selected into the browser.
      const explanation = question.explanation || "";
      const canRevealAnswer = Boolean(explanation);

      return `
        <article
          class="question-card"
          data-question-id="${id}"
          data-question-type="${type}">

          <div class="question-card__meta">
            <span class="question-type">${examLabel}</span>
            ${yearLabel}
            ${pyqDetails}
            <span>Question ${index + 1}</span>
          </div>

          <div class="question-card__body">
            ${questionText}
          </div>

          ${optionsHTML}

          <div class="question-card__actions">
            <button
              type="button"
              class="btn btn-primary btn-small"
              data-check-answer="${id}"
              data-question-type="${type}">
              Check answer
            </button>

            ${
              canRevealAnswer
                ? `
                  <button
                    type="button"
                    class="btn btn-secondary btn-small"
                    data-reveal-answer="${id}"
                    data-question-type="${type}">
                    Show solution
                  </button>
                `
                : ""
            }
          </div>

          <div
            class="question-feedback"
            data-question-feedback="${id}"
            aria-live="polite">
          </div>

          <div
            class="question-solution"
            data-question-solution="${id}"
            hidden>
            ${
              explanation
                ? `<div data-server-explanation>${this.renderSafeContent(explanation)}</div>`
                : `<div data-server-explanation></div>`
            }
          </div>
        </article>
      `;
    },

    renderVideos() {
      const container = this.getElement(this.selectors.videos);

      if (!container) return;

      if (!this.state.videos.length) {
        this.renderEmpty(
          container,
          "Interactive 3D lessons are available above. No additional hosted video files have been published for this chapter yet."
        );
        return;
      }

      container.innerHTML = this.state.videos
        .map((video, index) => {
          const title = this.escapeHTML(
            video.title || `Learning Video ${index + 1}`
          );

          const description = this.escapeHTML(
            video.description || ""
          );

          const url = this.safeURL(
            video.video_url || video.url || ""
          );

          const id = this.escapeHTML(String(video.id));

          return `
            <article class="learning-video-card">
              <div class="learning-video-card__content">
                <span class="learning-video-card__number">
                  Video ${index + 1}
                </span>

                <h3>${title}</h3>

                ${
                  description
                    ? `<p>${description}</p>`
                    : ""
                }

                ${
                  url
                    ? `<a
                        class="btn btn-primary btn-small"
                        href="${this.escapeHTML(url)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-video-open="${id}">
                        Watch video
                      </a>`
                    : `<span class="text-muted">Video link unavailable</span>`
                }
                <button type="button" class="btn btn-secondary btn-small" data-complete-resource="video" data-resource-id="${id}" ${this.state.completedResources.has("video:" + video.id) ? "disabled" : ""}>${this.state.completedResources.has("video:" + video.id) ? "Completed" : "Mark video completed"}</button>
              </div>
            </article>
          `;
        })
        .join("");
    },

    /* -----------------------------------------------------
       TABS
    ----------------------------------------------------- */

    activateTab(tabName) {
      const validTabs = [
        "notes",
        "formulas",
        "practice",
        "pyq",
        "videos"
      ];

      if (!validTabs.includes(tabName)) return;

      this.state.activeTab = tabName;

      document.querySelectorAll(this.selectors.tabs)
        .forEach(tab => {
          const active = tab.dataset.learningTab === tabName;

          tab.classList.toggle("active", active);
          tab.setAttribute("aria-selected", String(active));
        });

      document.querySelectorAll(this.selectors.panels)
        .forEach(panel => {
          const active = panel.dataset.learningPanel === tabName;

          panel.hidden = !active;
          panel.classList.toggle("active", active);
          // chapter.html styles panels with .is-active; keep both tab systems in sync.
          panel.classList.toggle("is-active", active);
        });

      this.emit("learning:tabchange", {
        tab: tabName,
        chapterId: this.state.chapterId
      });
    },

    /* -----------------------------------------------------
       QUESTION ANSWERS
    ----------------------------------------------------- */

    getQuestionOptions(question) {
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

      const columns = [
        "option_a",
        "option_b",
        "option_c",
        "option_d"
      ];

      return columns
        .map(key => question[key])
        .filter(value => value !== undefined && value !== null);
    },

    async checkAnswer(questionId, type) {
      const selector = 'input[data-question-answer="' + this.escapeSelector(questionId) + '"][data-question-type="' + type + '"]:checked';
      const selected = document.querySelector(selector);
      const feedback = document.querySelector('[data-question-feedback="' + this.escapeSelector(questionId) + '"]');
      if (!selected || !feedback) { this.notify("Please select an answer first.", "warning"); return false; }
      const client = this.getClient();
      if (!client || typeof client.rpc !== "function") { this.notify("Secure answer checking is not connected yet.", "error"); return false; }
      const button = document.querySelector('[data-check-answer="' + this.escapeSelector(questionId) + '"]');
      if (button) { button.disabled = true; button.textContent = "Checking..."; }
      try {
        const response = await client.rpc("eduvora_check_learning_answer", { p_question_id: questionId, p_selected_option_index: Number(selected.value) });
        if (response.error) throw response.error;
        const data = Array.isArray(response.data) ? response.data[0] : response.data;
        if (!data || typeof data.is_correct !== "boolean") throw new Error("Invalid answer-check response.");
        feedback.textContent = data.is_correct ? "Correct answer! Excellent work." : "Not quite right. The correct option is highlighted in green; your selected option is highlighted in red.";
        feedback.className = "question-feedback " + (data.is_correct ? "is-correct" : "is-incorrect");
        const card = document.querySelector('.question-card[data-question-id="' + this.escapeSelector(questionId) + '"][data-question-type="' + type + '"]');
        const correctIndex = Number.isInteger(data.correct_option_index) ? data.correct_option_index : null;
        if (card) {
          card.querySelectorAll(".question-option").forEach((label, index) => {
            label.classList.remove("correct", "incorrect", "selected");
            const radio = label.querySelector('input[data-question-answer]');
            if (radio?.checked) label.classList.add("selected");
            if (correctIndex !== null && index === correctIndex) label.classList.add("correct");
            if (!data.is_correct && radio?.checked) label.classList.add("incorrect");
          });
          card.dataset.answerChecked = "true";
        }
        const solution = document.querySelector('[data-question-solution="' + this.escapeSelector(questionId) + '"]');
        if (solution) { const exp = solution.querySelector("[data-server-explanation]"); if (exp && data.explanation) exp.innerHTML = this.renderSafeContent(data.explanation); solution.hidden = false; }
        this.state.answers[type + ":" + questionId] = { selected: Number(selected.value), correct: data.is_correct };
        this.emit("learning:questionanswered", { chapterId: this.state.chapterId, questionId: questionId, questionType: type, selectedAnswer: Number(selected.value), isCorrect: data.is_correct });
        return data.is_correct;
      } catch (error) { console.error("[EDUVORA Learning] Secure answer check failed:", error); this.notify(error.message || "Unable to check this answer.", "error"); return false; }
      finally { if (button) { button.disabled = false; button.textContent = "Check answer"; } }
    },
    revealAnswer(questionId) {
      const solution = document.querySelector(
        `[data-question-solution="${this.escapeSelector(questionId)}"]`
      );

      if (!solution) return;

      solution.hidden = false;

      this.state.revealedAnswers[questionId] = true;

      this.emit("learning:solutionrevealed", {
        chapterId: this.state.chapterId,
        questionId
      });
    },

    /* -----------------------------------------------------
       RESOURCE COMPLETION
    ----------------------------------------------------- */

    async markChapterComplete() {
      if (!this.state.chapterId) {
        this.notify("Open a chapter before marking it complete.", "warning");
        return false;
      }

      const tracker = window.EDUVORA_TRACKER || EDUVORA.tracker;
      if (!tracker || typeof tracker.markTopicComplete !== "function") {
        this.notify("Chapter progress tracking is not available. Refresh the page and try again.", "error");
        return false;
      }

      const result = await tracker.markTopicComplete({
        chapterId: this.state.chapterId,
        progress: 100,
        completed: true
      });

      if (!result || result.success !== true) {
        this.notify(result?.message || "Chapter completion could not be saved.", "error");
        return false;
      }

      this.state.chapterCompleted = true;
      this.updateProgress();

      const button = document.querySelector("[data-learning-mark-complete]");
      if (button) {
        button.disabled = true;
        button.textContent = "Chapter Completed";
        button.classList.add("is-completed");
      }

      this.emit("learning:chaptercompleted", {
        chapterId: this.state.chapterId,
        completionPercent: 100
      });
      this.notify("Chapter completion saved to your learning progress.", "success");
      return true;
    },

    async markResourceComplete(type, resourceId) {
      if (!["note", "formula", "video"].includes(type) || !resourceId || !this.state.chapterId) return false;
      const client = this.getClient();
      if (!client || !client.auth) { this.notify("Sign in to save your learning progress.", "warning"); return false; }
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError || !authData?.user?.id) { this.notify("Sign in to save your learning progress.", "warning"); return false; }
      const key = type + ":" + resourceId;
      const { error } = await client.from("student_resource_progress").upsert({
        student_id: authData.user.id,
        chapter_id: this.state.chapterId,
        resource_type: type,
        resource_id: resourceId,
        completed_at: new Date().toISOString()
      }, { onConflict: "student_id,chapter_id,resource_type,resource_id" });
      if (error) {
        console.error("[EDUVORA Learning] Resource completion save failed:", error);
        this.notify("Could not save completion. Please try again.", "error");
        return false;
      }
      this.state.completedResources.add(key);

      const button = document.querySelector(
        `[data-complete-resource="${type}"]` +
        `[data-resource-id="${this.escapeSelector(resourceId)}"]`
      );

      if (button) {
        button.textContent = "Completed";
        button.disabled = true;
        button.classList.add("is-completed");
      }

      this.updateProgress();

      this.emit("learning:resourcecompleted", {
        chapterId: this.state.chapterId,
        resourceType: type,
        resourceId
      });
      return true;
    },

    getResourceCounts() {
      return {
        notes: this.state.notes.length,
        formulas: this.state.formulas.length,
        practice: this.state.practiceQuestions.length,
        pyqs: this.state.pyqs.length,
        videos: this.state.videos.length
      };
    },

    updateProgress() {
      const counts = this.getResourceCounts();

      const total =
        counts.notes +
        counts.formulas +
        counts.videos;

      const completed = this.state.completedResources.size;

      const percentage = this.state.chapterCompleted
        ? 100
        : total
          ? Math.min(100, Math.round((completed / total) * 100))
          : 0;

      document.querySelectorAll("[data-learning-progress-bar], [data-chapter-progress]")
        .forEach(element => { element.style.width = `${percentage}%`; });
      document.querySelectorAll("[data-learning-progress], [data-chapter-progress]")
        .forEach(element => element.setAttribute("aria-valuenow", String(percentage)));

      this.setText(
        "[data-learning-progress-percentage], [data-chapter-progress-percentage]",
        `${percentage}%`
      );

      this.emit("learning:progressupdated", {
        chapterId: this.state.chapterId,
        percentage,
        completed,
        total
      });

      return percentage;
    },

    /* -----------------------------------------------------
       EVENT BINDING
    ----------------------------------------------------- */

    bindEvents() {
      document.addEventListener("click", event => {
        const tab = event.target.closest("[data-learning-tab]");

        if (tab) {
          event.preventDefault();
          this.activateTab(tab.dataset.learningTab);
          return;
        }

        const chapterCompleteButton = event.target.closest("[data-learning-mark-complete]");
        if (chapterCompleteButton) {
          event.preventDefault();
          this.markChapterComplete();
          return;
        }

        const completeButton = event.target.closest(
          "[data-complete-resource]"
        );

        if (completeButton) {
          this.markResourceComplete(
            completeButton.dataset.completeResource,
            completeButton.dataset.resourceId
          );
          return;
        }

        const checkButton = event.target.closest("[data-check-answer]");

        if (checkButton) {
          this.checkAnswer(
            checkButton.dataset.checkAnswer,
            checkButton.dataset.questionType
          );
          return;
        }

        const revealButton = event.target.closest("[data-reveal-answer]");

        if (revealButton) {
          this.revealAnswer(revealButton.dataset.revealAnswer);
        }
      });

      document.addEventListener("change", event => {
        const answerInput = event.target.closest(
          "[data-question-answer]"
        );

        if (!answerInput) return;

        const key =
          `${answerInput.dataset.questionType}:` +
          answerInput.dataset.questionAnswer;

        this.state.answers[key] = {
          selected: Number(answerInput.value),
          correct: null
        };
        const card = answerInput.closest(".question-card");
        if (card?.dataset.answerChecked === "true") {
          card.querySelectorAll(".question-option").forEach(label => label.classList.remove("correct", "incorrect", "selected"));
          card.querySelectorAll('input[data-question-answer]').forEach(input => { input.disabled = false; });
          const feedback = card.querySelector(".question-feedback");
          if (feedback) { feedback.textContent = ""; feedback.className = "question-feedback"; }
          card.dataset.answerChecked = "false";
        }
      });

      document.addEventListener("eduvora:chapterchange", event => {
        const chapterId = event.detail && event.detail.chapterId;

        if (chapterId) {
          this.loadChapter(chapterId);
        }
      });
      window.addEventListener("eduvora:questionperformancesaved", event => {
        const row = event.detail?.questionPerformance;
        if (!row?.question_id) return;
        this.state.questionPerformance[row.question_id] = row;
        this.renderQuestionProgress();
      });
    },

    /* -----------------------------------------------------
       LOADING AND ERROR STATES
    ----------------------------------------------------- */

    showLoading(show) {
      document.querySelectorAll(this.selectors.loading)
        .forEach(element => {
          element.hidden = !show;
        });
    },

    showError(message) {
      const elements = document.querySelectorAll(this.selectors.error);

      elements.forEach(element => {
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
          <div class="learning-empty-state__icon" aria-hidden="true">
            <span>◇</span>
          </div>
          <p>${this.escapeHTML(message)}</p>
        </div>
      `;
    },

    /* -----------------------------------------------------
       SAFE CONTENT HANDLING
    ----------------------------------------------------- */

    renderSafeContent(content) {
      /*
       * Plain text is escaped.
       * Basic approved HTML is sanitized.
       * Scripts, event attributes and unsafe URLs are removed.
       */

      const template = document.createElement("template");
      template.innerHTML = String(content || "");

      const allowedTags = new Set([
        "P", "BR", "STRONG", "B", "EM", "I",
        "U", "UL", "OL", "LI", "H2", "H3",
        "H4", "BLOCKQUOTE", "CODE", "PRE",
        "SUB", "SUP", "SPAN", "DIV", "TABLE",
        "THEAD", "TBODY", "TR", "TH", "TD"
      ]);

      const cleanNode = node => {
        Array.from(node.childNodes).forEach(child => {
          if (child.nodeType === Node.COMMENT_NODE) {
            child.remove();
            return;
          }

          if (child.nodeType !== Node.ELEMENT_NODE) {
            return;
          }

          if (!allowedTags.has(child.tagName)) {
            const text = document.createTextNode(
              child.textContent || ""
            );

            child.replaceWith(text);
            return;
          }

          Array.from(child.attributes).forEach(attribute => {
            child.removeAttribute(attribute.name);
          });

          cleanNode(child);
        });
      };

      cleanNode(template.content);

      return template.innerHTML;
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

    safeURL(value) {
      try {
        const url = new URL(value, window.location.origin);

        if (
          url.protocol !== "https:" &&
          url.protocol !== "http:"
        ) {
          return "";
        }

        return url.href;
      } catch (_) {
        return "";
      }
    },

    /* -----------------------------------------------------
       DOM HELPERS
    ----------------------------------------------------- */

    getElement(selector) {
      return document.querySelector(selector);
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

      const event = new CustomEvent("eduvora:notification", {
        detail: { message, type }
      });

      document.dispatchEvent(event);
    },

    emit(name, detail = {}) {
      document.dispatchEvent(
        new CustomEvent(`eduvora:${name}`, {
          detail
        })
      );
    },

    /* -----------------------------------------------------
       PUBLIC API
    ----------------------------------------------------- */

    async refresh() {
      if (!this.state.chapterId) {
        return null;
      }

      this.state.completedResources.clear();
      this.state.answers = {};
      this.state.revealedAnswers = {};

      return this.loadChapter(this.state.chapterId);
    },

    getState() {
      return {
        examId: this.state.examId,
        subjectId: this.state.subjectId,
        chapterId: this.state.chapterId,
        chapter: this.state.chapter,
        activeTab: this.state.activeTab,
        loading: this.state.loading,
        error: this.state.error,
        resourceCounts: this.getResourceCounts(),
        progress: this.updateProgress()
      };
    },

    getResources(type) {
      const resources = {
        notes: this.state.notes,
        formulas: this.state.formulas,
        practice: this.state.practiceQuestions,
        pyq: this.state.pyqs,
        videos: this.state.videos
      };

      return resources[type] || [];
    },

    setTableName(resource, tableName) {
      if (!this.tables[resource] || !tableName) {
        return false;
      }

      this.tables[resource] = tableName;
      return true;
    },

    destroy() {
      this.state.initialized = false;
    }
  };

  /* -------------------------------------------------------
     GLOBAL EXPORTS
  ------------------------------------------------------- */

  window.EDUVORA_LEARNING = Learning;
  EDUVORA.learning = Learning;

  /* -------------------------------------------------------
     AUTO INITIALIZATION
  ------------------------------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => Learning.init(),
      { once: true }
    );
  } else {
    Learning.init();
  }

})();
