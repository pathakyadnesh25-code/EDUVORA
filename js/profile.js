
"use strict";

/* =========================================================
   EDUVORA — STUDENT PROFILE MANAGEMENT
   File: js/profile.js

   Features:
   1. Load authenticated student profile.
   2. Display student information.
   3. Update profile details.
   4. Upload and update profile avatar.
   5. Display account information.
   6. Display study statistics.
   7. Update profile completion.
   8. Handle profile form validation.

   Required Supabase tables:
   - profiles
   - student_study_sessions
   - student_topic_performance

   Storage bucket:
   - avatars

   Storage policies and database schema will be created
   separately before production deployment.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    profileTable: "profiles",
    sessionsTable: "student_study_sessions",
    performanceTable: "student_topic_performance",
    storageBucket: "avatars",
    maximumAvatarSize: 5 * 1024 * 1024,
    allowedAvatarTypes: [
      "image/jpeg",
      "image/png",
      "image/webp"
    ]
  };

  const state = {
    initialized: false,
    user: null,
    profile: null,
    loading: false,
    saving: false,
    uploadingAvatar: false,
    statistics: {
      totalStudySeconds: 0,
      completedTopics: 0,
      studySessions: 0
    }
  };

  const EVENTS = {
    loaded: "eduvora:profileloaded",
    updated: "eduvora:profileupdated",
    avatarUpdated: "eduvora:avatarupdated",
    error: "eduvora:profileerror"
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

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!parts.length) return "ST";

    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);

    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }

  function formatDate(value) {
    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not provided";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function getValue(selector) {
    const element = document.querySelector(selector);
    return element ? element.value.trim() : "";
  }

  function setValue(selector, value) {
    document.querySelectorAll(selector).forEach((element) => {
      element.value = value ?? "";
    });
  }

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach((element) => {
      element.textContent = value ?? "";
    });
  }

  function setMessage(message, type = "info") {
    document.querySelectorAll("[data-profile-message]").forEach((element) => {
      element.textContent = message;
      element.dataset.type = type;
      element.hidden = !message;
    });
  }

  function setLoading(isLoading) {
    state.loading = isLoading;

    document.querySelectorAll("[data-profile-loading]").forEach((element) => {
      element.hidden = !isLoading;
    });

    document.querySelectorAll("[data-profile-content]").forEach((element) => {
      element.hidden = isLoading;
    });
  }

  function setSaving(isSaving) {
    state.saving = isSaving;

    document.querySelectorAll("[data-profile-save]").forEach((button) => {
      button.disabled = isSaving;
      button.textContent = isSaving
        ? "Saving..."
        : button.dataset.originalText || "Save Changes";
    });
  }

  function getCurrentUser() {
    return state.user;
  }

  async function resolveCurrentUser() {
    const supabase = getSupabase();

    if (!supabase || !supabase.auth) {
      throw new Error("Supabase authentication is not configured.");
    }

    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    if (!data || !data.user) {
      throw new Error("Please sign in to view your profile.");
    }

    state.user = data.user;

    return data.user;
  }

  function normalizeProfile(profile, user) {
    return {
      id: profile?.id || user.id,
      full_name: profile?.full_name || user.user_metadata?.full_name || "",
      email: user.email || "",
      phone: profile?.phone || "",
      avatar_url: profile?.avatar_url || "",
      date_of_birth: profile?.date_of_birth || "",
      gender: profile?.gender || "",
      city: profile?.city || "",
      state: profile?.state || "",
      country: profile?.country || "India",
      school_name: profile?.school_name || "",
      class_level: profile?.class_level || "",
      target_exam: profile?.target_exam || "",
      bio: profile?.bio || "",
      created_at: profile?.created_at || user.created_at || null,
      updated_at: profile?.updated_at || null
    };
  }

  /* =======================================================
     PROFILE LOADING
  ======================================================= */

  async function loadProfile() {
    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    setLoading(true);
    setMessage("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const sessionUser = sessionData?.session?.user || null;

      if (!sessionUser) {
        state.user = null;
        state.profile = null;
        state.statistics = {
          totalStudySeconds: 0,
          completedTopics: 0,
          studySessions: 0
        };
        setMessage("Sign in to view and manage your profile.", "info");
        return null;
      }

      state.user = sessionUser;
      const user = sessionUser;

      const { data, error } = await supabase
        .from(CONFIG.profileTable)
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;

      state.profile = normalizeProfile(data, user);

      renderProfile(state.profile);

      dispatch(EVENTS.loaded, {
        profile: state.profile
      });

      return state.profile;
    } catch (error) {
      console.error("[EDUVORA Profile] Load failed:", error);

      setMessage(
        error.message || "Unable to load your profile.",
        "error"
      );

      dispatch(EVENTS.error, {
        action: "load",
        message: error.message
      });

      throw error;
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     PROFILE RENDERING
  ======================================================= */

  function renderProfile(profile) {
    if (!profile) return;

    const name = profile.full_name || "Student";
    const initials = getInitials(name);

    setText(
      "[data-profile-name], #profileName, [data-student-name]",
      name
    );

    setText(
      "[data-profile-email], #profileEmail, [data-student-email]",
      profile.email
    );

    setText(
      "[data-profile-phone]",
      profile.phone || "Not provided"
    );

    setText(
      "[data-profile-city]",
      profile.city || "Not provided"
    );

    setText(
      "[data-profile-state]",
      profile.state || "Not provided"
    );

    setText(
      "[data-profile-country]",
      profile.country || "India"
    );

    setText(
      "[data-profile-exam]",
      profile.target_exam || "Not selected"
    );

    setText(
      "[data-profile-class]",
      profile.class_level || "Not selected"
    );

    setText(
      "[data-profile-joined]",
      formatDate(profile.created_at)
    );

    setText(
      "[data-profile-bio]",
      profile.bio || "No bio added yet."
    );

    setText(
      "[data-profile-initials], #profileInitials, [data-student-initials]",
      initials
    );

    setValue(
      "[name='full_name'], [data-profile-field='full_name']",
      profile.full_name
    );

    setValue(
      "[name='phone'], [data-profile-field='phone']",
      profile.phone
    );

    setValue(
      "[name='date_of_birth'], [data-profile-field='date_of_birth']",
      profile.date_of_birth
    );

    setValue(
      "[name='gender'], [data-profile-field='gender']",
      profile.gender
    );

    setValue(
      "[name='city'], [data-profile-field='city']",
      profile.city
    );

    setValue(
      "[name='state'], [data-profile-field='state']",
      profile.state
    );

    setValue(
      "[name='country'], [data-profile-field='country']",
      profile.country
    );

    setValue(
      "[name='school_name'], [data-profile-field='school_name']",
      profile.school_name
    );

    setValue(
      "[name='class_level'], [data-profile-field='class_level']",
      profile.class_level
    );

    setValue(
      "[name='target_exam'], [data-profile-field='target_exam']",
      profile.target_exam
    );

    setValue(
      "[name='bio'], [data-profile-field='bio']",
      profile.bio
    );

    renderAvatar(profile.avatar_url, initials);
    renderCompletion(profile);

    document.querySelectorAll("[data-profile-content]").forEach((element) => {
      element.hidden = false;
    });
  }

  function renderAvatar(url, initials) {
    document.querySelectorAll(
      "[data-profile-avatar], #profileAvatar, [data-student-avatar]"
    ).forEach((element) => {
      if (element.tagName === "IMG") {
        element.src = url || "";
        element.alt = "Student profile picture";
        element.hidden = !url;
      } else {
        element.style.backgroundImage = url
          ? `url("${String(url).replace(/["\\]/g, "")}")`
          : "none";

        element.textContent = url ? "" : initials;
      }
    });

    document.querySelectorAll("[data-profile-avatar-fallback]").forEach((element) => {
      element.textContent = initials;
      element.hidden = Boolean(url);
    });
  }

  function renderCompletion(profile) {
    const fields = [
      profile.full_name,
      profile.phone,
      profile.city,
      profile.state,
      profile.school_name,
      profile.class_level,
      profile.target_exam,
      profile.bio
    ];

    const completed = fields.filter(Boolean).length;
    const percentage = Math.round(
      (completed / fields.length) * 100
    );

    setText(
      "[data-profile-completion], #profileCompletion",
      `${percentage}%`
    );

    document.querySelectorAll("[data-profile-completion-bar]").forEach((element) => {
      element.style.width = `${percentage}%`;
      element.setAttribute("aria-valuenow", String(percentage));
    });
  }

  /* =======================================================
     PROFILE UPDATE
  ======================================================= */

  function collectProfileForm() {
    const get = (name) => {
      const element = document.querySelector(
        `[name="${name}"], [data-profile-field="${name}"]`
      );

      return element ? element.value.trim() : "";
    };

    return {
      full_name: get("full_name"),
      phone: get("phone"),
      date_of_birth: get("date_of_birth") || null,
      gender: get("gender"),
      city: get("city"),
      state: get("state"),
      country: get("country") || "India",
      school_name: get("school_name"),
      class_level: get("class_level"),
      target_exam: get("target_exam"),
      bio: get("bio")
    };
  }

  function validateProfile(data) {
    if (!data.full_name) {
      return "Please enter your full name.";
    }

    if (data.full_name.length > 100) {
      return "Your name must be 100 characters or fewer.";
    }

    if (data.phone && !/^[+()\-\s\d]{7,20}$/.test(data.phone)) {
      return "Please enter a valid phone number.";
    }

    if (data.bio && data.bio.length > 500) {
      return "Your bio must be 500 characters or fewer.";
    }

    if (data.date_of_birth) {
      const date = new Date(data.date_of_birth);

      if (
        Number.isNaN(date.getTime()) ||
        date.getTime() > Date.now()
      ) {
        return "Please enter a valid date of birth.";
      }
    }

    return null;
  }

  async function saveProfile(data = null) {
    const supabase = getSupabase();

    if (!supabase) {
      return {
        success: false,
        message: "Supabase is not configured."
      };
    }

    if (state.saving) {
      return {
        success: false,
        message: "A profile update is already in progress."
      };
    }

    setSaving(true);
    setMessage("");

    try {
      const user = state.user || await resolveCurrentUser();
      const formData = data || collectProfileForm();

      const validationError = validateProfile(formData);

      if (validationError) {
        throw new Error(validationError);
      }

      const record = {
        ...formData,
        id: user.id,
        updated_at: new Date().toISOString()
      };

      const { data: saved, error } = await supabase
        .from(CONFIG.profileTable)
        .upsert(record, {
          onConflict: "id"
        })
        .select("*")
        .single();

      if (error) throw error;

      state.profile = normalizeProfile(saved, user);

      renderProfile(state.profile);

      setMessage("Your profile has been updated successfully.", "success");

      dispatch(EVENTS.updated, {
        profile: state.profile
      });

      return {
        success: true,
        profile: state.profile
      };
    } catch (error) {
      console.error("[EDUVORA Profile] Save failed:", error);

      setMessage(
        error.message || "Unable to save your profile.",
        "error"
      );

      dispatch(EVENTS.error, {
        action: "save",
        message: error.message
      });

      return {
        success: false,
        message: error.message
      };
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     AVATAR UPLOAD
  ======================================================= */

  function validateAvatar(file) {
    if (!file) {
      return "Please select an image.";
    }

    if (!CONFIG.allowedAvatarTypes.includes(file.type)) {
      return "Please upload a JPG, PNG, or WebP image.";
    }

    if (file.size > CONFIG.maximumAvatarSize) {
      return "Image size must be 5 MB or less.";
    }

    return null;
  }

  async function uploadAvatar(file) {
    const supabase = getSupabase();

    if (!supabase) {
      return {
        success: false,
        message: "Supabase is not configured."
      };
    }

    if (state.uploadingAvatar) {
      return {
        success: false,
        message: "An avatar upload is already in progress."
      };
    }

    const validationError = validateAvatar(file);

    if (validationError) {
      setMessage(validationError, "error");

      return {
        success: false,
        message: validationError
      };
    }

    state.uploadingAvatar = true;

    document.querySelectorAll("[data-avatar-upload], [data-profile-avatar-upload]").forEach((button) => {
      button.disabled = true;
    });

    try {
      const user = state.user || await resolveCurrentUser();

      const extension = file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";

      const filePath = `${user.id}/avatar-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(CONFIG.storageBucket)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from(CONFIG.storageBucket)
        .getPublicUrl(filePath);

      const avatarUrl = urlData?.publicUrl;

      if (!avatarUrl) {
        throw new Error("Could not retrieve the uploaded image URL.");
      }

      const { error: updateError } = await supabase
        .from(CONFIG.profileTable)
        .upsert({
          id: user.id,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString()
        }, {
          onConflict: "id"
        });

      if (updateError) throw updateError;

      if (state.profile) {
        state.profile.avatar_url = avatarUrl;
      }

      renderAvatar(
        avatarUrl,
        getInitials(state.profile?.full_name)
      );

      setMessage("Profile picture updated successfully.", "success");

      dispatch(EVENTS.avatarUpdated, {
        avatarUrl
      });

      return {
        success: true,
        avatarUrl
      };
    } catch (error) {
      console.error("[EDUVORA Profile] Avatar upload failed:", error);

      setMessage(
        error.message || "Unable to upload your profile picture.",
        "error"
      );

      return {
        success: false,
        message: error.message
      };
    } finally {
      state.uploadingAvatar = false;

      document.querySelectorAll("[data-avatar-upload], [data-profile-avatar-upload]").forEach((button) => {
        button.disabled = false;
      });
    }
  }

  /* =======================================================
     PROFILE STATISTICS
  ======================================================= */

  async function loadStatistics() {
    const supabase = getSupabase();

    if (!supabase) {
      return state.statistics;
    }

    try {
      const user = state.user || await resolveCurrentUser();

      const [
        sessionsResult,
        performanceResult
      ] = await Promise.all([
        supabase
          .from(CONFIG.sessionsTable)
          .select("duration_seconds")
          .eq("student_id", user.id),

        supabase
          .from(CONFIG.performanceTable)
          .select("is_completed")
          .eq("student_id", user.id)
      ]);

      if (sessionsResult.error) {
        throw sessionsResult.error;
      }

      if (performanceResult.error) {
        throw performanceResult.error;
      }

      const sessions = sessionsResult.data || [];
      const topics = performanceResult.data || [];

      state.statistics = {
        totalStudySeconds: sessions.reduce(
          (sum, row) => sum + Math.max(
            0,
            Number(row.duration_seconds) || 0
          ),
          0
        ),

        completedTopics: topics.filter(
          (topic) => topic.is_completed === true
        ).length,

        studySessions: sessions.length
      };

      renderStatistics(state.statistics);

      return state.statistics;
    } catch (error) {
      console.warn(
        "[EDUVORA Profile] Statistics unavailable:",
        error.message
      );

      return state.statistics;
    }
  }

  function renderStatistics(statistics) {
    setText(
      "[data-profile-total-study-time]",
      formatDuration(statistics.totalStudySeconds)
    );

    setText(
      "[data-profile-completed-topics]",
      String(statistics.completedTopics)
    );

    setText(
      "[data-profile-study-sessions]",
      String(statistics.studySessions)
    );
  }

  /* =======================================================
     FORM AND BUTTON EVENTS
  ======================================================= */

  function bindProfileForm() {
    document.querySelectorAll(
      "#profileForm, [data-profile-form]"
    ).forEach((form) => {
      if (form.dataset.profileBound === "true") return;

      form.dataset.profileBound = "true";

      const saveButton = form.querySelector("[data-profile-save]");

      if (saveButton) {
        saveButton.dataset.originalText =
          saveButton.textContent.trim() || "Save Changes";
      }

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        await saveProfile();
      });
    });
  }

  function bindAvatarInput() {
    document.querySelectorAll(
      "[data-profile-avatar-input], [data-profile-avatar-upload]"
    ).forEach((input) => {
      if (input.dataset.profileBound === "true") return;

      input.dataset.profileBound = "true";

      input.addEventListener("change", async () => {
        const file = input.files?.[0];

        if (file) {
          await uploadAvatar(file);
        }

        input.value = "";
      });
    });

    document.querySelectorAll("[data-avatar-upload], [data-profile-avatar-upload]").forEach((button) => {
      if (button.dataset.profileBound === "true") return;

      button.dataset.profileBound = "true";

      button.addEventListener("click", () => {
        document.querySelector("[data-profile-avatar-input], [data-profile-avatar-upload]")?.click();
      });
    });
  }

  function bindResetButton() {
    document.querySelectorAll("[data-profile-reset]").forEach((button) => {
      if (button.dataset.profileBound === "true") return;

      button.dataset.profileBound = "true";

      button.addEventListener("click", () => {
        if (state.profile) {
          renderProfile(state.profile);
          setMessage("Changes have been reset.", "info");
        }
      });
    });
  }

  /* =======================================================
     ACCOUNT INFORMATION
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      loading: state.loading,
      saving: state.saving,
      uploadingAvatar: state.uploadingAvatar,
      user: state.user,
      profile: state.profile
        ? { ...state.profile }
        : null,
      statistics: {
        ...state.statistics
      }
    };
  }

  async function refresh() {
    const profile = await loadProfile();

    // A logged-out visitor has no cloud profile or private statistics.
    // Keep the public site usable without generating auth errors.
    if (!profile || !state.user) return null;

    await loadStatistics();
    return profile;
  }

  /* =======================================================
     INITIALIZATION
  ======================================================= */

  async function initialize() {
    if (state.initialized) return getState();

    state.initialized = true;

    bindProfileForm();
    bindAvatarInput();
    bindResetButton();

    const supabase = getSupabase();

    if (supabase?.auth) {
      supabase.auth.onAuthStateChange((event, session) => {
        setTimeout(async () => {
          if (event === "SIGNED_OUT" || !session?.user) {
            state.user = null;
            state.profile = null;
            state.statistics = {
              totalStudySeconds: 0,
              completedTopics: 0,
              studySessions: 0
            };

            return;
          }

          if (
            event === "SIGNED_IN" ||
            event === "INITIAL_SESSION"
          ) {
            state.user = session.user;

            try {
              await refresh();
            } catch (error) {
              console.warn(
                "[EDUVORA Profile] Auth refresh failed:",
                error
              );
            }
          }
        }, 0);
      });
    }

    try {
      await refresh();
    } catch (error) {
      console.warn(
        "[EDUVORA Profile] Initial profile load skipped:",
        error.message
      );
    }

    console.info("[EDUVORA Profile] Initialized.");

    return getState();
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  const Profile = {
    initialize,
    refresh,

    load: loadProfile,
    save: saveProfile,

    uploadAvatar,
    loadStatistics,

    render: renderProfile,
    getState,
    getCurrentUser,

    validate: validateProfile,
    formatDuration,
    formatDate,
    getInitials,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_PROFILE = Profile;
  EDUVORA.profile = Profile;

  /* =======================================================
     AUTOMATIC INITIALIZATION
  ======================================================= */

  function boot() {
    initialize().catch((error) => {
      console.error(
        "[EDUVORA Profile] Initialization failed:",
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
