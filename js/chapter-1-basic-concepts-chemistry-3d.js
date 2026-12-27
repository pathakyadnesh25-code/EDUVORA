/* EDUVORA Chemistry Chapter 01 — interactive 3D concept film
 * Some Basic Concepts of Chemistry | Class XI | Three.js r170
 * 28 chapter modules, animated scientific models, narration panels,
 * playback speed, autoplay, drag rotation, wheel zoom and progress.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.chemistry01Initialized === "true") return;
  const params = new URLSearchParams(location.search);
  const title = (params.get("chapterName") || params.get("catalogChapter") ||
    document.querySelector("[data-learning-chapter-title]")?.textContent || "").toLowerCase();
  const subject = (params.get("subjectName") ||
    document.querySelector("[data-learning-subject]")?.textContent || "").toLowerCase();
  const chapterNo = params.get("chapterNumber") || "";
  const isChemistry = /chemistry/.test(subject) ||
    /some basic concepts of chemistry/.test(title) ||
    /some-basic-concepts-of-chemistry/.test(params.get("catalogChapter") || "");
  if (!isChemistry || (chapterNo && chapterNo !== "1" && !/some basic concepts/.test(title))) return;
  host.dataset.chemistry01Initialized = "true";

  const $ = selector => host.querySelector(selector);
  const viewport = $("[data-ev3d-canvas]");
  if (!viewport) return;
  host.classList.add("ev3d-chemistry-theme");
  const languageButton = host.querySelector("[data-ev3d-lang]");
  if (languageButton) languageButton.hidden = true;

  const lessons = [
    ["01 · Chemistry around us","What does chemistry study?","Chemistry studies matter—its composition, structure and properties—and the transformations it undergoes, including associated energy changes. Medicines, food, agriculture, materials, fuels and clean water all use chemical knowledge.","Matter → structure → properties → transformation","intro"],
    ["02 · Matter and its classification","Matter: anything with mass and volume","Matter occupies space and has mass. We classify samples first as pure substances or mixtures, then inspect what particles make them up.","Pure substance or mixture? Start with composition.","matter"],
    ["03 · Elements","An element contains one kind of atom","An element cannot be decomposed into simpler substances by ordinary chemical methods. Examples include hydrogen, oxygen, carbon, iron and gold. Elements are broadly metals, non-metals or metalloids.","One element symbol represents one type of atom.","element"],
    ["04 · Compounds","Elements chemically combine in fixed proportions","A compound contains two or more elements chemically combined in a definite proportion. Water, carbon dioxide, sodium chloride and ammonia have definite formulae and properties unlike their constituent elements.","H₂O always has a 2:1 atom ratio; its mass ratio H:O is 1:8.","compound"],
    ["05 · Mixtures","Physical combination; variable composition","Mixtures can have components in any proportion. A homogeneous mixture is uniform throughout; a heterogeneous mixture is not. Components retain their identity and can be separated physically.","Salt solution: homogeneous. Oil + water: heterogeneous.","mixture"],
    ["06 · Compounds versus mixtures","Fixed composition or variable composition?","In compounds, particles are chemically combined in fixed ratios and separation requires chemical change. In mixtures, substances are physically combined, retain their properties and may be separated by physical methods.","Do not confuse a compound's formula with a mixture's recipe.","compare"],
    ["07 · Properties of matter","Physical and chemical properties","A physical property can be measured without changing chemical identity: mass, volume, density, colour or melting point. A chemical property describes chemical change, such as combustion, oxidation, acid reactivity or corrosion.","Ask: did the substance's chemical identity change?","properties"],
    ["08 · Measurement and SI units","Every measurement needs a number and a unit","A measurement is incomplete without its unit. The seven SI base units are metre, kilogram, second, kelvin, ampere, mole and candela. Derived units combine base units.","Always write the unit with the numerical value.","measure"],
    ["09 · Derived units","Build units from base units","Area is m², volume m³, density kg m⁻³, velocity m s⁻¹, acceleration m s⁻², force kg m s⁻² and pressure kg m⁻¹ s⁻². These are formed from the seven SI base units.","Check unit algebra just as carefully as numerical algebra.","derived"],
    ["10 · Mass and weight","Mass stays constant; weight depends on gravity","Mass is the amount of matter and is a scalar measured in kilograms. Weight is gravitational force, W = mg, a vector measured in newtons. Weight changes when g changes; mass does not.","A spring balance measures weight; a balance compares mass.","weight"],
    ["11 · Scientific notation","Make very large and very small values readable","Write N = a × 10ⁿ, where 1 ≤ |a| < 10 and n is an integer. For example, 300000 = 3 × 10⁵ and 0.00045 = 4.5 × 10⁻⁴.","Move the decimal and count places; preserve the value with the power of ten.","notation"],
    ["12 · Significant figures","Meaningful digits communicate measurement precision","All non-zero digits count; captive zeros count; leading zeros do not. Trailing decimal zeros count. Trailing zeros without a decimal may be ambiguous. Exact counted numbers have unlimited significant figures.","0.0045 has 2; 2.500 has 4 significant figures.","sigfig"],
    ["13 · Operations and rounding","Addition rules differ from multiplication rules","For addition/subtraction, round to the fewest decimal places. For multiplication/division, round to the fewest significant figures. If the first discarded digit is below 5, retain; if above 5, increase. For an exact 5, the stated textbook convention makes the preceding digit even.","12.11 + 18.0 + 1.013 = 31.123 → 31.1; 2.5 × 3.42 = 8.55 → 8.6.","rounding"],
    ["14 · Dimensional analysis","Check whether the units make physical sense","Use base dimensions mass [M], length [L] and time [T]. Area is [L²], volume [L³], velocity [LT⁻¹], acceleration [LT⁻²], density [ML⁻³], force [MLT⁻²], pressure [ML⁻¹T⁻²] and energy [ML²T⁻²].","Dimensions of terms added or equated must match.","dimensions"],
    ["15 · Dimensional limitations","A useful check, not a complete derivation method","Dimensional analysis cannot find dimensionless constants, decide plus versus minus, derive trigonometric/exponential/logarithmic forms by itself, or distinguish quantities with the same dimensions.","A dimensionally correct equation is not automatically physically correct.","dimlimits"],
    ["16 · Conservation of mass","Total mass is conserved in a chemical reaction","Lavoisier's law: matter is neither created nor destroyed in a chemical reaction. In a closed system, total mass of reactants equals total mass of products. A balanced equation accounts for every atom.","Balance atoms; the same atoms are rearranged, not lost.","conservation"],
    ["17 · Definite proportions","A compound has a fixed mass composition","Proust's law: a given compound contains the same elements in the same fixed mass ratio, regardless of source or preparation. Water has H:O mass ratio 1:8.","A pure compound has a fixed composition.","definite"],
    ["18 · Multiple proportions","Compare masses that combine with a fixed mass","Dalton's law: when two elements form multiple compounds, the masses of one element combining with a fixed mass of the other are in a simple whole-number ratio. CO and CO₂: 16 g and 32 g oxygen per 12 g carbon, ratio 1:2.","Keep the mass of one element fixed before comparing.","multiple"],
    ["19 · Gaseous volumes and Avogadro's law","Gas volumes and molecule counts have simple relationships","Gay-Lussac: reacting gas volumes are in simple whole-number ratios at the same temperature and pressure; 2 volumes H₂ + 1 volume O₂ form 2 volumes water vapour. Avogadro: equal gas volumes at the same T and P contain equal molecule counts; V ∝ n and V₁/n₁ = V₂/n₂.","For gases at the same T and P, volume ratio follows mole ratio.","gaslaws"],
    ["20 · Dalton's atomic theory","Chemical reactions rearrange atoms","Dalton proposed that matter consists of atoms and compounds form through simple whole-number ratios. Modern science shows atoms contain subatomic particles, isotopes have different masses, isobars can share mass number, and nuclear reactions can change elements.","Dalton's model explains chemical combination, with modern refinements.","dalton"],
    ["21 · Atomic, molecular and formula mass","Add relative atomic masses in the formula","One atomic mass unit is 1/12 the mass of a carbon-12 atom. Molecular mass is the sum for a molecule: H₂O = 18 u, CO₂ = 44 u, H₂SO₄ = 98 u. For ionic NaCl, use formula mass = 58.5 u.","Use formula mass for ionic compounds such as NaCl.","mass"],
    ["22 · The mole and Avogadro constant","A mole is a fixed number of specified entities","One mole contains exactly 6.02214076 × 10²³ entities—atoms, molecules, ions, electrons or formula units. Always identify what the entities are.","N = nNₐ; n = N/Nₐ.","mole"],
    ["23 · Molar mass and mole conversions","Connect laboratory mass to microscopic particles","Molar mass is mass per mole in g mol⁻¹. Common values: H₂ 2, O₂ 32, N₂ 28, H₂O 18, CO₂ 44 and NaCl 58.5 g mol⁻¹. Use n = m/M, N = nNₐ and m = nM. Example: 36 g H₂O is 2 mol; 0.5 mol CO₂ has mass 22 g.","Mass ↔ moles ↔ particles. Convert in stages and track units.","conversions"],
    ["24 · Percentage composition","Find each element's share of compound mass","Percentage by mass = (mass of element in one mole / molar mass of compound) × 100. Water: hydrogen 2/18 × 100 = 11.11%; oxygen 16/18 × 100 = 88.89%.","The elemental percentages add to 100%.","percentage"],
    ["25 · Empirical formula","Find the simplest whole-number atom ratio","Convert each element's mass or percentage to moles, divide every mole value by the smallest, then convert to the simplest whole-number ratio. For 40% C, 6.67% H and 53.33% O, the ratio is 1:2:1, so CH₂O.","Percent → assumed mass → moles → divide by smallest → whole numbers.","empirical"],
    ["26 · Molecular formula","Scale the empirical formula to the actual molecule","Molecular formula = (empirical formula)ₙ, where n = molecular molar mass / empirical formula mass. For CH₂O (30 g mol⁻¹) and molecular mass 180 g mol⁻¹, n = 6, giving C₆H₁₂O₆.","Molecular formula is an integer multiple of the empirical formula.","molecular"],
    ["27 · Stoichiometry","Use a balanced equation as a quantitative recipe","Stoichiometry is the quantitative study of reactants and products. Balance the equation, convert known quantities to moles, apply the coefficient ratio, calculate product moles, then convert to the requested unit.","The balanced coefficients compare moles, not grams directly.","conservation"],
    ["28 · Limiting reagent","The reactant that runs out first controls product","For each reactant, calculate available moles divided by its balanced-equation coefficient. The smallest value identifies the limiting reagent. With 4 mol H₂ and 1 mol O₂ in 2H₂ + O₂ → 2H₂O, O₂ limits and 2 mol water form.","Compare n/coefficient, not the reactant masses alone.","limiting"],
    ["29 · Excess reagent and percentage yield","Find what remains and compare actual with theoretical","Excess reagent remaining = initial amount − amount consumed. Theoretical yield is the stoichiometric maximum; actual yield is measured experimentally. Percentage yield = (actual/theoretical) × 100. Example: 40 g actual from 50 g theoretical gives 80%.","Actual yield is generally no greater than theoretical yield.","percentage"],
    ["30 · Concentration of solutions","Choose the concentration definition that matches the data","Mass % = mass solute/mass solution × 100; volume % = volume solute/volume solution × 100; mass-by-volume % = grams solute per 100 mL solution; ppm = mass fraction × 10⁶. Mole fraction Xᵢ = nᵢ/Σn and all mole fractions sum to 1.","Mass percentage uses total solution mass, not solvent mass.","solutions"],
    ["31 · Molarity, molality and dilution","Volume-based and mass-based concentration are different","Molarity M = moles solute/litres solution. Molality m = moles solute/kg solvent. Molarity changes with temperature because volume changes; molality does not because mass is temperature-independent. Dilution follows M₁V₁ = M₂V₂ when solute moles remain constant. For 100 mL of 2 M solution diluted to 500 mL, final M = 0.4 M.","Convert mL to L for molarity; molality uses solvent mass only.","solutions"],
    ["32 · Relation between molarity and molality","Use solution density to connect the two scales","For density d in g mL⁻¹, molality m in mol kg⁻¹ and solute molar mass Mᵣ in g mol⁻¹: M = (1000 d m)/(1000 + mMᵣ). This relation is obtained by taking 1 kg of solvent and calculating the resulting solution volume.","Check that density and molar mass units match the stated formula.","solutions"],
    ["33 · Formula map and constants","Keep the chapter's essential relations and constants together","Core relations: n = m/Mᵣ; N = nNₐ; m = nMᵣ; % composition = element mass/total molar mass × 100; molecular formula = (empirical formula)ₙ; % yield = actual/theoretical × 100. Nₐ = 6.02214076 × 10²³ mol⁻¹; 1 u ≈ 1.66054 × 10⁻²⁷ kg; c = 2.998 × 10⁸ m s⁻¹; e = 1.602176634 × 10⁻¹⁹ C.","Use the units and definitions exactly as the question states.","mole"],
    ["34 · Exam concepts and common mistakes","Use a reliable checklist before submitting a numerical answer","Conservation of mass supports balancing; definite proportions means fixed composition; the mole counts specified entities; limiting reagent controls maximum product; molarity is temperature-dependent while molality is not. Check units, significant figures, atomic masses, solution versus solvent mass, balanced coefficients and whether the question asks for atoms, molecules or formula units.","Pause and identify the quantity, unit, formula and entity before calculating.","sigfig"]
  ];

  let index = 0, playing = true, elapsed = 0, speed = 1, rotationX = 0, rotationY = 0;
  let dragging = false, lastX = 0, lastY = 0, cameraDistance = 9;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x090d25, 13, 35);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.8, cameraDistance);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(viewport.clientWidth || 640, viewport.clientHeight || 320);
  viewport.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xcbd4ff, 1.45));
  const keyLight = new THREE.PointLight(0x9b83ff, 45, 32); keyLight.position.set(3, 5, 7); scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x43dff0, 28, 30); fillLight.position.set(-5, -2, 4); scene.add(fillLight);
  const root = new THREE.Group(); scene.add(root);
  const movers = [];
  const mat = (color, metalness = .18, roughness = .32) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const sphere = (r, color, x, y, z = 0, parent = root) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat(color));
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const cube = (w, h, d, color, x, y, z = 0, parent = root) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const line = (points, color = 0x75dfff, opacity = .85, parent = root) => {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    parent.add(mesh); return mesh;
  };
  const label = (text, x, y, color = "#f5f5ff") => {
    const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 128;
    const ctx = canvas.getContext("2d"); ctx.font = "bold 42px Arial"; ctx.fillStyle = color;
    ctx.textAlign = "center"; ctx.fillText(text, 320, 78);
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
    sprite.position.set(x, y, .4); sprite.scale.set(4.2, .84, 1); root.add(sprite); return sprite;
  };
  const ring = (radius, color, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, .025, 8, 90), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .78 }));
    mesh.position.set(x, y, z); root.add(mesh); return mesh;
  };
  const addMover = fn => movers.push(fn);
  function clearScene() {
    while (root.children.length) {
      const obj = root.children.pop();
      obj.traverse?.(node => {
        node.geometry?.dispose();
        if (node.material) (Array.isArray(node.material) ? node.material : [node.material]).forEach(m => { m.map?.dispose(); m.dispose(); });
      });
    }
    movers.length = 0; root.rotation.set(0, 0, 0); rotationX = 0; rotationY = 0;
  }
  function particleCloud(count, color, spread = 3.2, y = 0) {
    const points = [];
    for (let i = 0; i < count; i++) {
      const p = sphere(.075 + Math.random() * .055, color, (Math.random() - .5) * spread, y + (Math.random() - .5) * 1.8, (Math.random() - .5) * 1.3);
      points.push(p);
    }
    addMover(t => points.forEach((p, i) => { p.position.y += Math.sin(t * 1.4 + i) * .0008; }));
    return points;
  }
  function molecule(x, y, type = "water", scale = 1) {
    if (type === "water") {
      const o = sphere(.32 * scale, 0xe34c70, x, y);
      const h1 = sphere(.19 * scale, 0xf2f5ff, x - .42 * scale, y - .3 * scale);
      const h2 = sphere(.19 * scale, 0xf2f5ff, x + .42 * scale, y - .3 * scale);
      line([[x, y, 0], [x - .42 * scale, y - .3 * scale, 0]], 0xd9e4ff);
      line([[x, y, 0], [x + .42 * scale, y - .3 * scale, 0]], 0xd9e4ff);
      return [o, h1, h2];
    }
    if (type === "co2") {
      const c = sphere(.26 * scale, 0x565b6c, x, y);
      const o1 = sphere(.24 * scale, 0xe34c70, x - .55 * scale, y);
      const o2 = sphere(.24 * scale, 0xe34c70, x + .55 * scale, y);
      line([[x - .35 * scale, y, 0], [x - .2 * scale, y, 0]], 0xe8e8ff);
      line([[x + .2 * scale, y, 0], [x + .35 * scale, y, 0]], 0xe8e8ff);
      return [c, o1, o2];
    }
    return [sphere(.28 * scale, 0x66dcff, x, y)];
  }
  function baseGrid() {
    const grid = new THREE.GridHelper(8, 16, 0x6c75b8, 0x28335e);
    grid.position.y = -1.65; root.add(grid);
  }

  function buildModel(type) {
    clearScene(); baseGrid();
    if (type === "intro" || type === "matter") {
      particleCloud(24, 0x7ce5ff, 5);
      for (let i = 0; i < 3; i++) {
        const s = sphere(.65, [0x9b86ff, 0xffc56c, 0x65e6be][i], -2.4 + i * 2.4, -.1);
        ring(.85, [0x9b86ff, 0xffc56c, 0x65e6be][i], -2.4 + i * 2.4, -.1);
        addMover(t => { s.rotation.y = t * (.2 + i * .08); });
      }
      label("MATTER · STRUCTURE · CHANGE", 0, 1.65);
    } else if (type === "element" || type === "dalton") {
      for (let i = 0; i < 8; i++) sphere(.24, 0x64dfff, -2.8 + (i % 4) * 1.85, -.65 + Math.floor(i / 4) * 1.3);
      label(type === "element" ? "ONE KIND OF ATOM" : "ATOMS REARRANGE", 0, 1.65);
      if (type === "dalton") {
        for (let i = 0; i < 3; i++) ring(.35 + i * .32, 0x9e8aff, 0, 0);
      }
    } else if (type === "compound" || type === "mass" || type === "molecular") {
      molecule(-2.1, .15, "water", .8); molecule(0, .15, "water", .8); molecule(2.1, .15, "water", .8);
      label(type === "compound" ? "H₂O · FIXED 2:1 ATOM RATIO" : type === "mass" ? "ADD ATOMIC MASSES" : "EMPIRICAL FORMULA × n", 0, 1.65);
    } else if (type === "mixture" || type === "compare") {
      for (let i = 0; i < 18; i++) {
        const x = -3 + (i % 6) * 1.2, y = -.9 + Math.floor(i / 6) * .85;
        sphere(.16, i % 2 ? 0x65dfff : 0xffc56c, x, y);
      }
      label(type === "mixture" ? "COMPONENTS KEEP IDENTITY" : "FIXED RATIO vs VARIABLE RATIO", 0, 1.65);
    } else if (type === "properties") {
      const flame = sphere(.5, 0xff8b4a, -1.6, .1); flame.scale.set(.7, 1.3, .5);
      const crystal = cube(.9, .9, .9, 0x7bdcff, 1.5, .1); crystal.rotation.set(.4, .5, .2);
      addMover(t => { flame.scale.y = 1.15 + Math.sin(t * 4) * .18; crystal.rotation.y += .002; });
      label("PHYSICAL CHANGE ≠ CHEMICAL CHANGE", 0, 1.65);
    } else if (type === "measure" || type === "derived") {
      cube(3.8, .14, .35, 0x7bdcff, 0, -.4);
      for (let i = 0; i <= 10; i++) cube(.035, i % 5 === 0 ? .48 : .22, .08, 0xe7eaff, -1.8 + i * .36, -.12);
      sphere(.23, 0xffc56c, -1.8, .3);
      label(type === "measure" ? "VALUE + UNIT" : "COMBINE BASE UNITS", 0, 1.65);
    } else if (type === "weight") {
      const planet = sphere(1.05, 0x6c8dff, 0, -.2); ring(1.3, 0x69ddff, 0, -.2);
      const mass = cube(.55, .55, .55, 0xffc56c, 2, .6);
      line([[1.5, .6, 0], [2, .6, 0], [2, -.8, 0]], 0xffc56c);
      addMover(t => { mass.position.y = .6 + Math.sin(t * 2) * .16; });
      label("WEIGHT = MASS × g", 0, 1.65);
    } else if (type === "notation" || type === "sigfig" || type === "rounding") {
      for (let i = 0; i < 6; i++) {
        const b = cube(.35, .35, .35, [0x6edfff, 0x9b86ff, 0xffc56c][i % 3], -2.5 + i, -.4);
        addMover(t => { b.rotation.x = t * .3 + i; b.rotation.y = t * .25; });
      }
      label(type === "notation" ? "a × 10ⁿ" : type === "sigfig" ? "MEASURED DIGITS" : "ROUND TO THE RIGHT PRECISION", 0, 1.65);
    } else if (type === "dimensions" || type === "dimlimits") {
      const axes = [[[-2.6, -1.1, 0], [2.5, -1.1, 0]], [[-2.6, -1.1, 0], [-2.6, 1.2, 0]], [[-2.6, -1.1, 0], [-1.2, -.1, 1.2]]];
      axes.forEach((a, i) => line(a, [0x70e3ff, 0xffc56c, 0x9c8aff][i]));
      cube(1.2, 1.2, 1.2, 0x6e8bff, .4, -.2, .2);
      label(type === "dimensions" ? "[M] · [L] · [T]" : "DIMENSIONAL CHECK ≠ FULL PROOF", 0, 1.65);
    } else if (type === "conservation" || type === "limiting") {
      const left = type === "conservation" ? 4 : 4;
      for (let i = 0; i < left; i++) {
        sphere(.18, 0x7ce5ff, -2.7 + (i % 2) * .5, -.7 + Math.floor(i / 2) * .55);
        sphere(.18, 0xffc56c, -1.7 + (i % 2) * .5, -.7 + Math.floor(i / 2) * .55);
      }
      line([[0, 0, 0], [.8, 0, 0]], 0xf5eaff);
      for (let i = 0; i < 4; i++) molecule(1.5 + (i % 2) * .9, -.5 + Math.floor(i / 2) * .8, "water", .42);
      label(type === "conservation" ? "SAME ATOMS · NEW ARRANGEMENT" : "LIMITING REAGENT SETS PRODUCT", 0, 1.65);
    } else if (type === "definite" || type === "multiple") {
      molecule(-2.2, -.1, "water", .8); molecule(0, -.1, "water", .8); molecule(2.2, -.1, "water", .8);
      label(type === "definite" ? "H : O MASS RATIO = 1 : 8" : "16 : 32 = 1 : 2", 0, 1.65);
    } else if (type === "gaslaws") {
      const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 1.2), new THREE.MeshPhysicalMaterial({ color: 0x4b7cff, transparent: true, opacity: .12, roughness: .3 }));
      root.add(boxMesh);
      const gas = [];
      for (let i = 0; i < 22; i++) gas.push(sphere(.09, 0x73e5ff, (Math.random() - .5) * 4, (Math.random() - .5) * 1.8));
      addMover(t => gas.forEach((p, i) => { p.position.x = Math.sin(t * .8 + i * 3) * 1.9; p.position.y = Math.cos(t * 1.2 + i * 2) * .85; }));
      label("V ∝ n  (T, P CONSTANT)", 0, 1.65);
    } else if (type === "mole" || type === "conversions") {
      const particles = [];
      for (let i = 0; i < 42; i++) particles.push(sphere(.075, i % 2 ? 0x7be5ff : 0xffc56c, (Math.random() - .5) * 5.2, (Math.random() - .5) * 2));
      addMover(t => particles.forEach((p, i) => { p.position.x += Math.sin(t + i) * .001; p.position.y += Math.cos(t * .8 + i) * .001; }));
      label("1 mol = 6.02214076 × 10²³", 0, 1.65);
    } else if (type === "percentage" || type === "empirical") {
      const a = cube(1.1, 1.1, .5, 0x7bdfff, -1.15, -.2);
      const b = cube(1.1, 1.1, .5, 0xffc56c, 1.15, -.2);
      a.scale.set(1, 1, 1); b.scale.set(.5, .5, .5);
      label(type === "percentage" ? "ELEMENT MASS ÷ TOTAL MASS" : "MOLES ÷ SMALLEST MOLE VALUE", 0, 1.65);
    } else if (type === "solutions") {
      const vessel = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.4, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x72caff, transparent: true, opacity: .22, side: THREE.DoubleSide }));
      root.add(vessel);
      for (let i = 0; i < 26; i++) sphere(.08, i % 3 ? 0x72e5ff : 0xffc56c, (Math.random() - .5) * 2, (Math.random() - .5) * 1.8);
      label("SOLUTE + SOLVENT → SOLUTION", 0, 1.65);
    }
    const starsGeo = new THREE.BufferGeometry(), positions = [];
    for (let i = 0; i < 180; i++) positions.push((Math.random() - .5) * 16, (Math.random() - .5) * 9, (Math.random() - .5) * 6 - 2);
    starsGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0x9fa9ff, size: .025, transparent: true, opacity: .55 }));
    root.add(stars);
    addMover(t => { stars.rotation.y = t * .012; });
  }

  const titleNode = $("[data-ev3d-main-title]");
  const lessonTitle = $("[data-ev3d-title]");
  const explanation = $("[data-ev3d-explanation]");
  const keypoint = $("[data-ev3d-keypoint]");
  const count = $("[data-ev3d-count]");
  const progress = $("[data-ev3d-progress]");
  const playButton = $("[data-ev3d-play]");
  const prevButton = $("[data-ev3d-prev]");
  const nextButton = $("[data-ev3d-next]");
  const resetButton = $("[data-ev3d-reset]");
  titleNode.textContent = "Some Basic Concepts of Chemistry · 3D Learning Film";

  function showLesson() {
    const lesson = lessons[index];
    lessonTitle.textContent = lesson[1];
    explanation.textContent = lesson[2];
    keypoint.textContent = lesson[3];
    count.textContent = lesson[0] + "  ·  " + (index + 1) + " / " + lessons.length;
    progress.style.width = ((index + 1) / lessons.length * 100) + "%";
    prevButton.disabled = index === 0;
    nextButton.disabled = index === lessons.length - 1;
    buildModel(lesson[4]);
    elapsed = 0;
  }
  function setPlaying(value) {
    playing = value;
    playButton.textContent = playing ? "Pause film" : "Play film";
    playButton.setAttribute("aria-pressed", String(playing));
  }
  function moveTo(next) {
    index = Math.max(0, Math.min(lessons.length - 1, next));
    showLesson();
  }
  prevButton.addEventListener("click", () => moveTo(index - 1));
  nextButton.addEventListener("click", () => moveTo(index + 1));
  playButton.addEventListener("click", () => setPlaying(!playing));
  resetButton.textContent = "Replay film";
  resetButton.addEventListener("click", () => {
    rotationX = 0; rotationY = 0; cameraDistance = 9;
    root.rotation.set(0, 0, 0); camera.position.set(0, .8, cameraDistance);
    setPlaying(true); moveTo(0);
  });

  const controls = document.createElement("div");
  controls.className = "ev3d-chemistry-tools";
  controls.innerHTML = '<label>Playback speed <select data-chem-speed aria-label="Playback speed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></label><span>Auto-advances · drag to rotate · scroll to zoom</span>';
  $(".ev3d-side").appendChild(controls);
  controls.querySelector("[data-chem-speed]").addEventListener("change", e => { speed = Number(e.target.value) || 1; });
  renderer.domElement.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); });
  renderer.domElement.addEventListener("pointermove", e => {
    if (!dragging) return;
    rotationY += (e.clientX - lastX) * .006;
    rotationX += (e.clientY - lastY) * .006;
    lastX = e.clientX; lastY = e.clientY;
  });
  renderer.domElement.addEventListener("pointerup", () => { dragging = false; });
  renderer.domElement.addEventListener("pointercancel", () => { dragging = false; });
  renderer.domElement.addEventListener("wheel", e => {
    e.preventDefault();
    cameraDistance = Math.max(5.5, Math.min(14, cameraDistance + Math.sign(e.deltaY) * .55));
    camera.position.z = cameraDistance;
  }, { passive: false });

  function resize() {
    const width = viewport.clientWidth || 640, height = viewport.clientHeight || 320;
    camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
  }
  const observer = new ResizeObserver(resize); observer.observe(viewport);
  let previous = performance.now();
  function render(now) {
    const delta = Math.min(.05, (now - previous) / 1000); previous = now;
    if (!document.hidden) {
      if (playing && !reducedMotion) {
        elapsed += delta * speed;
        if (elapsed >= 22 && index < lessons.length - 1) moveTo(index + 1);
        movers.forEach(fn => fn(now / 1000 * speed));
        root.rotation.x += (rotationX - root.rotation.x) * .07;
        root.rotation.y += (rotationY - root.rotation.y) * .07;
      }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(render);
  }
  showLesson();
  setPlaying(!reducedMotion);
  resize();
  requestAnimationFrame(render);
  window.addEventListener("pagehide", () => {
    observer.disconnect(); renderer.dispose();
    scene.traverse(node => {
      node.geometry?.dispose();
      if (node.material) (Array.isArray(node.material) ? node.material : [node.material]).forEach(m => m.dispose());
    });
  }, { once: true });
})();