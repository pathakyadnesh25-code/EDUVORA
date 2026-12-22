
/* ============================================================
   EDUVORA — ADVANCED 3D ANIMATION ENGINE
   Version: 1.0.0
   File: js/home-3d.js

   Engine:
   - Three.js
   - Fullscreen interactive galaxy
   - Examination-specific environments
   - Particle systems
   - Planetary orbits
   - Dynamic lighting
   - Responsive rendering
   ============================================================ */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";

  /* ==========================================================
     CONFIGURATION
     ========================================================== */

  const CONFIG = {
    container: "eduvora-3d-background",
    canvas: "eduvora-3d-canvas",

    maxPixelRatio: 1.75,

    starCount: 3500,
    particleCount: 850,

    cameraZ: 13,

    transitionDuration: 1.8,

    rotationSpeed: 0.00012,

    mouseInfluence: 0.35,

    mobileStarCount: 1400,
    mobileParticleCount: 350
  };

  const EXAM_THEMES = {
    default: {
      primary: "#9272ff",
      secondary: "#4d5eff",
      accent: "#5ee8ff",
      background: "#080713",
      energy: "#9b72ff"
    },

    "jee-main": {
      primary: "#558bff",
      secondary: "#7259ff",
      accent: "#64ddff",
      background: "#070b1b",
      energy: "#648aff"
    },

    "jee-advanced": {
      primary: "#8b68ff",
      secondary: "#e16bff",
      accent: "#6ceaff",
      background: "#0d071c",
      energy: "#a16aff"
    },

    "neet-ug": {
      primary: "#42d8b2",
      secondary: "#397de7",
      accent: "#b0ffb8",
      background: "#061612",
      energy: "#4ce5a8"
    },

    "mht-cet-pcm": {
      primary: "#ff9d55",
      secondary: "#815bff",
      accent: "#65dfff",
      background: "#150d14",
      energy: "#ff9d55"
    },

    "mht-cet-pcb": {
      primary: "#45d7b5",
      secondary: "#5a8cff",
      accent: "#a2f9d9",
      background: "#061714",
      energy: "#55e9bd"
    },

    "maharashtra-board": {
      primary: "#ff9b69",
      secondary: "#bb73ff",
      accent: "#ffe19a",
      background: "#160b15",
      energy: "#ffab78"
    },

    cbse: {
      primary: "#5f9fff",
      secondary: "#a078ff",
      accent: "#74e5ff",
      background: "#080d1c",
      energy: "#70a5ff"
    },

    icse: {
      primary: "#d18aff",
      secondary: "#758bff",
      accent: "#f2a9e8",
      background: "#130a1b",
      energy: "#d18aff"
    }
  };

  /* ==========================================================
     APPLICATION STATE
     ========================================================== */

  const state = {
    initialized: false,
    destroyed: false,

    scene: null,
    camera: null,
    renderer: null,

    clock: new THREE.Clock(),

    animationFrame: null,

    starField: null,
    particleField: null,

    centralCore: null,
    centralGlow: null,

    orbitGroup: null,
    planets: [],

    ambientLight: null,
    mainLight: null,

    targetRotationX: 0,
    targetRotationY: 0,

    currentTheme: "default",
    currentColors: null,

    transitionProgress: 1,
    transitionStart: 0,
    transitionFrom: null,
    transitionTo: null,

    mouseX: 0,
    mouseY: 0,

    isMobile: false,
    isVisible: true,
    isReducedMotion: false,

    elapsed: 0
  };

  const container = document.getElementById(CONFIG.container);
  const canvas = document.getElementById(CONFIG.canvas);

  if (!container || !canvas) {
    console.warn(
      "EDUVORA 3D: Background container or canvas not found."
    );
    return;
  }

  /* ==========================================================
     UTILITIES
     ========================================================== */

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

  const lerp = (start, end, amount) =>
    start + (end - start) * amount;

  const smoothStep = (value) =>
    value * value * (3 - 2 * value);

  const getColor = (hex) => new THREE.Color(hex);

  function isMobileDevice() {
    return (
      window.matchMedia("(max-width: 760px)").matches ||
      navigator.maxTouchPoints > 0
    );
  }

  function getReducedMotionPreference() {
    return window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
  }

  /* ==========================================================
     SCENE INITIALIZATION
     ========================================================== */

  function initialize() {
    if (state.initialized) return;

    state.isMobile = isMobileDevice();
    state.isReducedMotion = getReducedMotionPreference();

    state.scene = new THREE.Scene();

    state.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );

    state.camera.position.set(0, 0, CONFIG.cameraZ);

    state.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !state.isMobile,
      powerPreference: "high-performance"
    });

    state.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        state.isMobile ? 1.25 : CONFIG.maxPixelRatio
      )
    );

    state.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    state.renderer.outputColorSpace = THREE.SRGBColorSpace;

    state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    state.renderer.toneMappingExposure = 1.15;

    state.currentColors = {
      primary: getColor(EXAM_THEMES.default.primary),
      secondary: getColor(EXAM_THEMES.default.secondary),
      accent: getColor(EXAM_THEMES.default.accent),
      energy: getColor(EXAM_THEMES.default.energy)
    };

    createLighting();
    createStarField();
    createParticleField();
    createCentralCore();
    createOrbitalSystem();

    attachEvents();

    state.initialized = true;

    resize();
    animate();

    console.info("EDUVORA 3D engine initialized.");
  }

  /* ==========================================================
     LIGHTING
     ========================================================== */

  function createLighting() {
    state.ambientLight = new THREE.AmbientLight(
      0x8274ff,
      1.25
    );

    state.scene.add(state.ambientLight);

    state.mainLight = new THREE.PointLight(
      0x9b72ff,
      9,
      40
    );

    state.mainLight.position.set(0, 0, 2);

    state.scene.add(state.mainLight);

    const blueLight = new THREE.PointLight(
      0x526cff,
      5,
      35
    );

    blueLight.position.set(-8, 4, -5);

    state.scene.add(blueLight);

    const cyanLight = new THREE.PointLight(
      0x55eaff,
      4,
      35
    );

    cyanLight.position.set(8, -4, -5);

    state.scene.add(cyanLight);
  }

  /* ==========================================================
     STAR FIELD
     ========================================================== */

  function createStarField() {
    const count = state.isMobile
      ? CONFIG.mobileStarCount
      : CONFIG.starCount;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const colorA = getColor("#ffffff");
    const colorB = getColor("#a68aff");
    const colorC = getColor("#65dcff");

    for (let i = 0; i < count; i++) {
      const index = i * 3;

      positions[index] = (Math.random() - 0.5) * 65;
      positions[index + 1] = (Math.random() - 0.5) * 45;
      positions[index + 2] = (Math.random() - 0.5) * 35 - 8;

      const selected = Math.random();

      const color =
        selected < 0.55
          ? colorA
          : selected < 0.8
            ? colorB
            : colorC;

      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;

      sizes[i] = Math.random() * 1.5 + 0.3;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    geometry.setAttribute(
      "size",
      new THREE.BufferAttribute(sizes, 1)
    );

    const material = new THREE.PointsMaterial({
      size: state.isMobile ? 0.045 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    state.starField = new THREE.Points(
      geometry,
      material
    );

    state.scene.add(state.starField);
  }

  /* ==========================================================
     FLOATING ENERGY PARTICLES
     ========================================================== */

  function createParticleField() {
    const count = state.isMobile
      ? CONFIG.mobileParticleCount
      : CONFIG.particleCount;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const primary = getColor("#9272ff");
    const secondary = getColor("#62dfff");

    for (let i = 0; i < count; i++) {
      const index = i * 3;

      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 11 + 2;

      positions[index] = Math.cos(angle) * radius;
      positions[index + 1] =
        Math.sin(angle) * radius * 0.65;

      positions[index + 2] =
        (Math.random() - 0.5) * 12;

      const color =
        Math.random() > 0.5
          ? primary
          : secondary;

      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    const material = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    state.particleField = new THREE.Points(
      geometry,
      material
    );

    state.scene.add(state.particleField);
  }

  /* ==========================================================
     CENTRAL ENERGY CORE
     ========================================================== */

  function createCentralCore() {
    const group = new THREE.Group();

    const geometry = new THREE.IcosahedronGeometry(
      1.65,
      5
    );

    const material = new THREE.MeshStandardMaterial({
      color: 0x9272ff,
      emissive: 0x5130bb,
      emissiveIntensity: 1.8,
      roughness: 0.28,
      metalness: 0.7,
      transparent: true,
      opacity: 0.9
    });

    const core = new THREE.Mesh(
      geometry,
      material
    );

    group.add(core);

    const innerGeometry = new THREE.SphereGeometry(
      0.88,
      48,
      48
    );

    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0x9e8aff,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending
    });

    const inner = new THREE.Mesh(
      innerGeometry,
      innerMaterial
    );

    group.add(inner);

    const glowGeometry = new THREE.SphereGeometry(
      2.3,
      32,
      32
    );

    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x9272ff,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    state.centralGlow = new THREE.Mesh(
      glowGeometry,
      glowMaterial
    );

    group.add(state.centralGlow);

    /* ENERGY ORBIT RINGS */

    for (let i = 0; i < 3; i++) {
      const ringGeometry = new THREE.TorusGeometry(
        2.2 + i * 0.42,
        0.009,
        8,
        160
      );

      const ringMaterial = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0x62dfff : 0xa78aff,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending
      });

      const ring = new THREE.Mesh(
        ringGeometry,
        ringMaterial
      );

      ring.rotation.x =
        Math.PI / 2 + (Math.random() - 0.5) * 0.7;

      ring.rotation.y =
        (Math.random() - 0.5) * 0.8;

      ring.userData.speed =
        (Math.random() - 0.5) * 0.12;

      group.add(ring);
    }

    state.centralCore = group;

    state.scene.add(group);
  }

  /* ==========================================================
     ORBITAL PLANET SYSTEM
     ========================================================== */

  function createOrbitalSystem() {
    const group = new THREE.Group();

    const planetSettings = [
      {
        radius: 0.43,
        distance: 5.1,
        color: 0x6d91ff,
        speed: 0.18,
        angle: 0
      },
      {
        radius: 0.28,
        distance: 6.7,
        color: 0x67e6dc,
        speed: -0.12,
        angle: 2.2
      },
      {
        radius: 0.55,
        distance: 8.3,
        color: 0xb58aff,
        speed: 0.075,
        angle: 4.4
      },
      {
        radius: 0.21,
        distance: 4.1,
        color: 0xffa4dc,
        speed: -0.24,
        angle: 1.1
      }
    ];

    planetSettings.forEach((settings, index) => {
      const planetGroup = new THREE.Group();

      const geometry = new THREE.SphereGeometry(
        settings.radius,
        32,
        32
      );

      const material = new THREE.MeshStandardMaterial({
        color: settings.color,
        roughness: 0.55,
        metalness: 0.4,
        emissive: settings.color,
        emissiveIntensity: 0.3
      });

      const planet = new THREE.Mesh(
        geometry,
        material
      );

      planetGroup.add(planet);

      if (index === 2) {
        const ringGeometry = new THREE.TorusGeometry(
          settings.radius * 1.65,
          0.025,
          8,
          80
        );

        const ringMaterial = new THREE.MeshBasicMaterial({
          color: 0xd1baff,
          transparent: true,
          opacity: 0.65
        });

        const ring = new THREE.Mesh(
          ringGeometry,
          ringMaterial
        );

        ring.rotation.x = Math.PI / 2.5;

        planetGroup.add(ring);
      }

      group.add(planetGroup);

      state.planets.push({
        object: planetGroup,
        distance: settings.distance,
        speed: settings.speed,
        angle: settings.angle,
        verticalOffset:
          (Math.random() - 0.5) * 3
      });
    });

    state.orbitGroup = group;

    state.scene.add(group);
  }

  /* ==========================================================
     THEME TRANSITIONS
     ========================================================== */

  function createThemeColors(theme) {
    return {
      primary: getColor(theme.primary),
      secondary: getColor(theme.secondary),
      accent: getColor(theme.accent),
      energy: getColor(theme.energy)
    };
  }

  function setExamTheme(examName) {
    const requestedTheme = EXAM_THEMES[examName]
      ? examName
      : "default";

    if (requestedTheme === state.currentTheme) {
      return;
    }

    const nextTheme = EXAM_THEMES[requestedTheme];

    state.transitionFrom = {
      primary: state.currentColors.primary.clone(),
      secondary: state.currentColors.secondary.clone(),
      accent: state.currentColors.accent.clone(),
      energy: state.currentColors.energy.clone()
    };

    state.transitionTo = createThemeColors(nextTheme);

    state.transitionStart = performance.now();

    state.transitionProgress = 0;
    state.currentTheme = requestedTheme;

    updateThemeTransition(0);

    container.dataset.examTheme = requestedTheme;

    window.dispatchEvent(
      new CustomEvent("eduvora:themechange", {
        detail: {
          examination: requestedTheme
        }
      })
    );
  }

  function updateThemeTransition() {
    if (
      !state.transitionFrom ||
      !state.transitionTo
    ) {
      return;
    }

    const duration =
      CONFIG.transitionDuration * 1000;

    const rawProgress = clamp(
      (performance.now() - state.transitionStart) /
        duration,
      0,
      1
    );

    const progress = smoothStep(rawProgress);

    state.transitionProgress = progress;

    const mixColor = (key) =>
      state.transitionFrom[key].clone().lerp(
        state.transitionTo[key],
        progress
      );

    state.currentColors = {
      primary: mixColor("primary"),
      secondary: mixColor("secondary"),
      accent: mixColor("accent"),
      energy: mixColor("energy")
    };

    const primary = state.currentColors.primary;
    const secondary = state.currentColors.secondary;
    const energy = state.currentColors.energy;

    state.centralCore.children[0].material.color.copy(
      primary
    );

    state.centralCore.children[0].material.emissive.copy(
      energy
    );

    state.centralCore.children[2].material.color.copy(
      energy
    );

    state.mainLight.color.copy(energy);

    if (state.centralCore.children[0]) {
      state.centralCore.children[0].material.needsUpdate = true;
    }

    if (state.starField) {
      state.starField.material.opacity =
        lerp(0.65, 0.95, progress);
    }

    if (rawProgress >= 1) {
      state.transitionFrom = null;
      state.transitionTo = null;
    }
  }

  /* ==========================================================
     POINTER INTERACTION
     ========================================================== */

  function handlePointerMove(event) {
    const x =
      (event.clientX / window.innerWidth) * 2 - 1;

    const y =
      (event.clientY / window.innerHeight) * 2 - 1;

    state.mouseX = x;
    state.mouseY = y;

    state.targetRotationY =
      x * CONFIG.mouseInfluence;

    state.targetRotationX =
      y * CONFIG.mouseInfluence;
  }

  function handleTouchMove(event) {
    if (!event.touches || !event.touches.length) {
      return;
    }

    const touch = event.touches[0];

    const x =
      (touch.clientX / window.innerWidth) * 2 - 1;

    const y =
      (touch.clientY / window.innerHeight) * 2 - 1;

    state.mouseX = x;
    state.mouseY = y;

    state.targetRotationY = x * 0.16;
    state.targetRotationX = y * 0.16;
  }

  /* ==========================================================
     EVENT MANAGEMENT
     ========================================================== */

  function attachEvents() {
    window.addEventListener(
      "resize",
      resize,
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      handlePointerMove,
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      handleTouchMove,
      { passive: true }
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.addEventListener(
      "eduvora:examchange",
      (event) => {
        if (event.detail?.examination) {
          setExamTheme(event.detail.examination);
        }
      }
    );

    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).addEventListener("change", (event) => {
      state.isReducedMotion = event.matches;
    });

    window.addEventListener("pagehide", destroy);
  }

  function handleVisibilityChange() {
    state.isVisible = !document.hidden;

    if (state.isVisible && state.renderer) {
      state.clock.getDelta();
    }
  }

  /* ==========================================================
     RESIZE
     ========================================================== */

  function resize() {
    if (!state.renderer || !state.camera) {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    state.camera.aspect = width / height;

    state.camera.fov =
      width < 600 ? 62 : 55;

    state.camera.updateProjectionMatrix();

    state.renderer.setSize(width, height);

    state.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        isMobileDevice() ? 1.25 : CONFIG.maxPixelRatio
      )
    );

    state.isMobile = isMobileDevice();
  }

  /* ==========================================================
     ANIMATION UPDATES
     ========================================================== */

  function updateCentralCore(time, delta) {
    if (!state.centralCore) return;

    const movementAllowed =
      !state.isReducedMotion;

    if (movementAllowed) {
      state.centralCore.rotation.y += delta * 0.13;
      state.centralCore.rotation.x += delta * 0.06;

      const pulse =
        1 + Math.sin(time * 0.8) * 0.035;

      state.centralCore.scale.setScalar(pulse);

      state.centralGlow.material.opacity =
        0.065 + Math.sin(time * 1.3) * 0.018;

      state.centralCore.children.forEach(
        (child, index) => {
          if (child.userData.speed) {
            child.rotation.z +=
              delta * child.userData.speed;
          }
        }
      );
    }
  }

  function updateStarField(time, delta) {
    if (!state.starField) return;

    if (!state.isReducedMotion) {
      state.starField.rotation.y +=
        delta * CONFIG.rotationSpeed * 10;

      state.starField.rotation.x +=
        delta * CONFIG.rotationSpeed * 3;
    }
  }

  function updateParticleField(time, delta) {
    if (!state.particleField) return;

    if (!state.isReducedMotion) {
      state.particleField.rotation.y +=
        delta * 0.018;

      state.particleField.rotation.z +=
        delta * 0.007;
    }
  }

  function updatePlanets(time, delta) {
    if (!state.planets.length) return;

    state.planets.forEach((planet) => {
      if (state.isReducedMotion) return;

      planet.angle += delta * planet.speed;

      planet.object.position.x =
        Math.cos(planet.angle) * planet.distance;

      planet.object.position.y =
        Math.sin(planet.angle) *
          planet.distance *
          0.36 +
        planet.verticalOffset;

      planet.object.position.z =
        Math.sin(planet.angle * 0.7) * 2 - 3;

      planet.object.rotation.y += delta * 0.3;
    });
  }

  function updateCamera(delta) {
    if (!state.camera) return;

    if (state.isReducedMotion) {
      state.camera.position.set(
        0,
        0,
        CONFIG.cameraZ
      );

      return;
    }

    const targetX =
      state.targetRotationY * 1.4;

    const targetY =
      -state.targetRotationX * 1.1;

    state.camera.position.x = lerp(
      state.camera.position.x,
      targetX,
      1 - Math.exp(-delta * 2)
    );

    state.camera.position.y = lerp(
      state.camera.position.y,
      targetY,
      1 - Math.exp(-delta * 2)
    );

    state.camera.position.z = lerp(
      state.camera.position.z,
      CONFIG.cameraZ,
      1 - Math.exp(-delta * 2)
    );

    state.camera.lookAt(0, 0, 0);
  }

  /* ==========================================================
     MAIN ANIMATION LOOP
     ========================================================== */

  function animate() {
    if (state.destroyed) return;

    state.animationFrame =
      requestAnimationFrame(animate);

    if (!state.isVisible || !state.renderer) {
      return;
    }

    const delta = Math.min(
      state.clock.getDelta(),
      0.05
    );

    state.elapsed += delta;

    const time = state.elapsed;

    updateThemeTransition();

    updateCentralCore(time, delta);
    updateStarField(time, delta);
    updateParticleField(time, delta);
    updatePlanets(time, delta);
    updateCamera(delta);

    state.renderer.render(
      state.scene,
      state.camera
    );
  }

  /* ==========================================================
     CLEANUP
     ========================================================== */

  function destroy() {
    if (state.destroyed) return;

    state.destroyed = true;

    if (state.animationFrame) {
      cancelAnimationFrame(state.animationFrame);
    }

    if (state.scene) {
      state.scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => {
            for (const value of Object.values(material)) {
              if (value && value.isTexture) {
                value.dispose();
              }
            }

            material.dispose();
          });
        }
      });
    }

    if (state.renderer) {
      state.renderer.dispose();
    }

    state.planets = [];

    console.info("EDUVORA 3D engine disposed.");
  }

  /* ==========================================================
     PUBLIC API
     ========================================================== */

  window.EDUVORA3D = {
    setExamTheme,

    getCurrentTheme() {
      return state.currentTheme;
    },

    getStatus() {
      return {
        initialized: state.initialized,
        mobile: state.isMobile,
        reducedMotion: state.isReducedMotion,
        currentTheme: state.currentTheme
      };
    },

    destroy
  };

  /* ==========================================================
     START ENGINE
     ========================================================== */

  if ("requestIdleCallback" in window) {
    requestIdleCallback(
      initialize,
      { timeout: 1200 }
    );
  } else {
    window.addEventListener(
      "load",
      initialize,
      { once: true }
    );
  }

})();
