
"use strict";

/* =========================================================
   EDUVORA — SUBSCRIPTION MANAGEMENT
   File: js/subscription.js

   Features:
   1. Subscription plan catalogue.
   2. Display plan pricing.
   3. Load student's current subscription.
   4. Subscription status and expiry checks.
   5. Free and premium access checks.
   6. Plan comparison.
   7. Subscription renewal reminders.
   8. Subscription event handling.
   9. Secure checkout handoff interface.

   SECURITY:
   - Never activates a paid plan in the browser.
   - Never trusts a browser-submitted payment success.
   - Paid access must be verified by a trusted backend.
   - Payment integration will be implemented separately.

   Expected Supabase tables:
   student_subscriptions and subscription_plans.

   Subscription plan IDs reference subscription_plans.id.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    subscriptionTable: "student_subscriptions",
    profileTable: "profiles",

    defaultCurrency: "INR",

    defaultPlanId: "free",

    renewalWarningDays: 5,

    plans: [
      {
        id: "free",
        name: "Free",
        description: "Explore EDUVORA and start learning.",
        price: 0,
        durationDays: 1,
        billingPeriod: "24 hours",
        features: [
          "Basic learning resources",
          "Limited practice questions",
          "Student dashboard",
          "Basic progress tracking"
        ],
        popular: false,
        enabled: true
      },
      {
        id: "weekly",
        name: "Weekly",
        description: "A focused short-term learning plan.",
        price: 59,
        durationDays: 7,
        billingPeriod: "7 days",
        features: [
          "Access to eligible premium resources",
          "Practice question access",
          "Study progress tracking",
          "Mock test access according to plan rules"
        ],
        popular: false,
        enabled: true
      },
      {
        id: "monthly",
        name: "Monthly",
        description: "Consistent learning throughout the month.",
        price: 249,
        durationDays: 30,
        billingPeriod: "30 days",
        features: [
          "Eligible premium learning resources",
          "Practice and PYQ access",
          "Progress analytics",
          "Study planner",
          "Eligible mock tests"
        ],
        popular: true,
        enabled: true
      },
      {
        id: "three-months",
        name: "3 Months",
        description: "Build a stronger preparation routine.",
        price: 699,
        durationDays: 90,
        billingPeriod: "90 days",
        features: [
          "Eligible premium resources",
          "Practice and PYQ access",
          "Advanced progress tracking",
          "Study planning",
          "Eligible mock tests"
        ],
        popular: false,
        enabled: true
      },
      {
        id: "six-months",
        name: "6 Months",
        description: "Long-term preparation and consistency.",
        price: 1299,
        durationDays: 180,
        billingPeriod: "180 days",
        features: [
          "Eligible premium resources",
          "Practice and PYQ access",
          "Advanced progress analytics",
          "Study planning",
          "Eligible mock tests"
        ],
        popular: false,
        enabled: true
      },
      {
        id: "yearly",
        name: "Yearly",
        description: "Extended access for a complete preparation cycle.",
        price: 2499,
        durationDays: 365,
        billingPeriod: "365 days",
        features: [
          "Eligible premium resources",
          "Practice and PYQ access",
          "Advanced progress analytics",
          "Study planning",
          "Year-plan mock test benefits, subject to published rules"
        ],
        popular: false,
        enabled: true
      }
    ],

    payment: {
      enabled: false,
      checkoutEndpoint: null
    }
  };

  const EVENTS = {
    initialized: "eduvora:subscriptioninitialized",
    plansLoaded: "eduvora:plansloaded",
    subscriptionLoaded: "eduvora:subscriptionloaded",
    checkoutRequested: "eduvora:checkoutrequested",
    accessChanged: "eduvora:subscriptionaccesschanged",
    expiring: "eduvora:subscriptionexpiring",
    error: "eduvora:subscriptionerror"
  };

  const state = {
    initialized: false,
    plans: [],
    currentSubscription: null,
    currentPlan: null,
    loading: false,
    lastError: null
  };

  /* =======================================================
     GENERAL HELPERS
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

  async function getCurrentUserId() {
    const supabase = getSupabase();

    // Check the persisted session first. A signed-out visitor should
    // never trigger getUser() or an AuthSessionMissingError.
    if (supabase?.auth?.getSession) {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.warn("[EDUVORA Subscription] Session check failed:", error.message);
        return null;
      }

      const sessionUser = data?.session?.user || null;
      if (!sessionUser) return null;
      return sessionUser.id;
    }

    const auth = window.EDUVORA_AUTH || EDUVORA.auth;
    if (auth && typeof auth.getUser === "function") {
      try {
        const result = await auth.getUser();
        if (!result) return null;
        if (result.id) return result.id;
        if (result.user?.id) return result.user.id;
        if (result.data?.user?.id) return result.data.user.id;
      } catch (error) {
        console.warn("[EDUVORA Subscription] User lookup unavailable:", error.message);
      }
    }

    return null;
  }

  function formatPrice(amount) {
    const value = Number(amount || 0);

    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: CONFIG.defaultCurrency,
        maximumFractionDigits: 0
      }).format(value);
    } catch {
      return `₹${value}`;
    }
  }

  function parseDate(value) {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  function getDaysRemaining(expiryDate) {
    const expiry = parseDate(expiryDate);

    if (!expiry) return null;

    const difference = expiry.getTime() - Date.now();

    return Math.max(
      0,
      Math.ceil(difference / (1000 * 60 * 60 * 24))
    );
  }

  function safeText(value) {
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

  function isValidPlan(plan) {
    return Boolean(
      plan &&
      typeof plan.id === "string" &&
      typeof plan.name === "string" &&
      Number.isFinite(Number(plan.price)) &&
      Number(plan.price) >= 0
    );
  }

  /* =======================================================
     PLAN CATALOGUE
  ======================================================= */

  function getConfiguredPlans() {
    const config = window.EDUVORA_CONFIG || EDUVORA.config || {};

    const configured =
      config.subscriptionPlans ||
      config.plans ||
      null;

    if (Array.isArray(configured) && configured.length) {
      const valid = configured
        .filter(isValidPlan)
        .map((plan) => ({
          ...plan,
          price: Number(plan.price),
          enabled: plan.enabled !== false
        }));

      if (valid.length) return valid;
    }

    return CONFIG.plans.map((plan) => ({ ...plan }));
  }

  function getPlans() {
    return state.plans.length
      ? [...state.plans]
      : getConfiguredPlans();
  }

  function getPlan(planId) {
    return getPlans().find(
      (plan) => plan.id === planId
    ) || null;
  }

  function getActivePlans() {
    return getPlans().filter(
      (plan) => plan.enabled !== false
    );
  }

  function loadPlans() {
    state.plans = getConfiguredPlans();

    dispatch(EVENTS.plansLoaded, {
      plans: getPlans()
    });

    renderPlans();

    return getPlans();
  }

  /* =======================================================
     SUBSCRIPTION NORMALIZATION
  ======================================================= */

  function normalizeSubscription(row) {
    if (!row) return null;

    const plan = getPlan(row.subscription_plans?.slug || row.plan_slug || row.plan_id);

    return {
      id: row.id || null,
      studentId: row.student_id || null,
      planId: row.subscription_plans?.slug || row.plan_slug || row.plan_id || CONFIG.defaultPlanId,
      planName: plan?.name || row.plan_name || "Unknown plan",
      status: String(row.status || "inactive").toLowerCase(),
      startsAt: row.starts_at || null,
      expiresAt: row.expires_at || null,
      paymentReference: row.provider_payment_id || null,
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null
    };
  }

  function isSubscriptionActive(subscription) {
    if (!subscription) return false;

    if (
      !["active", "trialing"].includes(subscription.status)
    ) {
      return false;
    }

    const now = Date.now();

    const start = parseDate(subscription.startsAt);
    const expiry = parseDate(subscription.expiresAt);

    if (start && start.getTime() > now) return false;
    if (expiry && expiry.getTime() <= now) return false;

    return true;
  }

  function getCurrentPlan() {
    if (!isSubscriptionActive(state.currentSubscription)) {
      return getPlan(CONFIG.defaultPlanId);
    }

    return (
      getPlan(state.currentSubscription.planId) ||
      getPlan(CONFIG.defaultPlanId)
    );
  }

  function isPremiumActive() {
    const subscription = state.currentSubscription;

    return Boolean(
      isSubscriptionActive(subscription) &&
      subscription.planId !== CONFIG.defaultPlanId
    );
  }

  /* =======================================================
     LOAD CURRENT SUBSCRIPTION
  ======================================================= */

  async function loadCurrentSubscription() {
    const supabase = getSupabase();

    if (!supabase) {
      state.currentSubscription = null;
      state.currentPlan = getPlan(CONFIG.defaultPlanId);

      renderSubscriptionStatus();

      return null;
    }

    state.loading = true;

    try {
      const userId = await getCurrentUserId();

      if (!userId) {
        state.currentSubscription = null;
        state.currentPlan = getPlan(CONFIG.defaultPlanId);

        renderSubscriptionStatus();

        return null;
      }

      const { data, error } = await supabase
        .from(CONFIG.subscriptionTable)
        .select(
          "id,student_id,plan_id,status,starts_at,expires_at,provider_payment_id,created_at,updated_at,subscription_plans(id,name,slug,price_inr,duration_days,features)"
        )
        .eq("student_id", userId)
        .in("status", ["active", "trialing"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        // Missing database table or denied permissions must not
        // grant paid access.
        throw error;
      }

      state.currentSubscription = normalizeSubscription(data);
      state.currentPlan = getCurrentPlan();

      renderSubscriptionStatus();

      dispatch(EVENTS.subscriptionLoaded, {
        subscription: state.currentSubscription,
        plan: state.currentPlan,
        premium: isPremiumActive()
      });

      checkExpiryWarning();

      return state.currentSubscription;
    } catch (error) {
      state.lastError = error.message;

      console.error(
        "[EDUVORA Subscription] Could not load subscription:",
        error.message
      );

      state.currentSubscription = null;
      state.currentPlan = getPlan(CONFIG.defaultPlanId);

      dispatch(EVENTS.error, {
        message: error.message
      });

      renderSubscriptionStatus();

      return null;
    } finally {
      state.loading = false;
    }
  }

  /* =======================================================
     ACCESS CONTROL
  ======================================================= */

  function hasAccess(feature) {
    const freeFeatures = [
      "basic-learning",
      "basic-dashboard",
      "basic-progress",
      "basic-practice"
    ];

    const plan = getCurrentPlan();

    if (!plan) return false;

    if (plan.id === CONFIG.defaultPlanId) {
      return freeFeatures.includes(feature);
    }

    if (!isPremiumActive()) {
      return freeFeatures.includes(feature);
    }

    // A valid active subscription permits eligible premium
    // features. The backend must independently enforce access.
    const blockedFeatures = [
      "admin",
      "admin-dashboard",
      "payment-management",
      "secure-answer-key"
    ];

    return !blockedFeatures.includes(feature);
  }

  function requireAccess(feature) {
    if (hasAccess(feature)) return true;

    dispatch(EVENTS.accessChanged, {
      allowed: false,
      feature,
      plan: getCurrentPlan()?.id || "free"
    });

    const message =
      "This feature requires an eligible subscription.";

    if (window.EDUVORA_NOTIFICATIONS?.toast) {
      window.EDUVORA_NOTIFICATIONS.toast(message, "info");
    }

    const pricingRoute =
      window.EDUVORA_CONFIG?.routes?.pricing ||
      "pricing.html";

    window.location.href = pricingRoute;

    return false;
  }

  /* =======================================================
     CHECKOUT HANDOFF
  ======================================================= */

  async function requestCheckout(planId) {
    const plan = getPlan(planId);

    if (!plan || plan.enabled === false) {
      throw new Error("This subscription plan is unavailable.");
    }

    if (plan.id === CONFIG.defaultPlanId) {
      return {
        success: true,
        message: "The free plan does not require payment."
      };
    }

    // Payment activation is intentionally disabled until
    // a secure server-side checkout and verification flow
    // has been implemented.
    if (!CONFIG.payment.enabled || !CONFIG.payment.checkoutEndpoint) {
      const message =
        "Online payments are not enabled yet. Paid subscriptions cannot be activated until secure payment verification is configured.";

      dispatch(EVENTS.checkoutRequested, {
        planId,
        paymentEnabled: false
      });

      return {
        success: false,
        paymentEnabled: false,
        message
      };
    }

    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Subscription service is unavailable.");
    }

    const userId = await getCurrentUserId();

    if (!userId) {
      throw new Error("Please log in before purchasing a plan.");
    }

    // The endpoint must be implemented as a trusted backend
    // function. The server determines price and plan validity.
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData?.session?.access_token) {
      throw new Error("Please log in again to continue.");
    }

    const response = await fetch(
      CONFIG.payment.checkoutEndpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization":
            `Bearer ${sessionData.session.access_token}`
        },
        body: JSON.stringify({
          planId
        })
      }
    );

    if (!response.ok) {
      throw new Error("Secure checkout could not be started.");
    }

    const result = await response.json();

    if (!result.checkoutUrl) {
      throw new Error("The checkout service returned an invalid response.");
    }

    let checkoutUrl;

    try {
      checkoutUrl = new URL(
        result.checkoutUrl,
        window.location.origin
      );
    } catch {
      throw new Error("Invalid checkout destination.");
    }

    if (!["https:"].includes(checkoutUrl.protocol)) {
      throw new Error("The checkout destination is not secure.");
    }

    dispatch(EVENTS.checkoutRequested, {
      planId,
      paymentEnabled: true
    });

    window.location.assign(checkoutUrl.href);

    return {
      success: true,
      redirected: true
    };
  }

  /* =======================================================
     EXPIRY WARNINGS
  ======================================================= */

  function checkExpiryWarning() {
    const subscription = state.currentSubscription;

    if (!isSubscriptionActive(subscription)) return;

    const days = getDaysRemaining(subscription.expiresAt);

    if (
      days !== null &&
      days <= CONFIG.renewalWarningDays
    ) {
      dispatch(EVENTS.expiring, {
        daysRemaining: days,
        subscription
      });
    }
  }

  /* =======================================================
     PLAN RENDERING
  ======================================================= */

  function renderPlans() {
    const containers = document.querySelectorAll(
      "[data-subscription-plans], #subscriptionPlans"
    );

    if (!containers.length) return;

    const plans = getActivePlans();

    containers.forEach((container) => {
      container.innerHTML = plans.map((plan) => {
        const isCurrent =
          state.currentPlan?.id === plan.id;

        const features = Array.isArray(plan.features)
          ? plan.features
          : [];

        return `
          <article class="subscription-plan-card ${
            plan.popular ? "is-popular" : ""
          } ${isCurrent ? "is-current" : ""}">

            ${plan.popular
              ? `<span class="subscription-plan-badge">Popular</span>`
              : ""}

            <h3>${safeText(plan.name)}</h3>

            <p>${safeText(plan.description || "")}</p>

            <div class="subscription-plan-price">
              <strong>${formatPrice(plan.price)}</strong>
              <span>${safeText(plan.billingPeriod || "")}</span>
            </div>

            <ul>
              ${features.map((feature) => `
                <li>${safeText(feature)}</li>
              `).join("")}
            </ul>

            <button
              type="button"
              data-subscribe-plan="${safeText(plan.id)}"
              ${isCurrent ? "disabled" : ""}
            >
              ${
                isCurrent
                  ? "Current Plan"
                  : plan.price === 0
                    ? "Choose Free Plan"
                    : "Select Plan"
              }
            </button>
          </article>
        `;
      }).join("");
    });

    bindPlanButtons();
  }

  function bindPlanButtons() {
    document.querySelectorAll(
      "[data-subscribe-plan]"
    ).forEach((button) => {
      if (button.dataset.subscriptionBound === "true") {
        return;
      }

      button.dataset.subscriptionBound = "true";

      button.addEventListener("click", async () => {
        const planId = button.dataset.subscribePlan;

        button.disabled = true;

        try {
          const result = await requestCheckout(planId);

          if (!result.success) {
            showMessage(result.message, "info");
          } else if (result.message) {
            showMessage(result.message, "success");
          }
        } catch (error) {
          console.error(error);
          showMessage(error.message, "error");
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  /* =======================================================
     SUBSCRIPTION STATUS RENDERING
  ======================================================= */

  function renderSubscriptionStatus() {
    const subscription = state.currentSubscription;
    const plan = getCurrentPlan();

    document.querySelectorAll(
      "[data-current-plan]"
    ).forEach((element) => {
      element.textContent = plan?.name || "Free";
    });

    document.querySelectorAll(
      "[data-subscription-status]"
    ).forEach((element) => {
      element.textContent = isSubscriptionActive(subscription)
        ? "Active"
        : "Free";
    });

    document.querySelectorAll(
      "[data-subscription-expiry]"
    ).forEach((element) => {
      const expiry = parseDate(subscription?.expiresAt);

      element.textContent = expiry
        ? expiry.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
          })
        : "No expiry";
    });

    document.querySelectorAll(
      "[data-subscription-days-left]"
    ).forEach((element) => {
      const days = getDaysRemaining(subscription?.expiresAt);

      element.textContent =
        days === null ? "—" : String(days);
    });

    document.querySelectorAll(
      "[data-premium-status]"
    ).forEach((element) => {
      element.textContent = isPremiumActive()
        ? "Premium access active"
        : "Free access";
    });

    document.querySelectorAll(
      "[data-premium-feature]"
    ).forEach((element) => {
      const feature = element.dataset.premiumFeature;

      element.classList.toggle(
        "is-locked",
        !hasAccess(feature)
      );

      element.setAttribute(
        "aria-disabled",
        String(!hasAccess(feature))
      );
    });

    renderPlans();
  }

  /* =======================================================
     MESSAGE DISPLAY
  ======================================================= */

  function showMessage(message, type = "info") {
    const containers = document.querySelectorAll(
      "[data-subscription-message]"
    );

    if (!containers.length) {
      if (window.EDUVORA_NOTIFICATIONS?.toast) {
        window.EDUVORA_NOTIFICATIONS.toast(message, type);
      } else {
        console.info("[EDUVORA Subscription]", message);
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
     PLAN COMPARISON
  ======================================================= */

  function comparePlans(firstPlanId, secondPlanId) {
    const first = getPlan(firstPlanId);
    const second = getPlan(secondPlanId);

    if (!first || !second) {
      return null;
    }

    return {
      first,
      second,
      priceDifference:
        Number(second.price) - Number(first.price),
      durationDifference:
        Number(second.durationDays || 0) -
        Number(first.durationDays || 0)
    };
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      loading: state.loading,
      plans: getPlans(),
      currentSubscription: state.currentSubscription
        ? { ...state.currentSubscription }
        : null,
      currentPlan: state.currentPlan
        ? { ...state.currentPlan }
        : null,
      premiumActive: isPremiumActive(),
      lastError: state.lastError
    };
  }

  async function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.initialized = true;

    loadPlans();

    state.currentPlan = getPlan(CONFIG.defaultPlanId);

    renderSubscriptionStatus();

    await loadCurrentSubscription();

    dispatch(EVENTS.initialized, {
      premium: isPremiumActive()
    });

    console.info(
      "[EDUVORA Subscription] Initialized."
    );

    return getState();
  }

  function destroy() {
    state.initialized = false;
  }

  const Subscription = {
    initialize,
    destroy,

    getPlans,
    getActivePlans,
    getPlan,
    loadPlans,

    loadCurrentSubscription,
    getCurrentPlan,
    getState,

    isPremiumActive,
    isSubscriptionActive,
    hasAccess,
    requireAccess,

    requestCheckout,
    comparePlans,

    renderPlans,
    renderSubscriptionStatus,

    formatPrice,
    getDaysRemaining,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_SUBSCRIPTION = Subscription;
  EDUVORA.subscription = Subscription;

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
