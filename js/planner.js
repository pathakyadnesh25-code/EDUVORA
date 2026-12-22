
"use strict";

/* =========================================================
   EDUVORA — STUDENT STUDY PLANNER
   File: js/planner.js

   Features:
   - Daily and weekly study planning
   - Add, edit, complete and delete tasks
   - Subject, chapter and exam association
   - Task priorities
   - Planned study duration
   - Daily completion percentage
   - Upcoming and overdue task lists
   - Supabase persistence
   - Dashboard event integration

   Expected Supabase table: student_study_plans

   Expected columns:
   id, student_id, title, description, exam_id,
   subject_id, chapter_id, planned_date, start_time,
   duration_minutes, priority, status, completed_at,
   created_at, updated_at

   These columns and their RLS policies will be
   configured in the database setup stage.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    table: "student_study_plans",
    defaultDuration: 60,
    maximumTitleLength: 150,
    maximumDescriptionLength: 2000,
    refreshInterval: 60000
  };

  const EVENTS = {
    loaded: "eduvora:plannerloaded",
    created: "eduvora:plantaskcreated",
    updated: "eduvora:plantaskupdated",
    deleted: "eduvora:plantaskdeleted",
    completed: "eduvora:plantaskcompleted",
    changed: "eduvora:plannerchanged",
    error: "eduvora:plannererror"
  };

  const state = {
    initialized: false,
    userId: null,
    tasks: [],
    selectedDate: getDateKey(new Date()),
    weekOffset: 0,
    view: "day",
    loading: false,
    saving: false,
    editingId: null,
    refreshTimer: null
  };

  /* =======================================================
     HELPERS
  ======================================================= */

  function getSupabase() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      window.studyverseSupabase ||
      null
    );
  }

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

  function getDateKey(date) {
    const value = new Date(date);

    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function parseDate(dateString) {
    if (!dateString) return null;

    const parts = String(dateString).split("-").map(Number);

    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return null;
    }

    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function today() {
    return getDateKey(new Date());
  }

  function addDays(dateString, amount) {
    const date = parseDate(dateString);

    if (!date) return today();

    date.setDate(date.getDate() + amount);

    return getDateKey(date);
  }

  function startOfWeek(dateString) {
    const date = parseDate(dateString);

    if (!date) return today();

    const day = date.getDay();
    const difference = day === 0 ? -6 : 1 - day;

    date.setDate(date.getDate() + difference);

    return getDateKey(date);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return map[char];
    });
  }

  function safeNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
  }

  function formatDuration(minutes) {
    const value = Math.max(0, Math.floor(safeNumber(minutes)));

    if (value >= 60) {
      const hours = Math.floor(value / 60);
      const remaining = value % 60;

      return remaining
        ? `${hours}h ${remaining}m`
        : `${hours}h`;
    }

    return `${value} min`;
  }

  function formatDate(dateString, options = {}) {
    const date = parseDate(dateString);

    if (!date) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: options.year ? "numeric" : undefined,
      weekday: options.weekday ? "short" : undefined
    });
  }

  function getDateLabel(dateString) {
    if (dateString === today()) return "Today";

    if (dateString === addDays(today(), 1)) return "Tomorrow";

    if (dateString === addDays(today(), -1)) return "Yesterday";

    return formatDate(dateString, {
      weekday: true
    });
  }

  function getStatus(task) {
    return task.status || (task.completed_at ? "completed" : "pending");
  }

  function isCompleted(task) {
    return getStatus(task) === "completed";
  }

  function isOverdue(task) {
    return (
      !isCompleted(task) &&
      task.planned_date < today()
    );
  }

  function getPriorityLabel(priority) {
    const values = {
      high: "High",
      medium: "Medium",
      low: "Low"
    };

    return values[priority] || "Medium";
  }

  function getCurrentUserId() {
    return state.userId;
  }

  async function resolveUser() {
    const supabase = getSupabase();

    if (!supabase || !supabase.auth) return null;

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data?.user) return null;

      return data.user;
    } catch (error) {
      console.error("[EDUVORA Planner] Auth error:", error);
      return null;
    }
  }

  function getElement(selector) {
    return document.querySelector(selector);
  }

  function getFormValue(form, name) {
    const field = form.elements.namedItem(name);

    return field ? String(field.value || "").trim() : "";
  }

  function showMessage(message, type = "info") {
    const containers = document.querySelectorAll(
      "[data-planner-message]"
    );

    containers.forEach((container) => {
      container.textContent = message;
      container.dataset.type = type;
      container.hidden = false;

      if (type !== "error") {
        setTimeout(() => {
          container.hidden = true;
        }, 4000);
      }
    });
  }

  /* =======================================================
     DATABASE ACCESS
  ======================================================= */

  async function loadTasks(options = {}) {
    const supabase = getSupabase();

    if (!supabase || !state.userId) {
      state.tasks = [];
      render();
      return [];
    }

    if (state.loading) return state.tasks;

    state.loading = true;
    renderLoading();

    try {
      let query = supabase
        .from(CONFIG.table)
        .select("*")
        .eq("student_id", state.userId)
        .order("planned_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (options.from) {
        query = query.gte("planned_date", options.from);
      }

      if (options.to) {
        query = query.lte("planned_date", options.to);
      }

      const { data, error } = await query;

      if (error) throw error;

      state.tasks = Array.isArray(data) ? data : [];

      render();

      dispatch(EVENTS.loaded, {
        count: state.tasks.length
      });

      return state.tasks;
    } catch (error) {
      console.error("[EDUVORA Planner] Load failed:", error);

      showMessage(
        "Unable to load your study plan. Please try again.",
        "error"
      );

      dispatch(EVENTS.error, {
        operation: "load",
        message: error.message
      });

      return [];
    } finally {
      state.loading = false;
    }
  }

  function validateTask(data) {
    if (!data.title) {
      return "Please enter a task title.";
    }

    if (data.title.length > CONFIG.maximumTitleLength) {
      return `Task title must be ${CONFIG.maximumTitleLength} characters or fewer.`;
    }

    if (
      data.description &&
      data.description.length > CONFIG.maximumDescriptionLength
    ) {
      return "Description is too long.";
    }

    if (!data.planned_date || !parseDate(data.planned_date)) {
      return "Please select a valid study date.";
    }

    if (
      data.duration_minutes < 1 ||
      data.duration_minutes > 1440
    ) {
      return "Study duration must be between 1 and 1440 minutes.";
    }

    if (!["low", "medium", "high"].includes(data.priority)) {
      return "Please select a valid priority.";
    }

    return null;
  }

  function buildTaskPayload(data) {
    const payload = {
      student_id: state.userId,
      title: data.title,
      description: data.description || null,
      exam_id: data.exam_id || null,
      subject_id: data.subject_id || null,
      chapter_id: data.chapter_id || null,
      planned_date: data.planned_date,
      start_time: data.start_time || null,
      duration_minutes: data.duration_minutes,
      priority: data.priority,
      status: data.status || "pending",
      updated_at: new Date().toISOString()
    };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) {
        delete payload[key];
      }
    });

    return payload;
  }

  async function createTask(data) {
    const supabase = getSupabase();

    if (!supabase || !state.userId) {
      showMessage("Please sign in to save your study plan.", "error");
      return {
        success: false,
        message: "Authentication required."
      };
    }

    const errorMessage = validateTask(data);

    if (errorMessage) {
      showMessage(errorMessage, "error");

      return {
        success: false,
        message: errorMessage
      };
    }

    if (state.saving) {
      return {
        success: false,
        message: "Please wait for the current save to finish."
      };
    }

    state.saving = true;

    try {
      const payload = buildTaskPayload(data);

      const { data: inserted, error } = await supabase
        .from(CONFIG.table)
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      state.tasks.push(inserted);

      render();

      dispatch(EVENTS.created, {
        task: inserted
      });

      dispatch(EVENTS.changed, {
        action: "created",
        task: inserted
      });

      showMessage("Study task added successfully.", "success");

      return {
        success: true,
        data: inserted
      };
    } catch (error) {
      console.error("[EDUVORA Planner] Create failed:", error);

      showMessage(
        "Unable to save the task. Please try again.",
        "error"
      );

      dispatch(EVENTS.error, {
        operation: "create",
        message: error.message
      });

      return {
        success: false,
        message: error.message
      };
    } finally {
      state.saving = false;
    }
  }

  async function updateTask(taskId, changes) {
    const supabase = getSupabase();

    if (!supabase || !state.userId || !taskId) {
      return {
        success: false,
        message: "Unable to update this task."
      };
    }

    const existing = state.tasks.find(
      (task) => String(task.id) === String(taskId)
    );

    if (!existing) {
      return {
        success: false,
        message: "Task not found."
      };
    }

    const merged = {
      ...existing,
      ...changes
    };

    const validationError = validateTask({
      title: String(merged.title || "").trim(),
      description: String(merged.description || "").trim(),
      planned_date: merged.planned_date,
      duration_minutes: safeNumber(merged.duration_minutes),
      priority: merged.priority
    });

    if (validationError) {
      showMessage(validationError, "error");

      return {
        success: false,
        message: validationError
      };
    }

    try {
      const payload = buildTaskPayload(merged);

      const { data, error } = await supabase
        .from(CONFIG.table)
        .update(payload)
        .eq("id", taskId)
        .eq("student_id", state.userId)
        .select()
        .single();

      if (error) throw error;

      state.tasks = state.tasks.map((task) =>
        String(task.id) === String(taskId) ? data : task
      );

      render();

      dispatch(EVENTS.updated, {
        task: data
      });

      dispatch(EVENTS.changed, {
        action: "updated",
        task: data
      });

      return {
        success: true,
        data
      };
    } catch (error) {
      console.error("[EDUVORA Planner] Update failed:", error);

      showMessage("Unable to update this task.", "error");

      return {
        success: false,
        message: error.message
      };
    }
  }

  async function completeTask(taskId) {
    const task = state.tasks.find(
      (item) => String(item.id) === String(taskId)
    );

    if (!task) {
      return {
        success: false,
        message: "Task not found."
      };
    }

    if (isCompleted(task)) {
      return {
        success: true,
        data: task
      };
    }

    const result = await updateTask(taskId, {
      status: "completed",
      completed_at: new Date().toISOString()
    });

    if (result.success) {
      dispatch(EVENTS.completed, {
        task: result.data
      });

      showMessage("Task marked as completed.", "success");
    }

    return result;
  }

  async function reopenTask(taskId) {
    const result = await updateTask(taskId, {
      status: "pending",
      completed_at: null
    });

    if (result.success) {
      showMessage("Task moved back to pending.", "success");
    }

    return result;
  }

  async function deleteTask(taskId) {
    const supabase = getSupabase();

    if (!supabase || !state.userId || !taskId) {
      return {
        success: false,
        message: "Unable to delete this task."
      };
    }

    const task = state.tasks.find(
      (item) => String(item.id) === String(taskId)
    );

    if (!task) {
      return {
        success: false,
        message: "Task not found."
      };
    }

    try {
      const { error } = await supabase
        .from(CONFIG.table)
        .delete()
        .eq("id", taskId)
        .eq("student_id", state.userId);

      if (error) throw error;

      state.tasks = state.tasks.filter(
        (item) => String(item.id) !== String(taskId)
      );

      render();

      dispatch(EVENTS.deleted, {
        taskId,
        task
      });

      dispatch(EVENTS.changed, {
        action: "deleted",
        taskId
      });

      showMessage("Study task deleted.", "success");

      return {
        success: true
      };
    } catch (error) {
      console.error("[EDUVORA Planner] Delete failed:", error);

      showMessage("Unable to delete this task.", "error");

      return {
        success: false,
        message: error.message
      };
    }
  }

  /* =======================================================
     PLAN CALCULATIONS
  ======================================================= */

  function getTasksForDate(dateString) {
    return state.tasks
      .filter((task) => task.planned_date === dateString)
      .sort((a, b) => {
        const timeA = a.start_time || "23:59";
        const timeB = b.start_time || "23:59";

        return timeA.localeCompare(timeB);
      });
  }

  function getTasksForWeek(dateString = state.selectedDate) {
    const start = startOfWeek(dateString);
    const dates = [];

    for (let i = 0; i < 7; i += 1) {
      const date = addDays(start, i);

      dates.push({
        date,
        label: formatDate(date, {
          weekday: true
        }),
        tasks: getTasksForDate(date)
      });
    }

    return dates;
  }

  function getSummary(tasks = state.tasks) {
    const total = tasks.length;

    const completed = tasks.filter(isCompleted).length;

    const pending = total - completed;

    const plannedMinutes = tasks.reduce(
      (sum, task) => sum + safeNumber(task.duration_minutes),
      0
    );

    const completedMinutes = tasks
      .filter(isCompleted)
      .reduce(
        (sum, task) => sum + safeNumber(task.duration_minutes),
        0
      );

    const percentage = total
      ? Math.round((completed / total) * 100)
      : 0;

    return {
      total,
      completed,
      pending,
      plannedMinutes,
      completedMinutes,
      percentage
    };
  }

  function getOverdueTasks() {
    return state.tasks.filter(isOverdue);
  }

  function getUpcomingTasks() {
    return state.tasks
      .filter((task) => {
        return (
          !isCompleted(task) &&
          task.planned_date >= today()
        );
      })
      .sort((a, b) => {
        const dateCompare = a.planned_date.localeCompare(
          b.planned_date
        );

        if (dateCompare !== 0) return dateCompare;

        return String(a.start_time || "23:59").localeCompare(
          String(b.start_time || "23:59")
        );
      });
  }

  /* =======================================================
     TASK RENDERING
  ======================================================= */

  function renderLoading() {
    document.querySelectorAll(
      "[data-planner-list]"
    ).forEach((container) => {
      container.innerHTML = `
        <div class="planner-loading" role="status">
          Loading your study plan...
        </div>
      `;
    });
  }

  function renderEmpty(container, message) {
    container.innerHTML = `
      <div class="planner-empty">
        <div class="planner-empty-icon" aria-hidden="true">📚</div>
        <h3>No study tasks yet</h3>
        <p>${escapeHTML(message)}</p>
      </div>
    `;
  }

  function renderTask(task) {
    const completed = isCompleted(task);
    const overdue = isOverdue(task);

    const status = completed
      ? "completed"
      : overdue
        ? "overdue"
        : "pending";

    const timeLabel = task.start_time
      ? escapeHTML(String(task.start_time).slice(0, 5))
      : "Any time";

    const priority = getPriorityLabel(task.priority);

    return `
      <article
        class="planner-task planner-task-${status}"
        data-planner-task="${escapeHTML(task.id)}"
      >
        <div class="planner-task-check">
          <button
            type="button"
            class="planner-complete-button"
            data-planner-complete="${escapeHTML(task.id)}"
            aria-label="${completed ? "Reopen" : "Complete"} ${escapeHTML(task.title)}"
            aria-pressed="${completed ? "true" : "false"}"
          >
            ${completed ? "✓" : ""}
          </button>
        </div>

        <div class="planner-task-content">
          <h3>${escapeHTML(task.title)}</h3>

          ${
            task.description
              ? `<p>${escapeHTML(task.description)}</p>`
              : ""
          }

          <div class="planner-task-meta">
            <span>${timeLabel}</span>
            <span>${formatDuration(task.duration_minutes)}</span>
            <span class="planner-priority planner-priority-${escapeHTML(task.priority || "medium")}">
              ${priority} priority
            </span>
            ${
              overdue
                ? '<span class="planner-overdue-label">Overdue</span>'
                : ""
            }
          </div>
        </div>

        <div class="planner-task-actions">
          <button
            type="button"
            data-planner-edit="${escapeHTML(task.id)}"
            aria-label="Edit task"
            title="Edit task"
          >Edit</button>

          <button
            type="button"
            data-planner-delete="${escapeHTML(task.id)}"
            aria-label="Delete task"
            title="Delete task"
          >Delete</button>
        </div>
      </article>
    `;
  }

  function renderTaskList(container, tasks, emptyMessage) {
    if (!tasks.length) {
      renderEmpty(container, emptyMessage);
      return;
    }

    container.innerHTML = tasks.map(renderTask).join("");
  }

  /* =======================================================
     WEEK VIEW
  ======================================================= */

  function renderWeek() {
    const container = getElement("[data-planner-week]");

    if (!container) return;

    const days = getTasksForWeek(state.selectedDate);

    container.innerHTML = days.map((day) => {
      const summary = getSummary(day.tasks);

      return `
        <section
          class="planner-week-day ${day.date === today() ? "is-today" : ""} ${day.date === state.selectedDate ? "is-selected" : ""}"
          data-planner-date="${day.date}"
        >
          <button
            type="button"
            class="planner-week-day-heading"
            data-planner-select-date="${day.date}"
          >
            <span>${escapeHTML(day.label)}</span>
            <strong>${day.date.slice(-2)}</strong>
            <small>${day.tasks.length} tasks</small>
          </button>

          <div class="planner-week-day-progress">
            <div style="width:${summary.percentage}%"></div>
          </div>

          <div class="planner-week-day-tasks">
            ${
              day.tasks.length
                ? day.tasks.slice(0, 3).map((task) => `
                    <button
                      type="button"
                      class="planner-week-task ${isCompleted(task) ? "is-completed" : ""}"
                      data-planner-select-date="${day.date}"
                    >
                      ${escapeHTML(task.title)}
                    </button>
                  `).join("")
                : '<span class="planner-week-no-task">No tasks</span>'
            }
          </div>
        </section>
      `;
    }).join("");
  }

  /* =======================================================
     SUMMARY AND MAIN RENDER
  ======================================================= */

  function updateSummaryUI(tasks) {
    const summary = getSummary(tasks);

    const values = {
      total: summary.total,
      completed: summary.completed,
      pending: summary.pending,
      plannedMinutes: summary.plannedMinutes,
      completedMinutes: summary.completedMinutes,
      percentage: summary.percentage
    };

    Object.entries(values).forEach(([key, value]) => {
      document.querySelectorAll(
        `[data-planner-stat="${key}"]`
      ).forEach((element) => {
        element.textContent = key.includes("Minutes")
          ? formatDuration(value)
          : String(value);
      });
    });

    document.querySelectorAll(
      "[data-planner-progress]"
    ).forEach((element) => {
      if (element.tagName === "PROGRESS") {
        element.value = summary.percentage;
      } else {
        element.style.width = `${summary.percentage}%`;
      }

      element.setAttribute(
        "aria-valuenow",
        String(summary.percentage)
      );
    });
  }

  function render() {
    const selectedTasks = getTasksForDate(state.selectedDate);

    const selectedList = getElement(
      "[data-planner-list]"
    );

    if (selectedList) {
      renderTaskList(
        selectedList,
        selectedTasks,
        "Add your first study task for this day."
      );
    }

    const upcomingList = getElement(
      "[data-planner-upcoming]"
    );

    if (upcomingList) {
      renderTaskList(
        upcomingList,
        getUpcomingTasks().slice(0, 8),
        "No upcoming study tasks."
      );
    }

    const overdueList = getElement(
      "[data-planner-overdue]"
    );

    if (overdueList) {
      renderTaskList(
        overdueList,
        getOverdueTasks(),
        "You have no overdue tasks."
      );
    }

    const dateLabel = getElement(
      "[data-planner-selected-date]"
    );

    if (dateLabel) {
      dateLabel.textContent = getDateLabel(state.selectedDate);
    }

    const dateInput = getElement(
      "[data-planner-date-input]"
    );

    if (dateInput && dateInput.value !== state.selectedDate) {
      dateInput.value = state.selectedDate;
    }

    updateSummaryUI(selectedTasks);
    renderWeek();

    dispatch(EVENTS.changed, {
      selectedDate: state.selectedDate,
      summary: getSummary(selectedTasks)
    });
  }

  /* =======================================================
     FORM HANDLING
  ======================================================= */

  function resetForm(form) {
    form.reset();

    state.editingId = null;

    const title = form.querySelector(
      "[data-planner-form-title]"
    );

    if (title) {
      title.textContent = "Add Study Task";
    }

    const submit = form.querySelector(
      "[data-planner-submit]"
    );

    if (submit) {
      submit.textContent = "Add Task";
    }

    const dateField = form.elements.namedItem("planned_date");

    if (dateField) {
      dateField.value = state.selectedDate;
    }

    const durationField = form.elements.namedItem("duration_minutes");

    if (durationField) {
      durationField.value = String(CONFIG.defaultDuration);
    }

    const priorityField = form.elements.namedItem("priority");

    if (priorityField) {
      priorityField.value = "medium";
    }
  }

  function openForm(task = null) {
    const form = getElement("[data-study-plan-form]");

    if (!form) {
      showMessage(
        "Add a study-plan form to this page first.",
        "error"
      );

      return;
    }

    if (task) {
      state.editingId = task.id;

      const fields = [
        "title",
        "description",
        "exam_id",
        "subject_id",
        "chapter_id",
        "planned_date",
        "start_time",
        "duration_minutes",
        "priority"
      ];

      fields.forEach((name) => {
        const field = form.elements.namedItem(name);

        if (field) {
          field.value = task[name] ?? "";
        }
      });

      const title = form.querySelector(
        "[data-planner-form-title]"
      );

      if (title) title.textContent = "Edit Study Task";

      const submit = form.querySelector(
        "[data-planner-submit]"
      );

      if (submit) submit.textContent = "Save Changes";
    } else {
      resetForm(form);
    }

    const modal = getElement("[data-planner-modal]");

    if (modal) {
      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
    }

    const firstField = form.elements.namedItem("title");

    if (firstField) firstField.focus();
  }

  function closeForm() {
    const modal = getElement("[data-planner-modal]");

    if (modal) {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    }

    const form = getElement("[data-study-plan-form]");

    if (form) resetForm(form);
  }

  async function handleFormSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    const data = {
      title: getFormValue(form, "title"),
      description: getFormValue(form, "description"),
      exam_id: getFormValue(form, "exam_id"),
      subject_id: getFormValue(form, "subject_id"),
      chapter_id: getFormValue(form, "chapter_id"),
      planned_date: getFormValue(form, "planned_date"),
      start_time: getFormValue(form, "start_time"),
      duration_minutes: safeNumber(
        getFormValue(form, "duration_minutes"),
        CONFIG.defaultDuration
      ),
      priority: getFormValue(form, "priority") || "medium"
    };

    const result = state.editingId
      ? await updateTask(state.editingId, data)
      : await createTask(data);

    if (result.success) {
      closeForm();
    }
  }

  /* =======================================================
     DATE NAVIGATION
  ======================================================= */

  function selectDate(dateString) {
    if (!parseDate(dateString)) return;

    state.selectedDate = dateString;

    render();
  }

  function navigateDay(direction) {
    selectDate(
      addDays(state.selectedDate, direction)
    );
  }

  function navigateWeek(direction) {
    const currentWeekStart = startOfWeek(state.selectedDate);

    const nextWeekStart = addDays(
      currentWeekStart,
      direction * 7
    );

    selectDate(nextWeekStart);
  }

  function goToToday() {
    selectDate(today());
  }

  function setView(view) {
    if (!["day", "week"].includes(view)) return;

    state.view = view;

    document.querySelectorAll(
      "[data-planner-view]"
    ).forEach((element) => {
      const active = element.dataset.plannerView === view;

      element.classList.toggle("is-active", active);
      element.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll(
      "[data-planner-day-panel]"
    ).forEach((element) => {
      element.hidden = view !== "day";
    });

    document.querySelectorAll(
      "[data-planner-week-panel]"
    ).forEach((element) => {
      element.hidden = view !== "week";
    });

    render();
  }

  /* =======================================================
     EVENT BINDING
  ======================================================= */

  function bindEvents() {
    document.addEventListener("submit", (event) => {
      if (event.target.matches("[data-study-plan-form]")) {
        handleFormSubmit(event);
      }
    });

    document.addEventListener("click", async (event) => {
      const target = event.target.closest("button");

      if (!target) return;

      if (target.matches("[data-planner-add]")) {
        openForm();
        return;
      }

      if (target.matches("[data-planner-close]")) {
        closeForm();
        return;
      }

      if (target.matches("[data-planner-complete]")) {
        const taskId = target.dataset.plannerComplete;

        const task = state.tasks.find(
          (item) => String(item.id) === String(taskId)
        );

        if (task && isCompleted(task)) {
          await reopenTask(taskId);
        } else {
          await completeTask(taskId);
        }

        return;
      }

      if (target.matches("[data-planner-edit]")) {
        const task = state.tasks.find(
          (item) => String(item.id) === String(target.dataset.plannerEdit)
        );

        if (task) openForm(task);

        return;
      }

      if (target.matches("[data-planner-delete]")) {
        const taskId = target.dataset.plannerDelete;

        if (window.confirm("Delete this study task?")) {
          await deleteTask(taskId);
        }

        return;
      }

      if (target.matches("[data-planner-select-date]")) {
        selectDate(target.dataset.plannerSelectDate);
        return;
      }

      if (target.matches("[data-planner-previous-day]")) {
        navigateDay(-1);
        return;
      }

      if (target.matches("[data-planner-next-day]")) {
        navigateDay(1);
        return;
      }

      if (target.matches("[data-planner-previous-week]")) {
        navigateWeek(-1);
        return;
      }

      if (target.matches("[data-planner-next-week]")) {
        navigateWeek(1);
        return;
      }

      if (target.matches("[data-planner-today]")) {
        goToToday();
        return;
      }

      if (target.matches("[data-planner-view]")) {
        setView(target.dataset.plannerView);
      }
    });

    document.addEventListener("change", (event) => {
      if (event.target.matches("[data-planner-date-input]")) {
        selectDate(event.target.value);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeForm();
      }
    });

    window.addEventListener("eduvora:authchange", async () => {
      const user = await resolveUser();

      state.userId = user?.id || null;

      if (state.userId) {
        await loadTasks();
      } else {
        state.tasks = [];
        render();
      }
    });
  }

  /* =======================================================
     INITIALIZATION
  ======================================================= */

  async function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    bindEvents();

    const user = await resolveUser();

    state.userId = user?.id || null;

    if (state.userId) {
      await loadTasks();
    } else {
      render();
    }

    clearInterval(state.refreshTimer);

    state.refreshTimer = setInterval(() => {
      if (state.userId && !document.hidden) {
        loadTasks();
      }
    }, CONFIG.refreshInterval);

    console.info("[EDUVORA Planner] Initialized.");

    return getState();
  }

  function getState() {
    return {
      initialized: state.initialized,
      userId: state.userId,
      selectedDate: state.selectedDate,
      view: state.view,
      taskCount: state.tasks.length,
      tasks: [...state.tasks],
      summary: getSummary(getTasksForDate(state.selectedDate)),
      overdueCount: getOverdueTasks().length
    };
  }

  function destroy() {
    clearInterval(state.refreshTimer);

    state.refreshTimer = null;
    state.initialized = false;
  }

  const Planner = {
    initialize,
    loadTasks,

    createTask,
    updateTask,
    completeTask,
    reopenTask,
    deleteTask,

    getTasksForDate,
    getTasksForWeek,
    getUpcomingTasks,
    getOverdueTasks,
    getSummary,

    selectDate,
    navigateDay,
    navigateWeek,
    goToToday,
    setView,

    openForm,
    closeForm,
    render,

    getState,
    destroy,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_PLANNER = Planner;
  EDUVORA.planner = Planner;

  function boot() {
    initialize().catch((error) => {
      console.error("[EDUVORA Planner] Initialization failed:", error);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, {
      once: true
    });
  } else {
    boot();
  }

})();
