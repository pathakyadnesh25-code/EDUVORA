
"use strict";

/* =========================================================
   EDUVORA — PAYMENT MANAGEMENT
   File: js/payment.js

   Features:
   1. Payment configuration.
   2. Secure checkout initialization.
   3. Payment order creation through backend.
   4. Checkout provider integration point.
   5. Backend payment verification.
   6. Payment status display.
   7. Payment history.
   8. Subscription refresh after verification.
   9. Error handling and payment events.

   SECURITY RULES:
   - No secret keys in frontend.
   - No browser-side payment success activation.
   - No client-side subscription status updates.
   - Backend must verify provider signatures.
   - Webhooks must be verified server-side.
========================================================= */

(function () {
  "use strict";

  const EDUVORA = window.EDUVORA = window.EDUVORA || {};

  const CONFIG = {
    currency: "INR",

    provider: "razorpay",

    enabled: false,

    // Configure these only after creating secure backend
    // endpoints and completing payment provider setup.
    createOrderEndpoint: null,
    verifyPaymentEndpoint: null,
    paymentHistoryTable: "payment_transactions",

    maxAmount: 100000,

    allowedMethods: [
      "card",
      "upi",
      "netbanking",
      "wallet"
    ],

    testMode: true
  };

  const EVENTS = {
    initialized: "eduvora:paymentinitialized",
    checkoutStarted: "eduvora:paymentcheckoutstarted",
    orderCreated: "eduvora:paymentordercreated",
    success: "eduvora:paymentsuccess",
    failed: "eduvora:paymentfailed",
    verified: "eduvora:paymentverified",
    historyLoaded: "eduvora:paymenthistoryloaded",
    error: "eduvora:paymenterror"
  };

  const state = {
    initialized: false,
    loading: false,
    processing: false,
    currentOrder: null,
    currentPayment: null,
    history: [],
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

  async function getSession() {
    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Payment service is unavailable.");
    }

    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    if (!data?.session?.access_token) {
      throw new Error("Please log in to continue.");
    }

    return data.session;
  }

  function getUserId(session) {
    return session?.user?.id || null;
  }

  function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: CONFIG.currency,
      maximumFractionDigits: 2
    }).format(Number(amount || 0));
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

  function validateAmount(amount) {
    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > CONFIG.maxAmount
    ) {
      throw new Error("Invalid payment amount.");
    }

    return Math.round(value * 100) / 100;
  }

  function getSubscriptionModule() {
    return (
      window.EDUVORA_SUBSCRIPTION ||
      EDUVORA.subscription ||
      null
    );
  }

  /* =======================================================
     BACKEND REQUEST
  ======================================================= */

  async function backendRequest(endpoint, payload) {
    if (!endpoint) {
      throw new Error(
        "Secure payment backend has not been configured."
      );
    }

    const session = await getSession();

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`
      },
      body: JSON.stringify(payload)
    });

    let result = {};

    try {
      result = await response.json();
    } catch {
      throw new Error("Invalid response from payment server.");
    }

    if (!response.ok) {
      throw new Error(
        result.message ||
        result.error ||
        "Payment server request failed."
      );
    }

    return result;
  }

  /* =======================================================
     CREATE PAYMENT ORDER
  ======================================================= */

  async function createOrder(planId) {
    if (!CONFIG.enabled) {
      throw new Error(
        "Online payments are not enabled yet."
      );
    }

    if (!CONFIG.createOrderEndpoint) {
      throw new Error(
        "Payment order backend is not configured."
      );
    }

    if (!planId || typeof planId !== "string") {
      throw new Error("Please select a valid subscription plan.");
    }

    const subscription = getSubscriptionModule();

    const plan = subscription?.getPlan(planId);

    if (!plan || Number(plan.price) <= 0) {
      throw new Error("Invalid paid subscription plan.");
    }

    state.loading = true;

    try {
      const result = await backendRequest(
        CONFIG.createOrderEndpoint,
        {
          planId
        }
      );

      if (
        !result.orderId ||
        !Number.isFinite(Number(result.amount)) ||
        !result.currency
      ) {
        throw new Error(
          "The payment server returned invalid order details."
        );
      }

      const order = {
        orderId: result.orderId,
        amount: Number(result.amount),
        currency: result.currency,
        planId,
        provider: result.provider || CONFIG.provider,
        createdAt: new Date().toISOString()
      };

      // The amount returned by the server is authoritative.
      // Do not replace it with a browser-calculated amount.
      state.currentOrder = order;

      dispatch(EVENTS.orderCreated, {
        orderId: order.orderId,
        planId: order.planId,
        amount: order.amount,
        currency: order.currency
      });

      return {
        ...order,
        providerData: result.providerData || null
      };
    } finally {
      state.loading = false;
    }
  }

  /* =======================================================
     PAYMENT PROVIDER CHECKOUT
  ======================================================= */

  function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const existing = document.querySelector(
        'script[data-eduvora-razorpay]'
      );

      if (existing) {
        existing.addEventListener("load", () => resolve(true), {
          once: true
        });

        existing.addEventListener("error", () => {
          reject(new Error("Payment provider could not load."));
        }, { once: true });

        return;
      }

      const script = document.createElement("script");

      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.dataset.eduvoraRazorpay = "true";

      script.onload = () => resolve(true);

      script.onerror = () => {
        reject(
          new Error("Payment provider could not be loaded.")
        );
      };

      document.head.appendChild(script);
    });
  }

  async function openCheckout(order, plan) {
    if (!order || !order.orderId) {
      throw new Error("Payment order is missing.");
    }

    if (!CONFIG.enabled) {
      throw new Error("Online payments are disabled.");
    }

    if (order.provider !== "razorpay") {
      throw new Error("Unsupported payment provider.");
    }

    await loadRazorpayScript();

    if (!window.Razorpay) {
      throw new Error("Payment checkout is unavailable.");
    }

    const providerData = order.providerData || {};

    // Razorpay key_id is public. The secret key must remain
    // exclusively on the trusted backend.
    if (!providerData.keyId) {
      throw new Error(
        "The payment server did not provide a public checkout key."
      );
    }

    return new Promise((resolve, reject) => {
      let settled = false;

      const options = {
        key: providerData.keyId,
        amount: Math.round(order.amount * 100),
        currency: order.currency,
        name: "EDUVORA",
        description: `${plan.name} Subscription`,
        order_id: order.orderId,

        handler: async (response) => {
          if (settled) return;

          settled = true;

          try {
            const verification = await verifyPayment({
              orderId: order.orderId,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              planId: plan.id
            });

            resolve(verification);
          } catch (error) {
            reject(error);
          }
        },

        modal: {
          ondismiss: () => {
            if (settled) return;

            settled = true;

            dispatch(EVENTS.failed, {
              orderId: order.orderId,
              reason: "checkout_closed"
            });

            reject(
              new Error("Payment checkout was closed.")
            );
          }
        },

        theme: {
          color: "#8B5CF6"
        }
      };

      try {
        const checkout = new window.Razorpay(options);

        checkout.on("payment.failed", (response) => {
          if (settled) return;

          settled = true;

          const description =
            response?.error?.description ||
            "Payment failed.";

          dispatch(EVENTS.failed, {
            orderId: order.orderId,
            reason: description
          });

          reject(new Error(description));
        });

        dispatch(EVENTS.checkoutStarted, {
          orderId: order.orderId,
          planId: plan.id
        });

        checkout.open();
      } catch (error) {
        settled = true;
        reject(error);
      }
    });
  }

  /* =======================================================
     VERIFY PAYMENT
  ======================================================= */

  async function verifyPayment(details) {
    if (!CONFIG.enabled || !CONFIG.verifyPaymentEndpoint) {
      throw new Error(
        "Secure payment verification is not configured."
      );
    }

    if (
      !details ||
      !details.orderId ||
      !details.paymentId ||
      !details.signature
    ) {
      throw new Error("Payment verification details are incomplete.");
    }

    state.processing = true;

    try {
      const result = await backendRequest(
        CONFIG.verifyPaymentEndpoint,
        {
          orderId: details.orderId,
          paymentId: details.paymentId,
          signature: details.signature,
          planId: details.planId
        }
      );

      // The backend must independently verify the provider
      // signature and confirm the transaction with the provider.
      if (
        result.verified !== true ||
        result.status !== "paid"
      ) {
        throw new Error(
          "Payment has not been verified. Please contact support if money was deducted."
        );
      }

      state.currentPayment = {
        orderId: details.orderId,
        paymentId: details.paymentId,
        status: "paid",
        verified: true,
        verifiedAt: new Date().toISOString()
      };

      dispatch(EVENTS.verified, {
        orderId: details.orderId,
        paymentId: details.paymentId
      });

      dispatch(EVENTS.success, {
        orderId: details.orderId,
        paymentId: details.paymentId
      });

      // Reload server-controlled subscription data.
      const subscription = getSubscriptionModule();

      if (
        subscription &&
        typeof subscription.loadCurrentSubscription === "function"
      ) {
        await subscription.loadCurrentSubscription();
      }

      showMessage(
        "Payment verified successfully.",
        "success"
      );

      return {
        success: true,
        verified: true,
        status: "paid"
      };
    } catch (error) {
      state.lastError = error.message;

      dispatch(EVENTS.error, {
        message: error.message,
        orderId: details.orderId
      });

      dispatch(EVENTS.failed, {
        orderId: details.orderId,
        reason: error.message
      });

      showMessage(error.message, "error");

      throw error;
    } finally {
      state.processing = false;
    }
  }

  /* =======================================================
     COMPLETE PURCHASE FLOW
  ======================================================= */

  async function purchasePlan(planId) {
    if (state.processing) {
      throw new Error("Another payment is already processing.");
    }

    const subscription = getSubscriptionModule();

    if (!subscription) {
      throw new Error("Subscription service is unavailable.");
    }

    const plan = subscription.getPlan(planId);

    if (!plan || plan.enabled === false) {
      throw new Error("Selected plan is unavailable.");
    }

    if (Number(plan.price) <= 0) {
      throw new Error(
        "The free plan does not require payment."
      );
    }

    if (!CONFIG.enabled) {
      const message =
        "Payments are not live yet. Secure backend configuration is required before purchasing.";

      showMessage(message, "info");

      return {
        success: false,
        paymentEnabled: false,
        message
      };
    }

    state.processing = true;

    try {
      await getSession();

      const order = await createOrder(planId);

      const result = await openCheckout(order, plan);

      return result;
    } catch (error) {
      state.lastError = error.message;

      dispatch(EVENTS.failed, {
        planId,
        reason: error.message
      });

      showMessage(error.message, "error");

      throw error;
    } finally {
      state.processing = false;
    }
  }

  /* =======================================================
     PAYMENT HISTORY
  ======================================================= */

  async function loadPaymentHistory() {
    const supabase = getSupabase();

    if (!supabase) {
      state.history = [];
      renderPaymentHistory();
      return [];
    }

    state.loading = true;

    try {
      const session = await getSession();

      const userId = getUserId(session);

      if (!userId) {
        state.history = [];
        renderPaymentHistory();
        return [];
      }

      const { data, error } = await supabase
        .from(CONFIG.paymentHistoryTable)
        .select(
          "id,student_id,order_id,payment_id,amount,currency,status,plan_id,created_at"
        )
        .eq("student_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      state.history = Array.isArray(data) ? data : [];

      renderPaymentHistory();

      dispatch(EVENTS.historyLoaded, {
        count: state.history.length
      });

      return [...state.history];
    } catch (error) {
      state.lastError = error.message;

      console.error(
        "[EDUVORA Payment] History loading failed:",
        error.message
      );

      state.history = [];

      renderPaymentHistory();

      return [];
    } finally {
      state.loading = false;
    }
  }

  function renderPaymentHistory() {
    const containers = document.querySelectorAll(
      "[data-payment-history], #paymentHistory"
    );

    containers.forEach((container) => {
      if (!state.history.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No payment history</h3>
            <p>Your completed transactions will appear here.</p>
          </div>
        `;

        return;
      }

      container.innerHTML = state.history.map((payment) => {
        const amount = formatPrice(payment.amount);

        const date = payment.created_at
          ? new Date(payment.created_at).toLocaleDateString("en-IN")
          : "—";

        return `
          <article class="payment-history-item">
            <div>
              <strong>${safeText(payment.plan_id || "Subscription")}</strong>
              <p>${safeText(date)}</p>
            </div>

            <div>
              <strong>${safeText(amount)}</strong>
              <span class="payment-status payment-status-${safeText(
                payment.status || "unknown"
              )}">
                ${safeText(payment.status || "Unknown")}
              </span>
            </div>
          </article>
        `;
      }).join("");
    });
  }

  /* =======================================================
     PAYMENT STATUS DISPLAY
  ======================================================= */

  function renderPaymentStatus(status, message = "") {
    document.querySelectorAll(
      "[data-payment-status]"
    ).forEach((element) => {
      element.textContent = status;
      element.dataset.status = status.toLowerCase();
    });

    document.querySelectorAll(
      "[data-payment-message]"
    ).forEach((element) => {
      element.textContent = message;
      element.hidden = !message;
    });
  }

  function showMessage(message, type = "info") {
    const containers = document.querySelectorAll(
      "[data-payment-message]"
    );

    if (!containers.length) {
      if (window.EDUVORA_NOTIFICATIONS?.toast) {
        window.EDUVORA_NOTIFICATIONS.toast(message, type);
      } else {
        console.info("[EDUVORA Payment]", message);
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
     BUTTON BINDING
  ======================================================= */

  function bindPaymentButtons() {
    document.querySelectorAll(
      "[data-payment-plan]"
    ).forEach((button) => {
      if (button.dataset.paymentBound === "true") {
        return;
      }

      button.dataset.paymentBound = "true";

      button.addEventListener("click", async () => {
        const planId = button.dataset.paymentPlan;

        button.disabled = true;

        try {
          await purchasePlan(planId);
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
     PUBLIC API
  ======================================================= */

  function getState() {
    return {
      initialized: state.initialized,
      loading: state.loading,
      processing: state.processing,
      currentOrder: state.currentOrder
        ? { ...state.currentOrder }
        : null,
      currentPayment: state.currentPayment
        ? { ...state.currentPayment }
        : null,
      history: [...state.history],
      lastError: state.lastError,
      paymentEnabled: CONFIG.enabled
    };
  }

  async function initialize() {
    if (state.initialized) {
      return getState();
    }

    state.initialized = true;

    bindPaymentButtons();

    renderPaymentStatus(
      CONFIG.enabled ? "Ready" : "Not configured",
      CONFIG.enabled
        ? "Secure payment service is configured."
        : "Online payments are not enabled yet."
    );

    dispatch(EVENTS.initialized, {
      enabled: CONFIG.enabled,
      provider: CONFIG.provider
    });

    console.info("[EDUVORA Payment] Initialized.");

    return getState();
  }

  function destroy() {
    state.initialized = false;
  }

  const Payment = {
    initialize,
    destroy,

    createOrder,
    openCheckout,
    verifyPayment,
    purchasePlan,

    loadPaymentHistory,
    renderPaymentHistory,
    renderPaymentStatus,

    getState,
    formatPrice,

    events: EVENTS,
    config: CONFIG
  };

  window.EDUVORA_PAYMENT = Payment;
  EDUVORA.payment = Payment;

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
