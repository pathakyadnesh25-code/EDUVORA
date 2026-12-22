
"use strict";

/* =========================================================
   EDUVORA — STUDENT SUPPORT SYSTEM
   File: js/support.js

   Features:
   1. FAQ search and filtering.
   2. FAQ accordion.
   3. Submit student support tickets.
   4. Ticket category and priority.
   5. Student ticket history.
   6. Ticket status display.
   7. Support form validation.
   8. Secure student ownership checks.
   9. Support events.

   Expected Supabase table:
   support_tickets

   Suggested columns:
   id, student_id, subject, category,
   message, priority, status,
   created_at, updated_at

   SECURITY:
   - RLS must restrict tickets to their owner.
   - Never allow browser users to set admin responses.
   - Ticket status changes must be controlled by backend/admin.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    table: "support_tickets",

    maxSubjectLength: 150,
    minMessageLength: 10,
    maxMessageLength: 5000,

    maxTicketsPerLoad: 50,

    categories: [
      {
        id: "account",
        label: "Account and Login"
      },
      {
        id: "learning",
        label: "Learning Resources"
      },
      {
        id: "mock-test",
        label: "Mock Tests and Results"
      },
      {
        id: "payment",
        label: "Payment and Subscription"
      },
      {
        id: "technical",
        label: "Technical Issue"
      },
      {
        id: "other",
        label: "Other"
      }
    ],

    priorities: [
      {
        id: "low",
        label: "Low"
      },
      {
        id: "normal",
        label: "Normal"
      },
      {
        id: "high",
        label: "High"
      }
    ],

    statuses: [
      "open",
      "in_progress",
      "resolved",
      "closed"
    ]
  };

  const FAQS = [
    {
      id: "account-1",
      category: "account",
      question: "How do I create an EDUVORA account?",
      answer:
        "Open the registration page, enter your details, and follow the verification instructions. After successful registration, log in to access your student account."
    },
    {
      id: "account-2",
      category: "account",
      question: "What should I do if I forget my password?",
      answer:
        "Use the Forgot Password option on the login page. Enter your registered email address and follow the password reset instructions."
    },
    {
      id: "account-3",
      category: "account",
      question: "Can I update my profile?",
      answer:
        "Yes. Open your profile page to update the personal and academic information that EDUVORA allows you to edit."
    },
    {
      id: "learning-1",
      category: "learning",
      question: "Where can I find chapter notes and formulas?",
      answer:
        "Choose your examination, subject, and chapter. Available notes, formula sheets, videos, and practice resources will be displayed on the chapter learning page."
    },
    {
      id: "learning-2",
      category: "learning",
      question: "Are practice questions and PYQs different?",
      answer:
        "Yes. Original practice questions are separate from authentic Previous Year Questions. PYQs should be published only after their examination year, source, and answer have been verified."
    },
    {
      id: "learning-3",
      category: "learning",
      question: "How is my learning progress tracked?",
      answer:
        "EDUVORA is designed to track eligible study activity, completed learning topics, question attempts, and mock test performance when the relevant features and database services are available."
    },
    {
      id: "test-1",
      category: "mock-test",
      question: "How do I start a mock test?",
      answer:
        "Open the Mock Tests section, select an available test, review its instructions, and start when you are ready."
    },
    {
      id: "test-2",
      category: "mock-test",
      question: "Where can I see my mock test results?",
      answer:
        "Open your Results section to view results and analytics for tests that have been successfully submitted and graded."
    },
    {
      id: "payment-1",
      category: "payment",
      question: "How do I purchase a subscription?",
      answer:
        "Select an available subscription plan on the pricing page. Online payments will become available after EDUVORA completes secure payment integration."
    },
    {
      id: "payment-2",
      category: "payment",
      question: "What if money is deducted but my subscription is not active?",
      answer:
        "Do not make repeated payments immediately. Keep your transaction reference and submit a support ticket under Payment and Subscription so the transaction can be investigated."
    },
    {
      id: "technical-1",
      category: "technical",
      question: "What should I do if a page is not loading?",
      answer:
        "Check your internet connection, refresh the page, and try an updated browser. If the problem continues, submit a support ticket with the page name and a description of the issue."
    },
    {
      id: "technical-2",
      category: "technical",
      question: "How can I report an incorrect question or answer?",
      answer:
        "Submit a support ticket under Learning Resources. Include the examination, subject, chapter, and question reference so the content can be reviewed."
    }
  ];

  const EVENTS = {
    initialized: "eduvora:supportinitialized",
    faqOpened: "eduvora:supportfaqopened",
    ticketCreated: "eduvora:supportticketcreated",
    ticketsLoaded: "eduvora:supportticketsloaded",
    error: "eduvora:supporterror"
  };

  const state = {
    initialized: false,
    loading: false,
    submitting: false,
    faqs: [...FAQS],
    filteredFaqs: [...FAQS],
    tickets: [],
    currentCategory: "all",
    searchQuery: "",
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
      throw new Error("Support service is unavailable.");
    }

    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    if (!data?.user?.id) {
      throw new Error("Please log in to contact support.");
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

  function normalizeText(value) {
    return String(value || "").trim();
  }

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function getCategoryLabel(categoryId) {
    return (
      CONFIG.categories.find(
        (category) => category.id === categoryId
      )?.label || "Other"
    );
  }

  function showMessage(message, type = "info") {
    const containers = document.querySelectorAll(
      "[data-support-message]"
    );

    if (!containers.length) {
      if (window.EDUVORA_NOTIFICATIONS?.toast) {
        window.EDUVORA_NOTIFICATIONS.toast(message, type);
      } else {
        console.info("[EDUVORA Support]", message);
      }

      return;
    }

    containers.forEach((container) => {
      container.textContent = message;
      container.dataset.messageType = type;
      container.hidden = false;
    });
  }

  /* =======================================================
     FAQ SYSTEM
  ======================================================= */

  function getFAQs() {
    return [...state.filteredFaqs];
  }

  function filterFAQs(query = "", category = "all") {
    state.searchQuery = normalizeText(query).toLowerCase();
    state.currentCategory = category;

    state.filteredFaqs = state.faqs.filter((faq) => {
      const matchesCategory =
        category === "all" || faq.category === category;

      const searchableText =
        `${faq.question} ${faq.answer} ${faq.category}`.toLowerCase();

      const matchesSearch =
        !state.searchQuery ||
        searchableText.includes(state.searchQuery);

      return matchesCategory && matchesSearch;
    });

    renderFAQs();

    return getFAQs();
  }

  function renderFAQs() {
    const containers = document.querySelectorAll(
      "[data-faq-list], #faqList"
    );

    containers.forEach((container) => {
      if (!state.filteredFaqs.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No matching questions</h3>
            <p>Try a different search term or category.</p>
          </div>
        `;

        return;
      }

      container.innerHTML = state.filteredFaqs.map((faq) => `
        <article class="faq-item" data-faq-id="${escapeHTML(faq.id)}">
          <button
            type="button"
            class="faq-question"
            aria-expanded="false"
            aria-controls="faq-answer-${escapeHTML(faq.id)}"
            data-faq-toggle="${escapeHTML(faq.id)}"
          >
            <span>${escapeHTML(faq.question)}</span>
            <span aria-hidden="true">+</span>
          </button>

          <div
            class="faq-answer"
            id="faq-answer-${escapeHTML(faq.id)}"
            hidden
          >
            <p>${escapeHTML(faq.answer)}</p>
          </div>
        </article>
      `).join("");
    });
  }

  function toggleFAQ(faqId) {
    const button = document.querySelector(
      `[data-faq-toggle="${CSS.escape(faqId)}"]`
    );

    if (!button) return false;

    const answerId = button.getAttribute("aria-controls");
    const answer = document.getElementById(answerId);

    if (!answer) return false;

    const isOpen =
      button.getAttribute("aria-expanded") === "true";

    button.setAttribute("aria-expanded", String(!isOpen));
    answer.hidden = isOpen;

    const icon = button.querySelector(
      "[aria-hidden='true']"
    );

    if (icon) {
      icon.textContent = isOpen ? "+" : "−";
    }

    dispatch(EVENTS.faqOpened, {
      faqId,
      opened: !isOpen
    });

    return true;
  }

  function bindFAQControls() {
    document.querySelectorAll(
      "[data-faq-search]"
    ).forEach((input) => {
      if (input.dataset.supportBound === "true") return;

      input.dataset.supportBound = "true";

      input.addEventListener("input", () => {
        const category = document.querySelector(
          "[data-faq-category]"
        )?.value || "all";

        filterFAQs(input.value, category);
      });
    });

    document.querySelectorAll(
      "[data-faq-category]"
    ).forEach((select) => {
      if (select.dataset.supportBound === "true") return;

      select.dataset.supportBound = "true";

      select.addEventListener("change", () => {
        const query = document.querySelector(
          "[data-faq-search]"
        )?.value || "";

        filterFAQs(query, select.value);
      });
    });

    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-faq-toggle]");

      if (!button) return;

      toggleFAQ(button.dataset.faqToggle);
    });
  }

  /* =======================================================
     SUPPORT FORM
  ======================================================= */

  function validateTicket(input) {
    const subject = normalizeText(input.subject);
    const message = normalizeText(input.message);

    if (
      subject.length < 3 ||
      subject.length > CONFIG.maxSubjectLength
    ) {
      throw new Error(
        `Subject must contain 3–${CONFIG.maxSubjectLength} characters.`
      );
    }

    if (message.length < CONFIG.minMessageLength) {
      throw new Error(
        `Please provide at least ${CONFIG.minMessageLength} characters.`
      );
    }

    if (message.length > CONFIG.maxMessageLength) {
      throw new Error(
        `Message cannot exceed ${CONFIG.maxMessageLength} characters.`
      );
    }

    const category = CONFIG.categories.find(
      (item) => item.id === input.category
    );

    if (!category) {
      throw new Error("Please select a valid support category.");
    }

    const priority = CONFIG.priorities.find(
      (item) => item.id === input.priority
    );

    if (!priority) {
      throw new Error("Please select a valid priority.");
    }

    return {
      subject,
      message,
      category: category.id,
      priority: priority.id
    };
  }

  async function submitTicket(input) {
    if (state.submitting) {
      throw new Error("A support request is already being submitted.");
    }

    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Support service is unavailable.");
    }

    const ticket = validateTicket(input);

    state.submitting = true;

    try {
      const user = await getAuthenticatedUser();

      const payload = {
        student_id: user.id,
        subject: ticket.subject,
        category: ticket.category,
        message: ticket.message,
        priority: ticket.priority,
        status: "open"
      };

      const { data, error } = await supabase
        .from(CONFIG.table)
        .insert(payload)
        .select(
          "id,student_id,subject,category,message,priority,status,created_at,updated_at"
        )
        .single();

      if (error) throw error;

      dispatch(EVENTS.ticketCreated, {
        ticketId: data.id,
        category: data.category,
        status: data.status
      });

      showMessage(
        "Your support request has been submitted successfully.",
        "success"
      );

      await loadTickets();

      return data;
    } catch (error) {
      state.lastError = error.message;

      dispatch(EVENTS.error, {
        action: "submit-ticket",
        message: error.message
      });

      throw error;
    } finally {
      state.submitting = false;
    }
  }

  function bindSupportForm() {
    const forms = document.querySelectorAll(
      "[data-support-form], #supportForm"
    );

    forms.forEach((form) => {
      if (form.dataset.supportBound === "true") return;

      form.dataset.supportBound = "true";

      form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(form);

        const input = {
          subject: formData.get("subject"),
          category: formData.get("category"),
          priority: formData.get("priority") || "normal",
          message: formData.get("message")
        };

        const submitButton = form.querySelector(
          "[type='submit']"
        );

        if (submitButton) submitButton.disabled = true;

        try {
          await submitTicket(input);
          form.reset();
        } catch (error) {
          showMessage(error.message, "error");
        } finally {
          if (submitButton) submitButton.disabled = false;
        }
      });
    });
  }

  /* =======================================================
     LOAD STUDENT TICKETS
  ======================================================= */

  async function loadTickets() {
    const supabase = getSupabase();

    if (!supabase) {
      state.tickets = [];
      renderTickets();
      return [];
    }

    state.loading = true;

    try {
      const user = await getAuthenticatedUser();

      const { data, error } = await supabase
        .from(CONFIG.table)
        .select(
          "id,student_id,subject,category,message,priority,status,created_at,updated_at"
        )
        .eq("student_id", user.id)
        .order("created_at", { ascending: false })
        .limit(CONFIG.maxTicketsPerLoad);

      if (error) throw error;

      state.tickets = Array.isArray(data) ? data : [];

      renderTickets();

      dispatch(EVENTS.ticketsLoaded, {
        count: state.tickets.length
      });

      return [...state.tickets];
    } catch (error) {
      state.lastError = error.message;

      console.error(
        "[EDUVORA Support] Ticket loading failed:",
        error.message
      );

      state.tickets = [];
      renderTickets();

      return [];
    } finally {
      state.loading = false;
    }
  }

  /* =======================================================
     RENDER TICKET HISTORY
  ======================================================= */

  function renderTickets() {
    const containers = document.querySelectorAll(
      "[data-support-tickets], #supportTickets"
    );

    containers.forEach((container) => {
      if (!state.tickets.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No support tickets yet</h3>
            <p>Your submitted support requests will appear here.</p>
          </div>
        `;

        return;
      }

      container.innerHTML = state.tickets.map((ticket) => `
        <article class="support-ticket-card">

          <div class="support-ticket-header">
            <strong>${escapeHTML(ticket.subject)}</strong>

            <span class="support-ticket-status status-${escapeHTML(
              ticket.status
            )}">
              ${escapeHTML(
                String(ticket.status || "open").replaceAll("_", " ")
              )}
            </span>
          </div>

          <p>${escapeHTML(ticket.message)}</p>

          <div class="support-ticket-meta">
            <span>${escapeHTML(
              getCategoryLabel(ticket.category)
            )}</span>

            <span>Priority: ${escapeHTML(ticket.priority)}</span>

            <span>${escapeHTML(formatDate(ticket.created_at))}</span>
          </div>

          <span class="support-ticket-reference">
            Ticket: ${escapeHTML(ticket.id)}
          </span>

        </article>
      `).join("");
    });
  }

  /* =======================================================
     CATEGORY OPTIONS
  ======================================================= */

  function renderCategoryOptions() {
    document.querySelectorAll(
      "[data-support-category]"
    ).forEach((select) => {
      if (select.dataset.supportOptionsLoaded === "true") {
        return;
      }

      select.innerHTML = `
        <option value="">Select a category</option>
        ${CONFIG.categories.map((category) => `
          <option value="${escapeHTML(category.id)}">
            ${escapeHTML(category.label)}
          </option>
        `).join("")}
      `;

      select.dataset.supportOptionsLoaded = "true";
    });
  }

  function renderPriorityOptions() {
    document.querySelectorAll(
      "[data-support-priority]"
    ).forEach((select) => {
      if (select.dataset.supportOptionsLoaded === "true") {
        return;
      }

      select.innerHTML = CONFIG.priorities.map((priority) => `
        <option value="${escapeHTML(priority.id)}">
          ${escapeHTML(priority.label)}
        </option>
      `).join("");

      select.dataset.supportOptionsLoaded = "true";
    });
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      loading: state.loading,
      submitting: state.submitting,
      faqs: [...state.faqs],
      filteredFaqs: [...state.filteredFaqs],
      tickets: [...state.tickets],
      currentCategory: state.currentCategory,
      searchQuery: state.searchQuery,
      lastError: state.lastError
    };
  }

  async function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    renderCategoryOptions();
    renderPriorityOptions();
    renderFAQs();

    bindFAQControls();
    bindSupportForm();

    if (
      document.querySelector(
        "[data-support-tickets], #supportTickets"
      )
    ) {
      await loadTickets();
    }

    dispatch(EVENTS.initialized, {
      faqCount: state.faqs.length
    });

    console.info("[EDUVORA Support] Initialized.");

    return getState();
  }

  function destroy() {
    state.initialized = false;
  }

  const Support = {
    initialize,
    destroy,

    getFAQs,
    filterFAQs,
    renderFAQs,
    toggleFAQ,

    validateTicket,
    submitTicket,

    loadTickets,
    renderTickets,

    getState,

    config: CONFIG,
    events: EVENTS
  };

  window.EDUVORA_SUPPORT = Support;
  EDUVORA.support = Support;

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
