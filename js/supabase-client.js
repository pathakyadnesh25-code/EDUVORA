
"use strict";

/* =========================================================
   EDUVORA — AUTHENTICATION SYSTEM
   File: js/auth.js

   Requires:
   1. js/config.js
   2. Supabase client script
   3. js/supabase-client.js

   Security:
   - Uses the Supabase browser client.
   - Never stores passwords manually.
   - Never exposes a service-role key.
   ========================================================= */

(function () {
  const EDUVORA = window.EDUVORA || {};
  const CONFIG = window.EDUVORA_CONFIG || {};

  /* ---------------------------------------------------------
     SUPABASE CLIENT INITIALIZATION
     Uses only the public publishable/anon key in the browser.
  --------------------------------------------------------- */

  function initializeSupabaseClient() {
    if (window.EDUVORA_SUPABASE) {
      EDUVORA.supabase = window.EDUVORA_SUPABASE;
      window.studyverseSupabase = window.EDUVORA_SUPABASE;
      return window.EDUVORA_SUPABASE;
    }

    const database = CONFIG.database || {};
    const sdk = window.supabase;

    if (
      !database.supabaseUrl ||
      !database.supabaseAnonKey ||
      typeof sdk?.createClient !== "function"
    ) {
      console.error(
        "EDUVORA Supabase setup incomplete. Check the project URL, publishable key, and Supabase SDK."
      );
      return null;
    }

    try {
      const client = sdk.createClient(
        database.supabaseUrl,
        database.supabaseAnonKey,
        {
          auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
          }
        }
      );

      window.EDUVORA_SUPABASE = client;
      window.studyverseSupabase = client;
      EDUVORA.supabase = client;

      console.info("EDUVORA Supabase client initialized.");
      window.dispatchEvent(new CustomEvent("eduvora:supabase-ready"));

      return client;
    } catch (error) {
      console.error("EDUVORA Supabase initialization failed:", error);
      return null;
    }
  }

  const supabaseClient = initializeSupabaseClient();

  /* ---------------------------------------------------------
     LIVE DATABASE CONNECTION CHECK
     A successful client initialization alone does not prove
     that the project API and database are reachable.
  --------------------------------------------------------- */

  window.EDUVORA_SUPABASE_STATUS = {
    state: supabaseClient ? "checking" : "not-configured",
    checkedAt: null,
    error: null
  };

  async function checkSupabaseConnection() {
    const client = supabaseClient;

    if (!client) {
      window.EDUVORA_SUPABASE_STATUS.state = "not-configured";
      return window.EDUVORA_SUPABASE_STATUS;
    }

    try {
      // "exams" is an existing EDUVORA table. This performs a real
      // authenticated PostgREST request using the browser public key.
      const { error } = await client
        .from("exams")
        .select("id")
        .limit(1);

      if (error) throw error;

      window.EDUVORA_SUPABASE_STATUS = {
        state: "connected",
        checkedAt: new Date().toISOString(),
        error: null
      };

      console.info("[EDUVORA Supabase] Live database connection verified.");
      window.dispatchEvent(new CustomEvent("eduvora:supabase-connected"));
    } catch (error) {
      window.EDUVORA_SUPABASE_STATUS = {
        state: "error",
        checkedAt: new Date().toISOString(),
        error: error.message || "Supabase connection check failed."
      };

      console.error(
        "[EDUVORA Supabase] Live database connection check failed:",
        error
      );

      window.dispatchEvent(
        new CustomEvent("eduvora:supabase-error", {
          detail: window.EDUVORA_SUPABASE_STATUS
        })
      );
    }

    return window.EDUVORA_SUPABASE_STATUS;
  }

  window.EDUVORA_CHECK_SUPABASE = checkSupabaseConnection;
  checkSupabaseConnection();

  const Auth = {};

  const SELECTORS = {
    loginForm: "#loginForm, [data-auth-form='login']",
    registerForm: "#registerForm, [data-auth-form='register']",
    resetForm: "#forgotPasswordForm, [data-auth-form='reset']",
    logout: "[data-auth-action='logout']",
    passwordToggle: "[data-password-toggle]",
    message: "[data-auth-message]"
  };

  const ROUTES = {
    login: "login.html",
    dashboard: "dashboard.html",
    register: "register.html"
  };

  let initialized = false;
  let authSubscription = null;

  /* ---------------------------------------------------------
     CORE HELPERS
  --------------------------------------------------------- */

  function getClient() {
    return (
      window.EDUVORA_SUPABASE ||
      EDUVORA.supabase ||
      null
    );
  }

  function getRedirectUrl(page) {
    const routes = CONFIG.routes || {};
    const configured = routes[page];

    if (typeof configured === "string" && configured.trim()) {
      return configured;
    }

    return ROUTES[page] || ROUTES.dashboard;
  }

  function getCurrentPage() {
    const path = window.location.pathname;
    return path.split("/").pop() || "index.html";
  }

  function isAuthPage() {
    return [
      "login.html",
      "register.html",
      "forgot-password.html"
    ].includes(getCurrentPage());
  }

  function showMessage(message, type, form) {
    const target =
      form?.querySelector(SELECTORS.message) ||
      document.querySelector(SELECTORS.message);

    if (target) {
      target.textContent = message;
      target.dataset.type = type || "info";
      target.hidden = false;
      target.setAttribute("role", "status");
    } else {
      console.info("EDUVORA Auth:", message);
    }
  }

  function clearMessage(form) {
    const target =
      form?.querySelector(SELECTORS.message) ||
      document.querySelector(SELECTORS.message);

    if (target) {
      target.textContent = "";
      target.hidden = true;
      delete target.dataset.type;
    }
  }

  function setLoading(form, loading, loadingText) {
    if (!form) return;

    const button = form.querySelector(
      "button[type='submit'], input[type='submit']"
    );

    if (!button) return;

    if (loading) {
      button.dataset.originalText =
        button.textContent || button.value || "Submit";

      button.disabled = true;

      if (button.tagName === "INPUT") {
        button.value = loadingText || "Please wait...";
      } else {
        button.textContent = loadingText || "Please wait...";
      }

      button.setAttribute("aria-busy", "true");
    } else {
      button.disabled = false;

      const original = button.dataset.originalText || "Submit";

      if (button.tagName === "INPUT") {
        button.value = original;
      } else {
        button.textContent = original;
      }

      button.removeAttribute("aria-busy");
      delete button.dataset.originalText;
    }
  }

  function getInput(form, names) {
    for (const name of names) {
      const element =
        form.querySelector(`[name="${name}"]`) ||
        form.querySelector(`#${name}`);

      if (element) return element.value.trim();
    }

    return "";
  }

  function getPassword(form) {
    const element =
      form.querySelector('[name="password"]') ||
      form.querySelector("#password");

    return element ? element.value : "";
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function validatePassword(password) {
    return typeof password === "string" &&
      password.length >= 8;
  }

  function safeRedirect(value) {
    if (!value) return getRedirectUrl("dashboard");

    const allowed = [
      "dashboard.html",
      "profile.html",
      "settings.html",
      "examinations.html",
      "subjects.html",
      "chapter.html",
      "notes.html",
      "formulas.html",
      "practice.html",
      "pyq.html",
      "videos.html",
      "mock-tests.html",
      "results.html"
    ];

    const clean = value.replace(/^\/+/, "");

    if (
      clean.includes("://") ||
      clean.startsWith("//") ||
      clean.includes("..") ||
      !allowed.includes(clean.split("?")[0].split("#")[0])
    ) {
      return getRedirectUrl("dashboard");
    }

    return clean;
  }

  function getAuthError(error) {
    const message = String(error?.message || "").toLowerCase();

    if (message.includes("invalid login credentials")) {
      return "Incorrect email or password. Please try again.";
    }

    if (message.includes("email not confirmed")) {
      return "Please verify your email before logging in.";
    }

    if (message.includes("already registered")) {
      return "An account with this email already exists. Please log in.";
    }

    if (message.includes("password")) {
      return error.message;
    }

    if (message.includes("rate limit")) {
      return "Too many attempts. Please wait before trying again.";
    }

    return error?.message || "Something went wrong. Please try again.";
  }

  function requireClient() {
    const client = getClient();

    if (!client || !client.auth) {
      throw new Error(
        "Authentication is not configured. Check the Supabase client setup."
      );
    }

    return client;
  }

  /* ---------------------------------------------------------
     SESSION
  --------------------------------------------------------- */

  Auth.getSession = async function () {
    const client = requireClient();

    const { data, error } = await client.auth.getSession();

    if (error) throw error;

    return data.session || null;
  };

  Auth.getUser = async function () {
    const client = requireClient();

    const { data, error } = await client.auth.getUser();

    if (error) throw error;

    return data.user || null;
  };

  Auth.isLoggedIn = async function () {
    try {
      const session = await Auth.getSession();
      return Boolean(session?.user);
    } catch (error) {
      console.error("EDUVORA session check:", error);
      return false;
    }
  };

  /* ---------------------------------------------------------
     REGISTER
  --------------------------------------------------------- */

  Auth.register = async function (details) {
    const client = requireClient();

    const email = String(details.email || "").trim().toLowerCase();
    const password = String(details.password || "");
    const fullName = String(details.fullName || "").trim();

    if (!fullName) {
      throw new Error("Please enter your full name.");
    }

    if (!validateEmail(email)) {
      throw new Error("Please enter a valid email address.");
    }

    if (!validatePassword(password)) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          account_type: "student",
          platform: "EDUVORA"
        },
        emailRedirectTo: window.location.origin +
          window.location.pathname.replace(/[^/]*$/, "login.html")
      }
    });

    if (error) throw error;

    return {
      user: data.user || null,
      session: data.session || null,
      verificationRequired: !data.session
    };
  };

  /* ---------------------------------------------------------
     LOGIN
  --------------------------------------------------------- */

  Auth.login = async function (email, password) {
    const client = requireClient();

    email = String(email || "").trim().toLowerCase();

    if (!validateEmail(email)) {
      throw new Error("Please enter a valid email address.");
    }

    if (!password) {
      throw new Error("Please enter your password.");
    }

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    return {
      user: data.user,
      session: data.session
    };
  };

  /* ---------------------------------------------------------
     LOGOUT
  --------------------------------------------------------- */

  Auth.logout = async function (redirect) {
    const client = requireClient();

    const { error } = await client.auth.signOut();

    if (error) throw error;

    window.dispatchEvent(
      new CustomEvent("eduvora:logout")
    );

    if (redirect !== false) {
      window.location.replace(getRedirectUrl("login"));
    }

    return true;
  };

  /* ---------------------------------------------------------
     PASSWORD RESET
  --------------------------------------------------------- */

  Auth.resetPassword = async function (email) {
    const client = requireClient();

    email = String(email || "").trim().toLowerCase();

    if (!validateEmail(email)) {
      throw new Error("Please enter a valid email address.");
    }

    const redirectTo = window.location.origin +
      window.location.pathname.replace(
        /[^/]*$/,
        "login.html?password-reset=true"
      );

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo
    });

    if (error) throw error;

    return true;
  };

  Auth.updatePassword = async function (newPassword) {
    const client = requireClient();

    if (!validatePassword(newPassword)) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const { data, error } = await client.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;

    return data.user;
  };

  /* ---------------------------------------------------------
     PROTECTED PAGE ACCESS
  --------------------------------------------------------- */

  Auth.requireLogin = async function (options) {
    options = options || {};

    const redirect = options.redirect !== false;

    try {
      const session = await Auth.getSession();

      if (!session?.user) {
        if (redirect) {
          const current = getCurrentPage();

          const destination = safeRedirect(current);

          window.location.replace(
            getRedirectUrl("login") +
            "?next=" +
            encodeURIComponent(destination)
          );
        }

        return false;
      }

      window.dispatchEvent(
        new CustomEvent("eduvora:authenticated", {
          detail: { user: session.user }
        })
      );

      return session.user;
    } catch (error) {
      console.error("EDUVORA protected-page check:", error);

      if (redirect) {
        window.location.replace(getRedirectUrl("login"));
      }

      return false;
    }
  };

  /* ---------------------------------------------------------
     LOGIN FORM
  --------------------------------------------------------- */

  async function handleLoginForm(form) {
    clearMessage(form);

    const email = getInput(form, ["email"]);
    const password = getPassword(form);

    try {
      setLoading(form, true, "Logging in...");

      await Auth.login(email, password);

      showMessage("Login successful. Redirecting...", "success", form);

      const params = new URLSearchParams(window.location.search);
      const next = safeRedirect(params.get("next"));

      window.dispatchEvent(
        new CustomEvent("eduvora:login")
      );

      window.location.replace(next);
    } catch (error) {
      showMessage(getAuthError(error), "error", form);
    } finally {
      setLoading(form, false);
    }
  }

  /* ---------------------------------------------------------
     REGISTER FORM
  --------------------------------------------------------- */

  async function handleRegisterForm(form) {
    clearMessage(form);

    const fullName = getInput(form, [
      "full_name",
      "fullName",
      "name"
    ]);

    const email = getInput(form, ["email"]);
    const password = getPassword(form);

    const confirmPassword = getInput(form, [
      "confirm_password",
      "confirmPassword"
    ]);

    if (confirmPassword && password !== confirmPassword) {
      showMessage("Passwords do not match.", "error", form);
      return;
    }

    try {
      setLoading(form, true, "Creating account...");

      const result = await Auth.register({
        fullName,
        email,
        password
      });

      if (result.verificationRequired) {
        showMessage(
          "Your account has been created. Please check your email and verify your account before logging in.",
          "success",
          form
        );
      } else {
        showMessage(
          "Account created successfully. Redirecting...",
          "success",
          form
        );

        window.location.replace(getRedirectUrl("dashboard"));
      }
    } catch (error) {
      showMessage(getAuthError(error), "error", form);
    } finally {
      setLoading(form, false);
    }
  }

  /* ---------------------------------------------------------
     FORGOT PASSWORD FORM
  --------------------------------------------------------- */

  async function handleResetForm(form) {
    clearMessage(form);

    const email = getInput(form, ["email"]);

    try {
      setLoading(form, true, "Sending reset link...");

      await Auth.resetPassword(email);

      showMessage(
        "If an account exists for this email, a password reset link will be sent.",
        "success",
        form
      );
    } catch (error) {
      showMessage(getAuthError(error), "error", form);
    } finally {
      setLoading(form, false);
    }
  }

  /* ---------------------------------------------------------
     EVENT LISTENERS
  --------------------------------------------------------- */

  function bindForms() {
    // The login page intentionally reuses one form for login and
    // registration. Resolve the active mode at submit time rather
    // than capturing the mode when the page first loads.
    const accountForms = document.querySelectorAll(
      "#loginForm, #registerForm, [data-auth-form='login'], [data-auth-form='register']"
    );

    accountForms.forEach(form => {
      if (form.dataset.eduvoraBound) return;

      form.dataset.eduvoraBound = "true";

      form.addEventListener("submit", event => {
        event.preventDefault();

        const mode =
          form.dataset.authForm ||
          (form.id === "registerForm" ? "register" : "login");

        if (mode === "register") {
          handleRegisterForm(form);
        } else {
          handleLoginForm(form);
        }
      });
    });

    document.querySelectorAll(SELECTORS.resetForm).forEach(form => {
      if (form.dataset.eduvoraBound) return;

      form.dataset.eduvoraBound = "true";

      form.addEventListener("submit", event => {
        event.preventDefault();
        handleResetForm(form);
      });
    });
  }

  function bindLogoutButtons() {
    document.querySelectorAll(SELECTORS.logout).forEach(button => {
      if (button.dataset.eduvoraBound) return;

      button.dataset.eduvoraBound = "true";

      button.addEventListener("click", async event => {
        event.preventDefault();

        try {
          button.disabled = true;
          await Auth.logout();
        } catch (error) {
          button.disabled = false;
          console.error("EDUVORA logout:", error);
          alert(getAuthError(error));
        }
      });
    });
  }

  function bindPasswordToggles() {
    document.querySelectorAll(SELECTORS.passwordToggle).forEach(button => {
      if (button.dataset.eduvoraBound) return;

      button.dataset.eduvoraBound = "true";

      button.addEventListener("click", () => {
        const targetId = button.dataset.passwordToggle;
        const input = document.getElementById(targetId);

        if (!input) return;

        const visible = input.type === "text";

        input.type = visible ? "password" : "text";

        button.setAttribute(
          "aria-label",
          visible ? "Show password" : "Hide password"
        );
      });
    });
  }

  /* ---------------------------------------------------------
     AUTH STATE LISTENER
  --------------------------------------------------------- */

  function listenToAuthChanges() {
    const client = getClient();

    if (!client?.auth || authSubscription) return;

    const result = client.auth.onAuthStateChange(
      (event, session) => {
        window.dispatchEvent(
          new CustomEvent("eduvora:authstatechange", {
            detail: {
              event,
              user: session?.user || null,
              session: session || null
            }
          })
        );

        if (event === "SIGNED_OUT") {
          window.dispatchEvent(
            new CustomEvent("eduvora:logout")
          );
        }

        if (event === "SIGNED_IN") {
          window.dispatchEvent(
            new CustomEvent("eduvora:login", {
              detail: { user: session?.user || null }
            })
          );
        }
      }
    );

    authSubscription =
      result?.data?.subscription || null;
  }

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  Auth.init = function () {
    if (initialized) return;

    initialized = true;

    bindForms();
    bindLogoutButtons();
    bindPasswordToggles();
    listenToAuthChanges();

    document.dispatchEvent(
      new CustomEvent("eduvora:authready")
    );
  };

  Auth.destroy = function () {
    if (authSubscription) {
      authSubscription.unsubscribe();
      authSubscription = null;
    }

    initialized = false;
  };

  /* ---------------------------------------------------------
     PUBLIC API
  --------------------------------------------------------- */

  window.EDUVORA_AUTH = Auth;

  EDUVORA.auth = Auth;
  window.EDUVORA = EDUVORA;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", Auth.init, {
      once: true
    });
  } else {
    Auth.init();
  }

})();
