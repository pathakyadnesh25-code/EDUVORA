/* EDUVORA — lightweight 2D page motion. Intentionally no Three.js/WebGL. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Page-specific motivational 3D accents.
     These are lightweight CSS 3D objects, not the homepage Three.js scenes. */
  var pageScenes = {
    "dashboard.html": ["focus", "Your study journey"],
    "examinations.html": ["atom", "Explore your goal"],
    "courses.html": ["books", "Build your knowledge"],
    "subjects.html": ["orbit", "Explore subjects"],
    "chapters.html": ["openbook", "One chapter at a time"],
    "chapter.html": ["molecule", "Understand deeply"],
    "notes.html": ["notebook", "Learn and revise"],
    "formulas.html": ["formula", "Master the concepts"],
    "practice.html": ["target", "Practice makes progress"],
    "pyq.html": ["puzzle", "Learn from past papers"],
    "videos.html": ["play", "Visualise and learn"],
    "mock-tests.html": ["timer", "Train under exam conditions"],
    "results.html": ["trophy", "Celebrate every improvement"],
    "analytics.html": ["chart", "See your progress"],
    "planner.html": ["calendar", "Plan your success"],
    "student-progress.html": ["growth", "Every step counts"],
    "profile.html": ["star", "Your learning identity"],
    "settings.html": ["gear", "Make learning yours"],
    "support.html": ["lifebuoy", "We are here to help"],
    "pricing.html": ["rocket", "Invest in your potential"],
    "login.html": ["lock", "Your learning space"]
  };

  var sceneMarkup = {
    focus: '<div class="ev3d-orbit ev3d-orbit-a"></div><div class="ev3d-orbit ev3d-orbit-b"></div><div class="ev3d-core ev3d-cap">✦</div><i class="ev3d-dot"></i><i class="ev3d-dot ev3d-dot-b"></i>',
    atom: '<div class="ev3d-atom-core"></div><div class="ev3d-ring ev3d-ring-a"></div><div class="ev3d-ring ev3d-ring-b"></div><i class="ev3d-electron"></i>',
    books: '<div class="ev3d-book ev3d-book-a"></div><div class="ev3d-book ev3d-book-b"></div><div class="ev3d-book ev3d-book-c"></div><i class="ev3d-spark"></i>',
    orbit: '<div class="ev3d-orbit ev3d-orbit-a"></div><div class="ev3d-orbit ev3d-orbit-c"></div><div class="ev3d-core">✧</div><i class="ev3d-dot"></i>',
    openbook: '<div class="ev3d-page ev3d-page-left"></div><div class="ev3d-page ev3d-page-right"></div><div class="ev3d-book-spine"></div><i class="ev3d-spark"></i>',
    molecule: '<div class="ev3d-molecule-node n1"></div><div class="ev3d-molecule-node n2"></div><div class="ev3d-molecule-node n3"></div><div class="ev3d-molecule-node n4"></div><div class="ev3d-bond b1"></div><div class="ev3d-bond b2"></div><div class="ev3d-bond b3"></div>',
    notebook: '<div class="ev3d-notebook"><i></i><i></i><i></i></div><div class="ev3d-pencil"></div>',
    formula: '<div class="ev3d-formula-card"><b>∑</b><i>π</i><i>√</i></div><div class="ev3d-orbit ev3d-orbit-b"></div>',
    target: '<div class="ev3d-target t1"></div><div class="ev3d-target t2"></div><div class="ev3d-target t3"></div><div class="ev3d-arrow"></div>',
    puzzle: '<div class="ev3d-puzzle p1">+</div><div class="ev3d-puzzle p2">−</div><div class="ev3d-puzzle p3">×</div>',
    play: '<div class="ev3d-play-disc"><span>▶</span></div><div class="ev3d-orbit ev3d-orbit-a"></div>',
    timer: '<div class="ev3d-clock"><b></b><i></i></div><div class="ev3d-clock-base"></div>',
    trophy: '<div class="ev3d-trophy"><b>★</b><i></i></div><div class="ev3d-pedestal"></div>',
    chart: '<div class="ev3d-chart"><i></i><i></i><i></i><i></i><i></i></div><div class="ev3d-chart-floor"></div>',
    calendar: '<div class="ev3d-calendar"><b></b><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="ev3d-calendar-ring"></div>',
    growth: '<div class="ev3d-growth-stem"></div><div class="ev3d-leaf l1"></div><div class="ev3d-leaf l2"></div><div class="ev3d-leaf l3"></div>',
    star: '<div class="ev3d-star">✦</div><div class="ev3d-orbit ev3d-orbit-a"></div><div class="ev3d-orbit ev3d-orbit-b"></div>',
    gear: '<div class="ev3d-gear">⚙</div><div class="ev3d-orbit ev3d-orbit-c"></div>',
    lifebuoy: '<div class="ev3d-buoy"><i></i></div><div class="ev3d-orbit ev3d-orbit-a"></div>',
    rocket: '<div class="ev3d-rocket"><b></b><i></i></div><div class="ev3d-flame"></div>',
    lock: '<div class="ev3d-lock"><b></b><i></i></div><div class="ev3d-orbit ev3d-orbit-b"></div>'
  };

  function addPageScene() {
    var file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var config = pageScenes[file];
    if (!config || document.querySelector(".ev3d-page-stage")) return;

    var main = document.querySelector("main") || document.body;
    var target = main.querySelector(
      ".dashboard-topbar, .examinations-hero, .courses-hero, .subjects-hero, .chapters-hero, .chapter-hero, .notes-hero, .formulas-hero, .practice-hero, .pyq-hero, .videos-hero, .mock-hero, .results-hero, .analytics-hero, .planner-hero, .progress-hero, .profile-hero, .settings-hero, .support-hero, .pricing-hero, .auth-layout"
    );
    if (!target) {
      var heading = main.querySelector("h1");
      target = heading ? (heading.closest("header, section, article, .container, .page-header") || heading.parentElement) : main;
    }
    if (!target) return;

    target.classList.add("ev3d-scene-host");
    var stage = document.createElement("div");
    stage.className = "ev3d-page-stage ev3d-scene-" + config[0];
    stage.setAttribute("aria-hidden", "true");
    stage.innerHTML = '<div class="ev3d-scene-art">' + (sceneMarkup[config[0]] || "") + '</div><span class="ev3d-scene-caption">' + config[1] + '</span>';
    target.appendChild(stage);
  }

  function injectSceneStyles() {
    if (document.getElementById("ev3d-page-scene-styles")) return;
    var style = document.createElement("style");
    style.id = "ev3d-page-scene-styles";
    style.textContent = `
      .ev3d-scene-host{position:relative!important;isolation:isolate;padding-right:190px!important}
      .ev3d-page-stage{position:absolute;z-index:0;right:clamp(12px,3vw,42px);top:50%;width:178px;height:178px;transform:translateY(-50%);pointer-events:none;perspective:850px;opacity:.94}
      .ev3d-scene-art{position:absolute;inset:8px;transform-style:preserve-3d;animation:ev3d-float 7s ease-in-out infinite}
      .ev3d-scene-caption{position:absolute;bottom:-5px;left:0;right:0;text-align:center;color:rgba(207,218,255,.55);font:700 9px/1.2 Inter, sans-serif;letter-spacing:1.3px;text-transform:uppercase}
      .ev3d-page-stage~*{position:relative}
      .ev3d-orbit{position:absolute;left:50%;top:48%;width:128px;height:52px;border:1px solid rgba(125,166,255,.55);border-radius:50%;transform:translate(-50%,-50%) rotateX(66deg) rotateZ(-24deg);box-shadow:0 0 17px rgba(94,160,255,.12);animation:ev3d-spin 12s linear infinite}
      .ev3d-orbit-b{width:145px;height:72px;border-color:rgba(91,231,209,.55);transform:translate(-50%,-50%) rotateY(65deg) rotateZ(35deg);animation-duration:16s}
      .ev3d-orbit-c{width:112px;height:112px;border-color:rgba(188,145,255,.5);transform:translate(-50%,-50%) rotateX(70deg);animation-duration:20s}
      .ev3d-core,.ev3d-atom-core{position:absolute;left:50%;top:48%;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;color:#fff;font-size:24px;background:radial-gradient(circle at 32% 28%,#d8f8ff,#668bff 42%,#4033a0 76%);box-shadow:0 0 25px rgba(112,146,255,.75),inset -5px -7px 12px rgba(15,12,55,.55);transform:translate(-50%,-50%) translateZ(28px)}
      .ev3d-electron,.ev3d-dot{position:absolute;left:50%;top:48%;width:9px;height:9px;border-radius:50%;background:#8af5ff;box-shadow:0 0 16px #63eaff;transform:translate(55px,-30px);animation:ev3d-orbit-dot 5s linear infinite}
      .ev3d-dot-b{transform:translate(-62px,26px);background:#d5a5ff;animation-duration:7s}
      .ev3d-book{position:absolute;left:50%;top:50%;width:90px;height:24px;border:1px solid rgba(255,255,255,.45);border-radius:5px 9px 9px 5px;background:linear-gradient(110deg,#243d79,#4f7cce 55%,#182c59);box-shadow:0 8px 15px #050b20;transform:translate(-50%,-50%) rotateX(58deg) rotateZ(-24deg) translateZ(12px)}
      .ev3d-book:after{content:"";position:absolute;left:5px;right:5px;bottom:3px;height:3px;background:rgba(255,255,255,.35)}
      .ev3d-book-b{transform:translate(-50%,-50%) rotateX(58deg) rotateZ(-24deg) translate(-5px,-18px) translateZ(27px);background:linear-gradient(110deg,#176b70,#37b8a6,#164d5a)}
      .ev3d-book-c{transform:translate(-50%,-50%) rotateX(58deg) rotateZ(-24deg) translate(6px,17px) translateZ(-5px);background:linear-gradient(110deg,#54358e,#9874dc,#3d286e)}
      .ev3d-page{position:absolute;top:42%;width:65px;height:47px;background:linear-gradient(145deg,#f4f4ff,#a9bde9);border-radius:8px 4px 4px 8px;box-shadow:0 8px 22px rgba(0,0,0,.35);transform:rotateY(28deg) rotateX(16deg) skewY(-7deg)}
      .ev3d-page-left{left:19px}.ev3d-page-right{right:19px;transform:rotateY(-28deg) rotateX(16deg) skewY(7deg)}
      .ev3d-book-spine{position:absolute;left:50%;top:42%;height:52px;width:5px;background:#6f8bc7;transform:translateX(-50%) rotateX(16deg)}
      .ev3d-molecule-node{position:absolute;width:27px;height:27px;border-radius:50%;background:radial-gradient(circle at 30% 25%,#e5ffff,#55cde0 45%,#17618d);box-shadow:0 0 22px rgba(65,208,231,.55);transform:translateZ(25px)}
      .ev3d-molecule-node.n1{left:24px;top:65px}.ev3d-molecule-node.n2{left:82px;top:32px;background:radial-gradient(circle at 30% 25%,#f5e7ff,#a77aff 50%,#49318c)}.ev3d-molecule-node.n3{left:111px;top:99px}.ev3d-molecule-node.n4{left:46px;top:119px;background:radial-gradient(circle at 30% 25%,#fff2d9,#e8a85b 50%,#92572b)}
      .ev3d-bond{position:absolute;height:5px;width:70px;left:40px;top:78px;border-radius:9px;background:linear-gradient(90deg,#52d9e7,#9d8cff);transform:rotate(-29deg);box-shadow:0 0 12px #4dbfd9}.ev3d-bond.b2{left:75px;top:75px;transform:rotate(57deg)}.ev3d-bond.b3{left:31px;top:103px;transform:rotate(47deg);width:58px}
      .ev3d-notebook{position:absolute;left:42px;top:34px;width:82px;height:108px;border-radius:8px;background:linear-gradient(115deg,#253d70,#466cb1);box-shadow:10px 12px 24px #060d24;transform:rotateY(-25deg) rotateX(12deg) rotateZ(-8deg);border-left:8px solid #9ad9df}
      .ev3d-notebook i{display:block;height:2px;margin:20px 12px;background:rgba(224,241,255,.65)}
      .ev3d-pencil{position:absolute;left:128px;top:34px;width:7px;height:112px;border-radius:5px;background:linear-gradient(90deg,#ffcf77,#a86b35);transform:rotate(23deg);box-shadow:0 0 10px rgba(255,197,99,.4)}
      .ev3d-formula-card{position:absolute;left:35px;top:33px;width:105px;height:105px;border:1px solid rgba(160,194,255,.65);border-radius:16px;background:linear-gradient(140deg,rgba(47,75,133,.95),rgba(25,31,72,.88));box-shadow:12px 16px 28px rgba(0,0,0,.4);transform:rotateY(-22deg) rotateX(16deg);display:grid;place-items:center;color:#e8f4ff;font-size:39px}
      .ev3d-formula-card i{position:absolute;font-size:20px;color:#85eee2}.ev3d-formula-card i:nth-of-type(1){left:13px;top:12px}.ev3d-formula-card i:nth-of-type(2){right:12px;bottom:12px}
      .ev3d-target{position:absolute;left:50%;top:48%;border:7px solid #6cb8ff;border-radius:50%;width:96px;height:96px;transform:translate(-50%,-50%) rotateY(28deg);box-shadow:0 0 20px rgba(85,164,255,.22)}.ev3d-target.t2{width:68px;height:68px;border-color:#8d8cff}.ev3d-target.t3{width:38px;height:38px;border-color:#6ee5d2}
      .ev3d-arrow{position:absolute;left:86px;top:36px;width:56px;height:3px;background:#ffe19a;transform:rotate(-42deg);box-shadow:0 0 12px #ffcf72}.ev3d-arrow:after{content:"";position:absolute;right:0;top:-5px;border-left:11px solid #ffe19a;border-top:6px solid transparent;border-bottom:6px solid transparent}
      .ev3d-puzzle{position:absolute;display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:linear-gradient(145deg,#75dcd2,#267b91);color:#072b37;font-size:25px;font-weight:900;box-shadow:8px 10px 20px #050d20;transform:rotateX(24deg) rotateY(-28deg)}.ev3d-puzzle.p1{left:25px;top:32px}.ev3d-puzzle.p2{right:22px;top:65px;background:linear-gradient(145deg,#b89aff,#694ab3)}.ev3d-puzzle.p3{left:58px;bottom:16px;background:linear-gradient(145deg,#ffcf87,#a76b36)}
      .ev3d-play-disc{position:absolute;left:50%;top:48%;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle at 30% 25%,#b2fff5,#23a9ad 52%,#14516d);box-shadow:0 0 35px rgba(44,222,207,.4),10px 16px 25px #050d20;transform:translate(-50%,-50%) rotateY(-18deg);display:grid;place-items:center}.ev3d-play-disc span{color:#fff;font-size:30px;margin-left:5px}
      .ev3d-clock{position:absolute;left:50%;top:45%;width:92px;height:92px;border:8px solid #84baff;border-radius:50%;background:radial-gradient(circle,#273b69,#111a39);box-shadow:0 0 25px rgba(87,153,255,.4),8px 12px 22px #050b1b;transform:translate(-50%,-50%) rotateX(14deg)}.ev3d-clock b,.ev3d-clock i{position:absolute;left:50%;top:50%;width:3px;height:29px;background:#eafaff;transform-origin:50% 0;transform:rotate(0deg)}.ev3d-clock i{height:23px;transform:rotate(125deg);background:#ffcf82}.ev3d-clock-base{position:absolute;left:50%;top:112px;width:100px;height:13px;border-radius:50%;background:#5373a8;transform:translateX(-50%) rotateX(65deg)}
      .ev3d-trophy{position:absolute;left:50%;top:27px;width:62px;height:70px;border-radius:8px 8px 24px 24px;background:linear-gradient(100deg,#9a6327,#ffe7a0 48%,#b57a31);box-shadow:0 0 25px rgba(255,203,103,.28);transform:translateX(-50%) rotateY(-16deg);display:grid;place-items:center;color:#fff3c5;font-size:25px}.ev3d-trophy:before,.ev3d-trophy:after{content:"";position:absolute;top:9px;width:22px;height:28px;border:6px solid #d9a64f}.ev3d-trophy:before{left:-19px;border-right:0;border-radius:18px 0 0 18px}.ev3d-trophy:after{right:-19px;border-left:0;border-radius:0 18px 18px 0}.ev3d-trophy i{position:absolute;bottom:-19px;width:12px;height:22px;background:#d6a34f}.ev3d-pedestal{position:absolute;left:50%;top:119px;width:92px;height:16px;border-radius:5px;background:linear-gradient(90deg,#75502e,#f4cf7e,#75502e);transform:translateX(-50%) rotateX(35deg)}
      .ev3d-chart{position:absolute;left:29px;top:30px;width:120px;height:105px;display:flex;align-items:end;justify-content:space-around;border-bottom:3px solid #7c9bc9;transform:rotateX(16deg) rotateY(-15deg)}.ev3d-chart i{width:15px;border-radius:5px 5px 0 0;background:linear-gradient(#8deee1,#397ac1);box-shadow:0 0 12px rgba(78,191,216,.25);height:35%}.ev3d-chart i:nth-child(2){height:58%;background:linear-gradient(#b9a0ff,#7259bd)}.ev3d-chart i:nth-child(3){height:46%}.ev3d-chart i:nth-child(4){height:78%;background:linear-gradient(#b9a0ff,#7259bd)}.ev3d-chart i:nth-child(5){height:96%}
      .ev3d-calendar{position:absolute;left:39px;top:36px;width:100px;height:100px;border-radius:12px;background:linear-gradient(145deg,#f4f6ff,#9bb6e9);box-shadow:10px 14px 24px #050d20;transform:rotateY(-20deg) rotateX(14deg);display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:30px 12px 12px}.ev3d-calendar b{position:absolute;left:0;right:0;top:0;height:22px;background:linear-gradient(90deg,#6d5cc2,#4d9baf);border-radius:10px 10px 0 0}.ev3d-calendar i{border-radius:3px;background:#637eae}.ev3d-calendar-ring{position:absolute;left:62px;top:24px;width:10px;height:22px;border:3px solid #dbeaff;border-radius:8px;box-shadow:43px 0 #dbeaff}
      .ev3d-growth-stem{position:absolute;left:85px;top:40px;width:5px;height:100px;background:linear-gradient(#72e5b6,#276c60);transform:rotate(18deg);border-radius:8px}.ev3d-leaf{position:absolute;width:43px;height:24px;background:linear-gradient(135deg,#a7f4c7,#269a79);border-radius:100% 0 100% 0;box-shadow:0 0 15px rgba(83,226,165,.25)}.ev3d-leaf.l1{left:45px;top:52px;transform:rotate(18deg)}.ev3d-leaf.l2{left:87px;top:78px;transform:rotate(195deg)}.ev3d-leaf.l3{left:49px;top:105px;transform:rotate(8deg)}
      .ev3d-star{position:absolute;left:50%;top:48%;font-size:78px;color:#f8d58c;text-shadow:0 0 22px rgba(255,206,110,.55);transform:translate(-50%,-50%) rotateY(28deg)}
      .ev3d-gear{position:absolute;left:50%;top:48%;font-size:104px;line-height:1;color:#a99aff;text-shadow:0 0 22px rgba(158,130,255,.4);transform:translate(-50%,-50%)}
      .ev3d-buoy{position:absolute;left:50%;top:48%;width:88px;height:88px;border:19px dashed #8ddedc;border-radius:50%;box-shadow:0 0 24px rgba(95,222,213,.25);transform:translate(-50%,-50%) rotateX(25deg)}
      .ev3d-rocket{position:absolute;left:65px;top:32px;width:38px;height:92px;border-radius:55% 55% 22% 22%;background:linear-gradient(90deg,#dceaff,#779bd7 55%,#3d548a);box-shadow:0 0 25px rgba(119,166,255,.35);transform:rotate(35deg) rotateY(-18deg)}.ev3d-rocket:before,.ev3d-rocket:after{content:"";position:absolute;bottom:8px;border-top:25px solid #e6a76d}.ev3d-rocket:before{left:-16px;border-left:15px solid transparent}.ev3d-rocket:after{right:-16px;border-right:15px solid transparent}.ev3d-rocket b{position:absolute;top:18px;left:9px;width:20px;height:20px;border-radius:50%;background:#62dce7;border:4px solid #eaf6ff}
      .ev3d-flame{position:absolute;left:71px;top:113px;width:24px;height:36px;border-radius:50% 50% 60% 60%;background:linear-gradient(#fff4a7,#ff9d54,transparent);filter:blur(2px);transform:rotate(35deg);animation:ev3d-flame 1s ease-in-out infinite alternate}
      .ev3d-lock{position:absolute;left:53px;top:66px;width:72px;height:59px;border-radius:12px;background:linear-gradient(120deg,#7da5e5,#3a548a);box-shadow:0 10px 25px #050b1c;transform:rotateY(-20deg) rotateX(12deg)}.ev3d-lock b{position:absolute;left:17px;top:-37px;width:35px;height:43px;border:8px solid #b9d9ff;border-bottom:0;border-radius:25px 25px 0 0}.ev3d-lock i{position:absolute;left:31px;top:19px;width:10px;height:18px;border-radius:6px;background:#e7f4ff}
      @keyframes ev3d-float{0%,100%{transform:translateY(0) rotateY(-7deg)}50%{transform:translateY(-9px) rotateY(9deg)}}
      @keyframes ev3d-spin{to{rotate:360deg}}
      @keyframes ev3d-orbit-dot{to{rotate:360deg}}
      @keyframes ev3d-flame{to{transform:rotate(35deg) scale(.8);opacity:.65}}
      @media(max-width:760px){.ev3d-page-stage{width:116px;height:124px;right:8px;opacity:.68;transform:translateY(-50%) scale(.78);transform-origin:right center}.ev3d-scene-host{padding-right:105px!important}.ev3d-scene-caption{font-size:7px;letter-spacing:.7px}}
      @media(max-width:480px){.ev3d-page-stage{display:none}.ev3d-scene-host{padding-right:0!important}}
      @media(prefers-reduced-motion:reduce){.ev3d-scene-art,.ev3d-orbit,.ev3d-electron,.ev3d-dot,.ev3d-flame{animation:none!important}}
    `;
    document.head.appendChild(style);
  }

  function ensureSiteClock() {
    if (window.EDUVORA_SITE_CLOCK || document.querySelector("script[data-eduvora-site-clock]")) return;
    var script = document.createElement("script");
    script.src = new URL("js/site-clock.js", document.baseURI).href;
    script.setAttribute("data-eduvora-site-clock", "true");
    script.async = true;
    document.head.appendChild(script);
  }

  function init() {
    ensureSiteClock();
    injectSceneStyles();
    addPageScene();
    if (reduced || !("IntersectionObserver" in window)) {
      document.querySelectorAll("main section, main article, .dashboard-panel, .analytics-panel, .planner-panel, .results-section, .auth-layout, .pricing-grid")
        .forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var targets = document.querySelectorAll(
      "main section, main article, .dashboard-panel, .analytics-panel, .planner-panel, .results-section, .auth-layout, .pricing-grid"
    );
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -28px 0px" });
    targets.forEach(function (el) {
      if (el.dataset.evMotionReady) return;
      el.dataset.evMotionReady = "true";
      el.classList.add("ev-motion-reveal");
      observer.observe(el);
    });
    document.querySelectorAll(
      ".exam-card, .platform-card, .dashboard-card, .stat-card, .course-card, .subject-card, .chapter-card, .analytics-card, .planner-card, .profile-card, .pricing-card, .mock-test-card, .resource-card, .feature-card"
    ).forEach(function (el) { el.classList.add("ev-motion-card"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();
