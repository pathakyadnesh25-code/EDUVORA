/* EDUVORA Chapter 05 — Work, Energy and Power: concept-specific 3D experiments */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "true" || host.dataset.initialized === "chapter5") return;

  const chapterMatches = () => {
    const p = new URLSearchParams(location.search);
    const title = document.querySelector("[data-learning-chapter-title]")?.textContent || "";
    const subject = p.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || p.get("subject") || "";
    const slug = p.get("catalogChapter") || "";
    const context = [p.get("chapterName"), slug, title].join(" ").toLowerCase();
    return (p.get("chapterNumber") === "5" && /physics/i.test(subject)) ||
      /work.*energy.*power|work.*energy|energy.*power/i.test(context) ||
      /work[-_]?energy|energy[-_]?power/i.test(slug);
  };

  const initializeChapter5 = () => {
    if (host.dataset.initialized === "true" || host.dataset.initialized === "chapter5") return;
  const params = new URLSearchParams(location.search);
  const chapterName = [params.get("chapterName"), params.get("catalogChapter"),
    document.querySelector("[data-learning-chapter-title]")?.textContent || ""].join(" ").toLowerCase();
  const subject = params.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || "";
  const isChapterFive = params.get("chapterNumber") === "5" && /physics/i.test(subject);
  if (!isChapterFive && !/(work[,\s-]*energy|work[-\s]+energy|power)/i.test(chapterName)) return;

  const viewport = host.querySelector("[data-ev3d-canvas]");
  const side = host.querySelector(".ev3d-side");
  if (!viewport || !side) return;
  host.dataset.initialized = "chapter5";
  host.classList.add("ev3d-wep-theme");
  const $ = selector => host.querySelector(selector);

  const topics = [
    ["work", "Work done by a constant force"],
    ["variable", "Work done by a variable force"],
    ["kinetic", "Kinetic energy and work-energy theorem"],
    ["potential", "Gravitational potential energy"],
    ["conservation", "Conservation of mechanical energy"],
    ["spring", "Elastic potential energy (spring)"],
    ["power", "Power and rate of doing work"],
    ["collision", "Elastic collision"],
    ["inelastic", "Inelastic collision"]
  ];

  const controls = document.createElement("section");
  controls.className = "ev3d-wep-controls";
  controls.innerHTML = '<div class="ev3d-wep-control-head"><strong>3D CONCEPT EXPERIMENT</strong><span>Choose a concept. Every experiment has its own model and live formula.</span></div><label class="ev3d-wep-topic">Experiment<select data-wep-topic>' +
    topics.map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join("") +
    '</select></label><div class="ev3d-wep-slider"><label for="wep-force">Applied force <output data-wep-force-out>20 N</output></label><input id="wep-force" data-wep-force type="range" min="0" max="100" value="20"></div><div class="ev3d-wep-slider"><label for="wep-mass">Mass <output data-wep-mass-out>2 kg</output></label><input id="wep-mass" data-wep-mass type="range" min="1" max="20" step=".5" value="2"></div><div class="ev3d-wep-slider"><label for="wep-distance">Displacement <output data-wep-distance-out>5 m</output></label><input id="wep-distance" data-wep-distance type="range" min="0" max="10" step=".1" value="5"></div><div class="ev3d-wep-slider"><label for="wep-angle">Angle <output data-wep-angle-out>0°</output></label><input id="wep-angle" data-wep-angle type="range" min="0" max="90" value="0"></div><div class="ev3d-wep-equation-side"><small>LIVE CALCULATION</small><b data-wep-side-formula>W = Fs cosθ</b><span data-wep-side-sub>W = 20 × 5 × cos 0°</span><strong data-wep-side-result>W = 100 J</strong></div>';
  side.insertBefore(controls, side.querySelector(".ev3d-controls"));

  const formulaCard = document.createElement("div");
  formulaCard.className = "ev3d-wep-formula";
  formulaCard.innerHTML = '<small data-wep-scene-kicker>WORK · 3D EXPERIMENT</small><strong data-wep-formula>W = Fs cosθ</strong><span data-wep-substitution>W = 20 × 5 × cos 0°</span><b data-wep-result>W = 100 J</b>';
  viewport.appendChild(formulaCard);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  const cameraHome = new THREE.Vector3(7, 5.2, 8);
  camera.position.copy(cameraHome);
  camera.lookAt(0, .4, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Interactive 3D Work, Energy and Power experiment. Drag to rotate.");
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xd8efff, 0x18223c, 2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(5, 9, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const cyanLight = new THREE.PointLight(0x42d9ef, 28, 18);
  cyanLight.position.set(-4, 4, -3);
  scene.add(cyanLight);
  const amberLight = new THREE.PointLight(0xffb65f, 22, 15);
  amberLight.position.set(4, 3, 4);
  scene.add(amberLight);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 16),
    new THREE.MeshStandardMaterial({ color: 0x10263b, roughness: .8, metalness: .08 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.5;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(22, 44, 0x55dce5, 0x29455d);
  grid.position.y = -.485;
  grid.material.transparent = true;
  grid.material.opacity = .35;
  scene.add(grid);

  const world = new THREE.Group();
  scene.add(world);
  const mat = (color, metalness=.2, roughness=.3, emissive=0x000000) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity: .35 });
  const cyan = mat(0x28c7d4,.42,.22,0x07505a);
  const blue = mat(0x3989ed,.28,.28,0x092d67);
  const gold = mat(0xffbd69,.3,.25,0x5a2b05);
  const pink = mat(0xff6f9d,.25,.28,0x4e1027);
  const green = mat(0x65e0b7,.22,.3,0x0b4934);
  const white = mat(0xe9f6ff,.1,.32);

  let activeTopic = "work";
  let running = true;
  let elapsed = 0;
  let current = { force:20, mass:2, distance:5, angle:0 };
  let modelObjects = [];
  let activeModelData = null;
  let drag = false, lastX=0, lastY=0;

  function addMesh(geometry, material, position, parent=world) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0],position[1],position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    modelObjects.push(mesh);
    return mesh;
  }
  function box(w,h,d,material,pos) {
    return addMesh(new THREE.BoxGeometry(w,h,d),material,pos);
  }
  function sphere(radius,material,pos) {
    return addMesh(new THREE.SphereGeometry(radius,32,24),material,pos);
  }
  function cylinder(rt,rb,height,material,pos,segments=32) {
    return addMesh(new THREE.CylinderGeometry(rt,rb,height,segments),material,pos);
  }
  function line(points,color=0xffffff,opacity=.9) {
    const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    const object=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity}));
    world.add(object); modelObjects.push(object); return object;
  }
  function arrow(origin,direction,length,color=0xffbd69) {
    const object=new THREE.ArrowHelper(new THREE.Vector3(...direction).normalize(),new THREE.Vector3(...origin),Math.max(.08,length),color,.28,.16);
    world.add(object); modelObjects.push(object); return object;
  }
  function labelPillar(x,z,height,color=0x69e3e8) {
    cylinder(.035,.035,height,mat(color,.2,.3),[x,height/2-.49,z],16);
  }
  function clearWorld() {
    for (const object of modelObjects) {
      world.remove(object);
      object.traverse?.(child => {
        if(child.geometry) child.geometry.dispose();
      });
      if(object.geometry) object.geometry.dispose();
      if(object.material && object.material !== cyan && object.material !== blue && object.material !== gold && object.material !== pink && object.material !== green && object.material !== white) {
        if(Array.isArray(object.material)) object.material.forEach(m=>m.dispose());
        else object.material.dispose();
      }
    }
    modelObjects=[];
  }
  function wheel(x,y,z,r=.28) {
    const w=cylinder(r,r,.16,mat(0x17243b,.65,.3),[x,y,z],32);
    w.rotation.x=Math.PI/2;
    const hub=sphere(.075,white,[x,y,z]);
    return {w,hub};
  }
  function makeCart(x=0,y=.08,z=0,material=cyan) {
    const group=new THREE.Group();
    world.add(group); modelObjects.push(group);
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.35,.48,.72),material);
    body.position.y=.35; body.castShadow=true; group.add(body);
    const top=new THREE.Mesh(new THREE.BoxGeometry(.55,.14,.48),gold);
    top.position.set(-.12,.66,0); top.castShadow=true; group.add(top);
    [-.42,.42].forEach(dx=>[-.32,.32].forEach(dz=>{
      const w=new THREE.Mesh(new THREE.TorusGeometry(.19,.055,12,28),mat(0x15263b,.5,.35));
      w.position.set(dx,.08,dz); w.rotation.y=Math.PI/2; group.add(w);
      const hub=new THREE.Mesh(new THREE.SphereGeometry(.055,12,12),white);
      hub.position.copy(w.position); group.add(hub);
    }));
    group.position.set(x,y,z);
    return group;
  }
  function makeBlock(x,y,z,material=cyan,size=1) {
    return box(size,size*.82,size*.8,material,[x,y,z]);
  }
  function setCalculation(formula,sub,result,title) {
    $("[data-wep-scene-kicker]").textContent=title.toUpperCase()+" · 3D EXPERIMENT";
    $("[data-wep-formula]").textContent=formula;
    $("[data-wep-substitution]").textContent=sub;
    $("[data-wep-result]").textContent=result;
    $("[data-wep-side-formula]").textContent=formula;
    $("[data-wep-side-sub]").textContent=sub;
    $("[data-wep-side-result]").textContent=result;
  }

  function buildWork(v) {
    const theta=v.angle*Math.PI/180;
    const W=v.force*v.distance*Math.cos(theta);
    const workBlock=makeBlock(-2,.02,0,cyan,1.15);
    line([[-5,-.46,.48],[5,-.46,.48]],0x6ce6ed,.7);
    arrow([-1.25,.7,0],[Math.cos(theta),Math.sin(theta),0],Math.max(.15,v.force/17),0xffc16e);
    arrow([-2,.03,-.72],[1,0,0],Math.max(.1,v.distance/2),0x66e5d2);
    const endX=Math.min(4.3,-2+v.distance);
    line([[-2,-.32,-.72],[endX,-.32,-.72]],0x66e5d2,1);
    sphere(.09,gold,[endX,-.32,-.72]);
    setCalculation("W = F s cosθ",
      "W = "+v.force.toFixed(1)+" × "+v.distance.toFixed(1)+" × cos("+v.angle+"°)",
      "W = "+W.toFixed(2)+" J","Work by a constant force");
    return {formula:"W = Fs cosθ",result:W,workBlock};
  }

  function buildVariable(v) {
    const maxF=v.force;
    const s=v.distance;
    const work=.5*maxF*s;
    // A real 3D force-displacement plot: each bar is a slice under the F-s curve.
    line([[-4.4,-.42,0],[4.4,-.42,0]],0x8bdce7,.8);
    line([[-4.4,-.42,0],[-4.4,4.3,0]],0x8bdce7,.8);
    const slices=12;
    for(let i=0;i<slices;i++){
      const fraction=(i+.5)/slices;
      const h=Math.max(.04,(maxF/100)*3.8*fraction);
      const width=Math.max(.12,(s/10)*7.5/slices);
      box(width,h,.48,mat(i%2?0x36c9d2:0x8c83ff,.18,.35),[-4.05+(i+.5)*(s/10)*7.5,-.42+h/2,0]);
    }
    line([[-4.05,-.42,.3],[-4.05+(s/10)*7.5,-.42+(maxF/100)*3.8,.3]],0xffc16e,1);
    setCalculation("W = area under F–s graph",
      "W = ½ × "+maxF.toFixed(1)+" N × "+s.toFixed(1)+" m",
      "W = "+work.toFixed(2)+" J","Variable force · area under graph");
    return {formula:"W = ∫ F(s) ds",result:work};
  }

  function buildKinetic(v) {
    const speed=Math.max(0,v.distance);
    const K=.5*v.mass*speed*speed;
    const cart=makeCart(-2,.02,0,blue);
    const arrowLen=Math.max(.08,speed/2);
    arrow([-1.2,.65,0],[1,0,0],arrowLen,0xffc16e);
    // Kinetic energy meter grows with the calculated energy.
    const barH=Math.max(.06,Math.min(3.7,K/100));
    box(.42,barH,.42,green,[3,-.42+barH/2,0]);
    line([[2.35,-.42,0],[3.7,-.42,0]],0x65e0b7,.8);
    setCalculation("Wₙₑₜ = ΔK = ½m(v² − u²)",
      "From rest: ΔK = ½ × "+v.mass.toFixed(1)+" × ("+speed.toFixed(1)+"² − 0²)",
      "Wₙₑₜ = ΔK = "+K.toFixed(2)+" J","Work–energy theorem · moving cart");
    return {formula:"K = ½mv²",result:K,cart};
  }

  function buildPotential(v) {
    const h=Math.max(0,v.distance);
    const E=v.mass*9.8*h;
    const scaledH=.35+h*.42;
    cylinder(.055,.055,scaledH,green,[-2,scaledH/2-.48,0],20);
    makeBlock(-2,scaledH,0,gold,.9);
    line([[-3.1,-.43,0],[-3.1,scaledH-.05,0]],0x73e5d2,.9);
    arrow([-2.8,-.35,.3],[0,1,0],Math.max(.1,scaledH-.15),0x73e5d2);
    const barH=Math.max(.05,Math.min(3.8,E/160));
    box(.55,barH,.55,green,[2.5,-.42+barH/2,0]);
    setCalculation("U = mgh",
      "U = "+v.mass.toFixed(1)+" × 9.8 × "+h.toFixed(1),
      "U = "+E.toFixed(2)+" J","Gravitational potential energy");
    return {formula:"U = mgh",result:E};
  }

  function buildConservation(v) {
    const h=Math.max(.1,v.distance);
    const total=v.mass*9.8*h;
    const fraction=.5+.5*Math.sin(elapsed*.7);
    const height=h*(1-fraction);
    const PE=v.mass*9.8*height;
    const KE=Math.max(0,total-PE);
    const rampGeo=new THREE.BufferGeometry();
    const rampPoints=[new THREE.Vector3(-4,-.4,0),new THREE.Vector3(3,h*.42-.4,0),new THREE.Vector3(3,-.4,0)];
    rampGeo.setFromPoints(rampPoints);
    const ramp=new THREE.Line(rampGeo,new THREE.LineBasicMaterial({color:0x73dce4,linewidth:3}));
    world.add(ramp);modelObjects.push(ramp);
    const ballX=-4+7*fraction;
    const ballY=-.4+(h*.42)*fraction;
    const ball=sphere(.32,gold,[ballX,ballY+.28,0]);
    const peH=Math.max(.04,Math.min(3.8,PE/150));
    const keH=Math.max(.04,Math.min(3.8,KE/150));
    const peBar=box(.52,peH,.52,blue,[-1.8,-.42+peH/2,-1.2]);
    const keBar=box(.52,keH,.52,gold,[1.8,-.42+keH/2,-1.2]);
    setCalculation("E = K + U = constant",
      "E = "+KE.toFixed(1)+" J + "+PE.toFixed(1)+" J",
      "Total mechanical energy = "+total.toFixed(2)+" J","Conservation of mechanical energy");
    return {formula:"K + U = constant",result:total,ball,peBar,keBar,total,height:h,mass:v.mass,basePeH:peH,baseKeH:keH};
  }

  function buildSpring(v) {
    const x=Math.max(.05,v.distance);
    const k=Math.max(1,v.force*2);
    const E=.5*k*x*x;
    const coils=24;
    const points=[];
    for(let i=0;i<=coils*8;i++){
      const t=i/(coils*8);
      const px=-3+t*(1.2+x*.48);
      const angle=t*coils*Math.PI*2;
      points.push(new THREE.Vector3(px,.45+Math.sin(angle)*.17,Math.cos(angle)*.17));
    }
    const geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),coils*12,.035,8,false);
    const spring=new THREE.Mesh(geometry,gold);
    spring.castShadow=true;world.add(spring);modelObjects.push(spring);
    const springMass=makeBlock(-1.8+x*.48,.1,0,cyan,.82);
    line([[-3,-.44,0],[2.7,-.44,0]],0x6bdfe4,.55);
    arrow([-2.7,.95,0],[1,0,0],x*.48,0xffc16e);
    const barH=Math.max(.05,Math.min(3.8,E/100));
    box(.5,barH,.5,green,[2.5,-.42+barH/2,0]);
    setCalculation("Uₛ = ½kx²",
      "Uₛ = ½ × "+k.toFixed(1)+" × "+x.toFixed(1)+"²",
      "Uₛ = "+E.toFixed(2)+" J","Elastic potential energy · spring");
    return {formula:"Uₛ = ½kx²",result:E,springMass};
  }

  function buildPower(v) {
    const speed=v.distance;
    const P=v.force*speed;
    const wheelRadius=.68;
    const wheel1=cylinder(wheelRadius,wheelRadius,.16,pink,[-1.8,.25,0],48);
    wheel1.rotation.x=Math.PI/2;
    const wheel2=cylinder(wheelRadius,wheelRadius,.16,pink,[.2,.25,0],48);
    wheel2.rotation.x=Math.PI/2;
    line([[-1.8,.25,0],[.2,.25,0]],0xffc16e,.9);
    line([[-1.8,.25,0],[-.65,1.1,0],[.2,.25,0]],0x7ce5d6,.9);
    sphere(.24,gold,[-.65,1.42,0]);
    cylinder(.16,.22,.85,blue,[-.65,.9,0],24).rotation.z=-.55;
    arrow([-.2,1.15,.1],[1,0,0],Math.max(.1,speed/2),0x70e7c1);
    const barH=Math.max(.05,Math.min(3.8,P/100));
    box(.5,barH,.5,green,[2.8,-.42+barH/2,0]);
    setCalculation("P = W/t = Fv",
      "P = "+v.force.toFixed(1)+" N × "+speed.toFixed(1)+" m/s",
      "P = "+P.toFixed(2)+" W","Power · rate of doing work");
    return {formula:"P = Fv",result:P,wheel1,wheel2};
  }

  function buildCollision(v) {
    const m1=v.mass, m2=Math.max(1,21-v.mass);
    const u1=v.distance, u2=0;
    const elastic=(m1-m2)/(m1+m2)*u1;
    const v2=(2*m1)/(m1+m2)*u1;
    const e1=.5*m1*u1*u1;
    const e2=.5*m1*elastic*elastic+.5*m2*v2*v2;
    const ballA=sphere(.42,cyan,[-2,.02,0]);
    const ballB=sphere(.42,gold,[1.8,.02,0]);
    arrow([-2,.65,0],[1,0,0],Math.max(.1,u1/2),0x70e7c1);
    arrow([1.8,.65,0],[1,0,0],Math.max(.1,Math.abs(v2)/2),0xffc16e);
    const ratio=Math.max(.05,Math.min(1,e2/Math.max(.01,e1)));
    cylinder(.045,.045,2.5,green,[3,-.42+1.25,0],20);
    sphere(.12,green,[3,2.15*ratio-.4,0]);
    setCalculation("Kᵢ = Kf (elastic collision)",
      "m₁ = "+m1.toFixed(1)+" kg; m₂ = "+m2.toFixed(1)+" kg; u₁ = "+u1.toFixed(1)+" m/s",
      "Kᵢ = "+e1.toFixed(2)+" J · Kf = "+e2.toFixed(2)+" J","Elastic collision · kinetic energy");
    return {formula:"Kᵢ = Kf",result:e2,ballA,ballB,initialEnergy:e1,finalEnergy:e2,firstMass:m1,secondMass:m2,speed:u1};
  }


  function buildInelastic(v) {
    const m1=v.mass, m2=Math.max(1,21-v.mass);
    const u1=v.distance, u2=0;
    const e=THREE.MathUtils.clamp(v.force/100,0,1);
    const v1=(m1*u1+m2*u2-m2*e*(u1-u2))/(m1+m2);
    const v2=(m1*u1+m2*u2+m1*e*(u1-u2))/(m1+m2);
    const initial=.5*m1*u1*u1;
    const final=.5*m1*v1*v1+.5*m2*v2*v2;
    const ballA=sphere(.42,cyan,[-2,.02,0]);
    const ballB=sphere(.42,gold,[1.8,.02,0]);
    arrow([-2,.65,0],[1,0,0],Math.max(.1,u1/2),0x70e7c1);
    arrow([1.8,.65,0],[v2>=0?1:-1,0,0],Math.max(.1,Math.abs(v2)/2),0xffc16e);
    const bar1=Math.max(.05,Math.min(3.5,initial/100));
    const bar2=Math.max(.05,Math.min(3.5,final/100));
    box(.48,bar1,.48,blue,[2.2,-.42+bar1/2,-1]);
    box(.48,bar2,.48,gold,[3.1,-.42+bar2/2,-1]);
    setCalculation("e = (v₂ − v₁)/(u₁ − u₂)",
      "e = "+e.toFixed(2)+"; momentum: m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂",
      "Kᵢ = "+initial.toFixed(2)+" J · Kf = "+final.toFixed(2)+" J","Inelastic collision · energy loss");
    return {formula:"Momentum conserved; kinetic energy decreases",result:final,ballA,ballB,firstVelocity:v1,secondVelocity:v2};
  }

  function rebuild() {
    if(activeTopic==="kinetic"||activeTopic==="power"||activeTopic==="collision") {
      $("[data-wep-distance]").min="0"; $("[data-wep-distance]").max="20";
      $("[data-wep-distance]").step=".1";
    } else {
      $("[data-wep-distance]").min="0"; $("[data-wep-distance]").max="10";
      $("[data-wep-distance]").step=".1";
    }
    clearWorld();
    const v={
      force:+$("[data-wep-force]").value,
      mass:+$("[data-wep-mass]").value,
      distance:+$("[data-wep-distance]").value,
      angle:+$("[data-wep-angle]").value
    };
    current=v;
    $("[data-wep-force-out]").textContent=(activeTopic==="collision"?"e = 1.00":v.force.toFixed(1)+(activeTopic==="spring"?" N/m":activeTopic==="inelastic"? " e": " N"));
    $("[data-wep-mass-out]").textContent=v.mass.toFixed(1)+" kg";
    $("[data-wep-distance-out]").textContent=v.distance.toFixed(1)+" "+(activeTopic==="kinetic"||activeTopic==="power"||activeTopic==="collision"?"m/s":activeTopic==="potential"||activeTopic==="conservation"?"m":"m");
    $("[data-wep-angle-out]").textContent=v.angle+"°";

    const builders={
      work:buildWork, variable:buildVariable, kinetic:buildKinetic,
      potential:buildPotential, conservation:buildConservation,
      spring:buildSpring, power:buildPower, collision:buildCollision, inelastic:buildInelastic
    };
    const selected=topics.find(t=>t[0]===activeTopic);
    const output=builders[activeTopic](v);
    activeModelData=output;
    host.querySelector("[data-ev3d-main-title]").textContent="Work, Energy and Power · 3D Concept Studio";
    host.querySelector("[data-ev3d-title]").textContent=selected[1];
    host.querySelector("[data-ev3d-explanation]").textContent="This experiment has its own 3D model. Adjust the values and watch the dimensions, motion, vectors and energy representation change with the live calculation.";
    host.querySelector("[data-ev3d-keypoint]").textContent="Observe the 3D experiment first, then compare the formula, substitution and final value displayed over the model.";
    host.querySelector("[data-ev3d-count]").textContent="EXPERIMENT "+(topics.findIndex(t=>t[0]===activeTopic)+1)+" / "+topics.length;
    host.querySelector("[data-ev3d-progress]").style.width=((topics.findIndex(t=>t[0]===activeTopic)+1)/topics.length*100)+"%";
    return output;
  }

  function updateLabelsForTopic() {
    const labels={
      work:["Applied force","Mass","Displacement","Angle"],
      variable:["Maximum force","Test mass","Displacement","Angle"],
      kinetic:["Reference force","Object mass","Speed","Angle"],
      potential:["Reference force","Object mass","Height","Angle"],
      conservation:["Reference force","Object mass","Initial height","Angle"],
      spring:["Spring constant control","Attached mass","Extension","Angle"],
      power:["Driving force","System mass","Velocity","Angle"],
      collision:["Restitution coefficient (elastic)","First mass","Initial speed","Angle"],
      inelastic:["Coefficient of restitution","First mass","Initial speed","Angle"]
    }[activeTopic];
    const inputs=controls.querySelectorAll(".ev3d-wep-slider label");
    inputs.forEach((label,i)=>{label.childNodes[0].textContent=labels[i]+" ";});
    $("[data-wep-force]").disabled=activeTopic==="collision";
  }

  $("[data-wep-topic]").addEventListener("change",event=>{
    activeTopic=event.target.value;
    updateLabelsForTopic();
    rebuild();
  });
  ["force","mass","distance","angle"].forEach(key=>{
    $("[data-wep-"+key+"]").addEventListener("input",rebuild);
  });

  function resize() {
    const w=Math.max(1,viewport.clientWidth||640), h=Math.max(1,viewport.clientHeight||440);
    camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(viewport);

  renderer.domElement.style.cursor="grab";
  renderer.domElement.addEventListener("pointerdown",event=>{
    drag=true;lastX=event.clientX;lastY=event.clientY;
    renderer.domElement.style.cursor="grabbing";
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener("pointermove",event=>{
    if(!drag)return;
    const dx=event.clientX-lastX,dy=event.clientY-lastY;lastX=event.clientX;lastY=event.clientY;
    camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),dx*.006);
    camera.position.y=THREE.MathUtils.clamp(camera.position.y+dy*.018,1.4,9);
    camera.lookAt(0,.45,0);
  });
  const stopDrag=()=>{drag=false;renderer.domElement.style.cursor="grab";};
  renderer.domElement.addEventListener("pointerup",stopDrag);
  renderer.domElement.addEventListener("pointercancel",stopDrag);

  const playButton=host.querySelector("[data-ev3d-play]");
  if(playButton){
    playButton.disabled=false;playButton.textContent="Pause animation";
    playButton.addEventListener("click",()=>{
      running=!running;
      playButton.textContent=running?"Pause animation":"Play animation";
      playButton.setAttribute("aria-pressed",String(running));
    });
  }
  const resetButton=host.querySelector("[data-ev3d-reset]");
  resetButton?.addEventListener("click",()=>{
    camera.position.copy(cameraHome);camera.lookAt(0,.4,0);elapsed=0;
    $("[data-wep-force]").value="20";$("[data-wep-mass]").value="2";
    $("[data-wep-distance]").value="5";$("[data-wep-angle]").value="0";
    rebuild();
  });

  let lastTime=performance.now();
  function animate(now) {
    const dt=Math.min(.04,(now-lastTime)/1000||0);lastTime=now;
    if(running&&!document.hidden)elapsed+=dt;
    if(running&&activeTopic==="work"&&activeModelData?.workBlock) {
      const travel=Math.min(3.8,current.distance*.45);
      activeModelData.workBlock.position.x=-2+travel*(.5+.5*Math.sin(elapsed*1.15));
    }
    if(running&&activeTopic==="kinetic"&&activeModelData?.cart) {
      const travel=Math.min(3.8,current.distance*.22);
      activeModelData.cart.position.x=-2+travel*(.5+.5*Math.sin(elapsed*1.25));
    }
    if(running&&activeTopic==="spring"&&activeModelData?.springMass) {
      activeModelData.springMass.position.x=-1.8+current.distance*.48+.06*Math.sin(elapsed*3);
    }
    if(running&&activeTopic==="power"&&activeModelData?.wheel1) {
      activeModelData.wheel1.rotation.y+=dt*current.distance*1.8;
      activeModelData.wheel2.rotation.y+=dt*current.distance*1.8;
    }
    if(running&&activeTopic==="collision"&&activeModelData?.ballA) {
      const phase=(elapsed*.55)%2;
      const split=phase<1?phase:2-phase;
      const travel=3.4*split;
      activeModelData.ballA.position.x=-2+travel;
      activeModelData.ballB.position.x=1.8+travel*.18;
    }
    if(running&&activeTopic==="conservation"&&activeModelData?.ball) {
      const model=activeModelData;
      const fraction=.5+.5*Math.sin(elapsed*.7);
      const height=model.height*(1-fraction);
      const potential=model.mass*9.8*height;
      const kinetic=Math.max(0,model.total-potential);
      model.ball.position.set(-4+7*fraction,-.4+(model.height*.42)*fraction+.28,0);
      const peScale=Math.max(.04,Math.min(3.8,potential/150));
      const keScale=Math.max(.04,Math.min(3.8,kinetic/150));
      model.peBar.scale.y=peScale/model.basePeH;
      model.peBar.position.y=-.42+peScale/2;
      model.keBar.scale.y=keScale/model.baseKeH;
      model.keBar.position.y=-.42+keScale/2;
      setCalculation("E = K + U = constant",
        "E = "+kinetic.toFixed(1)+" J + "+potential.toFixed(1)+" J",
        "Total mechanical energy = "+model.total.toFixed(2)+" J","Conservation of mechanical energy");
    }
    if(running&&activeTopic==="power") {
      world.rotation.y=Math.sin(elapsed*1.1)*.04;
    }
    renderer.render(scene,camera);
    requestAnimationFrame(animate);
  }

  updateLabelsForTopic();
  rebuild();
  resize();
  requestAnimationFrame(animate);

  window.addEventListener("pagehide",()=>{
    resizeObserver.disconnect();renderer.dispose();
    scene.traverse(object=>{
      object.geometry?.dispose();
      if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());
      else object.material?.dispose();
    });
  },{once:true});

  };

  if (chapterMatches()) {
    initializeChapter5();
  } else {
    // Chapter metadata may arrive asynchronously from Supabase. Wait for the
    // learning page to publish its real title instead of leaving the viewer
    // permanently stuck on its static "Loading lesson…" placeholder.
    const watchRoot = document.querySelector(".chapter-hero") || document.body;
    const observer = new MutationObserver(() => {
      if (chapterMatches()) {
        observer.disconnect();
        initializeChapter5();
      }
    });
    observer.observe(watchRoot, { childList: true, subtree: true, characterData: true });
    window.addEventListener("pagehide", () => observer.disconnect(), { once: true });

    window.setTimeout(() => {
      observer.disconnect();
      if (host.dataset.initialized !== "chapter5" && !host.querySelector("canvas")) {
        const title = host.querySelector("[data-ev3d-title]");
        const explanation = host.querySelector("[data-ev3d-explanation]");
        if (title && title.textContent.includes("Loading lesson")) {
          title.textContent = "3D lesson is waiting for chapter details";
          if (explanation) explanation.textContent = "The chapter information has not loaded yet. Refresh the page after the chapter title appears.";
        }
      }
    }, 20000);
  }
})();