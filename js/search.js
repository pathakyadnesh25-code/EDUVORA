
"use strict";

/* =========================================================
   EDUVORA — GLOBAL SEARCH ENGINE
   File: js/search.js

   Features:
   1. Search exams and subjects.
   2. Search chapters and learning resources.
   3. Search notes and formulas.
   4. Search practice questions and PYQs.
   5. Search published mock tests.
   6. Debounced Supabase search.
   7. Keyboard navigation.
   8. Search result categories and filtering.
   9. Mobile-friendly search interface.
  10. Safe result rendering.

   Required Supabase tables:
   - subjects
   - chapters
   - chapter_learning_notes
   - chapter_learning_formulas
   - practice_questions
   - pyq_questions
   - mock_tests
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    debounceDelay: 350,
    minimumCharacters: 2,
    maximumResults: 40,
    resultsPerCategory: 8,

    tables: {
      subjects: "subjects",
      chapters: "chapters",
      notes: "chapter_learning_notes",
      formulas: "chapter_learning_formulas",
      practice: "practice_questions",
      pyqs: "pyq_questions",
      mockTests: "mock_tests"
    }
  };

  const state = {
    initialized: false,
    query: "",
    results: [],
    filteredResults: [],
    activeIndex: -1,
    activeCategory: "all",
    loading: false,
    debounceTimer: null,
    requestNumber: 0,
    input: null,
    resultsContainer: null,
    searchPanel: null
  };

  const EVENTS = {
    started: "eduvora:searchstarted",
    completed: "eduvora:searchcompleted",
    selected: "eduvora:searchselected",
    cleared: "eduvora:searchcleared",
    error: "eduvora:searcherror"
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

  function normalizeText(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, " ");
  }

  function createSearchPattern(query) {
    // Remove characters that could interfere with PostgREST
    // filter syntax. Search terms remain ordinary text.
    return normalizeText(query)
      .replace(/[,%()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getConfig() {
    return window.EDUVORA_CONFIG || EDUVORA.config || {};
  }

  function getExamCatalogue() {
    const config = getConfig();

    if (Array.isArray(config.exams)) {
      return config.exams;
    }

    if (Array.isArray(config.examList)) {
      return config.examList;
    }

    return [];
  }

  function getExamId() {
    return (
      window.EDUVORA_APP?.exam?.getCurrent?.()?.id ||
      document.querySelector("[data-current-exam]")?.dataset.currentExam ||
      null
    );
  }

  function makeResult(data) {
    return {
      id: String(data.id || ""),
      title: normalizeText(data.title || "Untitled"),
      description: normalizeText(data.description || ""),
      category: data.category || "learning",
      type: data.type || "resource",
      url: data.url || "#",
      icon: data.icon || "📄",
      examId: data.examId || null,
      subjectId: data.subjectId || null,
      chapterId: data.chapterId || null,
      source: data.source || ""
    };
  }

  function isSafeInternalUrl(url) {
    if (typeof url !== "string") return false;

    if (
      url.startsWith("/") &&
      !url.startsWith("//") &&
      !url.includes("\\")
    ) {
      return true;
    }

    try {
      const parsed = new URL(url, window.location.origin);

      return (
        parsed.origin === window.location.origin &&
        ["http:", "https:"].includes(parsed.protocol)
      );
    } catch {
      return false;
    }
  }

  function safeResultUrl(url) {
    return isSafeInternalUrl(url) ? url : "#";
  }

  function getRoute(name, fallback) {
    const routes = getConfig().routes || {};

    return routes[name] || fallback;
  }

  function buildUrl(route, params = {}) {
    const url = new URL(route, window.location.href);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });

    return safeResultUrl(url.href);
  }

  function highlightText(text, query) {
    const safeText = escapeHTML(text);
    const terms = normalizeText(query)
      .split(" ")
      .filter((term) => term.length >= 2);

    if (!terms.length) return safeText;

    const escapedTerms = terms.map((term) =>
      term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );

    const expression = new RegExp(
      `(${escapedTerms.join("|")})`,
      "gi"
    );

    return safeText.replace(
      expression,
      "<mark class=\"eduvora-search-highlight\">$1</mark>"
    );
  }

  /* =======================================================
     LOCAL EXAM SEARCH
  ======================================================= */

  function searchExams(query) {
    const lowerQuery = query.toLowerCase();

    return getExamCatalogue()
      .filter((exam) => {
        const text = [
          exam.name,
          exam.title,
          exam.description,
          exam.id
        ].join(" ").toLowerCase();

        return text.includes(lowerQuery);
      })
      .slice(0, CONFIG.resultsPerCategory)
      .map((exam) => makeResult({
        id: exam.id,
        title: exam.name || exam.title,
        description: exam.description || "Examination",
        category: "exams",
        type: "exam",
        icon: "🎓",
        url: buildUrl(
          getRoute("examinations", "examinations.html"),
          { exam: exam.id }
        ),
        examId: exam.id,
        source: "Examination catalogue"
      }));
  }

  /* =======================================================
     DATABASE SEARCH
  ======================================================= */

  async function queryTable({
    table,
    columns,
    searchColumn,
    query,
    category,
    type,
    icon,
    route,
    titleField,
    descriptionField,
    extraFilter,
    resultMapper
  }) {
    const supabase = getSupabase();

    if (!supabase) return [];

    try {
      let request = supabase
        .from(table)
        .select(columns)
        .ilike(searchColumn, `%${query}%`)
        .limit(CONFIG.resultsPerCategory);

      if (extraFilter) {
        request = extraFilter(request);
      }

      const { data, error } = await request;

      if (error) {
        console.warn(
          `[EDUVORA Search] ${table} search unavailable:`,
          error.message
        );

        return [];
      }

      return (data || []).map((row) => {
        if (resultMapper) {
          return resultMapper(row);
        }

        const title = row[titleField] || "Untitled";
        const description = descriptionField
          ? row[descriptionField] || ""
          : "";

        return makeResult({
          id: row.id,
          title,
          description,
          category,
          type,
          icon,
          url: buildUrl(route, {
            id: row.id,
            chapter: row.chapter_id,
            subject: row.subject_id
          }),
          examId: row.exam_id,
          subjectId: row.subject_id,
          chapterId: row.chapter_id,
          source: table
        });
      });
    } catch (error) {
      console.warn(
        `[EDUVORA Search] Could not search ${table}:`,
        error.message
      );

      return [];
    }
  }

  /* =======================================================
     SEARCH SUBJECTS
  ======================================================= */

  function searchSubjects(query) {
    return queryTable({
      table: CONFIG.tables.subjects,
      columns: "id,name,description,exam_id",
      searchColumn: "name",
      query,
      category: "subjects",
      type: "subject",
      icon: "📚",
      route: getRoute("subjects", "subjects.html"),
      titleField: "name",
      descriptionField: "description",
      resultMapper: (row) => makeResult({
        id: row.id,
        title: row.name,
        description: row.description || "Subject",
        category: "subjects",
        type: "subject",
        icon: "📚",
        url: buildUrl(
          getRoute("subjects", "subjects.html"),
          {
            subject: row.id,
            exam: row.exam_id
          }
        ),
        examId: row.exam_id,
        subjectId: row.id,
        source: "subjects"
      })
    });
  }

  /* =======================================================
     SEARCH CHAPTERS
  ======================================================= */

  function searchChapters(query) {
    return queryTable({
      table: CONFIG.tables.chapters,
      columns: "id,name,description,exam_id,subject_id",
      searchColumn: "name",
      query,
      category: "chapters",
      type: "chapter",
      icon: "📖",
      route: getRoute("chapter", "chapter.html"),
      titleField: "name",
      descriptionField: "description",
      resultMapper: (row) => makeResult({
        id: row.id,
        title: row.name,
        description: row.description || "Chapter",
        category: "chapters",
        type: "chapter",
        icon: "📖",
        url: buildUrl(
          getRoute("chapter", "chapter.html"),
          {
            chapter: row.id,
            exam: row.exam_id,
            subject: row.subject_id
          }
        ),
        examId: row.exam_id,
        subjectId: row.subject_id,
        chapterId: row.id,
        source: "chapters"
      })
    });
  }

  /* =======================================================
     SEARCH NOTES
  ======================================================= */

  function searchNotes(query) {
    return queryTable({
      table: CONFIG.tables.notes,
      columns: "id,title,chapter_id,content",
      searchColumn: "title",
      query,
      category: "notes",
      type: "note",
      icon: "📝",
      route: getRoute("notes", "notes.html"),
      titleField: "title",
      descriptionField: "content",
      resultMapper: (row) => makeResult({
        id: row.id,
        title: row.title,
        description: "Study notes",
        category: "notes",
        type: "note",
        icon: "📝",
        url: buildUrl(
          getRoute("notes", "notes.html"),
          {
            id: row.id,
            chapter: row.chapter_id
          }
        ),
        chapterId: row.chapter_id,
        source: "chapter_learning_notes"
      })
    });
  }

  /* =======================================================
     SEARCH FORMULAS
  ======================================================= */

  function searchFormulas(query) {
    return queryTable({
      table: CONFIG.tables.formulas,
      columns: "id,formula_name,chapter_id",
      searchColumn: "formula_name",
      query,
      category: "formulas",
      type: "formula",
      icon: "∑",
      route: getRoute("formulas", "formulas.html"),
      titleField: "formula_name",
      resultMapper: (row) => makeResult({
        id: row.id,
        title: row.formula_name,
        description: "Chapter formula",
        category: "formulas",
        type: "formula",
        icon: "∑",
        url: buildUrl(
          getRoute("formulas", "formulas.html"),
          {
            id: row.id,
            chapter: row.chapter_id
          }
        ),
        chapterId: row.chapter_id,
        source: "chapter_learning_formulas"
      })
    });
  }

  /* =======================================================
     SEARCH PRACTICE QUESTIONS
  ======================================================= */

  function searchPractice(query) {
    return queryTable({
      table: CONFIG.tables.practice,
      columns: "id,question_text,chapter_id,subject_id",
      searchColumn: "question_text",
      query,
      category: "practice",
      type: "practice",
      icon: "✍️",
      route: getRoute("practice", "practice.html"),
      titleField: "question_text",
      resultMapper: (row) => makeResult({
        id: row.id,
        title: String(row.question_text || "Practice question")
          .slice(0, 130),
        description: "Original practice question",
        category: "practice",
        type: "practice",
        icon: "✍️",
        url: buildUrl(
          getRoute("practice", "practice.html"),
          {
            question: row.id,
            chapter: row.chapter_id,
            subject: row.subject_id
          }
        ),
        subjectId: row.subject_id,
        chapterId: row.chapter_id,
        source: "practice_questions"
      })
    });
  }

  /* =======================================================
     SEARCH AUTHENTIC PYQS
  ======================================================= */

  function searchPYQs(query) {
    return queryTable({
      table: CONFIG.tables.pyqs,
      columns: "id,question_text,chapter_id,subject_id,exam_year",
      searchColumn: "question_text",
      query,
      category: "pyqs",
      type: "pyq",
      icon: "🏆",
      route: getRoute("pyq", "pyq.html"),
      titleField: "question_text",
      extraFilter: (request) => request
        .eq("is_authentic", true)
        .eq("source_verified", true)
        .gte("exam_year", 2019),
      resultMapper: (row) => makeResult({
        id: row.id,
        title: String(row.question_text || "Previous year question")
          .slice(0, 130),
        description: `Verified PYQ · ${row.exam_year || "Year unavailable"}`,
        category: "pyqs",
        type: "pyq",
        icon: "🏆",
        url: buildUrl(
          getRoute("pyq", "pyq.html"),
          {
            question: row.id,
            chapter: row.chapter_id,
            subject: row.subject_id,
            year: row.exam_year
          }
        ),
        subjectId: row.subject_id,
        chapterId: row.chapter_id,
        source: "pyq_questions"
      })
    });
  }

  /* =======================================================
     SEARCH MOCK TESTS
  ======================================================= */

  function searchMockTests(query) {
    return queryTable({
      table: CONFIG.tables.mockTests,
      columns: "id,title,description,exam_id",
      searchColumn: "title",
      query,
      category: "mock-tests",
      type: "mock-test",
      icon: "⏱️",
      route: getRoute("mockTests", "mock-tests.html"),
      titleField: "title",
      descriptionField: "description",
      extraFilter: (request) => request.eq("is_published", true),
      resultMapper: (row) => makeResult({
        id: row.id,
        title: row.title,
        description: row.description || "Published mock test",
        category: "mock-tests",
        type: "mock-test",
        icon: "⏱️",
        url: buildUrl(
          getRoute("mockTests", "mock-tests.html"),
          {
            test: row.id,
            exam: row.exam_id
          }
        ),
        examId: row.exam_id,
        source: "mock_tests"
      })
    });
  }

  /* =======================================================
     MAIN SEARCH ENGINE
  ======================================================= */

  async function search(query) {
    const cleaned = createSearchPattern(query);

    state.query = cleaned;
    state.activeIndex = -1;

    if (cleaned.length < CONFIG.minimumCharacters) {
      state.results = [];
      state.filteredResults = [];
      renderResults();
      return [];
    }

    const currentRequest = ++state.requestNumber;

    state.loading = true;
    renderLoading();

    dispatch(EVENTS.started, {
      query: cleaned
    });

    try {
      const [
        exams,
        subjects,
        chapters,
        notes,
        formulas,
        practice,
        pyqs,
        mockTests
      ] = await Promise.all([
        Promise.resolve(searchExams(cleaned)),
        searchSubjects(cleaned),
        searchChapters(cleaned),
        searchNotes(cleaned),
        searchFormulas(cleaned),
        searchPractice(cleaned),
        searchPYQs(cleaned),
        searchMockTests(cleaned)
      ]);

      // Ignore old responses when a newer search has started.
      if (currentRequest !== state.requestNumber) {
        return [];
      }

      const combined = [
        ...exams,
        ...subjects,
        ...chapters,
        ...notes,
        ...formulas,
        ...practice,
        ...pyqs,
        ...mockTests
      ];

      const unique = new Map();

      combined.forEach((item) => {
        const key = `${item.category}:${item.id}`;

        if (item.id && !unique.has(key)) {
          unique.set(key, item);
        }
      });

      state.results = Array.from(unique.values())
        .slice(0, CONFIG.maximumResults);

      applyCategoryFilter();

      dispatch(EVENTS.completed, {
        query: cleaned,
        resultCount: state.results.length
      });

      return state.results;
    } catch (error) {
      console.error("[EDUVORA Search] Search failed:", error);

      dispatch(EVENTS.error, {
        query: cleaned,
        message: error.message
      });

      state.results = [];
      state.filteredResults = [];

      return [];
    } finally {
      if (currentRequest === state.requestNumber) {
        state.loading = false;
        renderResults();
      }
    }
  }

  /* =======================================================
     CATEGORY FILTER
  ======================================================= */

  function applyCategoryFilter() {
    if (state.activeCategory === "all") {
      state.filteredResults = [...state.results];
    } else {
      state.filteredResults = state.results.filter(
        (item) => item.category === state.activeCategory
      );
    }

    state.activeIndex = -1;
  }

  function setCategory(category) {
    state.activeCategory = category || "all";

    applyCategoryFilter();
    renderResults();

    document.querySelectorAll("[data-search-category]").forEach((button) => {
      const active = button.dataset.searchCategory ===
        state.activeCategory;

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    return state.filteredResults;
  }

  /* =======================================================
     RESULT RENDERING
  ======================================================= */

  function renderLoading() {
    if (!state.resultsContainer) return;

    state.resultsContainer.innerHTML = `
      <div class="eduvora-search-loading" role="status">
        <span class="eduvora-search-spinner"></span>
        <span>Searching EDUVORA...</span>
      </div>
    `;
  }

  function renderEmpty() {
    if (!state.resultsContainer) return;

    state.resultsContainer.innerHTML = `
      <div class="eduvora-search-empty">
        <span class="eduvora-search-empty-icon">🔎</span>
        <strong>No results found</strong>
        <p>Try a different keyword or check your spelling.</p>
      </div>
    `;
  }

  function renderResults() {
    if (!state.resultsContainer) return;

    if (state.loading) {
      renderLoading();
      return;
    }

    if (state.query.length < CONFIG.minimumCharacters) {
      state.resultsContainer.innerHTML = `
        <div class="eduvora-search-empty">
          <span class="eduvora-search-empty-icon">🔍</span>
          <strong>Search EDUVORA</strong>
          <p>Find exams, chapters, notes, formulas and tests.</p>
        </div>
      `;

      return;
    }

    if (!state.filteredResults.length) {
      renderEmpty();
      return;
    }

    state.resultsContainer.innerHTML = state.filteredResults
      .map((item, index) => {
        const selected = index === state.activeIndex;

        return `
          <a
            class="eduvora-search-result ${selected ? "is-active" : ""}"
            href="${escapeHTML(safeResultUrl(item.url))}"
            data-search-result-index="${index}"
            role="option"
            aria-selected="${selected}"
          >
            <span class="eduvora-search-result-icon">
              ${escapeHTML(item.icon)}
            </span>

            <span class="eduvora-search-result-content">
              <strong>
                ${highlightText(item.title, state.query)}
              </strong>

              <small>
                ${escapeHTML(item.category.replace(/-/g, " "))}
                ${item.description
                  ? ` · ${escapeHTML(item.description.slice(0, 100))}`
                  : ""}
              </small>
            </span>

            <span class="eduvora-search-result-arrow">→</span>
          </a>
        `;
      })
      .join("");

    state.resultsContainer.querySelectorAll(
      "[data-search-result-index]"
    ).forEach((element) => {
      element.addEventListener("click", (event) => {
        const index = Number(
          element.dataset.searchResultIndex
        );

        const item = state.filteredResults[index];

        if (!item) return;

        dispatch(EVENTS.selected, {
          result: item
        });

        if (!isSafeInternalUrl(item.url)) {
          event.preventDefault();
        }
      });
    });

    if (state.activeIndex >= 0) {
      state.resultsContainer.querySelector(
        `[data-search-result-index="${state.activeIndex}"]`
      )?.scrollIntoView({
        block: "nearest"
      });
    }
  }

  /* =======================================================
     KEYBOARD NAVIGATION
  ======================================================= */

  function moveSelection(direction) {
    const total = state.filteredResults.length;

    if (!total) return;

    if (direction === "down") {
      state.activeIndex =
        (state.activeIndex + 1) % total;
    } else {
      state.activeIndex =
        state.activeIndex <= 0
          ? total - 1
          : state.activeIndex - 1;
    }

    renderResults();
  }

  function selectActiveResult() {
    const item = state.filteredResults[state.activeIndex];

    if (!item) return false;

    if (!isSafeInternalUrl(item.url)) return false;

    dispatch(EVENTS.selected, {
      result: item
    });

    window.location.href = item.url;

    return true;
  }

  function handleKeyboard(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection("down");
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection("up");
    }

    if (event.key === "Enter") {
      if (state.activeIndex >= 0) {
        event.preventDefault();
        selectActiveResult();
      }
    }

    if (event.key === "Escape") {
      closeSearch();
    }
  }

  /* =======================================================
     SEARCH INPUT
  ======================================================= */

  function handleInput(value) {
    const query = normalizeText(value);

    state.query = query;
    state.activeIndex = -1;

    clearTimeout(state.debounceTimer);

    if (query.length < CONFIG.minimumCharacters) {
      state.requestNumber += 1;
      state.loading = false;
      state.results = [];
      state.filteredResults = [];
      renderResults();
      return;
    }

    state.debounceTimer = setTimeout(() => {
      search(query);
    }, CONFIG.debounceDelay);
  }

  function clearSearch() {
    clearTimeout(state.debounceTimer);

    state.requestNumber += 1;
    state.query = "";
    state.results = [];
    state.filteredResults = [];
    state.activeIndex = -1;
    state.loading = false;

    if (state.input) {
      state.input.value = "";
    }

    renderResults();

    dispatch(EVENTS.cleared, {});
  }

  /* =======================================================
     OPEN AND CLOSE SEARCH
  ======================================================= */

  function openSearch() {
    if (state.searchPanel) {
      state.searchPanel.hidden = false;
      state.searchPanel.classList.add("is-open");
    }

    state.input?.focus();

    return true;
  }

  function closeSearch() {
    if (state.searchPanel) {
      state.searchPanel.classList.remove("is-open");
      state.searchPanel.hidden = true;
    }

    return true;
  }

  /* =======================================================
     GLOBAL SEARCH STYLES
  ======================================================= */

  function injectStyles() {
    if (document.getElementById("eduvora-search-styles")) {
      return;
    }

    const style = document.createElement("style");

    style.id = "eduvora-search-styles";

    style.textContent = `
      .eduvora-search-results {
        max-height: min(65vh, 560px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .eduvora-search-result {
        display: flex;
        align-items: center;
        gap: 13px;
        padding: 13px 15px;
        border-bottom: 1px solid rgba(255,255,255,.07);
        color: inherit;
        text-decoration: none;
        transition: background .18s ease;
      }

      .eduvora-search-result:hover,
      .eduvora-search-result.is-active {
        background: rgba(139,124,255,.13);
      }

      .eduvora-search-result-icon {
        width: 38px;
        height: 38px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        border-radius: 11px;
        background: rgba(255,255,255,.07);
        font-size: 19px;
      }

      .eduvora-search-result-content {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        flex: 1;
      }

      .eduvora-search-result-content strong {
        font-size: 13px;
        font-weight: 700;
        overflow-wrap: anywhere;
      }

      .eduvora-search-result-content small {
        color: #9da6bc;
        font-size: 11px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      .eduvora-search-result-arrow {
        color: #a7a0ff;
        font-size: 18px;
      }

      .eduvora-search-highlight {
        border-radius: 3px;
        background: rgba(139,124,255,.3);
        color: inherit;
      }

      .eduvora-search-loading,
      .eduvora-search-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 32px 20px;
        text-align: center;
        color: #aeb5c8;
      }

      .eduvora-search-empty-icon {
        font-size: 30px;
      }

      .eduvora-search-empty strong {
        color: inherit;
        font-size: 14px;
      }

      .eduvora-search-empty p {
        margin: 0;
        font-size: 12px;
      }

      .eduvora-search-spinner {
        width: 23px;
        height: 23px;
        border: 2px solid rgba(255,255,255,.15);
        border-top-color: #9b8aff;
        border-radius: 50%;
        animation: eduvora-search-spin .7s linear infinite;
      }

      @keyframes eduvora-search-spin {
        to {
          transform: rotate(360deg);
        }
      }

      .eduvora-search-panel[hidden] {
        display: none !important;
      }

      @media (prefers-reduced-motion: reduce) {
        .eduvora-search-spinner {
          animation: none;
        }

        .eduvora-search-result {
          transition: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /* =======================================================
     DOM BINDING
  ======================================================= */

  function bindSearchElements() {
    state.input = document.querySelector(
      "[data-global-search], #globalSearch"
    );

    state.resultsContainer = document.querySelector(
      "[data-search-results], #searchResults"
    );

    state.searchPanel = document.querySelector(
      "[data-search-panel], #searchPanel"
    );

    if (state.resultsContainer) {
      state.resultsContainer.classList.add(
        "eduvora-search-results"
      );
    }

    if (state.input) {
      state.input.setAttribute(
        "aria-autocomplete",
        "list"
      );

      state.input.setAttribute(
        "aria-controls",
        "eduvora-search-results-list"
      );

      state.input.addEventListener("input", () => {
        handleInput(state.input.value);
      });

      state.input.addEventListener(
        "keydown",
        handleKeyboard
      );
    }

    if (state.resultsContainer) {
      state.resultsContainer.id =
        "eduvora-search-results-list";

      state.resultsContainer.setAttribute(
        "role",
        "listbox"
      );
    }

    document.querySelectorAll(
      "[data-search-clear]"
    ).forEach((button) => {
      button.addEventListener("click", clearSearch);
    });

    document.querySelectorAll(
      "[data-search-open]"
    ).forEach((button) => {
      button.addEventListener("click", openSearch);
    });

    document.querySelectorAll(
      "[data-search-close]"
    ).forEach((button) => {
      button.addEventListener("click", closeSearch);
    });

    document.querySelectorAll(
      "[data-search-category]"
    ).forEach((button) => {
      button.addEventListener("click", () => {
        setCategory(button.dataset.searchCategory);
      });
    });

    document.querySelectorAll(
      "[data-search-form]"
    ).forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();

        const input = form.querySelector(
          "[data-global-search], input[type='search']"
        );

        if (input) {
          handleInput(input.value);
          search(input.value);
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
      query: state.query,
      loading: state.loading,
      activeCategory: state.activeCategory,
      activeIndex: state.activeIndex,
      resultCount: state.results.length,
      results: [...state.results]
    };
  }

  function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    injectStyles();
    bindSearchElements();

    console.info("[EDUVORA Search] Initialized.");

    return getState();
  }

  function destroy() {
    clearTimeout(state.debounceTimer);

    state.initialized = false;
    state.results = [];
    state.filteredResults = [];
  }

  const Search = {
    initialize,
    destroy,

    search,
    clear: clearSearch,

    open: openSearch,
    close: closeSearch,

    setCategory,
    getState,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_SEARCH = Search;
  EDUVORA.search = Search;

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
