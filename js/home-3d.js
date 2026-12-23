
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

    // NEET UG: a single cinematic, continuously rotating DNA helix.
    // The visual language follows the supplied teal/cyan reference.
    const dna = new THREE.Group();
    dna.position.set(0.15, 0.05, -0.35);
    dna.scale.setScalar(1.28); // Larger hero-scale DNA, filling more of the homepage.
    dna.rotation.z = -0.55;
    group.add(dna);

    const turns = 3.15;
    const height = 10.2;
    const radius = 1.38;
    const samples = 220;
    const strandA = [];
    const strandB = [];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = t * Math.PI * 2 * turns;
      const y = (t - 0.5) * height;
      strandA.push(new THREE.Vector3(
        Math.cos(angle) * radius, y, Math.sin(angle) * radius
      ));
      strandB.push(new THREE.Vector3(
        Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius
      ));
    }

    const curveA = new THREE.CatmullRomCurve3(strandA);
    const curveB = new THREE.CatmullRomCurve3(strandB);

    const tubeA = addMesh(
      dna,
      new THREE.TubeGeometry(curveA, 260, 0.085, 12, false),
      new THREE.MeshStandardMaterial({
        color: "#27d9d0", emissive: "#087d91", emissiveIntensity: 1.05,
        metalness: 0.72, roughness: 0.22
      })
    );
    const tubeB = addMesh(
      dna,
      new THREE.TubeGeometry(curveB, 260, 0.085, 12, false),
      new THREE.MeshStandardMaterial({
        color: "#9af9e8", emissive: "#1a9fa7", emissiveIntensity: 0.8,
        metalness: 0.62, roughness: 0.25
      })
    );

    // Fine luminous inner filaments make the helix feel layered.
    [curveA, curveB].forEach((curve, index) => {
      const inner = addMesh(
        dna,
        new THREE.TubeGeometry(curve, 260, 0.022, 8, false),
        makeGlowMaterial(index ? "#c4fff1" : "#54fff0", 0.9)
      );
    });

    // Base-pair bridges, with bright endpoints and a gentle travelling pulse.
    const bridgeCount = 31;
    for (let i = 0; i < bridgeCount; i++) {
      const t = (i + 0.35) / bridgeCount;
      const angle = t * Math.PI * 2 * turns;
      const y = (t - 0.5) * height;
      const a = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const b = new THREE.Vector3(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius);
      const middle = a.clone().add(b).multiplyScalar(0.5);
      const direction = b.clone().sub(a);
      const bridge = addMesh(
        dna,
        new THREE.CylinderGeometry(0.025, 0.025, direction.length(), 8, 1),
        makeMaterial(i % 2 ? "#f0b98b" : "#8df9e8", {
          emissiveIntensity: 1.05, metalness: 0.5, roughness: 0.24
        }),
        middle.toArray()
      );
      bridge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      bridge.userData.animation = "pulse";
      bridge.userData.phase = i * 0.34;

      [a, b].forEach((point, side) => {
        const bead = addMesh(
          dna,
          new THREE.SphereGeometry(0.105, 16, 16),
          makeGlowMaterial(side ? "#c5fff2" : "#63e9ee", 0.95),
          point.toArray()
        );
        bead.userData.animation = "pulse";
        bead.userData.phase = i * 0.28 + side * 0.4;
      });
    }

    // Soft bokeh-like scientific particles in the background.
    for (let i = 0; i < 48; i++) {
      const particle = addMesh(
        group,
        new THREE.SphereGeometry(random(0.018, 0.065), 10, 10),
        makeGlowMaterial(i % 4 === 0 ? "#ffb69a" : "#58e8df", random(0.22, 0.62)),
        [random(-8, 8), random(-5.4, 5.4), random(-4.5, -2.2)]
      );
      particle.userData.animation = "float";
      particle.userData.phase = i * 0.37;
      particle.userData.baseY = particle.position.y;
      particle.userData.baseX = particle.position.x;
    }

    dna.userData.animation = "rotation";
    dna.userData.speed = 0.075;
    dna.userData.axis = "y";

    // Gentle camera-facing glow behind the helix.
    const halo = addMesh(
      group,
      new THREE.SphereGeometry(3.8, 36, 32),
      makeGlowMaterial("#087f88", 0.055),
      [0, 0, -2.4]
    );
    halo.userData.animation = "glow";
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

    // MHT-CET PCB: one detailed neuron, inspired by the supplied reference.
    // Cool blue/cyan lighting, a branching dendritic tree and travelling
    // electrical impulses along the axon. No DNA or plant-cell elements.

    const neuron = new THREE.Group();
    neuron.position.set(0.15, 0.0, -0.35);
    neuron.scale.setScalar(1.45); // Enlarge the full neuron without changing its details.
    group.add(neuron);

    const somaPosition = new THREE.Vector3(-2.35, 0.15, 0.0);

    const soma = addMesh(
      neuron,
      new THREE.SphereGeometry(0.82, 56, 48),
      new THREE.MeshStandardMaterial({
        color: "#6bbde9", emissive: "#1d79ba", emissiveIntensity: 0.9,
        metalness: 0.48, roughness: 0.3
      }),
      somaPosition.toArray()
    );
    soma.scale.set(1.12, 0.92, 0.82);
    soma.userData.animation = "pulse";

    const somaHalo = addMesh(
      neuron,
      new THREE.SphereGeometry(1.08, 40, 36),
      makeGlowMaterial("#66cfff", 0.13),
      somaPosition.toArray()
    );
    somaHalo.userData.animation = "glow";

    const nucleus = addMesh(
      neuron,
      new THREE.SphereGeometry(0.34, 36, 32),
      new THREE.MeshStandardMaterial({
        color: "#b7eaff", emissive: "#4ca8e8", emissiveIntensity: 1.2,
        metalness: 0.35, roughness: 0.24
      }),
      [-2.2, 0.2, 0.48]
    );
    nucleus.userData.animation = "pulse";

    // Dendritic branches are smooth tubular forms with finer terminal twigs.
    const branches = [
      [[-2.85,0.55,0],[-3.45,1.05,0.12],[-4.05,1.15,0.05],[-4.55,1.82,0.12],[-5.15,2.18,0.18]],
      [[-2.95,0.25,0],[-3.72,0.42,0.1],[-4.25,0.18,0.12],[-4.92,0.55,0.18],[-5.55,0.48,0.2]],
      [[-2.86,-0.28,0],[-3.48,-0.82,0.12],[-4.12,-1.0,0.08],[-4.58,-1.62,0.16],[-5.22,-2.05,0.2]],
      [[-2.55,0.78,0],[-2.35,1.42,0.1],[-1.9,1.9,0.15],[-1.72,2.55,0.18],[-1.28,2.92,0.2]],
      [[-2.55,-0.55,0],[-2.22,-1.18,0.1],[-1.72,-1.62,0.15],[-1.58,-2.28,0.18],[-1.12,-2.62,0.2]],
      [[-1.75,0.45,0],[-1.25,0.92,0.1],[-0.78,1.05,0.15],[-0.45,1.52,0.2]]
    ];

    branches.forEach((raw, index) => {
      const curve = new THREE.CatmullRomCurve3(
        raw.map(p => new THREE.Vector3(p[0], p[1], p[2]))
      );
      const branch = addMesh(
        neuron,
        new THREE.TubeGeometry(curve, 64, index < 3 ? 0.075 : 0.06, 10, false),
        new THREE.MeshStandardMaterial({
          color: "#76c9f2", emissive: "#236da9", emissiveIntensity: 0.75,
          metalness: 0.5, roughness: 0.28
        })
      );
      branch.userData.animation = "glow";

      // Smaller offshoots create a more natural branching silhouette.
      const tip = curve.getPointAt(0.78);
      const tangent = curve.getTangentAt(0.78);
      [-1, 1].forEach((side, twigIndex) => {
        const end = tip.clone().add(new THREE.Vector3(
          tangent.y * side * 0.42,
          -tangent.x * side * 0.42 + (twigIndex ? 0.12 : -0.12),
          0.08
        ));
        const twigCurve = new THREE.QuadraticBezierCurve3(
          tip.clone(),
          tip.clone().add(new THREE.Vector3(0.12 * side, 0.16 * side, 0.08)),
          end
        );
        addMesh(
          neuron,
          new THREE.TubeGeometry(twigCurve, 24, 0.027, 7, false),
          makeGlowMaterial("#9cddff", 0.72)
        );
      });

      const terminal = addMesh(
        neuron,
        new THREE.SphereGeometry(0.09, 16, 16),
        makeGlowMaterial("#c6edff", 0.9),
        raw[raw.length - 1]
      );
      terminal.userData.animation = "pulse";
      terminal.userData.phase = index * 0.65;
    });

    // Long axon extending from soma to the synaptic terminal.
    const axonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.68, -0.12, 0),
      new THREE.Vector3(-0.55, -0.22, -0.02),
      new THREE.Vector3(0.65, -0.12, 0),
      new THREE.Vector3(1.85, 0.12, 0.02),
      new THREE.Vector3(3.05, 0.32, 0.06),
      new THREE.Vector3(4.05, 0.52, 0.08)
    ]);

    addMesh(
      neuron,
      new THREE.TubeGeometry(axonCurve, 120, 0.105, 14, false),
      new THREE.MeshStandardMaterial({
        color: "#72c9f4", emissive: "#267ebc", emissiveIntensity: 0.72,
        metalness: 0.55, roughness: 0.27
      })
    );

    // Myelin sheath segments along the axon.
    for (let i = 0; i < 8; i++) {
      const t = 0.12 + i * 0.105;
      const point = axonCurve.getPointAt(t);
      const tangent = axonCurve.getTangentAt(t);
      const sheath = addMesh(
        neuron,
        new THREE.CapsuleGeometry(0.16, 0.48, 6, 14),
        new THREE.MeshStandardMaterial({
          color: "#a9e5ff", emissive: "#397db7", emissiveIntensity: 0.7,
          metalness: 0.58, roughness: 0.24
        }),
        point.toArray()
      );
      sheath.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      sheath.userData.animation = "pulse";
      sheath.userData.phase = i * 0.45;
    }

    // Three independent action-potential particles travel down the axon.
    for (let i = 0; i < 3; i++) {
      const impulse = addMesh(
        neuron,
        new THREE.SphereGeometry(0.17, 24, 20),
        makeGlowMaterial(i === 1 ? "#d5f5ff" : "#55caff", 1),
        axonCurve.getPointAt(i / 3).toArray()
      );
      impulse.userData.animation = "path-pulse";
      impulse.userData.path = axonCurve;
      impulse.userData.offset = i / 3;
      impulse.userData.speed = 0.16 + i * 0.012;
    }

    // Branching synaptic endings at the far end of the axon.
    const terminalBase = new THREE.Vector3(4.05, 0.52, 0.08);
    [
      [4.58,1.0,0.15],[4.82,0.55,0.1],[4.58,0.08,0.14],
      [4.98,1.18,0.12],[5.18,0.48,0.1],[4.98,-0.15,0.12]
    ].forEach((p, index) => {
      const end = new THREE.Vector3(...p);
      const curve = new THREE.QuadraticBezierCurve3(
        terminalBase,
        terminalBase.clone().lerp(end, 0.55).add(new THREE.Vector3(0, 0.18, 0)),
        end
      );
      addMesh(
        neuron,
        new THREE.TubeGeometry(curve, 24, 0.045, 8, false),
        makeGlowMaterial("#7ed8ff", 0.82)
      );
      const bouton = addMesh(
        neuron,
        new THREE.SphereGeometry(0.105, 18, 16),
        makeGlowMaterial("#d0f1ff", 0.95),
        end.toArray()
      );
      bouton.userData.animation = "pulse";
      bouton.userData.phase = index * 0.5;
    });

    // Sparse blue-white drifting particles; keep the neuron the clear hero.
    for (let i = 0; i < 55; i++) {
      const particle = addMesh(
        group,
        new THREE.SphereGeometry(random(0.012, 0.045), 8, 8),
        makeGlowMaterial(i % 7 === 0 ? "#a8e6ff" : "#4c9bd8", random(0.2, 0.58)),
        [random(-7.5, 7.5), random(-4.2, 4.2), random(-4.8, -2.4)]
      );
      particle.userData.animation = "float";
      particle.userData.phase = i * 0.23;
      particle.userData.baseY = particle.position.y;
    }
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

        if (object.userData.axis === "y") {
          object.rotation.y += delta * speed;
        } else {
          object.rotation.x += delta * speed;
          object.rotation.y += delta * speed * 0.8;
        }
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

      if (type === "path-pulse" && object.userData.path) {
        const progress = (time * object.userData.speed + object.userData.offset) % 1;
        object.position.copy(object.userData.path.getPointAt(progress));
        const glow = 0.82 + Math.sin(time * 8 + phase) * 0.18;
        object.scale.setScalar(glow);
      }

      if (type === "float") {
        object.position.y = object.userData.baseY +
          Math.sin(time * 0.55 + phase) * 0.16;
        object.position.x = object.userData.baseX +
          Math.sin(time * 0.22 + phase) * 0.12;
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
