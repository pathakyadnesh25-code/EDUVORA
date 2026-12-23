
/* ============================================================
   EDUVORA — EXAMINATION 3D SCENE ENGINE
   Version: 2.0.0
   File: js/home-3d.js

   EXAMINATION-SPECIFIC SCENES:
   1. JEE Main
   2. JEE Advanced
   3. NEET UG
   4. MHT-CET PCM
   5. MHT-CET PCB

   Maharashtra Board, CBSE and ICSE use the default galaxy.

   Engine: Three.js
   Features:
   - Procedural 3D examination environments
   - Smooth scene transitions
   - Animated scientific structures
   - Responsive rendering
   - Mobile performance optimisation
   - Reduced-motion support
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

    cameraZ: 14,

    desktopPixelRatio: 1.5,
    mobilePixelRatio: 1.15,

    desktopStars: 2300,
    mobileStars: 900,

    transitionDuration: 1.7,

    mouseInfluence: 0.28,

    backgroundColor: "#080713"
  };

  const THEMES = {
    default: {
      background: "#080713",
      primary: "#9272ff",
      secondary: "#4d5eff",
      accent: "#5ee8ff"
    },

    "jee-main": {
      background: "#070b1b",
      primary: "#558bff",
      secondary: "#7259ff",
      accent: "#64ddff"
    },

    "jee-advanced": {
      background: "#0c071c",
      primary: "#a16aff",
      secondary: "#e16bff",
      accent: "#6ceaff"
    },

    "neet-ug": {
      background: "#061612",
      primary: "#42d8b2",
      secondary: "#397de7",
      accent: "#b0ffb8"
    },

    "mht-cet-pcm": {
      background: "#100b19",
      primary: "#ff9d55",
      secondary: "#815bff",
      accent: "#65dfff"
    },

    "mht-cet-pcb": {
      background: "#061714",
      primary: "#45d7b5",
      secondary: "#5a8cff",
      accent: "#a2f9d9"
    }
  };

  const SUPPORTED_SCENES = Object.keys(THEMES);

  /* ==========================================================
     STATE
     ========================================================== */

  const state = {
    initialized: false,
    destroyed: false,

    scene: null,
    camera: null,
    renderer: null,

    clock: new THREE.Clock(),
    animationFrame: null,

    stars: null,

    galaxyGroup: null,
    examGroups: {},

    currentTheme: "default",
    requestedTheme: "default",

    transitionStart: 0,
    transitionFrom: "default",
    transitionTo: "default",

    mouseX: 0,
    mouseY: 0,

    targetX: 0,
    targetY: 0,

    elapsed: 0,

    isMobile: false,
    isVisible: !document.hidden,
    reducedMotion: false,

    resizeObserver: null
  };

  const container = document.getElementById(CONFIG.container);
  const canvas = document.getElementById(CONFIG.canvas);

  if (!container || !canvas) {
    console.warn(
      "EDUVORA 3D: Required background container or canvas not found."
    );
    return;
  }

  /* ==========================================================
     UTILITIES
     ========================================================== */

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

  const lerp = (a, b, t) =>
    a + (b - a) * t;

  const smooth = (t) =>
    t * t * (3 - 2 * t);

  const color = (hex) =>
    new THREE.Color(hex);

  const random = (min, max) =>
    min + Math.random() * (max - min);

  function isMobile() {
    return window.matchMedia("(max-width: 760px)").matches;
  }

  function prefersReducedMotion() {
    return window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
  }

  function makeMaterial(hex, options = {}) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: options.emissiveIntensity ?? 0.35,
      metalness: options.metalness ?? 0.55,
      roughness: options.roughness ?? 0.35,
      transparent: true,
      opacity: options.opacity ?? 0.85,
      wireframe: options.wireframe ?? false,
      side: THREE.DoubleSide
    });
  }

  function makeGlowMaterial(hex, opacity = 0.35) {
    return new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
  }

  function addMesh(group, geometry, material, position = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(...position);

    group.add(mesh);

    return mesh;
  }

  function addWireSphere(group, radius, hex, position = [0, 0, 0]) {
    return addMesh(
      group,
      new THREE.IcosahedronGeometry(radius, 2),
      makeMaterial(hex, {
        wireframe: true,
        opacity: 0.65
      }),
      position
    );
  }

  function addRing(group, radius, hex, position = [0, 0, 0]) {
    const ring = addMesh(
      group,
      new THREE.TorusGeometry(radius, 0.018, 8, 120),
      makeGlowMaterial(hex, 0.75),
      position
    );

    return ring;
  }

  function addLine(group, points, hex, opacity = 0.65) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map((point) => new THREE.Vector3(...point))
    );

    const material = new THREE.LineBasicMaterial({
      color: hex,
      transparent: true,
      opacity
    });

    const line = new THREE.Line(geometry, material);

    group.add(line);

    return line;
  }

  function setGroupOpacity(group, opacity) {
    group.traverse((object) => {
      if (!object.material) return;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      materials.forEach((material) => {
        if (material.userData.baseOpacity === undefined) {
          material.userData.baseOpacity = material.opacity;
        }

        material.transparent = true;

        material.opacity =
          material.userData.baseOpacity * opacity;
      });
    });
  }

  /* ==========================================================
     SCENE INITIALIZATION
     ========================================================== */

  function initialize() {
    if (state.initialized || state.destroyed) return;

    state.isMobile = isMobile();
    state.reducedMotion = prefersReducedMotion();

    state.scene = new THREE.Scene();

    state.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      150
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
        state.isMobile
          ? CONFIG.mobilePixelRatio
          : CONFIG.desktopPixelRatio
      )
    );

    state.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    state.renderer.outputColorSpace = THREE.SRGBColorSpace;

    state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    state.renderer.toneMappingExposure = 1.15;

    createLighting();
    createStars();
    createDefaultGalaxy();

    createJeeMainScene();
    createJeeAdvancedScene();
    createNeetScene();
    createMhtPcmScene();
    createMhtPcbScene();

    state.initialized = true;

    resize();
    applyInitialTheme();

    attachEvents();
    animate();

    console.info("EDUVORA 3D scenes initialized.");
  }

  /* ==========================================================
     LIGHTING
     ========================================================== */

  function createLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 1.1);

    state.scene.add(ambient);

    const mainLight = new THREE.PointLight(
      0x9272ff,
      10,
      55
    );

    mainLight.position.set(0, 3, 5);

    state.scene.add(mainLight);

    const blueLight = new THREE.PointLight(
      0x526cff,
      6,
      40
    );

    blueLight.position.set(-8, 4, -5);

    state.scene.add(blueLight);

    const cyanLight = new THREE.PointLight(
      0x55eaff,
      5,
      40
    );

    cyanLight.position.set(8, -4, -5);

    state.scene.add(cyanLight);
  }

  /* ==========================================================
     GALAXY BACKGROUND
     Used by default, Maharashtra Board, CBSE and ICSE.
     ========================================================== */

  function createStars() {
    const count = state.isMobile
      ? CONFIG.mobileStars
      : CONFIG.desktopStars;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      color("#ffffff"),
      color("#a68aff"),
      color("#65dcff")
    ];

    for (let i = 0; i < count; i++) {
      const index = i * 3;

      positions[index] = random(-38, 38);
      positions[index + 1] = random(-26, 26);
      positions[index + 2] = random(-35, 8);

      const selected = palette[
        Math.floor(Math.random() * palette.length)
      ];

      colors[index] = selected.r;
      colors[index + 1] = selected.g;
      colors[index + 2] = selected.b;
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
      size: state.isMobile ? 0.055 : 0.065,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    state.stars = new THREE.Points(geometry, material);

    state.scene.add(state.stars);
  }

  function createDefaultGalaxy() {
    const group = new THREE.Group();

    const core = addMesh(
      group,
      new THREE.IcosahedronGeometry(1.55, 4),
      makeMaterial("#9272ff", {
        emissiveIntensity: 1.2,
        metalness: 0.7
      })
    );

    core.userData.animation = "core";

    const glow = addMesh(
      group,
      new THREE.SphereGeometry(2.25, 32, 32),
      makeGlowMaterial("#9272ff", 0.09)
    );

    glow.userData.animation = "glow";

    for (let i = 0; i < 3; i++) {
      const ring = addRing(
        group,
        2.3 + i * 0.48,
        i === 1 ? "#62dfff" : "#a78aff"
      );

      ring.rotation.x = Math.PI / 2 + random(-0.5, 0.5);
      ring.rotation.y = random(-0.6, 0.6);

      ring.userData.animation = "ring";
      ring.userData.speed = random(-0.2, 0.2);
    }

    const planetColors = [
      "#6d91ff",
      "#67e6dc",
      "#b58aff",
      "#ffa4dc"
    ];

    for (let i = 0; i < 4; i++) {
      const planet = addMesh(
        group,
        new THREE.SphereGeometry(
          random(0.2, 0.48),
          24,
          24
        ),
        makeMaterial(planetColors[i])
      );

      planet.userData.animation = "planet";
      planet.userData.distance = 4.5 + i * 1.1;
      planet.userData.angle = i * 1.6;
      planet.userData.speed = i % 2 ? -0.16 : 0.12;
    }

    state.galaxyGroup = group;

    state.scene.add(group);
  }

  /* ==========================================================
     EXAM SCENE GROUP FACTORY
     ========================================================== */

  function createExamGroup(name) {
    const group = new THREE.Group();

    group.name = name;
    group.visible = false;

    state.scene.add(group);

    state.examGroups[name] = group;

    return group;
  }

  /* ==========================================================
     JEE MAIN
     Physics, atoms and mathematical geometry.
     ========================================================== */

  function createJeeMainScene() {
    const group = createExamGroup("jee-main");

    /* Central atomic nucleus */

    const nucleus = addMesh(
      group,
      new THREE.IcosahedronGeometry(0.8, 3),
      makeMaterial("#558bff", {
        emissiveIntensity: 1.1
      })
    );

    nucleus.userData.animation = "pulse";

    /* Three atomic orbital rings */

    for (let i = 0; i < 3; i++) {
      const ring = addRing(
        group,
        1.8 + i * 0.38,
        i === 1 ? "#64ddff" : "#9272ff"
      );

      ring.rotation.x = Math.PI / 2;
      ring.rotation.y = i * 0.75;

      ring.userData.animation = "rotation";
      ring.userData.speed = 0.12 + i * 0.04;
    }

    /* Orbiting electrons */

    for (let i = 0; i < 4; i++) {
      const electron = addMesh(
        group,
        new THREE.SphereGeometry(0.13, 20, 20),
        makeMaterial("#64ddff", {
          emissiveIntensity: 1.5
        }),
        [random(-2, 2), random(-2, 2), random(-1, 1)]
      );

      electron.userData.animation = "electron";
      electron.userData.angle = i * Math.PI / 2;
      electron.userData.radius = 2.2 + (i % 2) * 0.5;
    }

    /* Mathematical wireframe geometry */

    const geometry = addWireSphere(
      group,
      3.3,
      "#558bff",
      [-4.1, 1.1, -1]
    );

    geometry.userData.animation = "rotation";

    const cube = addMesh(
      group,
      new THREE.BoxGeometry(1.35, 1.35, 1.35),
      makeMaterial("#7259ff", {
        wireframe: true,
        opacity: 0.7
      }),
      [4.1, -1.1, -1]
    );

    cube.userData.animation = "rotation";

    /* Energy connection lines */

    addLine(
      group,
      [
        [-5, -2.5, -2],
        [-2, 1.5, -1],
        [0, 0, 0],
        [3.5, 2.2, -1],
        [5, -2.3, -2]
      ],
      "#64ddff",
      0.35
    );
  }

  /* ==========================================================
     JEE ADVANCED
     Complex mathematical structures and orbital systems.
     ========================================================== */

  function createJeeAdvancedScene() {
    const group = createExamGroup("jee-advanced");

    /* Large central geometric polyhedron */

    const polyhedron = addMesh(
      group,
      new THREE.IcosahedronGeometry(1.65, 1),
      makeMaterial("#a16aff", {
        wireframe: true,
        opacity: 0.8,
        emissiveIntensity: 1
      })
    );

    polyhedron.userData.animation = "rotation";

    /* Intersecting mathematical rings */

    for (let i = 0; i < 5; i++) {
      const ring = addRing(
        group,
        2.2 + i * 0.38,
        i % 2 ? "#6ceaff" : "#e16bff"
      );

      ring.rotation.set(
        random(0, Math.PI),
        random(0, Math.PI),
        random(0, Math.PI)
      );

      ring.userData.animation = "rotation";
      ring.userData.speed = random(0.08, 0.22);
    }

    /* Rotating geometric solids */

    const shapes = [
      new THREE.OctahedronGeometry(0.9, 0),
      new THREE.TetrahedronGeometry(0.85, 0),
      new THREE.DodecahedronGeometry(0.85, 0),
      new THREE.TorusKnotGeometry(0.55, 0.12, 90, 12)
    ];

    const positions = [
      [-4.3, 1.8, -1],
      [4.3, 1.7, -1],
      [-4.2, -2, -1],
      [4.2, -2, -1]
    ];

    shapes.forEach((shape, index) => {
      const mesh = addMesh(
        group,
        shape,
        makeMaterial(
          index % 2 ? "#6ceaff" : "#e16bff",
          { wireframe: index === 1 }
        ),
        positions[index]
      );

      mesh.userData.animation = "rotation";
    });

    /* Connected geometry */

    const points = [
      [-4.3, 1.8, -1],
      [-1.6, 0.7, 0],
      [0, 0, 0],
      [1.6, -0.7, 0],
      [4.3, -2, -1]
    ];

    addLine(group, points, "#a16aff", 0.55);

    addLine(
      group,
      [
        [-4.2, -2, -1],
        [-1.5, 0, 0],
        [0, 0, 0],
        [1.5, 0.8, 0],
        [4.3, 1.7, -1]
      ],
      "#6ceaff",
      0.45
    );
  }

  /* ==========================================================
     NEET UG
     DNA, cell and molecular structures.
     ========================================================== */

  function createDNA(group, centerX, scale, hexA, hexB) {
    const pointsA = [];
    const pointsB = [];

    const steps = 100;
    const height = 5.8;
    const radius = 0.85 * scale;

    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const angle = t * Math.PI * 5;

      const y = (t - 0.5) * height * scale;

      const x1 =
        centerX + Math.cos(angle) * radius;

      const z1 =
        Math.sin(angle) * radius;

      const x2 =
        centerX - Math.cos(angle) * radius;

      const z2 =
        -Math.sin(angle) * radius;

      pointsA.push([x1, y, z1]);
      pointsB.push([x2, y, z2]);

      if (i % 10 === 0) {
        addLine(
          group,
          [
            [x1, y, z1],
            [x2, y, z2]
          ],
          i % 20 === 0 ? hexA : hexB,
          0.65
        );
      }
    }

    const strandA = addLine(group, pointsA, hexA, 0.9);
    const strandB = addLine(group, pointsB, hexB, 0.9);

    strandA.userData.animation = "dna";
    strandB.userData.animation = "dna";
  }

  function createNeetScene() {
    const group = createExamGroup("neet-ug");

    /*
      NEET UG — premium biomedical environment:
      translucent living cell, illuminated nucleus,
      mitochondria, a slow-turning DNA helix and
      a delicate molecular structure.
    */

    // Main cell body: soft, translucent and layered.
    const cellPosition = [-3.65, 0.05, -1.4];

    const cell = addMesh(
      group,
      new THREE.SphereGeometry(1.72, 56, 48),
      makeMaterial("#247e72", {
        opacity: 0.17,
        emissiveIntensity: 0.55,
        metalness: 0.18,
        roughness: 0.62
      }),
      cellPosition
    );
    cell.userData.animation = "pulse";

    const membrane = addMesh(
      group,
      new THREE.SphereGeometry(1.86, 56, 48),
      makeGlowMaterial("#8df4d1", 0.12),
      cellPosition
    );
    membrane.userData.animation = "pulse";

    // Two fine membrane contours create a refined scientific look.
    [1.92, 2.02].forEach((radius, index) => {
      const contour = addRing(
        group,
        radius,
        index ? "#56d8ba" : "#b0ffdf"
      );
      contour.position.set(...cellPosition);
      contour.rotation.set(0.8 + index * 0.35, 0.25, 0.55);
      contour.userData.animation = "rotation";
      contour.userData.speed = index ? 0.035 : -0.025;
    });

    // Nucleus and nucleolus, placed inside the cell.
    const nucleus = addMesh(
      group,
      new THREE.SphereGeometry(0.69, 40, 40),
      makeMaterial("#4c91d8", {
        opacity: 0.8,
        emissiveIntensity: 0.85,
        metalness: 0.3
      }),
      [-3.45, 0.1, -0.25]
    );
    nucleus.userData.animation = "pulse";

    const nucleolus = addMesh(
      group,
      new THREE.SphereGeometry(0.24, 28, 28),
      makeMaterial("#b4ffe1", {
        emissiveIntensity: 1.25,
        metalness: 0.25
      }),
      [-3.28, 0.18, 0.2]
    );
    nucleolus.userData.animation = "pulse";

    // Mitochondria: elongated, softly glowing structures.
    const mitochondria = [
      [-4.55, 0.82, -0.2, 0.2],
      [-2.75, -0.78, -0.45, -0.55],
      [-4.7, -0.7, -0.35, 0.7],
      [-2.65, 0.95, -0.6, 0.25]
    ];

    mitochondria.forEach((item, index) => {
      const organelle = addMesh(
        group,
        new THREE.TorusKnotGeometry(0.27, 0.075, 72, 8, 2, 3),
        makeMaterial(index % 2 ? "#a5f4d2" : "#54d7bd", {
          emissiveIntensity: 0.8,
          metalness: 0.35
        }),
        [item[0], item[1], item[2]]
      );
      organelle.rotation.z = item[3];
      organelle.userData.animation = "rotation";
      organelle.userData.speed = index % 2 ? 0.11 : -0.09;
    });

    // DNA helix is the prominent secondary feature on the right.
    createDNA(group, 3.55, 0.82, "#50d8bd", "#b5ffda");

    // Subtle molecular model, lower-right, kept visually separate.
    const moleculeCenter = [4.75, -2.15, -1.1];
    const atoms = [
      [0, 0, 0],
      [0.62, 0.42, 0],
      [1.25, 0.02, 0],
      [0.66, -0.52, 0],
      [0.65, 0.02, 0.58],
      [0.65, 0.02, -0.58]
    ];

    atoms.forEach((point, index) => {
      const atom = addMesh(
        group,
        new THREE.SphereGeometry(index === 0 ? 0.25 : 0.16, 24, 24),
        makeMaterial(index % 2 ? "#b5ffda" : "#62c9ee", {
          emissiveIntensity: 0.95
        }),
        [
          moleculeCenter[0] + point[0],
          moleculeCenter[1] + point[1],
          moleculeCenter[2] + point[2]
        ]
      );
      atom.userData.animation = "pulse";
      atom.userData.phase = index * 0.7;
    });

    for (let i = 1; i < atoms.length; i++) {
      addLine(
        group,
        [
          [moleculeCenter[0], moleculeCenter[1], moleculeCenter[2]],
          [
            moleculeCenter[0] + atoms[i][0],
            moleculeCenter[1] + atoms[i][1],
            moleculeCenter[2] + atoms[i][2]
          ]
        ],
        "#83e9d1",
        0.48
      );
    }

    // A few floating vesicles add depth without clutter.
    [
      [-5.95, 2.25, -3.2, 0.16],
      [-1.25, 2.3, -3.8, 0.11],
      [1.15, -2.65, -3.4, 0.13],
      [6.0, 1.85, -3.1, 0.18],
      [-5.8, -2.25, -3.6, 0.1]
    ].forEach((point, index) => {
      const vesicle = addMesh(
        group,
        new THREE.SphereGeometry(point[3], 20, 20),
        makeGlowMaterial(index % 2 ? "#a5f4d2" : "#6bdcc6", 0.48),
        [point[0], point[1], point[2]]
      );
      vesicle.userData.animation = "pulse";
      vesicle.userData.phase = index;
    });
  }

  function createMhtPcmScene() {
    const group = createExamGroup("mht-cet-pcm");

    /* Central mathematical sphere */

    const sphere = addMesh(
      group,
      new THREE.SphereGeometry(1.2, 32, 32),
      makeMaterial("#ff9d55", {
        wireframe: true,
        emissiveIntensity: 1
      })
    );

    sphere.userData.animation = "rotation";

    /* Mathematical torus knot */

    const knot = addMesh(
      group,
      new THREE.TorusKnotGeometry(
        1.15,
        0.22,
        150,
        16,
        2,
        3
      ),
      makeMaterial("#815bff", {
        emissiveIntensity: 0.9
      }),
      [0, 0, -0.5]
    );

    knot.userData.animation = "rotation";

    /* Physics pendulum */

    const pendulumGroup = new THREE.Group();

    pendulumGroup.position.set(-4, 2.2, -1);

    group.add(pendulumGroup);

    addLine(
      pendulumGroup,
      [[0, 0, 0], [0, -2.5, 0]],
      "#65dfff",
      0.8
    );

    const bob = addMesh(
      pendulumGroup,
      new THREE.SphereGeometry(0.36, 24, 24),
      makeMaterial("#ff9d55"),
      [0, -2.5, 0]
    );

    bob.userData.animation = "pulse";

    pendulumGroup.userData.animation = "pendulum";

    /* Chemical molecule */

    const moleculePositions = [
      [3.9, 1.4, -1],
      [4.8, 1.9, -1],
      [5.4, 1, -1],
      [4.4, 0.5, -1],
      [3.4, 0.4, -1]
    ];

    moleculePositions.forEach((position, index) => {
      const atom = addMesh(
        group,
        new THREE.SphereGeometry(0.24, 20, 20),
        makeMaterial(
          index % 2 ? "#65dfff" : "#ff9d55"
        ),
        position
      );

      atom.userData.animation = "pulse";
    });

    for (let i = 0; i < moleculePositions.length - 1; i++) {
      addLine(
        group,
        [
          moleculePositions[i],
          moleculePositions[i + 1]
        ],
        "#65dfff",
        0.75
      );
    }

    /* Geometric coordinate axes */

    addLine(
      group,
      [
        [-4, -3, -2],
        [-4, 3, -2]
      ],
      "#ff9d55",
      0.55
    );

    addLine(
      group,
      [
        [-6, -1, -2],
        [-2, -1, -2]
      ],
      "#815bff",
      0.55
    );
  }

  /* ==========================================================
     MHT-CET PCB
     Biology, cells, DNA and molecular structures.
     ========================================================== */

  function createMhtPcbScene() {
    const group = createExamGroup("mht-cet-pcb");

    /*
      MHT-CET PCB — distinct life-science composition:
      a branching neuron on the left, a floating DNA
      chromosome in the centre and a plant cell on the right.
      Palette is restrained jade, mint and cool blue.
    */

    // Neuron soma.
    const somaPosition = [-4.05, 0.05, -1.1];
    const soma = addMesh(
      group,
      new THREE.SphereGeometry(0.78, 44, 40),
      makeMaterial("#4bd9b5", {
        opacity: 0.82,
        emissiveIntensity: 0.75,
        metalness: 0.25
      }),
      somaPosition
    );
    soma.userData.animation = "pulse";

    const somaGlow = addMesh(
      group,
      new THREE.SphereGeometry(1.02, 36, 36),
      makeGlowMaterial("#8fffe0", 0.12),
      somaPosition
    );
    somaGlow.userData.animation = "pulse";

    // Nucleus within the neuron.
    const neuronNucleus = addMesh(
      group,
      new THREE.SphereGeometry(0.27, 28, 28),
      makeMaterial("#83baff", {
        emissiveIntensity: 1.15
      }),
      [-3.92, 0.08, -0.25]
    );
    neuronNucleus.userData.animation = "pulse";

    // Dendrites branch outward from the soma.
    const dendrites = [
      [[-4.55, 0.55, -0.9], [-5.15, 1.12, -0.7], [-5.8, 1.18, -0.9], [-6.25, 1.7, -1.1]],
      [[-4.62, 0.18, -0.9], [-5.35, 0.35, -0.8], [-5.9, 0.05, -1.0], [-6.45, 0.35, -1.2]],
      [[-4.5, -0.45, -0.9], [-5.12, -1.05, -0.8], [-5.8, -1.2, -1.0], [-6.25, -1.72, -1.2]],
      [[-3.72, 0.62, -0.9], [-3.35, 1.35, -0.8], [-2.75, 1.62, -1.0], [-2.45, 2.12, -1.1]],
      [[-3.62, -0.48, -0.9], [-3.2, -1.12, -0.8], [-2.62, -1.45, -1.0], [-2.35, -1.95, -1.1]]
    ];

    dendrites.forEach((branch, index) => {
      addLine(group, branch, index % 2 ? "#8fffe0" : "#4bd9b5", 0.72);

      const tip = branch[branch.length - 1];
      const terminal = addMesh(
        group,
        new THREE.SphereGeometry(0.105, 18, 18),
        makeGlowMaterial("#aaffdf", 0.75),
        tip
      );
      terminal.userData.animation = "pulse";
      terminal.userData.phase = index * 0.8;
    });

    // Axon extending from the neuron towards the centre.
    const axonPoints = [
      [-3.35, -0.08, -1.0],
      [-2.35, -0.2, -1.0],
      [-1.35, -0.42, -1.0],
      [-0.35, -0.28, -1.0],
      [0.55, -0.05, -1.0]
    ];
    addLine(group, axonPoints, "#62dff0", 0.82);

    // Myelin sheath segments along the axon.
    [-2.55, -1.65, -0.72, 0.18].forEach((x, index) => {
      const sheath = addMesh(
        group,
        new THREE.TorusGeometry(0.18, 0.055, 10, 28),
        makeMaterial("#a2f5dc", {
          emissiveIntensity: 0.75,
          opacity: 0.8
        }),
        [x, -0.29 + (index % 2) * 0.1, -0.86]
      );
      sheath.rotation.y = Math.PI / 2;
      sheath.userData.animation = "rotation";
      sheath.userData.speed = 0.07;
    });

    // DNA double helix in the central depth plane.
    createDNA(group, 1.05, 0.63, "#52d9b8", "#9cf5d5");

    // Plant cell: subtle cell-wall outline on the right.
    const plantCellPosition = [4.45, 0.05, -1.35];
    const wallGeometry = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(2.65, 2.05, 1.35)
    );
    const wall = new THREE.LineSegments(
      wallGeometry,
      new THREE.LineBasicMaterial({
        color: "#9cf5d5",
        transparent: true,
        opacity: 0.72
      })
    );
    wall.position.set(...plantCellPosition);
    group.add(wall);
    wall.userData.animation = "rotation";
    wall.userData.speed = 0.018;

    const cytoplasm = addMesh(
      group,
      new THREE.SphereGeometry(0.9, 40, 36),
      makeMaterial("#3aaf91", {
        opacity: 0.2,
        emissiveIntensity: 0.55,
        metalness: 0.12
      }),
      [4.45, 0.05, -1.3]
    );
    cytoplasm.scale.set(1.15, 0.78, 0.55);
    cytoplasm.userData.animation = "pulse";

    // Large vacuole.
    const vacuole = addMesh(
      group,
      new THREE.SphereGeometry(0.52, 36, 32),
      makeMaterial("#5e9ed5", {
        opacity: 0.28,
        emissiveIntensity: 0.5,
        metalness: 0.15
      }),
      [4.65, 0.05, -0.72]
    );
    vacuole.scale.set(1.05, 0.82, 0.65);
    vacuole.userData.animation = "pulse";

    // Nucleus and chloroplast-like organelles.
    const plantNucleus = addMesh(
      group,
      new THREE.SphereGeometry(0.27, 28, 28),
      makeMaterial("#a7f5d9", {
        emissiveIntensity: 1
      }),
      [3.85, -0.18, -0.55]
    );
    plantNucleus.userData.animation = "pulse";

    [
      [3.55, 0.68, -0.72],
      [5.15, 0.62, -0.85],
      [3.55, -0.65, -0.82],
      [5.18, -0.58, -0.75]
    ].forEach((point, index) => {
      const chloroplast = addMesh(
        group,
        new THREE.TorusGeometry(0.19, 0.075, 12, 32),
        makeMaterial(index % 2 ? "#9cf5d5" : "#4bd9b5", {
          emissiveIntensity: 0.8
        }),
        point
      );
      chloroplast.rotation.x = Math.PI / 2;
      chloroplast.userData.animation = "rotation";
      chloroplast.userData.speed = index % 2 ? 0.08 : -0.06;
    });

    // A fine particle halo around the plant cell.
    [
      [3.15, 1.55, -2.8],
      [4.3, 1.72, -3.0],
      [5.65, 1.35, -2.7],
      [5.85, -1.35, -2.8],
      [4.4, -1.72, -3.1],
      [3.0, -1.35, -2.9]
    ].forEach((point, index) => {
      const particle = addMesh(
        group,
        new THREE.SphereGeometry(0.075, 16, 16),
        makeGlowMaterial(index % 2 ? "#9cf5d5" : "#62dff0", 0.58),
        point
      );
      particle.userData.animation = "pulse";
      particle.userData.phase = index * 0.65;
    });
  }

  function applyInitialTheme() {
    const theme = state.requestedTheme;

    state.currentTheme = theme;

    if (theme === "default") {
      state.galaxyGroup.visible = true;
      setGroupOpacity(state.galaxyGroup, 1);
    } else {
      state.galaxyGroup.visible = false;

      const group = state.examGroups[theme];

      if (group) {
        group.visible = true;
        setGroupOpacity(group, 1);
      }
    }

    container.dataset.examTheme = theme;

    updateBackgroundColor(theme);
  }

  function updateBackgroundColor(theme) {
    const selected = THEMES[theme] || THEMES.default;

    container.style.backgroundColor = selected.background;

    document.documentElement.style.setProperty(
      "--eduvora-3d-background",
      selected.background
    );
  }

  function setExamTheme(examName) {
    /*
      Board examinations and unknown values always
      use the default galaxy scene.
    */

    const requested = SUPPORTED_SCENES.includes(examName)
      ? examName
      : "default";

    state.requestedTheme = requested;

    if (!state.initialized || state.destroyed) {
      return;
    }

    if (requested === state.currentTheme) {
      return;
    }

    state.transitionFrom = state.currentTheme;
    state.transitionTo = requested;

    state.transitionStart = performance.now();

    const oldGroup =
      state.transitionFrom === "default"
        ? state.galaxyGroup
        : state.examGroups[state.transitionFrom];

    const newGroup =
      state.transitionTo === "default"
        ? state.galaxyGroup
        : state.examGroups[state.transitionTo];

    if (newGroup) {
      newGroup.visible = true;
      setGroupOpacity(newGroup, 0);
    }

    if (oldGroup) {
      oldGroup.visible = true;
    }

    state.currentTheme = requested;

    updateBackgroundColor(requested);

    container.dataset.examTheme = requested;

    window.dispatchEvent(
      new CustomEvent("eduvora:themechange", {
        detail: {
          examination: requested
        }
      })
    );
  }

  function updateTransitions() {
    if (state.transitionFrom === state.transitionTo) {
      return;
    }

    const duration = CONFIG.transitionDuration * 1000;

    const progress = clamp(
      (performance.now() - state.transitionStart) / duration,
      0,
      1
    );

    const amount = smooth(progress);

    const oldGroup =
      state.transitionFrom === "default"
        ? state.galaxyGroup
        : state.examGroups[state.transitionFrom];

    const newGroup =
      state.transitionTo === "default"
        ? state.galaxyGroup
        : state.examGroups[state.transitionTo];

    if (oldGroup) {
      setGroupOpacity(oldGroup, 1 - amount);
    }

    if (newGroup) {
      setGroupOpacity(newGroup, amount);
    }

    if (progress >= 1) {
      if (oldGroup) {
        oldGroup.visible = false;
        setGroupOpacity(oldGroup, 1);
      }

      if (newGroup) {
        newGroup.visible = true;
        setGroupOpacity(newGroup, 1);
      }

      state.transitionFrom = state.transitionTo;
    }
  }

  /* ==========================================================
     ANIMATION SYSTEM
     ========================================================== */

  function updateObjectAnimations(group, time, delta) {
    if (!group || !group.visible) return;

    group.traverse((object) => {
      if (!object.userData.animation) return;

      const type = object.userData.animation;

      const phase = object.userData.phase || 0;

      if (state.reducedMotion) {
        return;
      }

      if (type === "rotation") {
        const speed = object.userData.speed || 0.18;

        object.rotation.x += delta * speed;
        object.rotation.y += delta * speed * 0.8;
      }

      if (type === "core") {
        object.rotation.y += delta * 0.13;
        object.rotation.x += delta * 0.07;
      }

      if (type === "glow") {
        const pulse = 1 + Math.sin(time * 1.2) * 0.07;

        object.scale.setScalar(pulse);
      }

      if (type === "ring") {
        object.rotation.z +=
          delta * (object.userData.speed || 0.1);
      }

      if (type === "planet") {
        const angle =
          time * object.userData.speed +
          object.userData.angle;

        const distance = object.userData.distance;

        object.position.x = Math.cos(angle) * distance;

        object.position.y =
          Math.sin(angle) * distance * 0.4;

        object.position.z =
          Math.sin(angle * 0.7) * 1.5 - 2;

        object.rotation.y += delta * 0.3;
      }

      if (type === "electron") {
        const angle =
          time * 0.7 + object.userData.angle;

        const radius = object.userData.radius;

        object.position.x = Math.cos(angle) * radius;

        object.position.y =
          Math.sin(angle) * radius * 0.5;

        object.position.z =
          Math.sin(angle * 1.4) * 0.8;
      }

      if (type === "dna") {
        object.rotation.y += delta * 0.06;
      }

      if (type === "pulse") {
        const scale =
          1 + Math.sin(time * 1.5 + phase) * 0.045;

        object.scale.setScalar(scale);
      }

      if (type === "pendulum") {
        object.rotation.z =
          Math.sin(time * 1.2) * 0.45;
      }
    });
  }

  function updateStars(delta) {
    if (!state.stars || state.reducedMotion) return;

    state.stars.rotation.y += delta * 0.006;
    state.stars.rotation.x += delta * 0.002;
  }

  function updateCamera(delta) {
    if (!state.camera) return;

    if (state.reducedMotion) {
      state.camera.position.set(0, 0, CONFIG.cameraZ);
      state.camera.lookAt(0, 0, 0);
      return;
    }

    const factor = 1 - Math.exp(-delta * 2);

    state.camera.position.x = lerp(
      state.camera.position.x,
      state.targetX,
      factor
    );

    state.camera.position.y = lerp(
      state.camera.position.y,
      state.targetY,
      factor
    );

    state.camera.lookAt(0, 0, 0);
  }

  /* ==========================================================
     MAIN LOOP
     ========================================================== */

  function animate() {
    if (state.destroyed) return;

    state.animationFrame = requestAnimationFrame(animate);

    if (!state.isVisible || !state.renderer) {
      return;
    }

    const delta = Math.min(state.clock.getDelta(), 0.05);

    state.elapsed += delta;

    updateTransitions();
    updateStars(delta);

    updateObjectAnimations(
      state.galaxyGroup,
      state.elapsed,
      delta
    );

    Object.values(state.examGroups).forEach((group) => {
      updateObjectAnimations(group, state.elapsed, delta);
    });

    updateCamera(delta);

    state.renderer.render(state.scene, state.camera);
  }

  /* ==========================================================
     POINTER AND TOUCH
     ========================================================== */

  function handlePointerMove(event) {
    if (state.reducedMotion) return;

    const x = (event.clientX / window.innerWidth) * 2 - 1;
    const y = (event.clientY / window.innerHeight) * 2 - 1;

    state.mouseX = x;
    state.mouseY = y;

    state.targetX = x * CONFIG.mouseInfluence;
    state.targetY = -y * CONFIG.mouseInfluence;
  }

  function handleTouchMove(event) {
    if (
      state.reducedMotion ||
      !event.touches ||
      !event.touches.length
    ) {
      return;
    }

    const touch = event.touches[0];

    const x = (touch.clientX / window.innerWidth) * 2 - 1;
    const y = (touch.clientY / window.innerHeight) * 2 - 1;

    state.targetX = x * 0.12;
    state.targetY = -y * 0.12;
  }

  /* ==========================================================
     RESIZE AND VISIBILITY
     ========================================================== */

  function resize() {
    if (!state.renderer || !state.camera) return;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    state.isMobile = isMobile();

    state.camera.aspect = width / height;
    state.camera.fov = width < 600 ? 62 : 55;

    state.camera.updateProjectionMatrix();

    state.renderer.setSize(width, height);

    state.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        state.isMobile
          ? CONFIG.mobilePixelRatio
          : CONFIG.desktopPixelRatio
      )
    );
  }

  function handleVisibilityChange() {
    state.isVisible = !document.hidden;

    if (state.isVisible) {
      state.clock.getDelta();
    }
  }

  function handleMotionPreference(event) {
    state.reducedMotion = event.matches;
  }

  /* ==========================================================
     EVENT MANAGEMENT
     ========================================================== */

  const mediaQuery = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function handleExamChange(event) {
    const exam = event.detail?.examination;

    if (exam) {
      setExamTheme(exam);
    }
  }

  function attachEvents() {
    window.addEventListener("resize", resize, {
      passive: true
    });

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true
    });

    window.addEventListener("touchmove", handleTouchMove, {
      passive: true
    });

    window.addEventListener(
      "eduvora:examchange",
      handleExamChange
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    mediaQuery.addEventListener(
      "change",
      handleMotionPreference
    );

    window.addEventListener("pagehide", destroy, {
      once: true
    });
  }

  /* ==========================================================
     CLEANUP
     ========================================================== */

  function destroy() {
    if (state.destroyed) return;

    state.destroyed = true;

    if (state.animationFrame !== null) {
      cancelAnimationFrame(state.animationFrame);
    }

    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("touchmove", handleTouchMove);

    window.removeEventListener(
      "eduvora:examchange",
      handleExamChange
    );

    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    mediaQuery.removeEventListener(
      "change",
      handleMotionPreference
    );

    if (state.scene) {
      state.scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (!object.material) return;

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.dispose();
        });
      });
    }

    if (state.renderer) {
      state.renderer.dispose();
    }

    console.info("EDUVORA 3D engine destroyed.");
  }

  /* ==========================================================
     PUBLIC API
     ========================================================== */

  window.EDUVORA3D = {
    setExamTheme,

    getCurrentTheme() {
      return state.requestedTheme;
    },

    getStatus() {
      return {
        initialized: state.initialized,
        mobile: state.isMobile,
        reducedMotion: state.reducedMotion,
        currentTheme: state.currentTheme,
        availableScenes: [
          "default",
          "jee-main",
          "jee-advanced",
          "neet-ug",
          "mht-cet-pcm",
          "mht-cet-pcb"
        ]
      };
    },

    destroy
  };

  /* ==========================================================
     RECEIVE EXAM SELECTIONS BEFORE INITIALIZATION
     ========================================================== */

  window.addEventListener(
    "eduvora:examchange",
    handleExamChange
  );

  /* ==========================================================
     START ENGINE
     ========================================================== */

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(initialize, {
      timeout: 1500
    });
  } else {
    window.addEventListener("load", initialize, {
      once: true
    });
  }

})();
