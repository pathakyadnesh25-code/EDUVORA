/* EDUVORA Chapter 06 — System of Particles and Rotational Motion
 * Interactive Three.js experiments with live, unit-labelled JEE formulas.
 * Simplified models are visual learning aids, not scale drawings.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "chapter6") return;

  const params = new URLSearchParams(location.search);
  const titleNode = document.querySelector("[data-learning-chapter-title]");
  const getContext = () => [
    params.get("chapterName"), params.get("catalogChapter"),
    titleNode?.textContent || "", params.get("subjectName") || ""
  ].join(" ").toLowerCase();
  const matches = () => {
    const subject = params.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || params.get("subject") || "";
    return (params.get("chapterNumber") === "6" && /physics/i.test(subject)) ||
      /system of particles|rotational motion|centre of mass|center of mass|moment of inertia/i.test(getContext());
  };

  function initialize() {
    if (host.dataset.initialized === "chapter6" || !matches()) return;
    const viewport = host.querySelector("[data-ev3d-canvas]");
    const side = host.querySelector(".ev3d-side");
    if (!viewport || !side || viewport.querySelector("canvas")) return;
    host.dataset.initialized = "chapter6";
    host.classList.add("ev3d-rotation-theme");
    const $ = selector => host.querySelector(selector);

    const topics = [
      ["com", "Centre of mass · two particles"],
      ["commotion", "Motion of centre of mass"],
      ["torque", "Torque · turning effect of force"],
      ["angular", "Angular displacement, velocity and acceleration"],
      ["inertia", "Moment of inertia · compare bodies"],
      ["axes", "Parallel and perpendicular axes"],
      ["angularmomentum", "Angular momentum"],
      ["conservation", "Conservation of angular momentum"],
      ["energy", "Rotational kinetic energy and power"],
      ["rolling", "Rolling motion · translation + rotation"],
      ["incline", "Rolling down an inclined plane"],
      ["equilibrium", "Rigid body equilibrium"]
    ];

    const controls = document.createElement("section");
    controls.className = "ev3d-rotation-controls";
    controls.innerHTML =
      '<div class="ev3d-rotation-control-head"><strong>ROTATION & COM LAB</strong><span>Change a variable and watch the model and equation update.</span></div>' +
      '<label class="ev3d-rotation-topic">3D experiment<select data-rot-topic>' +
      topics.map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join("") +
      '</select></label>' +
      '<label class="ev3d-rotation-slider">Mass m <output data-rot-mass-out>2 kg</output><input data-rot-mass type="range" min="0.5" max="20" step="0.5" value="2"></label>' +
      '<label class="ev3d-rotation-slider">Radius r <output data-rot-radius-out>0.5 m</output><input data-rot-radius type="range" min="0.1" max="2" step="0.05" value="0.5"></label>' +
      '<label class="ev3d-rotation-slider">Force F <output data-rot-force-out>10 N</output><input data-rot-force type="range" min="0" max="100" step="1" value="10"></label>' +
      '<label class="ev3d-rotation-slider">Angular speed ω <output data-rot-omega-out>4 rad/s</output><input data-rot-omega type="range" min="0" max="20" step="0.5" value="4"></label>' +
      '<label class="ev3d-rotation-slider">Angle θ <output data-rot-angle-out>90°</output><input data-rot-angle type="range" min="0" max="180" step="1" value="90"></label>' +
      '<label class="ev3d-rotation-slider" data-rot-mass2-wrap>Second mass m₂ <output data-rot-mass2-out>3 kg</output><input data-rot-mass2 type="range" min="0.5" max="20" step="0.5" value="3"></label>' +
      '<label class="ev3d-rotation-slider" data-rot-shape-wrap>Body shape<select data-rot-shape><option value="disc">Solid disc / cylinder</option><option value="ring">Thin ring</option><option value="rod">Rod about centre</option><option value="sphere">Solid sphere</option></select></label>' +
      '<div class="ev3d-rotation-equation"><small>LIVE FORMULA & CALCULATION</small><b data-rot-formula>τ = rF sin θ</b><span data-rot-sub>τ = 0.5 × 10 × sin 90°</span><strong data-rot-result>τ = 5 N m</strong><em data-rot-note>Maximum torque occurs when force is perpendicular to the position vector.</em></div>';
    side.insertBefore(controls, side.querySelector(".ev3d-controls"));

    const formulaCard = document.createElement("div");
    formulaCard.className = "ev3d-rotation-formula-card";
    formulaCard.innerHTML = '<small data-rot-card-label>ROTATIONAL PHYSICS · LIVE MODEL</small><strong data-rot-card-formula>τ = rF sin θ</strong><span data-rot-card-sub>Change the sliders to explore the equation.</span><b data-rot-card-result>Torque</b>';
    viewport.appendChild(formulaCard);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    camera.position.set(7, 5.3, 8);
    camera.lookAt(0, .25, 0);
    const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label","Interactive 3D system of particles and rotational motion model. Drag to rotate.");
    viewport.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdceeff,0x17213b,2));
    const key = new THREE.DirectionalLight(0xffffff,3.1);
    key.position.set(5,9,6); key.castShadow=true; scene.add(key);
    const cyanLight = new THREE.PointLight(0x42d9ef,25,18);
    cyanLight.position.set(-4,4,-3); scene.add(cyanLight);
    const goldLight = new THREE.PointLight(0xffb65f,18,15);
    goldLight.position.set(4,3,4); scene.add(goldLight);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22,16),new THREE.MeshStandardMaterial({color:0x10253b,roughness:.82,metalness:.08}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.52; floor.receiveShadow=true; scene.add(floor);
    const grid = new THREE.GridHelper(22,44,0x54dce7,0x29455d);
    grid.position.y=-.5; grid.material.transparent=true; grid.material.opacity=.3; scene.add(grid);

    const world = new THREE.Group(); scene.add(world);
    const materials = {
      cyan:new THREE.MeshStandardMaterial({color:0x2bc9d5,metalness:.35,roughness:.25,emissive:0x06414b,emissiveIntensity:.35}),
      blue:new THREE.MeshStandardMaterial({color:0x568df2,metalness:.3,roughness:.28,emissive:0x102d65,emissiveIntensity:.25}),
      gold:new THREE.MeshStandardMaterial({color:0xffbd69,metalness:.35,roughness:.24,emissive:0x5a3009,emissiveIntensity:.25}),
      pink:new THREE.MeshStandardMaterial({color:0xf27da9,metalness:.25,roughness:.3}),
      green:new THREE.MeshStandardMaterial({color:0x66dfb8,metalness:.2,roughness:.3}),
      white:new THREE.MeshStandardMaterial({color:0xeaf5ff,metalness:.15,roughness:.25})
    };
    let objects=[], active={}, activeTopic="torque", running=true, elapsed=0, drag=false, lastX=0,lastY=0, rotX=0,rotY=0;

    function add(mesh,parent=world){mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);objects.push(mesh);return mesh;}
    function box(w,h,d,material,pos,parent=world){const m=add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material),parent);m.position.set(...pos);return m;}
    function sphere(r,material,pos,parent=world){const m=add(new THREE.Mesh(new THREE.SphereGeometry(r,32,24),material),parent);m.position.set(...pos);return m;}
    function cylinder(rt,rb,h,material,pos,parent=world,segments=48){const m=add(new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material),parent);m.position.set(...pos);return m;}
    function line(points,color=0xffffff,opacity=.9){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity}));world.add(m);objects.push(m);return m;}
    function arrow(origin,dir,length,color=0xffbd69){const m=new THREE.ArrowHelper(new THREE.Vector3(...dir).normalize(),new THREE.Vector3(...origin),Math.max(.08,length),color,.25,.14);world.add(m);objects.push(m);return m;}
    function clear(){objects.forEach(o=>{world.remove(o);o.traverse?.(c=>c.geometry?.dispose());o.geometry?.dispose();});objects=[];active={};}
    function ring(radius,tube,material,pos=[0,0,0],parent=world){const m=add(new THREE.Mesh(new THREE.TorusGeometry(radius,tube,12,80),material),parent);m.position.set(...pos);return m;}
    function disk(r,depth,material,pos=[0,0,0]){const m=cylinder(r,r,depth,material,pos);return m;}
    function wheelAssembly(radius,material){const g=new THREE.Group();world.add(g);objects.push(g);const rim=new THREE.Mesh(new THREE.TorusGeometry(radius,.075,14,64),material);g.add(rim);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.22,32),materials.gold);hub.rotation.x=Math.PI/2;g.add(hub);for(let i=0;i<8;i++){const a=i*Math.PI/4;const spoke=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,radius,10),materials.white);spoke.position.set(Math.cos(a)*radius/2,Math.sin(a)*radius/2,0);spoke.rotation.z=-a;g.add(spoke);}return g;}
    function setEquation(title,formula,sub,result,note){
      $("[data-rot-card-label]").textContent=title.toUpperCase()+" · 3D EXPERIMENT";
      $("[data-rot-card-formula]").textContent=formula;
      $("[data-rot-card-sub]").textContent=sub;
      $("[data-rot-card-result]").textContent=result;
      $("[data-rot-formula]").textContent=formula;
      $("[data-rot-sub]").textContent=sub;
      $("[data-rot-result]").textContent=result;
      $("[data-rot-note]").textContent=note;
    }

    function buildCOM(v){
      const d=3.4, x1=-d/2, x2=d/2, xcm=(v.m1*x1+v.m2*x2)/(v.m1+v.m2);
      line([[x1,-.35,0],[x2,-.35,0]],0x9aaed0,.8);
      sphere(.16+v.m1*.012,materials.cyan,[x1,.15,0]);
      sphere(.16+v.m2*.012,materials.gold,[x2,.15,0]);
      line([[x1,.15,0],[xcm,.15,0]],0x54dce7,.9);
      line([[xcm,-.35,0],[xcm,1.15,0]],0xffd080,1);
      sphere(.12,materials.green,[xcm,.15,0]);
      arrow([xcm,.55,0],[0,1,0],.7,0x65e0b7);
      setEquation("Centre of mass of two particles","xCM = (m₁x₁ + m₂x₂)/(m₁ + m₂)",
        "xCM = ("+v.m1.toFixed(1)+" × "+x1.toFixed(2)+" + "+v.m2.toFixed(1)+" × "+x2.toFixed(2)+") / "+(v.m1+v.m2).toFixed(1),
        "xCM = "+xcm.toFixed(3)+" m","The centre of mass lies closer to the heavier particle.");
      active.comX=xcm;
    }
    function buildCOMMotion(v){
      const track=line([[-4,-.35,0],[4,-.35,0]],0x80a9ce,.8);
      const p=sphere(.22,materials.cyan,[-3,.05,0]);
      const cm=sphere(.12,materials.gold,[-3,.05,.15]);
      arrow([-2.6,.5,0],[1,0,0],1.4,0x65e0b7);
      active.moving=p;active.comMarker=cm;
      setEquation("Motion of the centre of mass","M aCM = ΣFexternal",
        "aCM = Fexternal / M = "+v.force.toFixed(1)+" / "+(v.m1+v.m2).toFixed(1),
        "aCM = "+(v.force/(v.m1+v.m2)).toFixed(3)+" m/s²",
        "Internal forces cancel in pairs; only the net external force changes the motion of the centre of mass.");
    }
    function buildTorque(v){
      const pivot=sphere(.14,materials.white,[0,0,0]);
      const leverLength=Math.max(.35,Math.min(2.8,v.r*1.4));
      const arm=box(leverLength,.12,.18,materials.cyan,[leverLength/2,0,0]);
      sphere(.16,materials.gold,[leverLength,0,0]);
      ring(.22,.025,materials.gold,[0,0,0]);
      arrow([Math.max(.1,leverLength-.15),.08,0],[0,1,0],Math.max(.1,v.force/22),0xffbd69);
      line([[0,0,0],[leverLength,0,0]],0x8ca9c9,.55);
      const tau=v.r*v.force*Math.sin(v.theta);
      setEquation("Torque · turning effect of force","τ = r F sin θ",
        "τ = "+v.r.toFixed(2)+" × "+v.force.toFixed(1)+" × sin "+v.angle+"°",
        "τ = "+tau.toFixed(3)+" N m","Torque is maximum at 90° and zero when force is parallel to the position vector.");
      active.arm=arm;
    }
    function buildAngular(v){
      const diskMesh=disk(1.25,.25,materials.blue,[0,0,0]);
      const axle=cylinder(.11,.11,1.8,materials.gold,[0,0,0]);axle.rotation.x=Math.PI/2;
      ring(1.25,.035,materials.cyan,[0,0,.18]);
      arrow([0,0,.35],[0,1,0],Math.max(.15,v.omega/7),0xffbd69);
      setEquation("Angular kinematics","ω = dθ/dt ; α = dω/dt",
        "For constant α: ω = ω₀ + αt ; θ = ω₀t + ½αt²",
        "ω = "+v.omega.toFixed(2)+" rad/s","One revolution = 2π rad. Angular velocity is the rate of change of angular displacement.");
      active.rotor=diskMesh;
    }
    function momentFormula(shape,m,r){
      if(shape==="ring")return {I:m*r*r,formula:"I = MR² (thin ring)"};
      if(shape==="rod")return {I:m*r*r/3,formula:"I = ML²/12, with L = 2r"};
      if(shape==="sphere")return {I:2*m*r*r/5,formula:"I = ⅖ MR² (solid sphere)"};
      return {I:.5*m*r*r,formula:"I = ½ MR² (solid disc)"};
    }
    function buildInertia(v){
      const result=momentFormula(v.shape,v.mass,v.r);
      if(v.shape==="rod"){const rod=box(v.r*2,.16,.18,materials.gold,[0,0,0]);active.rotor=rod;}
      else if(v.shape==="sphere"){const s=sphere(v.r,materials.blue,[0,0,0]);active.rotor=s;}
      else {const d=disk(v.r,.3,v.shape==="ring"?materials.gold:materials.cyan);if(v.shape==="ring")ring(v.r,.06,materials.gold);active.rotor=d;}
      const axis=cylinder(.07,.07,2.3,materials.white,[0,0,0]);axis.rotation.x=Math.PI/2;
      setEquation("Moment of inertia · resistance to angular acceleration",result.formula,
        "I = "+(v.shape==="rod"?"M(2r)²/12":v.shape==="sphere"?"2/5 × MR²":v.shape==="ring"?"MR²":"1/2 × MR²")+" = "+v.mass.toFixed(1)+" × "+v.r.toFixed(2)+"² × "+(v.shape==="sphere"?"0.4":v.shape==="ring"?"1":v.shape==="rod"?"1/3":"0.5"),
        "I = "+result.I.toFixed(4)+" kg m²","Moment of inertia depends on mass distribution about the selected axis. Radius of gyration: I = Mk².");
      active.inertia=result.I;active.rotor=active.rotor||null;
    }
    function buildAxes(v){
      const d=disk(1.15,.22,materials.cyan);
      const z=cylinder(.045,.045,2.5,materials.gold,[0,0,0]);z.rotation.x=Math.PI/2;
      const x=cylinder(.045,.045,2.5,materials.pink,[0,0,0]);x.rotation.z=Math.PI/2;
      arrow([0,0,0],[0,1,0],1.6,0xffbd69);arrow([0,0,0],[1,0,0],1.6,0xf27da9);
      setEquation("Parallel and perpendicular axis theorems","I = ICM + Md² ; Iz = Ix + Iy",
        "Parallel-axis shift adds Md²; perpendicular-axis theorem applies to a plane lamina.",
        "I = ICM + Md²","Use the parallel-axis theorem only for parallel axes; the perpendicular-axis theorem is for a plane lamina.");
    }
    function buildAngularMomentum(v){
      const res=momentFormula(v.shape,v.mass,v.r);
      const L=res.I*v.omega;
      const rotor=v.shape==="rod"?box(v.r*2,.16,.18,materials.cyan,[0,0,0]):v.shape==="sphere"?sphere(v.r,materials.cyan,[0,0,0]):v.shape==="ring"?ring(v.r,.06,materials.cyan):disk(v.r,.28,materials.cyan);
      active.rotor=rotor;
      arrow([0,0,.25],[0,0,1],Math.max(.12,L/12),0xffbd69);
      setEquation("Angular momentum of a rigid body","L = Iω",
        "L = "+res.I.toFixed(4)+" × "+v.omega.toFixed(2),
        "L = "+L.toFixed(4)+" kg m²/s","For a particle, L = r × p. For rotation about a fixed principal axis, L = Iω.");
    }
    function buildConservation(v){
      const before=momentFormula(v.shape,v.mass,v.r);
      const r2=Math.max(.1,v.r*.55);
      const after=momentFormula(v.shape,v.mass,r2);
      const omega2=before.I*v.omega/after.I;
      const makeBody=(radius,material)=>v.shape==="rod"?box(radius*2,.16,.18,material,[0,0,0]):v.shape==="sphere"?sphere(radius,material,[0,0,0]):v.shape==="ring"?ring(radius,.06,material):disk(radius,.28,material);
      const a=makeBody(v.r,materials.cyan);a.position.x=-1.7;
      const b=makeBody(r2,materials.gold);b.position.x=1.7;
      active.rotor=a;active.rotor2=b;
      setEquation("Conservation of angular momentum","I₁ω₁ = I₂ω₂",
        before.I.toFixed(3)+" × "+v.omega.toFixed(2)+" = "+after.I.toFixed(3)+" × ω₂",
        "ω₂ = "+omega2.toFixed(3)+" rad/s","When external torque is zero, angular momentum is conserved. Reducing moment of inertia increases angular speed.");
    }
    function buildEnergy(v){
      const res=momentFormula(v.shape,v.mass,v.r);
      const K=.5*res.I*v.omega*v.omega;
      const rotor=v.shape==="rod"?box(v.r*2,.16,.18,materials.cyan,[0,0,0]):v.shape==="sphere"?sphere(v.r,materials.cyan,[0,0,0]):v.shape==="ring"?ring(v.r,.06,materials.cyan):disk(v.r,.28,materials.cyan);active.rotor=rotor;
      const bar=box(.45,Math.max(.08,Math.min(3.6,K/30)),.45,materials.green,[2,-.45+Math.max(.08,Math.min(3.6,K/30))/2,0]);
      setEquation("Rotational kinetic energy","Krot = ½ Iω²",
        "Krot = ½ × "+res.I.toFixed(4)+" × "+v.omega.toFixed(2)+"²",
        "Krot = "+K.toFixed(4)+" J","Power in rotation: P = τω. Work done by torque: W = ∫τ dθ.");
      active.energyBar=bar;
    }
    function buildRolling(v){
      const res=momentFormula("disc",v.mass,v.r);
      const speed=v.omega*v.r;
      const Ktrans=.5*v.mass*speed*speed, Krot=.5*res.I*v.omega*v.omega;
      const wheel=wheelAssembly(v.r,materials.cyan);wheel.position.y=v.r-.48;active.rollingWheel=wheel;
      const track=box(7,.12,1.5,materials.blue,[0,-.49,0]);track.material=materials.blue;
      arrow([-2,v.r+.3,.3],[1,0,0],Math.max(.1,speed/3),0x65e0b7);
      setEquation("Pure rolling without slipping","vCM = ωR ; K = ½Mv² + ½Iω²",
        "vCM = "+v.omega.toFixed(2)+" × "+v.r.toFixed(2)+" ; Ktotal = "+Ktrans.toFixed(3)+" + "+Krot.toFixed(3),
        "vCM = "+speed.toFixed(3)+" m/s ; K = "+(Ktrans+Krot).toFixed(3)+" J","For a rolling solid disc, ICM = ½MR². The point of contact is instantaneously at rest for pure rolling.");
    }
    function buildIncline(v){
      const theta=Math.min(60,Math.max(0,v.angle))*Math.PI/180;
      const a=(2/3)*9.8*Math.sin(theta);
      const ramp=box(5,.18,1.4,materials.blue,[0,.35,0]);ramp.rotation.z=-theta;
      const ball=cylinder(.34,.34,.42,materials.gold,[-1.5,1.1,0]);ball.rotation.z=Math.PI/2;active.inclineBall=ball;
      arrow([-1.3,1.8,0],[Math.sin(theta),-Math.cos(theta),0],1,0xffbd69);
      setEquation("Rolling solid cylinder down an incline","a = (2/3)g sin θ",
        "a = (2/3) × 9.8 × sin "+v.angle+"°",
        "a = "+a.toFixed(3)+" m/s²","This acceleration is for a uniform solid cylinder rolling without slipping, not for every shape.");
    }
    function buildEquilibrium(v){
      const beam=box(4,.16,.35,materials.cyan,[0,.7,0]);
      const pivot=sphere(.16,materials.gold,[0,.48,0]);
      const load=sphere(.22,materials.pink,[1.55,.35,0]);
      arrow([1.55,.25,0],[0,-1,0],1.2,0xffbd69);
      arrow([-1.8,.25,0],[0,1,0],1.2,0x65e0b7);
      setEquation("Rigid body equilibrium","ΣF = 0 ; Στ = 0",
        "For a chosen pivot: clockwise moments = anticlockwise moments.",
        "Net force = 0 ; net torque = 0","A body in static equilibrium has neither translational nor angular acceleration.");
      active.beam=beam;
    }

    const builders={com:buildCOM,commotion:buildCOMMotion,torque:buildTorque,angular:buildAngular,inertia:buildInertia,axes:buildAxes,angularmomentum:buildAngularMomentum,conservation:buildConservation,energy:buildEnergy,rolling:buildRolling,incline:buildIncline,equilibrium:buildEquilibrium};
    function values(){
      return {mass:+$("[data-rot-mass]").value,r:+$("[data-rot-radius]").value,force:+$("[data-rot-force]").value,omega:+$("[data-rot-omega]").value,angle:+$("[data-rot-angle]").value,theta:+$("[data-rot-angle]").value*Math.PI/180,m1:+$("[data-rot-mass]").value,m2:+$("[data-rot-mass2]").value,shape:$("[data-rot-shape]").value};
    }
    function updateLabels(v){
      $("[data-rot-mass-out]").textContent=v.mass.toFixed(1)+" kg";
      $("[data-rot-radius-out]").textContent=v.r.toFixed(2)+" m";
      $("[data-rot-force-out]").textContent=v.force.toFixed(0)+" N";
      $("[data-rot-omega-out]").textContent=v.omega.toFixed(1)+" rad/s";
      $("[data-rot-angle-out]").textContent=v.angle+"°";
      $("[data-rot-mass2-out]").textContent=v.m2.toFixed(1)+" kg";
      const key=activeTopic;
      $("[data-rot-mass2-wrap]").hidden=!(key==="com"||key==="commotion");
      $("[data-rot-shape-wrap]").hidden=!(key==="inertia"||key==="angularmomentum"||key==="conservation"||key==="energy");
    }
    function rebuild(){
      const v=values();updateLabels(v);clear();builders[activeTopic](v);
    }
    function chooseTopic(topic){
      activeTopic=topic;
      rebuild();
      const selected=topics.find(t=>t[0]===topic);
      $("[data-ev3d-main-title]").textContent=selected?selected[1]:"Rotational Motion 3D Lab";
      $("[data-ev3d-title]").textContent=selected?selected[1]:"Explore the model";
      $("[data-ev3d-explanation]").textContent=({
        com:"The centre of mass is the mass-weighted average position of a system. Move the two masses to see how the COM shifts toward the heavier particle.",
        commotion:"The centre of mass accelerates according to the net external force divided by total mass. Internal forces cannot change the motion of the system's COM.",
        torque:"Torque measures the turning effect of a force. Its magnitude depends on lever arm, force and the angle between them.",
        angular:"Angular variables describe rotational motion. One full revolution is 2π radians; angular velocity is the time rate of change of angle.",
        inertia:"Moment of inertia depends on how far mass is distributed from the axis. Select a body to compare its standard formula.",
        axes:"The parallel-axis theorem shifts an axis away from the centre of mass. The perpendicular-axis theorem applies to a plane lamina.",
        angularmomentum:"Angular momentum is the rotational analogue of linear momentum. For a rigid body rotating about a fixed axis, L = Iω.",
        conservation:"If net external torque is zero, angular momentum remains constant. A smaller moment of inertia means a larger angular speed.",
        energy:"Rotational kinetic energy is energy due to rotation. Rotational power is the product of torque and angular velocity.",
        rolling:"Rolling combines translation of the centre of mass and rotation about it. In pure rolling, vCM = ωR.",
        incline:"For a uniform solid cylinder rolling without slipping down an incline, acceleration is (2/3)g sin θ.",
        equilibrium:"A rigid body is in static equilibrium only when both net external force and net external torque are zero."
      })[topic];
      $("[data-ev3d-keypoint]").textContent=({
        com:"JEE focus: xCM = Σmixi / Σmi. For a uniform symmetric body, COM is at its geometric centre.",
        commotion:"JEE focus: M aCM = Fexternal. Total momentum P = M vCM.",
        torque:"JEE focus: τ = r × F; magnitude τ = rF sin θ. SI unit: N m.",
        angular:"JEE focus: ω = dθ/dt; α = dω/dt; v = rω; at = rα.",
        inertia:"JEE focus: I = Σmiri² = Mk². Parallel axis: I = ICM + Md².",
        axes:"JEE focus: I = ICM + Md²; for a plane lamina, Iz = Ix + Iy.",
        angularmomentum:"JEE focus: L = r × p for a particle; L = Iω for fixed-axis rotation.",
        conservation:"JEE focus: I1ω1 = I2ω2 when external torque is zero.",
        energy:"JEE focus: Krot = ½Iω²; P = τω; W = ∫τdθ.",
        rolling:"JEE focus: vCM = ωR; Ktotal = ½MvCM² + ½ICMω².",
        incline:"JEE focus: a = g sinθ / (1 + ICM/MR²). For a solid cylinder, a = (2/3)g sinθ.",
        equilibrium:"JEE focus: ΣFx = 0, ΣFy = 0, Στ = 0. Choose pivot to eliminate unknown forces."
      })[topic];
      $("[data-ev3d-count]").textContent="3D EXPERIMENT "+(topics.findIndex(t=>t[0]===topic)+1)+" / "+topics.length;
      $("[data-ev3d-progress]").style.width=((topics.findIndex(t=>t[0]===topic)+1)/topics.length*100)+"%";
    }

    $("[data-rot-topic]").addEventListener("change",e=>chooseTopic(e.target.value));
    ["mass","radius","force","omega","angle","mass2","shape"].forEach(name=>{
      const node=$("[data-rot-"+name+"]");
      node.addEventListener("input",rebuild);
      node.addEventListener("change",rebuild);
    });
    const play=$("[data-ev3d-play]");
    play?.addEventListener("click",()=>{running=!running;play.textContent=running?"Pause animation":"Play animation";});
    $("[data-ev3d-reset]")?.addEventListener("click",()=>{
      camera.position.set(7,5.3,8);camera.lookAt(0,.25,0);rotX=0;rotY=0;elapsed=0;
      $("[data-rot-topic]").value="com";chooseTopic("com");
    });
    $("[data-ev3d-next]")?.addEventListener("click",()=>{
      const i=(topics.findIndex(t=>t[0]===activeTopic)+1)%topics.length;
      $("[data-rot-topic]").value=topics[i][0];chooseTopic(topics[i][0]);
    });
    $("[data-ev3d-prev]")?.addEventListener("click",()=>{
      const i=(topics.findIndex(t=>t[0]===activeTopic)-1+topics.length)%topics.length;
      $("[data-rot-topic]").value=topics[i][0];chooseTopic(topics[i][0]);
    });
    $("[data-ev3d-lang]")?.addEventListener("click",()=>{
      const btn=$("[data-ev3d-lang]");
      const showHindi=btn.textContent.trim()==="हिन्दी";
      btn.textContent=showHindi?"English":"हिन्दी";
      if(showHindi)$("[data-ev3d-explanation]").textContent="द्रव्यमान केंद्र, पूरे निकाय की द्रव्यमान-भारित औसत स्थिति है। बाहरी बल निकाय के द्रव्यमान केंद्र की गति बदलता है।";
      else chooseTopic(activeTopic);
    });

    renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
    renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;rotY+=(e.clientX-lastX)*.006;rotX+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
    ["pointerup","pointercancel","lostpointercapture"].forEach(type=>renderer.domElement.addEventListener(type,()=>drag=false));
    const resize=()=>{const w=viewport.clientWidth||640,h=viewport.clientHeight||440;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const observer=new ResizeObserver(resize);observer.observe(viewport);
    let previous=performance.now();
    function animate(now){
      const dt=Math.min(.04,(now-previous)/1000||0);previous=now;
      if(running&&!document.hidden)elapsed+=dt;
      world.rotation.x+=(rotX-world.rotation.x)*.06;
      world.rotation.y+=(rotY-world.rotation.y)*.06;
      if(running&&active.rotor){active.rotor.rotation.y+=dt*(values().omega||1);}
      if(running&&active.rollingWheel){active.rollingWheel.rotation.z-=dt*(values().omega||1);}
      if(running&&active.moving){const x=-3+((elapsed*.65)%6);active.moving.position.x=x;if(active.comMarker)active.comMarker.position.x=x;}
      if(running&&active.inclineBall){const t=(elapsed*.22)%1;active.inclineBall.position.x=-1.5+t*2.8;active.inclineBall.position.y=1.1-t*1.6;}
      renderer.render(scene,camera);
      requestAnimationFrame(animate);
    }
    chooseTopic("com");resize();requestAnimationFrame(animate);
    window.addEventListener("pagehide",()=>{observer.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});},{once:true});
  }

  if(matches()) initialize();
  else {
    const root=document.querySelector(".chapter-hero")||document.body;
    const observer=new MutationObserver(()=>{if(matches()){observer.disconnect();initialize();}});
    observer.observe(root,{childList:true,subtree:true,characterData:true});
    window.addEventListener("pagehide",()=>observer.disconnect(),{once:true});
  }
})();