
"use strict";

/* =========================================================
   EDUVORA — EXAMINATION MANAGEMENT SYSTEM
   File: js/exam.js
   ========================================================= */

(function () {
  const EDUVORA = window.EDUVORA || {};
  const CONFIG = window.EDUVORA_CONFIG || {};

  const Exam = {};

  let initialized = false;
  let currentExam = null;
  let currentSubjects = [];
  let currentChapters = [];
  let searchQuery = "";
  let activeCategory = "all";

  const EXAMS = [
    {
      id: "jee-main",
      name: "JEE Main",
      category: "engineering",
      description: "Prepare for engineering entrance examinations.",
      subjects: ["Physics", "Chemistry", "Mathematics"],
      theme: "jee-main",
      icon: "⚛️"
    },
    {
      id: "jee-advanced",
      name: "JEE Advanced",
      category: "engineering",
      description: "Advanced preparation for IIT entrance examinations.",
      subjects: ["Physics", "Chemistry", "Mathematics"],
      theme: "jee-advanced",
      icon: "🚀"
    },
    {
      id: "neet-ug",
      name: "NEET UG",
      category: "medical",
      description: "Prepare for medical entrance examinations.",
      subjects: ["Physics", "Chemistry", "Biology"],
      theme: "neet-ug",
      icon: "🧬"
    },
    {
      id: "mht-cet-pcm",
      name: "MHT-CET PCM",
      category: "engineering",
      description: "Maharashtra engineering entrance preparation.",
      subjects: ["Physics", "Chemistry", "Mathematics"],
      theme: "mht-cet-pcm",
      icon: "📐"
    },
    {
      id: "mht-cet-pcb",
      name: "MHT-CET PCB",
      category: "medical",
      description: "Maharashtra PCB entrance preparation.",
      subjects: ["Physics", "Chemistry", "Biology"],
      theme: "mht-cet-pcb",
      icon: "🔬"
    },
    {
      id: "maharashtra-board",
      name: "Maharashtra Board",
      category: "school",
      description: "Maharashtra State Board curriculum.",
      subjects: [],
      theme: "maharashtra-board",
      icon: "📚"
    },
    {
      id: "cbse",
      name: "CBSE",
      category: "school",
      description: "Central Board of Secondary Education.",
      subjects: [],
      theme: "cbse",
      icon: "🎓"
    },
    {
      id: "icse",
      name: "ICSE",
      category: "school",
      description: "Indian Certificate of Secondary Education.",
      subjects: [],
      theme: "icse",
      icon: "📖"
    }
  ];

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */

  function $(selector, parent = document) {
    return parent.querySelector(selector);
  }

  function $$(selector, parent = document) {
    return Array.from(parent.querySelectorAll(selector));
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

  function notify(message, type = "info") {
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

  function getClient() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      null
    );
  }

  function getExamDefinition(examId) {
    const configured =
      typeof EDUVORA.helpers?.getExam === "function"
        ? EDUVORA.helpers.getExam(examId)
        : typeof CONFIG.getExam === "function"
          ? CONFIG.getExam(examId)
          : null;

    const local = EXAMS.find(item => item.id === examId);

    return configured
      ? { ...local, ...configured }
      : local || null;
  }

  function getAllExams() {
    const configured = Array.isArray(CONFIG.examinations)
      ? CONFIG.examinations
      : Array.isArray(CONFIG.exams)
        ? CONFIG.exams
        : [];

    if (!configured.length) return EXAMS;

    return configured
      .filter(item => item.active !== false)
      .map(item => ({
        ...(EXAMS.find(exam => exam.id === item.id) || {}),
        ...item
      }));
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  /* ---------------------------------------------------------
     EXAM CATALOGUE
  --------------------------------------------------------- */

  Exam.getAll = function () {
    return getAllExams();
  };

  Exam.getById = function (examId) {
    return getExamDefinition(examId);
  };

  Exam.getCurrent = function () {
    return currentExam;
  };

  Exam.getSubjects = function () {
    return [...currentSubjects];
  };

  Exam.getChapters = function () {
    return [...currentChapters];
  };

  /* ---------------------------------------------------------
     EXAM SELECTION
  --------------------------------------------------------- */

  Exam.select = async function (examId) {
    const exam = getExamDefinition(examId);

    if (!exam) {
      throw new Error("The selected examination is unavailable.");
    }

    currentExam = exam;
    currentSubjects = [];
    currentChapters = [];

    if (window.EDUVORA_APP?.exam) {
      window.EDUVORA_APP.exam.select(exam.id);
    }

    if (window.EDUVORA3D?.setExamTheme) {
      window.EDUVORA3D.setExamTheme(
        exam.theme || exam.id
      );
    }

    renderSelectedExam(exam);

    dispatch("eduvora:examselected", {
      exam,
      examId: exam.id
    });

    await Exam.loadSubjects(exam.id);

    return exam;
  };

  function renderSelectedExam(exam) {
    $$("[data-selected-exam-name]").forEach(element => {
      element.textContent = exam.name;
    });

    $$("[data-selected-exam-description]").forEach(element => {
      element.textContent = exam.description || "";
    });

    $$("[data-exam-id]").forEach(element => {
      const selected = element.dataset.examId === exam.id;

      element.classList.toggle("is-selected", selected);

      if (element.matches("button, [role='button']")) {
        element.setAttribute(
          "aria-pressed",
          String(selected)
        );
      }
    });
  }

  /* ---------------------------------------------------------
     EXAM CARDS
  --------------------------------------------------------- */

  Exam.renderCards = function (container, exams = getAllExams()) {
    const target = typeof container === "string"
      ? $(container)
      : container;

    if (!target) return;

    target.innerHTML = exams.map(exam => `
      <article class="exam-card" data-exam-card="${escapeHTML(exam.id)}">
        <div class="exam-card-icon" aria-hidden="true">
          ${escapeHTML(exam.icon || "📘")}
        </div>

        <div class="exam-card-content">
          <span class="exam-category">
            ${escapeHTML(exam.category || "Examination")}
          </span>

          <h3>${escapeHTML(exam.name)}</h3>

          <p>${escapeHTML(exam.description || "")}</p>

          <button
            type="button"
            class="btn btn-primary exam-select-button"
            data-select-exam="${escapeHTML(exam.id)}"
          >
            Explore examination
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `).join("");

    $$("[data-select-exam]", target).forEach(button => {
      button.addEventListener("click", async () => {
        try {
          button.disabled = true;

          const id = button.dataset.selectExam;

          await Exam.select(id);

          const destination =
            `subjects.html?exam=${encodeURIComponent(id)}`;

          window.location.href = destination;
        } catch (error) {
          notify(error.message, "error");
        } finally {
          button.disabled = false;
        }
      });
    });
  };

  /* ---------------------------------------------------------
     EXAM CATEGORY FILTER
  --------------------------------------------------------- */

  Exam.filter = function (category) {
    activeCategory = category || "all";

    const exams = getAllExams().filter(exam => {
      const categoryMatches =
        activeCategory === "all" ||
        exam.category === activeCategory;

      const searchMatches =
        !searchQuery ||
        normalize(exam.name).includes(searchQuery) ||
        normalize(exam.description).includes(searchQuery);

      return categoryMatches && searchMatches;
    });

    const container = $("[data-exam-list], #examList");

    if (container) {
      Exam.renderCards(container, exams);
    }

    $$("[data-exam-filter]").forEach(button => {
      const active =
        button.dataset.examFilter === activeCategory;

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    return exams;
  };

  function bindFilters() {
    $$("[data-exam-filter]").forEach(button => {
      button.addEventListener("click", () => {
        Exam.filter(button.dataset.examFilter);
      });
    });

    const search = $("[data-exam-search]");

    if (search) {
      search.addEventListener("input", () => {
        searchQuery = normalize(search.value);
        Exam.filter(activeCategory);
      });
    }
  }

  /* ---------------------------------------------------------
     LOAD SUBJECTS
  --------------------------------------------------------- */

  Exam.loadSubjects = async function (examId) {
    const client = getClient();

    if (!client?.from) {
      const exam = getExamDefinition(examId);

      currentSubjects = (exam?.subjects || []).map(
        (name, index) => ({
          id: null,
          name,
          subject_name: name,
          subject_order: index + 1,
          exam_id: examId
        })
      );

      renderSubjects(currentSubjects);

      return currentSubjects;
    }

    try {
      // Examination links use the public slug (for example "jee-main"),
      // while subjects.exam_id stores the UUID from public.exams.
      let examUuid = examId;

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(examId));

      if (!isUuid) {
        const { data: examRecord, error: examError } = await client
          .from("exams")
          .select("id")
          .eq("slug", examId)
          .maybeSingle();

        if (examError) throw examError;
        if (!examRecord?.id) {
          throw new Error("The selected examination is not available in the database.");
        }
        examUuid = examRecord.id;
      }

      const { data, error } = await client
        .from("subjects")
        .select("*")
        .eq("exam_id", examUuid)
        .order("display_order", { ascending: true });

      if (error) throw error;

      currentSubjects = data || [];

      renderSubjects(currentSubjects);

      dispatch("eduvora:subjectsloaded", {
        examId,
        subjects: currentSubjects
      });

      return currentSubjects;
    } catch (error) {
      console.error("EDUVORA subject loading:", error);

      const exam = getExamDefinition(examId);

      currentSubjects = (exam?.subjects || []).map(
        (name, index) => ({
          id: null,
          name,
          subject_name: name,
          subject_order: index + 1,
          exam_id: examId
        })
      );

      renderSubjects(currentSubjects);

      return currentSubjects;
    }
  };

  /* ---------------------------------------------------------
     RENDER SUBJECTS
  --------------------------------------------------------- */

  function renderSubjects(subjects) {
    const container = $(
      "[data-subject-list], #subjectList"
    );

    if (!container) return;

    if (!subjects.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Subjects are being prepared</h3>
          <p>Subject information for this examination will appear here when published.</p>
        </div>
      `;

      return;
    }

    container.innerHTML = subjects.map((subject, index) => {
      const name =
        subject.subject_name ||
        subject.name ||
        "Subject";

      return `
        <article class="subject-card">
          <div class="subject-card-number">
            ${String(index + 1).padStart(2, "0")}
          </div>

          <div class="subject-card-content">
            <h3>${escapeHTML(name)}</h3>
            <p>Explore chapters, notes, formulas and practice.</p>
          </div>

          <a
            class="btn btn-secondary"
            href="chapters.html?exam=${encodeURIComponent(currentExam?.id || "")}&subject=${encodeURIComponent(subject.id || "")}&subjectName=${encodeURIComponent(name)}"
          >
            View chapters
          </a>
        </article>
      `;
    }).join("");
  }

  /* ---------------------------------------------------------
     LOAD CHAPTERS
  --------------------------------------------------------- */

  Exam.loadChapters = async function (subjectId) {
    const client = getClient();

    if (!client?.from) {
      currentChapters = [];
      renderChapters([]);
      return [];
    }

    try {
      const { data, error } = await client
        .from("chapters")
        .select("*")
        .eq("subject_id", subjectId)
        .order("chapter_number", { ascending: true });

      if (error) throw error;

      currentChapters = data || [];

      renderChapters(currentChapters);

      dispatch("eduvora:chaptersloaded", {
        subjectId,
        chapters: currentChapters
      });

      return currentChapters;
    } catch (error) {
      console.error("EDUVORA chapter loading:", error);

      currentChapters = [];
      renderChapters([]);

      notify("Unable to load chapters. Please try again.", "error");

      return [];
    }
  };

  /* ---------------------------------------------------------
     RENDER CHAPTERS
  --------------------------------------------------------- */

  function renderChapters(chapters) {
    const container = $(
      "[data-chapter-list], #chapterList"
    );

    if (!container) return;

    if (!chapters.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No published chapters found</h3>
          <p>Please check again later.</p>
        </div>
      `;

      return;
    }

    container.innerHTML = chapters.map((chapter, index) => {
      const title =
        chapter.chapter_name ||
        chapter.name ||
        chapter.title ||
        `Chapter ${index + 1}`;

      const chapterId = chapter.id;

      return `
        <article class="chapter-card">
          <div class="chapter-number">
            ${String(
              chapter.chapter_number || index + 1
            ).padStart(2, "0")}
          </div>

          <div class="chapter-details">
            <h3>${escapeHTML(title)}</h3>
            <span>
              ${escapeHTML(chapter.description || "Learning resources available")}
            </span>
          </div>

          <a
            href="notes.html?chapter=${encodeURIComponent(chapterId)}"
            class="btn btn-primary"
          >
            Start learning
          </a>
        </article>
      `;
    }).join("");
  }

  /* ---------------------------------------------------------
     SUBJECT AND CHAPTER PAGE INITIALIZATION
  --------------------------------------------------------- */

  async function initializeSubjectPage() {
    const params = new URLSearchParams(location.search);

    const examId = params.get("exam");

    if (!examId) {
      const saved =
        window.EDUVORA_APP?.exam?.getSelected();

      if (saved) {
        await Exam.select(saved);
      }

      return;
    }

    await Exam.select(examId);
  }

  async function initializeChapterPage() {
    const params = new URLSearchParams(location.search);

    const subjectId = params.get("subject");

    if (!subjectId) {
      notify("Select a subject to view its chapters.", "warning");
      return;
    }

    const examId = params.get("exam");

    if (examId) {
      currentExam = getExamDefinition(examId);
    }

    await Exam.loadChapters(subjectId);
  }

  /* ---------------------------------------------------------
     EXAM INFORMATION
  --------------------------------------------------------- */

  Exam.getInformation = function (examId) {
    const exam = getExamDefinition(examId);

    if (!exam) return null;

    return {
      id: exam.id,
      name: exam.name,
      category: exam.category,
      description: exam.description,
      theme: exam.theme,
      subjects: exam.subjects || []
    };
  };

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  Exam.init = async function () {
    if (initialized) return;

    initialized = true;

    const examContainer = $(
      "[data-exam-list], #examList"
    );

    if (examContainer) {
      Exam.renderCards(examContainer);
    }

    bindFilters();

    const page = location.pathname
      .split("/")
      .pop();

    if (page === "subjects.html") {
      await initializeSubjectPage();
    }

    if (page === "chapter.html") {
      await initializeChapterPage();
    }

    const selectedExam =
      window.EDUVORA_APP?.exam?.getSelected();

    if (
      selectedExam &&
      !currentExam &&
      page !== "subjects.html" &&
      page !== "chapter.html"
    ) {
      currentExam = getExamDefinition(selectedExam);
    }

    dispatch("eduvora:examready", {
      currentExam,
      exams: getAllExams()
    });
  };

  Exam.destroy = function () {
    initialized = false;
  };

  /* ---------------------------------------------------------
     PUBLIC API
  --------------------------------------------------------- */

  EDUVORA.exam = Exam;

  window.EDUVORA = EDUVORA;
  window.EDUVORA_EXAM = Exam;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", Exam.init, {
      once: true
    });
  } else {
    Exam.init();
  }

})();
