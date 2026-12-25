/* EDUVORA Chapter 08 — Mechanical Properties of Solids
 * Formula-driven Three.js lesson lab. All sliders update both the equation
 * and the corresponding 3D model. Models are explanatory, not scale drawings.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "chapter8") return;

  const params = new URLSearchParams(location.search);
  const titleNode = document.querySelector("[data-learning-chapter-title]");
  const context = [
    params.get("chapterName"), params.get("catalogChapter"),
    titleNode?.textContent || "", params.get("subjectName") || ""
  ].join(" ").toLowerCase();
  const subject = (params.get("subjectName") ||
    document.querySelector("[data-learning-subject]")?.textContent || "").toLowerCase();
  const matches = () =>
    (/mechanical properties of solids|elasticity|young.?s modulus|stress.?strain/.test(context)) ||
    (params.get("chapterNumber") === "8" && /physics/.test(subject));

  function initialize() {
    if (!matches() || host.dataset.initialized === "chapter8") return;
    const viewport = host.querySelector("[data-ev3d-canvas]");
    const side = host.querySelector(".ev3d-side");
    if (!viewport || !side || viewport.querySelector("canvas")) return;
    host.dataset.initialized = "chapter8";
    host.classList.add("ev3d-solids-theme");
    const $ = s => host.querySelector(s);

    const topics = [
      ["wire","Wire extension · Young's modulus"],
      ["stress","Stress · force and area"],
      ["strain","Longitudinal strain"],
      ["curve","Stress–strain curve"],
      ["bulk","Bulk modulus · volume compression"],
      ["shear","Shear modulus · shape deformation"],
      ["poisson","Poisson's ratio"],
      ["combination","Series and parallel wires"],
      ["energy","Elastic energy · energy density"],
      ["breaking","Breaking stress and force"]
    ];
    const formulas = {
      wire:["ΔL = FL/(AY)","Wire extension","Extension is proportional to force and length, and inversely proportional to area and Young's modulus."],
      stress:["σ = F/A","Normal stress","For the same force, a smaller cross-sectional area produces a larger stress."],
      strain:["ε = ΔL/L","Longitudinal strain","Strain is a ratio, so it has no unit."],
      curve:["Y = Δσ/Δε","Stress–strain graph","The initial linear slope is Young's modulus. Beyond the elastic limit, deformation is not fully recoverable."],
      bulk:["K = −ΔP/(ΔV/V)","Bulk modulus","Increasing pressure decreases volume. The minus sign makes K positive for ordinary compression."],
      shear:["Gₛ = (F/A)/γ","Shear modulus","Tangential force changes shape. For small angles, shear strain γ ≈ θ in radians."],
      poisson:["ν = −εlat/εlong","Poisson's ratio","When a normal wire is stretched, its diameter usually decreases."],
      combination:["kseries⁻¹ = Σ(Lᵢ/AᵢYᵢ)","Wire combinations","Series: same force and extensions add. Parallel: same extension and forces add."],
      energy:["U = ½FΔL","Elastic energy","The triangular area under the linear force–extension graph is stored elastic energy."],
      breaking:["Fᵦ = σᵦA₀","Breaking force","For a given breaking stress, a larger original cross-sectional area supports a larger breaking force."]
    };

    const controls = document.createElement("section");
    controls.className = "ev3d-solids-controls";
    controls.innerHTML =
      '<div class="ev3d-solids-intro"><strong>SOLIDS MECHANICS · INTERACTIVE LAB</strong><span>Choose a concept or formula, then change values. The model, graph and calculation respond live.</span></div>' +
      '<label class="ev3d-solids-field">Concept / animation<select data-solid-topic>' +
      topics.map(([id,label]) => '<option value="' + id + '">' + label + '</option>').join("") +
      '</select></label>' +
      '<label class="ev3d-solids-field">Formula filter<select data-solid-formula>' +
      Object.entries(formulas).map(([id,f]) => '<option value="' + id + '">' + f[1] + ' · ' + f[0] + '</option>').join("") +
      '</select></label>' +
      '<div class="ev3d-solids-sliders">' +
      '<label>Force F <output data-s-f-out>100 N</output><input data-s-f type="range" min="1" max="1000" step="1" value="100"></label>' +
      '<label>Area A <output data-s-a-out>2 mm²</output><input data-s-a type="range" min="0.2" max="20" step="0.2" value="2"></label>' +
      '<label>Length L <output data-s-l-out>2 m</output><input data-s-l type="range" min="0.5" max="10" step="0.1" value="2"></label>' +
      '<label>Young modulus Y <output data-s-y-out>200 GPa</output><input data-s-y type="range" min="10" max="400" step="5" value="200"></label>' +
      '<label>Pressure change ΔP <output data-s-p-out>2 MPa</output><input data-s-p type="range" min="0.1" max="20" step="0.1" value="2"></label>' +
      '<label>Volume decrease <output data-s-v-out>0.10%</output><input data-s-v type="range" min="0.01" max="2" step="0.01" value="0.1"></label>' +
      '<label>Shear angle θ <output data-s-t-out>5°</output><input data-s-t type="range" min="0.1" max="20" step="0.1" value="5"></label>' +
      '<label>Poisson ratio ν <output data-s-n-out>0.30</output><input data-s-n type="range" min="0.05" max="0.49" step="0.01" value="0.3"></label>' +
      '<label>Second wire area A₂ <output data-s-a2-out>2 mm²</output><input data-s-a2 type="range" min="0.2" max="20" step="0.2" value="2"></label>' +
      '<label>Breaking stress σᵦ <output data-s-b-out>400 MPa</output><input data-s-b type="range" min="50" max="1000" step="10" value="400"></label>' +
      '</div>' +
      '<div class="ev3d-solids-equation"><small>LIVE FORMULA & SUBSTITUTION</small><b data-s-formula>ΔL = FL/(AY)</b><span data-s-sub>Change a value to see its effect.</span><strong data-s-result>ΔL = 0.5 mm</strong><em data-s-note></em></div>';
    side.insertBefore(controls, side.querySelector(".ev3d-controls"));

    const card = document.createElement("div");
    card.className = "ev3d-solids-card";
    card.innerHTML = '<small data-s-card-title>MECHANICAL PROPERTIES · LIVE MODEL</small><strong data-s-card-formula>ΔL = FL/(AY)</strong><span data-s-card-sub>Adjust the controls to explore.</span><b data-s-card-result>Wire extension</b>';
    viewport.appendChild(card);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38,1,.1,100);
    camera.position.set(6.5,4.8,7.5); camera.lookAt(0,.35,0);
    const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.domElement.setAttribute("aria-label","Interactive 3D mechanical properties of solids model. Drag to rotate.");
    viewport.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xe1f1ff,0x18223a,2));
    const key = new THREE.DirectionalLight(0xffffff,3); key.position.set(5,8,6); key.castShadow=true; scene.add(key);
    const cyan = new THREE.PointLight(0x42d9ef,22,18); cyan.position.set(-4,4,-3); scene.add(cyan);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20,16),new THREE.MeshStandardMaterial({color:0x10253b,roughness:.85}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.55; floor.receiveShadow=true; scene.add(floor);
    const grid = new THREE.GridHelper(20,40,0x55dce7,0x29455d); grid.position.y=-.54; grid.material.transparent=true; grid.material.opacity=.28; scene.add(grid);

    const world = new THREE.Group(); scene.add(world);
    const mat = {
      metal:new THREE.MeshStandardMaterial({color:0x6aa8ef,metalness:.72,roughness:.24}),
      cyan:new THREE.MeshStandardMaterial({color:0x2bc9d5,metalness:.35,roughness:.25,emissive:0x06414b,emissiveIntensity:.3}),
      gold:new THREE.MeshStandardMaterial({color:0xffbd69,metalness:.38,roughness:.25}),
      pink:new THREE.MeshStandardMaterial({color:0xf27da9,metalness:.2,roughness:.32}),
      green:new THREE.MeshStandardMaterial({color:0x66dfb8,metalness:.2,roughness:.3}),
      white:new THREE.MeshStandardMaterial({color:0xeaf5ff,metalness:.12,roughness:.28}),
      dark:new THREE.MeshStandardMaterial({color:0x30455e,metalness:.18,roughness:.6})
    };
    let objects=[], active={}, topic="wire", running=true, elapsed=0, drag=false, lastX=0,lastY=0, rotX=0,rotY=0;
    const add=(m,parent=world)=>{m.castShadow=true;m.receiveShadow=true;parent.add(m);objects.push(m);return m;};
    const box=(w,h,d,material,pos,parent=world)=>{const m=add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material),parent);m.position.set(...pos);return m;};
    const sphere=(r,material,pos,parent=world)=>{const m=add(new THREE.Mesh(new THREE.SphereGeometry(r,28,20),material),parent);m.position.set(...pos);return m;};
    const cylinder=(r1,r2,h,material,pos,parent=world)=>{const m=add(new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,32),material),parent);m.position.set(...pos);return m;};
    const line=(pts,color=0xffffff,opacity=.9)=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(...p)));const m=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity}));world.add(m);objects.push(m);return m;};
    const arrow=(origin,dir,len,color=0xffbd69)=>{const m=new THREE.ArrowHelper(new THREE.Vector3(...dir).normalize(),new THREE.Vector3(...origin),Math.max(.08,len),color,.22,.12);world.add(m);objects.push(m);return m;};
    function clear(){objects.forEach(o=>{world.remove(o);o.traverse?.(c=>{c.geometry?.dispose();if(c.material&&!Array.isArray(c.material))c.material.dispose();});o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose();});objects=[];active={};}
    function getValues(){return {
      F:+$("[data-s-f]").value,A:+$("[data-s-a]").value*1e-6,L:+$("[data-s-l]").value,Y:+$("[data-s-y]").value*1e9,
      dP:+$("[data-s-p]").value*1e6,vol:+$("[data-s-v]").value/100,
      angle:+$("[data-s-t]").value,nu:+$("[data-s-n]").value,A2:+$("[data-s-a2]").value*1e-6,
      breaking:+$("[data-s-b]").value*1e6
    };}
    function setEquation(formula,sub,result,note){
      $("[data-s-formula]").textContent=formula;$("[data-s-sub]").textContent=sub;$("[data-s-result]").textContent=result;$("[data-s-note]").textContent=note;
      $("[data-s-card-title]").textContent=formulas[topic][1].toUpperCase()+" · 3D MODEL";
      $("[data-s-card-formula]").textContent=formula;$("[data-s-card-sub]").textContent=sub;$("[data-s-card-result]").textContent=result;
    }
    function buildWire(v){
      const extension=v.F*v.L/(v.A*v.Y), base=2.8, stretch=Math.min(1.4,extension*1800);
      const wireLen=base+stretch;
      box(.5,.22,.6,mat.dark,[0,1.9,0]);box(.5,.22,.6,mat.dark,[0,-.2,0]);
      cylinder(.055,.055,wireLen,mat.metal,[0,.85-stretch/2,0]);
      sphere(.18,mat.gold,[0,-.38-stretch,0]);arrow([.65,-.3-stretch,0],[0,-1,0],Math.min(1.2,.25+v.F/900),0xffbd69);
      line([[-.45,1.8,0],[-.45,-.2-stretch,0]],0x65e0b7,.8);
      setEquation("ΔL = FL/(AY)","ΔL = "+v.F.toFixed(0)+" × "+v.L.toFixed(2)+" / ("+(v.A*1e6).toFixed(2)+" mm² × "+(v.Y/1e9).toFixed(0)+" GPa)",
        "ΔL = "+(extension*1000).toFixed(5)+" mm","The animated wire lengthens as extension increases. The visible deformation is exaggerated so small elastic changes can be seen.");
      active.wire=cylinder(.055,.055,wireLen,mat.metal,[0,.85-stretch/2,0]);
    }
    function buildStress(v){
      const sigma=v.F/v.A, radius=Math.max(.09,Math.min(.42,Math.sqrt(v.A/Math.PI)*420));
      cylinder(radius,radius,2.5,mat.cyan,[0,.55,0]);
      arrow([0,2.05,0],[0,1,0],Math.min(1.5,.25+v.F/600),0xffbd69);
      arrow([0,-.95,0],[0,-1,0],Math.min(1.5,.25+v.F/600),0xffbd69);
      line([[-1.4,-.8,0],[1.4,-.8,0]],0x65e0b7,.7);
      setEquation("σ = F/A","σ = "+v.F.toFixed(1)+" / "+(v.A*1e6).toFixed(2)+" mm²","σ = "+(sigma/1e6).toFixed(3)+" MPa","The cylinder radius represents cross-sectional area. Increasing force or decreasing area increases stress.");
    }
    function buildStrain(v){
      const extension=v.F*v.L/(v.A*v.Y), strain=extension/v.L, visual=Math.min(1.3,strain*3000);
      box(1.1,.18,.7,mat.dark,[0,1.75,0]);box(1.1,.18,.7,mat.dark,[0,-.2-visual,0]);
      cylinder(.075,.075,1.85+visual,mat.cyan,[0,.78-visual/2,0]);
      line([[.85,1.65,0],[.85,-.1-visual,0]],0xffbd69,.8);
      setEquation("ε = ΔL/L","ε = "+(extension*1000).toFixed(5)+" mm / "+v.L.toFixed(2)+" m","ε = "+strain.toExponential(4),"Strain is the fractional change in length; it is dimensionless.");
    }
    function buildCurve(v){
      const sigma=v.F/v.A, strain=sigma/v.Y;
      const pts=[[0,0,0],[.65,.9,0],[1.05,1.25,0],[1.5,1.28,0],[2.15,1.65,0],[2.8,1.45,0],[3.3,.9,0]];
      line(pts,0x65e0b7,1);line([[0,0,0],[3.6,0,0]],0xeaf5ff,.8);line([[0,0,0],[0,2.3,0]],0xeaf5ff,.8);
      line([[.65,.9,0],[.65,0,0]],0x7189ad,.5);line([[1.05,1.25,0],[1.05,0,0]],0x7189ad,.5);
      const x=Math.max(.08,Math.min(3.25,strain*1.5e5)), y=Math.max(.08,Math.min(2.1,sigma/1e8));
      sphere(.11,mat.gold,[x,y,.06]);arrow([x,y+.2,.1],[0,1,0],.25,0xffbd69);
      setEquation("Initial slope = Y = Δσ/Δε","σ = "+(sigma/1e6).toFixed(3)+" MPa ; ε = "+strain.toExponential(3),"Applied point: (ε = "+strain.toExponential(2)+", σ = "+(sigma/1e6).toFixed(2)+" MPa)","The plotted ductile-metal curve is schematic. The live marker responds to applied stress and the selected modulus; it is not a material test certificate.");
    }
    function buildBulk(v){
      const K=v.dP/v.vol, scale=Math.max(.65,1-v.vol*8);
      const cube=box(1.8*scale,1.8*scale,1.8*scale,mat.cyan,[0,.35,0]);
      for(let i=0;i<6;i++){const a=i*Math.PI/3;arrow([Math.cos(a)*1.8, .35+Math.sin(a)*1.2,0],[-Math.cos(a),-Math.sin(a),0],.65,0xffbd69);}
      setEquation("K = −ΔP/(ΔV/V)","K = "+(v.dP/1e6).toFixed(2)+" MPa / (−"+(v.vol*100).toFixed(3)+"%)","K = "+(K/1e9).toFixed(4)+" GPa","The cube shrinks as the fractional volume decrease rises. Pressure acts inward on all faces.");
      active.bulk=cube;
    }
    function buildShear(v){
      const angle=v.angle*Math.PI/180, shear=Math.tan(angle);
      const g=new THREE.BoxGeometry(2,1.5,.5);const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setX(i,x+y*Math.tan(angle)*.55);}
      g.computeVertexNormals();const block=add(new THREE.Mesh(g,mat.cyan));block.position.set(0,.3,0);
      box(2.8,.12,.9,mat.dark,[0,-.52,0]);arrow([0,1.2,0],[1,0,0],Math.min(1.4,.25+v.F/500),0xffbd69);
      setEquation("Gₛ = (F/A)/γ","γ ≈ θ = "+v.angle.toFixed(1)+"° = "+angle.toFixed(4)+" rad","Shear strain γ ≈ "+angle.toFixed(4)+" ; tan θ = "+shear.toFixed(4),"The top face shifts sideways while the bottom remains fixed. Small-angle shear strain uses θ in radians.");
    }
    function buildPoisson(v){
      const extension=v.F*v.L/(v.A*v.Y), longStrain=extension/v.L, latStrain=-v.nu*longStrain;
      const scale=Math.max(.55,1+latStrain*1500), len=2.8+Math.min(1.1,longStrain*1500);
      cylinder(.42*scale,.42*scale,len,mat.metal,[0,.65,0]);
      arrow([.7,1.7,0],[0,1,0],.7,0xffbd69);arrow([-.7,-.4,0],[0,-1,0],.7,0xffbd69);
      setEquation("ν = −εlat/εlong","εlong = "+longStrain.toExponential(3)+" ; εlat = −"+(v.nu*longStrain).toExponential(3),"ν = "+v.nu.toFixed(2),"The stretched wire becomes longer and slightly thinner. The radial change is exaggerated for visibility.");
    }
    function buildCombination(v){
      const k1=v.A*v.Y/v.L, k2=v.A2*v.Y/v.L, extSeries=v.F*(1/k1+1/k2), extParallel=v.F/(k1+k2);
      const rod=(x,r,len,material)=>{cylinder(r,r,len,material,[x,.65,0]);};
      rod(-1.15,.09,2.4,mat.cyan);rod(1.15,.09,2.4,mat.gold);
      line([[-1.15,1.9,0],[1.15,1.9,0]],0xeaf5ff,.6);arrow([0,2.15,0],[0,1,0],.55,0xffbd69);
      setEquation("Series: ΔL = FΣ(Lᵢ/AᵢYᵢ) · Parallel: F = ΔLΣ(AᵢYᵢ/Lᵢ)","k₁ = "+k1.toExponential(3)+" N/m ; k₂ = "+k2.toExponential(3)+" N/m","ΔLseries = "+(extSeries*1000).toFixed(4)+" mm ; ΔLparallel = "+(extParallel*1000).toFixed(4)+" mm","Two wires are shown side by side for comparison. Series wires carry the same force; parallel wires share the load and have equal extension.");
    }
    function buildEnergy(v){
      const extension=v.F*v.L/(v.A*v.Y), U=.5*v.F*extension, stress=v.F/v.A, strain=extension/v.L, density=.5*stress*strain;
      const h=Math.max(.12,Math.min(2.8,U*.08));
      box(.45,h,.45,mat.green,[1.5,-.5+h/2,0]);
      const springGroup=new THREE.Group();world.add(springGroup);objects.push(springGroup);
      const pts=[];for(let i=0;i<=100;i++){const y=-.35+i/100*2.2,x=Math.sin(i*Math.PI*2/10)*(.16+Math.min(.3,extension*250));pts.push(new THREE.Vector3(x,y,0));}
      const coil=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffbd69}));springGroup.add(coil);
      setEquation("U = ½FΔL ; u = ½σε","ΔL = "+(extension*1000).toFixed(5)+" mm ; U = ½ × "+v.F.toFixed(1)+" × "+extension.toExponential(3),"U = "+U.toExponential(4)+" J ; u = "+density.toExponential(4)+" J/m³","The energy bar grows with stored elastic energy. This relation assumes linear elastic behaviour.");
    }
    function buildBreaking(v){
      const area=v.A, force=v.breaking*area, rad=Math.max(.08,Math.min(.4,Math.sqrt(area/Math.PI)*420));
      cylinder(rad,rad,2.4,mat.metal,[0,.55,0]);arrow([0,1.9,0],[0,1,0],1,0xffbd69);arrow([0,-.8,0],[0,-1,0],1,0xffbd69);
      setEquation("Fᵦ = σᵦA₀","Fᵦ = "+(v.breaking/1e6).toFixed(1)+" MPa × "+(area*1e6).toFixed(2)+" mm²","Fᵦ = "+force.toFixed(2)+" N","The breaking force changes with area when the breaking stress is held fixed. Actual strength depends on material and test conditions.");
    }
    const builders={wire:buildWire,stress:buildStress,strain:buildStrain,curve:buildCurve,bulk:buildBulk,shear:buildShear,poisson:buildPoisson,combination:buildCombination,energy:buildEnergy,breaking:buildBreaking};
    function updateLabels(v){
      $("[data-s-f-out]").textContent=v.F.toFixed(0)+" N";$("[data-s-a-out]").textContent=(v.A*1e6).toFixed(2)+" mm²";
      $("[data-s-l-out]").textContent=v.L.toFixed(1)+" m";$("[data-s-y-out]").textContent=(v.Y/1e9).toFixed(0)+" GPa";
      $("[data-s-p-out]").textContent=(v.dP/1e6).toFixed(1)+" MPa";$("[data-s-v-out]").textContent=(v.vol*100).toFixed(2)+"%";
      $("[data-s-t-out]").textContent=v.angle.toFixed(1)+"°";$("[data-s-n-out]").textContent=v.nu.toFixed(2);
      $("[data-s-a2-out]").textContent=(v.A2*1e6).toFixed(2)+" mm²";$("[data-s-b-out]").textContent=(v.breaking/1e6).toFixed(0)+" MPa";
    }
    function rebuild(){
      const v=getValues();updateLabels(v);clear();builders[topic](v);
    }
    function chooseTopic(id){
      topic=id;$("[data-solid-topic]").value=id;$("[data-solid-formula]").value=id;
      rebuild();const index=topics.findIndex(t=>t[0]===id),item=topics[index];
      $("[data-ev3d-main-title]").textContent=item[1];$("[data-ev3d-title]").textContent=item[1];
      const descriptions={
        wire:"Explore how a uniform wire extends under tension. Change force, length, cross-sectional area and Young's modulus; the wire and calculated extension update together.",
        stress:"Stress is internal restoring force per unit area. Reduce area or increase force to see stress rise.",
        strain:"Strain compares the change in length with original length. It is dimensionless and independent of the unit used for length.",
        curve:"Read the stages of a typical ductile-metal stress–strain curve. The live point is driven by your selected force, area and modulus.",
        bulk:"Uniform pressure compresses a solid in all directions. The volume change is represented by a live shrinking cube.",
        shear:"A tangential force shears a block. The top face shifts while the base remains fixed.",
        poisson:"Stretching a wire changes both its length and lateral dimensions. Adjust Poisson's ratio to see the lateral response.",
        combination:"Compare two wires in series and in parallel. Their force and extension constraints are different.",
        energy:"Elastic work is stored as potential energy in the linear elastic region. The bar and spring visual respond to the inputs.",
        breaking:"Breaking force equals breaking stress multiplied by original cross-sectional area."
      };
      $("[data-ev3d-explanation]").textContent=descriptions[id];
      $("[data-ev3d-keypoint]").textContent=({wire:"JEE focus: ΔL = FL/(AY). For a circular wire A = πr², so ΔL ∝ 1/r².",stress:"JEE focus: σ = F/A. SI unit: Pa = N m⁻².",strain:"JEE focus: ε = ΔL/L. Strain has no dimensions.",curve:"JEE focus: initial slope = Y. Area under the stress–strain curve is energy per unit volume.",bulk:"JEE focus: K = −ΔP/(ΔV/V), compressibility β = 1/K.",shear:"JEE focus: Gₛ = shear stress/shear strain; γ ≈ θ in radians.",poisson:"JEE focus: ν = −εlat/εlong. For isotropic linear elasticity, −1 < ν < 1/2.",combination:"JEE focus: series → same force; parallel → same extension.",energy:"JEE focus: U = ½FΔL; u = ½σε = σ²/(2Y).",breaking:"JEE focus: σᵦ = Fᵦ/A₀. Breaking force depends on specimen area."})[id];
      $("[data-ev3d-count]").textContent="3D EXPERIMENT "+(index+1)+" / "+topics.length;
      $("[data-ev3d-progress]").style.width=((index+1)/topics.length*100)+"%";
    }

    $("[data-solid-topic]").addEventListener("change",e=>chooseTopic(e.target.value));
    $("[data-solid-formula]").addEventListener("change",e=>chooseTopic(e.target.value));
    ["f","a","l","y","p","v","t","n","a2","b"].forEach(k=>{
      const node=$("[data-s-"+k+"]");node.addEventListener("input",rebuild);node.addEventListener("change",rebuild);
    });
    const play=$("[data-ev3d-play]");
    play?.addEventListener("click",()=>{running=!running;play.textContent=running?"Pause animation":"Play animation";});
    $("[data-ev3d-reset]")?.addEventListener("click",()=>{
      ["f","a","l","y","p","v","t","n","a2","b"].forEach(k=>{const node=$("[data-s-"+k+"]");node.value=node.defaultValue;});
      camera.position.set(6.5,4.8,7.5);camera.lookAt(0,.35,0);rotX=0;rotY=0;elapsed=0;chooseTopic("wire");
    });
    $("[data-ev3d-next]")?.addEventListener("click",()=>chooseTopic(topics[(topics.findIndex(t=>t[0]===topic)+1)%topics.length][0]));
    $("[data-ev3d-prev]")?.addEventListener("click",()=>chooseTopic(topics[(topics.findIndex(t=>t[0]===topic)-1+topics.length)%topics.length][0]));
    $("[data-ev3d-lang]")?.addEventListener("click",()=>{
      const btn=$("[data-ev3d-lang]"),hindi=btn.textContent.trim()==="हिन्दी";
      btn.textContent=hindi?"English":"हिन्दी";
      $("[data-ev3d-explanation]").textContent=hindi?"बल, क्षेत्रफल और लंबाई बदलें। 3D मॉडल और सूत्र का परिणाम तुरंत बदलता है।":descriptionsFor(topic);
    });
    function descriptionsFor(id){return topics.find(t=>t[0]===id)?.[1]||"Explore the 3D model.";}

    renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
    renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;rotY+=(e.clientX-lastX)*.006;rotX+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
    ["pointerup","pointercancel","lostpointercapture"].forEach(t=>renderer.domElement.addEventListener(t,()=>drag=false));
    const resize=()=>{const w=viewport.clientWidth||640,h=viewport.clientHeight||450;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const observer=new ResizeObserver(resize);observer.observe(viewport);
    let previous=performance.now();
    function animate(now){
      const dt=Math.min(.04,(now-previous)/1000||0);previous=now;
      if(running&&!document.hidden)elapsed+=dt;
      world.rotation.x+=(rotX-world.rotation.x)*.06;world.rotation.y+=(rotY-world.rotation.y)*.06;
      if(running&&active.wire)active.wire.rotation.y=Math.sin(elapsed*1.4)*.08;
      if(running&&active.bulk)active.bulk.rotation.y=Math.sin(elapsed*.7)*.06;
      renderer.render(scene,camera);requestAnimationFrame(animate);
    }
    chooseTopic("wire");resize();requestAnimationFrame(animate);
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
