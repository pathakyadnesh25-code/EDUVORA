/* EDUVORA Chapter 04 — Laws of Motion: interactive 3D force laboratory */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";

  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "true" || host.dataset.initialized === "chapter4") return;

  const params = new URLSearchParams(location.search);
  const pageTitle = document.querySelector("[data-learning-chapter-title]")?.textContent || "";
  const subject = params.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || "";
  const context = [params.get("chapterName"), params.get("catalogChapter"), pageTitle].filter(Boolean).join(" ").toLowerCase();
  const isChapterFourPhysics = params.get("chapterNumber") === "4" && /physics/i.test(subject);
  if (!isChapterFourPhysics && !/(laws?[-\s]+of[-\s]+motion|newton)/.test(context)) return;

  const canvas = host.querySelector("[data-ev3d-canvas]");
  if (!canvas) return;
  host.dataset.initialized = "chapter4";
  host.classList.add("ev3d-laws-theme");

  const $ = selector => host.querySelector(selector);
  const lab = document.createElement("div");
  lab.className = "ev3d-laws-lab";
  lab.innerHTML = '<strong>LIVE FORCE LAB</strong><label>Model<select data-model><option value="second">Newton second law</option><option value="components">Angled force components</option><option value="friction">Friction</option><option value="third">Newton third law</option></select></label><label>Force <output data-fout>20 N</output><input data-force type="range" min="0" max="100" value="20"></label><label>Mass <output data-mout>5 kg</output><input data-mass type="range" min="1" max="20" step=".5" value="5"></label><label>Angle <output data-aout>30°</output><input data-angle type="range" min="0" max="90" value="30"></label><label>Friction coefficient <output data-muout>0.20</output><input data-mu type="range" min="0" max="1" step=".01" value=".2"></label><div class="ev3d-laws-equation"><small>LIVE FORMULA</small><b data-formula>ΣF = ma</b><span data-sub>20 N = 5 kg × a</span><strong data-result>a = 4.00 m/s²</strong></div>';
  const side = $(".ev3d-side");
  side.insertBefore(lab, side.querySelector(".ev3d-controls"));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, .1, 100);
  const cameraHome = new THREE.Vector3(5.8, 4.4, 7.8);
  camera.position.copy(cameraHome);
  camera.lookAt(0, .35, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Interactive three-dimensional force model. Drag to rotate.");
  canvas.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xbceeff, 0x17213a, 2.0));
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
  keyLight.position.set(4, 8, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x36dff0, 34, 15);
  rimLight.position.set(-4, 3, -2);
  scene.add(rimLight);
  const warmLight = new THREE.PointLight(0xffb86b, 22, 12);
  warmLight.position.set(3, 2, 3);
  scene.add(warmLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0x102b3d, metalness: .12, roughness: .78 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.48;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(18, 36, 0x4bdae5, 0x29465d);
  grid.position.y = -.465;
  grid.material.transparent = true;
  grid.material.opacity = .42;
  scene.add(grid);

  // Subtle luminous platform gives the moving body a clear visual anchor.
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, .035, 80),
    new THREE.MeshBasicMaterial({ color: 0x1bbbc9, transparent: true, opacity: .18 })
  );
  platform.position.set(0, -.425, 0);
  platform.scale.set(1.55, 1, .85);
  scene.add(platform);
  const platformRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, .018, 10, 100),
    new THREE.MeshBasicMaterial({ color: 0x56e7ee, transparent: true, opacity: .62 })
  );
  platformRing.rotation.x = Math.PI / 2;
  platformRing.position.y = -.39;
  platformRing.scale.set(1.45, .78, 1);
  scene.add(platformRing);

  const blockGroup = new THREE.Group();
  scene.add(blockGroup);
  const blockMaterial = new THREE.MeshStandardMaterial({
    color: 0x28c5d2, metalness: .42, roughness: .24,
    emissive: 0x07505c, emissiveIntensity: .55
  });
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.02, 1.12), blockMaterial);
  block.position.y = .13;
  block.castShadow = true;
  block.receiveShadow = true;
  blockGroup.add(block);
  const blockEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(block.geometry),
    new THREE.LineBasicMaterial({ color: 0xa5fbff, transparent: true, opacity: .72 })
  );
  blockEdges.position.copy(block.position);
  blockGroup.add(blockEdges);

  const topMarker = new THREE.Mesh(
    new THREE.SphereGeometry(.09, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  topMarker.position.set(0, .68, 0);
  blockGroup.add(topMarker);

  const partnerGroup = new THREE.Group();
  partnerGroup.position.set(-2.65, 0, 0);
  scene.add(partnerGroup);
  const partner = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 1.02, 1.12),
    new THREE.MeshStandardMaterial({ color: 0xffb968, metalness: .3, roughness: .28, emissive: 0x60300a, emissiveIntensity: .3 })
  );
  partner.position.y = .13;
  partner.castShadow = true;
  partnerGroup.add(partner);
  const partnerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(partner.geometry),
    new THREE.LineBasicMaterial({ color: 0xffe0b5, transparent: true, opacity: .75 })
  );
  partnerEdges.position.copy(partner.position);
  partnerGroup.add(partnerEdges);

  function makeArrow(hex, direction, origin, length) {
    const helper = new THREE.ArrowHelper(direction, origin, length, hex, .24, .14);
    helper.line.material.transparent = true;
    helper.line.material.opacity = .95;
    helper.cone.material.transparent = true;
    helper.cone.material.opacity = 1;
    scene.add(helper);
    return helper;
  }
  const forceArrow = makeArrow(0xffc46b, new THREE.Vector3(1, 0, 0), new THREE.Vector3(.72, .35, 0), 1);
  const frictionArrow = makeArrow(0xff6d9b, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-.72, .18, 0), .3);
  const normalArrow = makeArrow(0x70e7c1, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .72, 0), 1);
  const weightArrow = makeArrow(0x9c8cff, new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -.38, 0), 1);
  const reactionArrow = makeArrow(0xffbd69, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-2.0, .3, 0), 1);

  // Fine particles travel along the force direction while the model is playing.
  const particleCount = 44;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = -5 + Math.random() * 10;
    particlePositions[i * 3 + 1] = .05 + Math.random() * 2.8;
    particlePositions[i * 3 + 2] = -2.6 + Math.random() * 5.2;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({ color: 0x8ceef4, size: .035, transparent: true, opacity: .58, depthWrite: false })
  );
  scene.add(particles);

  const val = key => lab.querySelector("[data-" + key + "]");
  const fmt = n => Number(n).toFixed(2);
  let playing = true;
  let elapsed = 0;
  let currentAcceleration = 4;
  let currentForce = 20;
  let currentAngle = 30;
  let currentModel = "second";

  function update() {
    const F = +val("force").value;
    const m = +val("mass").value;
    const deg = +val("angle").value;
    const mu = +val("mu").value;
    const g = 9.8;
    const model = val("model").value;
    const th = deg * Math.PI / 180;
    currentForce = F;
    currentAngle = deg;
    currentModel = model;

    val("fout").textContent = F + " N";
    val("mout").textContent = m + " kg";
    val("aout").textContent = deg + "°";
    val("muout").textContent = mu.toFixed(2);

    partnerGroup.visible = model === "third";
    reactionArrow.visible = model === "third";
    forceArrow.visible = model !== "third";
    frictionArrow.visible = model === "friction";
    normalArrow.visible = model !== "third";
    weightArrow.visible = model !== "third";

    let formula, sub, result;
    if (model === "components") {
      const fx = F * Math.cos(th);
      const fy = F * Math.sin(th);
      const normal = Math.max(0, m * g - fy);
      forceArrow.setDirection(new THREE.Vector3(Math.cos(th), Math.sin(th), 0).normalize());
      forceArrow.setLength(Math.max(.08, F / 20), .24, .14);
      formula = "Fₓ = F cosθ ; Fᵧ = F sinθ";
      sub = "Fₓ = " + fmt(F) + " cos(" + deg + "°) = " + fmt(fx) + " N; Fᵧ = " + fmt(fy) + " N";
      result = "aₓ = " + fmt(fx / m) + " m/s² · N = " + fmt(normal) + " N";
      currentAcceleration = fx / m;
    } else if (model === "friction") {
      const friction = mu * m * g;
      const net = F - friction;
      const acceleration = net / m;
      forceArrow.setDirection(new THREE.Vector3(1, 0, 0));
      forceArrow.setLength(Math.max(.08, F / 20), .24, .14);
      frictionArrow.setDirection(new THREE.Vector3(-1, 0, 0));
      frictionArrow.setLength(Math.max(.08, friction / 20), .24, .14);
      formula = "fₖ = μN ; a = (F − fₖ)/m";
      sub = "fₖ = " + mu.toFixed(2) + " × " + fmt(m * g) + " = " + fmt(friction) + " N";
      result = "a = " + fmt(acceleration) + " m/s² (signed)";
      currentAcceleration = acceleration;
    } else if (model === "third") {
      formula = "F₍A on B₎ = −F₍B on A₎";
      sub = "Action = " + fmt(F) + " N; reaction = " + fmt(F) + " N, opposite direction";
      result = "For m = " + fmt(m) + " kg, F/m = " + fmt(F / m) + " m/s²";
      reactionArrow.setLength(Math.max(.08, F / 20), .24, .14);
      currentAcceleration = F / m;
    } else {
      forceArrow.setDirection(new THREE.Vector3(1, 0, 0));
      forceArrow.setLength(Math.max(.08, F / 20), .24, .14);
      formula = "ΣF = ma";
      sub = fmt(F) + " N = " + fmt(m) + " kg × a";
      result = "a = F/m = " + fmt(F / m) + " m/s²";
      currentAcceleration = F / m;
    }
    val("formula").textContent = formula;
    val("sub").textContent = sub;
    val("result").textContent = result;
  }

  ["force", "mass", "angle", "mu", "model"].forEach(key => {
    val(key).addEventListener("input", update);
    val(key).addEventListener("change", update);
  });

  function resize() {
    const width = Math.max(1, canvas.clientWidth || 640);
    const height = Math.max(1, canvas.clientHeight || 420);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  renderer.domElement.style.cursor = "grab";
  renderer.domElement.addEventListener("pointerdown", event => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    renderer.domElement.style.cursor = "grabbing";
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", event => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), dx * .006);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y + dy * .018, 1.5, 8);
    camera.lookAt(0, .35, 0);
  });
  const stopDrag = () => {
    dragging = false;
    renderer.domElement.style.cursor = "grab";
  };
  renderer.domElement.addEventListener("pointerup", stopDrag);
  renderer.domElement.addEventListener("pointercancel", stopDrag);

  function animate() {
    if (document.hidden) {
      requestAnimationFrame(animate);
      return;
    }
    const delta = Math.min(.04, clock.getDelta());
    if (playing) elapsed += delta;

    const intensity = THREE.MathUtils.clamp(Math.abs(currentAcceleration) / 8, .08, 1.8);
    const drift = playing ? Math.sin(elapsed * 1.1) * Math.min(.42, intensity * .22) : 0;
    blockGroup.position.x = currentModel === "third" ? Math.sin(elapsed * .8) * .13 : drift;
    blockGroup.position.y = playing ? .025 * Math.sin(elapsed * 2.2) : 0;
    blockGroup.rotation.y = playing ? Math.sin(elapsed * .55) * .035 : 0;
    blockMaterial.emissiveIntensity = .35 + (playing ? .18 * (1 + Math.sin(elapsed * 2.5)) : 0);

    forceArrow.position.set(.72 + blockGroup.position.x, .35 + blockGroup.position.y, 0);
    frictionArrow.position.set(-.72 + blockGroup.position.x, .18 + blockGroup.position.y, 0);
    normalArrow.position.set(blockGroup.position.x, .72 + blockGroup.position.y, 0);
    weightArrow.position.set(blockGroup.position.x, -.38 + blockGroup.position.y, 0);
    reactionArrow.position.set(-2.0 + partnerGroup.position.x, .3, 0);
    partnerGroup.position.x = currentModel === "third" ? -2.65 + Math.sin(elapsed * .8) * .13 : -2.65;

    platformRing.rotation.z = playing ? elapsed * .16 : platformRing.rotation.z;
    particles.rotation.y = playing ? elapsed * .035 : particles.rotation.y;
    const positions = particleGeometry.attributes.position;
    if (playing) {
      for (let i = 0; i < particleCount; i++) {
        let x = positions.getX(i) + delta * (.35 + intensity * .4);
        if (x > 5) x = -5;
        positions.setX(i, x);
      }
      positions.needsUpdate = true;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  const clock = new THREE.Clock();

  const playButton = $("[data-ev3d-play]");
  if (playButton) {
    playButton.disabled = false;
    playButton.textContent = "Pause animation";
    playButton.setAttribute("aria-pressed", "true");
    playButton.addEventListener("click", () => {
      playing = !playing;
      playButton.textContent = playing ? "Pause animation" : "Play animation";
      playButton.setAttribute("aria-pressed", String(playing));
    });
  }

  const resetButton = $("[data-ev3d-reset]");
  if (resetButton) {
    resetButton.addEventListener("click", () => {
      camera.position.copy(cameraHome);
      camera.lookAt(0, .35, 0);
      elapsed = 0;
      blockGroup.position.set(0, 0, 0);
      blockGroup.rotation.set(0, 0, 0);
    });
  }

  $("[data-ev3d-main-title]").textContent = "Laws of Motion · Interactive Force Lab";
  $("[data-ev3d-title]").textContent = "Explore force, mass and acceleration";
  $("[data-ev3d-explanation]").textContent = "Change force, mass, angle and friction. Watch the 3D body, force vectors and live numerical calculation respond to your inputs. Drag the model to inspect it from different angles.";
  $("[data-ev3d-keypoint]").textContent = "Newton’s second law links net force, mass and acceleration. Newton’s third-law force pairs are equal in magnitude and opposite in direction, acting on different bodies.";
  $("[data-ev3d-count]").textContent = "LIVE PHYSICS LAB";
  $("[data-ev3d-progress]").style.width = "100%";

  resize();
  update();
  animate();

  window.addEventListener("pagehide", () => {
    resizeObserver.disconnect();
    renderer.dispose();
    scene.traverse(object => {
      object.geometry?.dispose();
      if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
      else object.material?.dispose();
    });
  }, { once: true });
})();
