
"use strict";

/* ============================================================
   EDUVORA — CENTRAL APPLICATION CONFIGURATION
   File: js/config.js
   Version: 1.0
   ============================================================ */

(function () {
  const EDUVORA_CONFIG = {

    /* --------------------------------------------------------
       1. PLATFORM INFORMATION
       -------------------------------------------------------- */

    app: {
      name: "EDUVORA",
      fullName: "EDUVORA Learning Platform",
      tagline: "Learn Smarter. Achieve More.",
      description:
        "An intelligent learning platform for competitive examinations and school education.",
      version: "1.0.0",
      environment: "development",
      defaultLanguage: "en",
      supportedLanguages: ["en", "hi"],
      defaultTimezone: "Asia/Kolkata",
      currency: "INR",
      country: "IN"
    },


    /* --------------------------------------------------------
       2. WEBSITE SETTINGS
       -------------------------------------------------------- */

    website: {
      basePath: "",
      homepage: "index.html",
      loginPage: "login.html",
      registerPage: "register.html",
      dashboardPage: "dashboard.html",
      pricingPage: "pricing.html",

      supportEmail: "",
      supportPhone: "",

      socialLinks: {
        instagram: "",
        youtube: "",
        linkedin: "",
        telegram: ""
      }
    },


    /* --------------------------------------------------------
       3. EXAMINATION DEFINITIONS
       -------------------------------------------------------- */

    examinations: [

      {
        id: "jee-main",
        name: "JEE Main",
        shortName: "JEE Main",
        category: "engineering",
        description: "Prepare for NTA JEE Main.",
        subjects: ["Physics", "Chemistry", "Mathematics"],
        theme: "jee-main",
        icon: "atom",
        active: true,
        route: "examinations.html?exam=jee-main"
      },

      {
        id: "jee-advanced",
        name: "JEE Advanced",
        shortName: "JEE Advanced",
        category: "engineering",
        description: "Prepare for the JEE Advanced examination.",
        subjects: ["Physics", "Chemistry", "Mathematics"],
        theme: "jee-advanced",
        icon: "orbit",
        active: true,
        route: "examinations.html?exam=jee-advanced"
      },

      {
        id: "neet-ug",
        name: "NEET UG",
        shortName: "NEET",
        category: "medical",
        description: "Prepare for NEET undergraduate medical entrance.",
        subjects: ["Physics", "Chemistry", "Biology"],
        theme: "neet-ug",
        icon: "dna",
        active: true,
        route: "examinations.html?exam=neet-ug"
      },

      {
        id: "mht-cet-pcm",
        name: "MHT-CET PCM",
        shortName: "MHT-CET PCM",
        category: "engineering",
        description: "Maharashtra engineering entrance preparation.",
        subjects: ["Physics", "Chemistry", "Mathematics"],
        theme: "mht-cet-pcm",
        icon: "calculator",
        active: true,
        route: "examinations.html?exam=mht-cet-pcm"
      },

      {
        id: "mht-cet-pcb",
        name: "MHT-CET PCB",
        shortName: "MHT-CET PCB",
        category: "medical",
        description: "Maharashtra PCB entrance preparation.",
        subjects: ["Physics", "Chemistry", "Biology"],
        theme: "mht-cet-pcb",
        icon: "microscope",
        active: true,
        route: "examinations.html?exam=mht-cet-pcb"
      },

      {
        id: "maharashtra-board",
        name: "Maharashtra State Board",
        shortName: "Maharashtra Board",
        category: "school",
        description: "Maharashtra State Board learning resources.",
        subjects: [],
        supportedClasses: ["8", "9", "10", "11", "12"],
        theme: "maharashtra-board",
        icon: "book-open",
        active: true,
        route: "examinations.html?exam=maharashtra-board"
      },

      {
        id: "cbse",
        name: "CBSE",
        shortName: "CBSE",
        category: "school",
        description: "CBSE curriculum learning resources.",
        subjects: [],
        supportedClasses: ["8", "9", "10", "11", "12"],
        theme: "cbse",
        icon: "graduation-cap",
        active: true,
        route: "examinations.html?exam=cbse"
      },

      {
        id: "icse",
        name: "ICSE",
        shortName: "ICSE",
        category: "school",
        description: "ICSE curriculum learning resources.",
        subjects: [],
        supportedClasses: ["8", "9", "10", "11", "12"],
        theme: "icse",
        icon: "school",
        active: true,
        route: "examinations.html?exam=icse"
      }

    ],


    /* --------------------------------------------------------
       4. SUBJECT DEFINITIONS
       -------------------------------------------------------- */

    subjects: {
      engineering: [
        "Physics",
        "Chemistry",
        "Mathematics"
      ],

      medical: [
        "Physics",
        "Chemistry",
        "Biology"
      ],

      school: [
        "Mathematics",
        "Science",
        "English",
        "Social Science"
      ]
    },


    /* --------------------------------------------------------
       5. PLATFORM ROUTES
       -------------------------------------------------------- */

    routes: {
      home: "index.html",
      examinations: "examinations.html",
      subjects: "subjects.html",
      chapter: "chapter.html",
      notes: "notes.html",
      formulas: "formulas.html",
      practice: "practice.html",
      pyq: "pyq.html",
      videos: "videos.html",
      mockTests: "mock-tests.html",
      testInterface: "test-interface.html",
      results: "results.html",

      login: "login.html",
      register: "register.html",
      forgotPassword: "forgot-password.html",

      dashboard: "dashboard.html",
      progress: "progress.html",
      studyPlan: "study-plan.html",
      profile: "profile.html",
      settings: "settings.html",

      pricing: "pricing.html",
      checkout: "checkout.html",

      about: "about.html",
      contact: "contact.html",
      support: "support.html",

      privacy: "privacy-policy.html",
      terms: "terms.html",
      refund: "refund-policy.html"
    },


    /* --------------------------------------------------------
       6. FEATURE SWITCHES
       -------------------------------------------------------- */

    features: {
      authentication: true,
      studentDashboard: true,
      studyTracker: true,
      chapterLearning: true,
      notes: true,
      formulaSheets: true,
      practiceQuestions: true,
      authenticPYQ: true,
      videoLessons: true,
      mockTests: true,
      performanceAnalytics: true,
      personalizedRecommendations: true,
      studyPlanner: true,
      subscriptions: true,
      paymentGateway: false,

      aiTutor: false,
      aiQuestionGenerator: false,
      liveClasses: false,
      discussionCommunity: false
    },


    /* --------------------------------------------------------
       7. SUBSCRIPTION CONFIGURATION
       Prices are configurable and must be finalized before
       enabling live payments.
       -------------------------------------------------------- */

    subscriptions: {
      currency: "INR",

      plans: [
        {
          id: "free",
          name: "Free",
          price: 0,
          durationDays: 1,
          description: "Explore EDUVORA learning resources."
        },
        {
          id: "weekly",
          name: "Weekly",
          price: 59,
          durationDays: 7,
          description: "Seven days of premium access."
        },
        {
          id: "monthly",
          name: "Monthly",
          price: 249,
          durationDays: 30,
          description: "One month of premium access."
        },
        {
          id: "quarterly",
          name: "3 Months",
          price: 699,
          durationDays: 90,
          description: "Three months of premium access."
        },
        {
          id: "half-yearly",
          name: "6 Months",
          price: 1299,
          durationDays: 180,
          description: "Six months of premium access."
        },
        {
          id: "yearly",
          name: "Yearly",
          price: 2499,
          durationDays: 365,
          description: "One year of premium access."
        }
      ],

      individualMockTestPrice: 29
    },


    /* --------------------------------------------------------
       8. STUDENT TRACKING SETTINGS
       -------------------------------------------------------- */

    tracking: {
      enabled: true,
      minimumStudySessionSeconds: 60,
      saveIntervalSeconds: 30,
      trackStudyTime: true,
      trackChapterProgress: true,
      trackPracticeAttempts: true,
      trackPYQAttempts: true,
      trackMockTests: true,
      trackVideoProgress: true,
      trackWeakAreas: true,
      trackStreaks: true
    },


    /* --------------------------------------------------------
       9. QUESTION SYSTEM
       -------------------------------------------------------- */

    questionSystem: {
      separatePracticeAndPYQ: true,
      showSolutions: true,
      showExplanations: true,
      enableQuestionBookmarking: true,
      enableQuestionReporting: true,

      pyq: {
        organizeByYear: true,
        organizeByShift: true,
        organizeByDay: true,
        firstYear: 2019
      }
    },


    /* --------------------------------------------------------
       10. MOCK TEST SETTINGS
       -------------------------------------------------------- */

    mockTests: {
      enableTimer: true,
      enableQuestionNavigation: true,
      enableMarkForReview: true,
      enableAutoSave: true,
      enableNegativeMarking: true,
      showResultAfterSubmission: true
    },


    /* --------------------------------------------------------
       11. DATABASE CONFIGURATION
       -------------------------------------------------------- */

    database: {
      provider: "supabase",

      // Replace these placeholders in the Supabase setup file.
      // Only the public anon/publishable key belongs in frontend.
      supabaseUrl: "https://vwarytaosjswftkyyhss.supabase.co",
      supabaseAnonKey: "sb_publishable_viVCFOeDVRckzXZ7Hfyb9A_d8Mehgon",

      connectionConfigured: true
    },


    /* --------------------------------------------------------
       12. SECURITY AND APPLICATION SETTINGS
       -------------------------------------------------------- */

    security: {
      requireEmailVerification: true,
      neverExposeServiceRoleKey: true,
      validateUserInput: true,
      protectStudentData: true,
      enforceServerSidePaymentVerification: true
    },


    /* --------------------------------------------------------
       13. PERFORMANCE SETTINGS
       -------------------------------------------------------- */

    performance: {
      enableLazyLoading: true,
      enableImageOptimization: true,
      enableAnimations: true,
      enableReducedMotionSupport: true,
      enableAnalytics: true
    },


    /* --------------------------------------------------------
       14. 3D EXPERIENCE
       -------------------------------------------------------- */

    experience3D: {
      enabled: true,
      backgroundContainerId: "eduvora-3d-background",
      canvasId: "eduvora-3d-canvas",
      defaultTheme: "default",
      changeThemeOnExamSelection: true,
      enablePointerInteraction: true,
      enableMobileOptimization: true
    }

  };


  /* ----------------------------------------------------------
     15. CONFIGURATION HELPERS
     ---------------------------------------------------------- */

  const helpers = {

    getExam(examId) {
      return EDUVORA_CONFIG.examinations.find(
        exam => exam.id === examId
      ) || null;
    },

    getActiveExams() {
      return EDUVORA_CONFIG.examinations.filter(
        exam => exam.active
      );
    },

    getExamsByCategory(category) {
      return EDUVORA_CONFIG.examinations.filter(
        exam => exam.category === category && exam.active
      );
    },

    getPlan(planId) {
      return EDUVORA_CONFIG.subscriptions.plans.find(
        plan => plan.id === planId
      ) || null;
    },

    getRoute(routeName) {
      return EDUVORA_CONFIG.routes[routeName] || null;
    },

    getCurrentExam() {
      const params = new URLSearchParams(window.location.search);
      const examId = params.get("exam");

      return examId ? this.getExam(examId) : null;
    },

    isFeatureEnabled(featureName) {
      return EDUVORA_CONFIG.features[featureName] === true;
    }

  };


  /* ----------------------------------------------------------
     16. PUBLIC APPLICATION API
     ---------------------------------------------------------- */

  window.EDUVORA_CONFIG = Object.freeze(EDUVORA_CONFIG);

  window.EDUVORA = window.EDUVORA || {};

  window.EDUVORA.config = window.EDUVORA_CONFIG;
  window.EDUVORA.helpers = helpers;

  console.info(
    "EDUVORA configuration loaded:",
    EDUVORA_CONFIG.app.version
  );

})();
