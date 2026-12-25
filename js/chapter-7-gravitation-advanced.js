/* EDUVORA Chapter 07 — Advanced Gravitation Laboratory
 * Dedicated, formula-driven extensions for field lines, graphs, satellite classes,
 * Kepler's second law, free fall and orbital energy. SI calculations; visual scale
 * is intentionally schematic and is not used by the physics calculations.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host=document.querySelector("[data-ev3d-studio]");
  const panel=document.querySelector('[data-learning-panel="videos"]');
  if(!host||!panel||host.dataset.gravAdvanced==="ready") return;
  const p=new URLSearchParams(location.search);
  const title=document.querySelector("[data-learning-chapter-title]")?.textContent||"";
  const context=[p.get("chapterName"),p.get("catalogChapter"),p.get("chapter"),title].join(" ").toLowerCase();
  if(p.get("chapterNumber")!=="7"&&!/gravitation/.test(context)) return;
  host.dataset.gravAdvanced="ready";

  const G=6.67430e-11, M0=5.972e24, R0=6.371e6, MU=G*M0;
  const fmt=(n,d=3)=>Number.isFinite(n)?n.toLocaleString("en-IN",{maximumFractionDigits:d}):"—";
  const sci=n=>Number.isFinite(n)?n.toExponential(3):"—";
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const labs=[
    ["fieldlines","Gravitational field lines"],
    ["graphs","Live field & potential graphs"],
    ["satellites","Geostationary vs polar satellites"],
    ["kepler","Elliptical orbit & equal areas"],
    ["freefall","Weightlessness & free fall"],
    ["energy","Orbital energy & binding energy"]
  ];
  const section=document.createElement("section");
  section.className="grav-advanced";
  section.innerHTML=`
    <header class="grav-advanced-head"><div><span>EDUVORA · ADVANCED PHYSICS LAB</span><h3>Explore the deeper Gravitation concepts</h3><p>Change a physical quantity and observe the model, graph and equation update together.</p></div><span class="grav-live">LIVE SIMULATION</span></header>
    <div class="grav-advanced-grid">
      <div class="grav-advanced-view"><div class="grav-view-label">INTERACTIVE 3D MODEL <span>Drag to rotate</span></div><div class="grav-advanced-canvas" data-ga-canvas></div><div class="grav-model-caption" data-ga-caption></div></div>
      <div class="grav-advanced-controls">
        <label class="grav-topic-label">Choose experiment<select data-ga-topic>${labs.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join("")}</select></label>
        <div data-ga-sliders></div>
        <div class="grav-live-equation"><small>LIVE EQUATION</small><b data-ga-formula></b><span data-ga-working></span><strong data-ga-result aria-live="polite"></strong><p data-ga-note></p></div>
        <div class="grav-related"><b>Study this concept</b><div><button type="button" data-ga-notes>Open related notes</button><button type="button" data-ga-formulas>Open formulas</button></div><small data-ga-related-label></small></div>
      </div>
    </div>
    <div class="grav-graph-wrap" data-ga-graph-wrap><div class="grav-graph-heading"><b data-ga-graph-title>Live graph</b><span>Graph updates when you change the controls</span></div><canvas data-ga-graph aria-label="Live gravitational graph"></canvas></div>
  `;
  host.insertAdjacentElement("afterend",section);
  const $=s=>section.querySelector(s);
  const state={topic:"fieldlines",v:{mass:5,lines:16,radius:1.5,orbit:2.4,altitude:35786,period:24,semi:2,ecc:.55,angle:45,drop:10,height:1000,satMass:1000,orbitRadius:7000}};
  const defs={
    fieldlines:[["mass","Source mass",1,10,.5,5,"×10²⁴ kg"],["lines","Number of field lines",8,32,2,16,""],["radius","Test distance",1.1,4,.1,1.5,"×10⁶ km"]],
    graphs:[["mass","Source mass",1,10,.5,5,"×10²⁴ kg"]],
    satellites:[["altitude","Geostationary altitude",30000,42000,250,35786,"km"],["polarAltitude","Polar satellite altitude",300,2000,50,600,"km"]],
    kepler:[["semi","Semi-major axis",1.2,3.5,.1,2,"× Earth radius"],["ecc","Eccentricity",0,.8,.02,.55,""],["angle","Sweep angle",15,150,5,45,"°"]],
    freefall:[["acceleration","Lift downward acceleration",0,9.81,.1,0,"m/s²"]],
    energy:[["satMass","Satellite mass",100,10000,100,1000,"kg"],["orbitRadius","Orbital radius",6600,42000,200,7000,"km"]]
  };
  const topicMeta={
    fieldlines:["Field lines of a point mass","g = GM/r²","Field-line density represents field strength qualitatively. Increasing source mass strengthens the field; the direction is always towards the mass.","Field and field intensity"],
    graphs:["Field and potential against distance","g = GM/r²  |  V = −GM/r","Outside a spherical body, field magnitude falls as 1/r² while potential approaches zero as −1/r. The graph uses the selected source mass.","Gravitational field and potential"],
    satellites:["Geostationary and polar satellites","T = 2π√(r³/GM)","A geostationary orbit is circular, equatorial, prograde and has a sidereal-day period. Polar satellites pass over high latitudes; their period depends on orbital radius.","Earth satellites and orbital time period"],
    kepler:["Kepler's second law","T² ∝ r³  |  dA/dt = constant","The radius vector sweeps equal areas in equal times. The elliptical orbit shown is schematic; the sweep wedge uses equal time intervals, not equal angular intervals.","Kepler's laws of planetary motion"],
    freefall:["Apparent weight in free fall","g = GM/r²","For a freely falling lift a = g, so normal reaction N = 0. Gravity remains present; apparent weight is zero.","Weightlessness"],
    energy:["Energy of a circular satellite orbit","K = GMm/(2r), U = −GMm/r, E = −GMm/(2r)","Binding energy is the positive energy required to take a bound circular-orbit satellite to infinity with zero final speed: BE = |E|.","Energy and binding energy of satellites"]
  };
  function sliderMarkup(){
    const list=defs[state.topic];
    $("[data-ga-sliders]").innerHTML=list.map(([id,label,min,max,step,value,unit])=>{
      state.v[id]=value;
      return '<label class="ga-slider"><span>'+label+'</span><output data-ga-out="'+id+'">'+fmt(value,2)+' '+unit+'</output><input type="range" data-ga-value="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
    }).join("");
    $("[data-ga-sliders]").querySelectorAll("input").forEach(el=>el.addEventListener("input",()=>{
      state.v[el.dataset.gaValue]=Number(el.value);
      const d=list.find(x=>x[0]===el.dataset.gaValue);
      $("[data-ga-out='"+el.dataset.gaValue+"']").textContent=fmt(Number(el.value),2)+" "+d[6];
      rebuild();update();
    }));
  }

  const scene=new THREE.Scene();scene.background=new THREE.Color(0x071629);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,3.4,9);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setSize(640,420);renderer.domElement.style.width="100%";renderer.domElement.style.height="100%";
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const canvasHost=$("[data-ga-canvas]");canvasHost.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xd7edff,0x17213a,2));
  const light=new THREE.PointLight(0x74cfff,65,30);light.position.set(4,6,7);scene.add(light);
  const root=new THREE.Group();scene.add(root);
  const mat=(c,e=0x000000)=>new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:.16,roughness:.45});
  const ball=(r,c,pos,parent=root)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,36,24),mat(c,c));o.position.copy(pos);parent.add(o);return o;};
  const drawLine=(pts,c=0x72dfff,opacity=.8,parent=root)=>{const g=new THREE.BufferGeometry().setFromPoints(pts);const o=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity}));parent.add(o);return o;};
  const clear=()=>{while(root.children.length){const o=root.children.pop();o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}};
  let active={},phase=0,drag=false,last={x:0,y:0},rotation={x:0,y:0},sweepMesh=null,previousSweep=null,reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function buildFieldLines(){
    const M=state.v.mass*1e24,planet=ball(.65,0x2789ce,new THREE.Vector3());
    const glow=new THREE.Mesh(new THREE.SphereGeometry(.69,32,24),new THREE.MeshBasicMaterial({color:0x59cfff,wireframe:true,transparent:true,opacity:.12}));root.add(glow);
    const fieldOpacity=clamp(.22+state.v.mass/10*.62,.22,.84);
    const n=state.v.lines;
    for(let i=0;i<n;i++){
      const phi=i/n*Math.PI*2, pts=[];
      for(let j=0;j<=32;j++){const r=.72+j/32*2.2;pts.push(new THREE.Vector3(Math.cos(phi)*r,Math.sin(phi)*r*.7,Math.sin(phi*2)*.08));}
      drawLine(pts,0x70dfff,fieldOpacity);
      const a=phi, r=.95;const arrow=new THREE.ArrowHelper(new THREE.Vector3(-Math.cos(a),-Math.sin(a)*.7,0).normalize(),new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r*.7,0),.34,0xffc779,.13,.08);root.add(arrow);
    }
    const test=ball(.13,0xffd27d,new THREE.Vector3(state.v.radius/1.5,0,0));active={planet,test};
    $(" [data-ga-caption]".trim()).textContent="Arrows point inward. Field-line count is a visual cue; numerical field strength is calculated independently.";
  }
  function buildGraphs(){
    ball(.65,0x2789ce,new THREE.Vector3());const test=ball(.12,0xffd27d,new THREE.Vector3(2.1,0,0));active={test};
    const arc=[];for(let i=0;i<=100;i++){const a=i/100*Math.PI*2;arc.push(new THREE.Vector3(Math.cos(a)*2.1,0,Math.sin(a)*2.1));}drawLine(arc,0x74dfff,.6);
    $("[data-ga-caption]").textContent="The probe moves along the radial axis. The plotted curves are the outside-sphere model.";
  }
  function buildSatellites(){
    ball(.68,0x2789ce,new THREE.Vector3());
    const equator=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;equator.push(new THREE.Vector3(Math.cos(a)*2.15,0,Math.sin(a)*2.15));}drawLine(equator,0x67dfff,.65);
    const geo=ball(.12,0xffc66f,new THREE.Vector3(2.15,0,0));
    const polarOrbit=[];for(let i=0;i<=100;i++){const a=i/100*Math.PI*2;polarOrbit.push(new THREE.Vector3(Math.cos(a)*1.55,Math.sin(a)*1.55,0));}drawLine(polarOrbit,0xb18cff,.8);
    const polar=ball(.11,0xc4a0ff,new THREE.Vector3(1.55,0,0));active={geo,polar};
    $(" [data-ga-caption]".trim()).textContent="Gold: equatorial geostationary path. Violet: near-polar path. Earth spins beneath the polar orbit.";
  }
  function ellipsePoint(a,e,t){const E=t;return new THREE.Vector3(a*(Math.cos(E)-e),0,a*Math.sqrt(1-e*e)*Math.sin(E));}
  function buildKepler(){
    const a=state.v.semi,e=state.v.ecc;
    ball(.23,0xffbd63,new THREE.Vector3(-a*e,0,0));
    const pts=[];for(let i=0;i<=180;i++)pts.push(ellipsePoint(a,e,i/180*Math.PI*2));drawLine(pts,0x70dfff,.9);
    active={planet:root.children[0],sat:ball(.12,0xffd27d,ellipsePoint(a,e,0))};
    previousSweep=ellipsePoint(a,e,0);
    const wedgeGeo=new THREE.BufferGeometry();const wedgeMat=new THREE.MeshBasicMaterial({color:0xffc66f,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false});sweepMesh=new THREE.Mesh(wedgeGeo,wedgeMat);root.add(sweepMesh);
    $(" [data-ga-caption]".trim()).textContent="The central mass is at one focus. The moving radius vector sweeps a highlighted sector; equal time intervals enclose equal areas.";
  }
  function buildFreefall(){
    const floor=new THREE.Mesh(new THREE.BoxGeometry(3,.12,2),mat(0x56758b));floor.position.set(0,-1.8,0);root.add(floor);
    const lift=new THREE.Group();root.add(lift);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.7,1.1),new THREE.MeshStandardMaterial({color:0x3d88aa,wireframe:true}));lift.add(frame);
    const person=ball(.18,0xffc878,new THREE.Vector3(0,-.45,0),lift);active={lift,person};
    const down=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(.9,.6,0),.8,0xffbd6b);root.add(down);
    $(" [data-ga-caption]".trim()).textContent="The person and lift accelerate together during free fall. The normal force becomes zero.";
  }
  function buildEnergy(){
    ball(.68,0x2789ce,new THREE.Vector3());
    const r=1.45+state.v.orbitRadius/42000*1.1,pts=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r));}drawLine(pts,0x71dfff,.8);
    active={sat:ball(.13,0xffd27d,new THREE.Vector3(r,0,0)),r};
    $(" [data-ga-caption]".trim()).textContent="Circular orbit. The energy bars and signed values update with satellite mass and orbital radius.";
  }
  function rebuild(){
    clear();active={};
    if(state.topic==="fieldlines")buildFieldLines();
    if(state.topic==="graphs")buildGraphs();
    if(state.topic==="satellites")buildSatellites();
    if(state.topic==="kepler")buildKepler();
    if(state.topic==="freefall")buildFreefall();
    if(state.topic==="energy")buildEnergy();
  }
  function drawGraph(){
    const canvas=$("[data-ga-graph]"),wrap=$("[data-ga-graph-wrap]"),ctx=canvas.getContext("2d");
    const w=Math.max(300,wrap.clientWidth-32),h=210,dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+"px";canvas.style.height=h+"px";ctx.scale(dpr,dpr);
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#0b1b2c";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="rgba(180,220,245,.13)";ctx.lineWidth=1;
    for(let i=0;i<=4;i++){const y=20+i*(h-45)/4;ctx.beginPath();ctx.moveTo(42,y);ctx.lineTo(w-12,y);ctx.stroke();}
    ctx.fillStyle="#c6d8e8";ctx.font="11px sans-serif";ctx.fillText("Scaled magnitude (M max)",5,13);ctx.fillText("Distance from centre →",w-155,h-7);
    const values=[];
    for(let i=0;i<=100;i++){const x=1+i/100*4;values.push(state.v.mass/(x*x));}
    const max=10;
    const plot=(arr,color)=>{ctx.beginPath();arr.forEach((v,i)=>{const x=42+i/100*(w-58),y=20+(1-v/max)*(h-45);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();};
    if(state.topic==="graphs"){
      plot(values,"#69d8ff");
      const potential=values.map((_,i)=>state.v.mass/(1+i/100*4));plot(potential,"#ffc477");
      ctx.fillStyle="#69d8ff";ctx.fillText("g ∝ 1/r²",48,35);ctx.fillStyle="#ffc477";ctx.fillText("|V| ∝ 1/r",130,35);
      $("[data-ga-graph-title]").textContent="Outside a spherical body: field and potential magnitude";
    }else if(state.topic==="fieldlines"){
      plot(values,"#69d8ff");$("[data-ga-graph-title]").textContent="Field strength decreases with distance (scaled to maximum source mass)";
    }else{
      ctx.fillStyle="#a8c5d8";ctx.fillText("The selected experiment is visualised in the 3D model and live equation above.",48,105);
      $("[data-ga-graph-title]").textContent="Concept visualisation";
    }
  }
  function calculate(){
    const v=state.v;
    if(state.topic==="fieldlines"||state.topic==="graphs"){
      const M=v.mass*1e24,r=state.topic==="fieldlines"?v.radius*1e6:2*R0;
      const g=G*M/(r*r),V=-G*M/r;
      return ["g = GM/r²  |  V = −GM/r","M = "+sci(M)+" kg; r = "+sci(r)+" m","g = "+sci(g)+" N/kg  |  V = "+sci(V)+" J/kg","Field magnitude follows 1/r²; potential magnitude follows 1/r."];
    }
    if(state.topic==="satellites"){
      const rg=R0+v.altitude*1000,Tg=2*Math.PI*Math.sqrt(rg**3/MU),rp=R0+v.polarAltitude*1000,Tp=2*Math.PI*Math.sqrt(rp**3/MU);
      return ["v = √(GM/r)  |  T = 2π√(r³/GM)","Geostationary: r = "+fmt(rg/1000,0)+" km; polar example: h = 600 km","Geostationary T = "+fmt(Tg/3600,3)+" h; polar T = "+fmt(Tp/3600,3)+" h","Geostationary must be equatorial, prograde and have a sidereal-day period (~23 h 56 min). The polar example is a low orbit."];
    }
    if(state.topic==="kepler"){
      const a=v.semi*R0,e=v.ecc,nu=v.angle*Math.PI/180;
      const r=a*(1-e*e)/(1+e*Math.cos(nu));
      const rate=Math.sqrt(MU*a*(1-e*e));
      const areal=rate/2;
      return ["dA/dt = L/(2m) = constant  |  T² ∝ a³","a = "+sci(a)+" m; e = "+fmt(e,2)+"; r(ν) = "+sci(r)+" m","Areal velocity = "+sci(areal)+" m²/s (per unit test mass)","Equal areas are swept in equal times because angular momentum is conserved. Kepler's third law uses semi-major axis a."];
    }
    if(state.topic==="freefall"){
      const m=60,g=9.81,a=v.acceleration,N=m*(g-a);
      return ["N = m(g − a)","Assumed person mass = 60 kg; downward acceleration = "+fmt(a,2)+" m/s²","Apparent weight N = "+fmt(N,2)+" N","At a = g, N = 0: apparent weightlessness. Gravitational acceleration is still approximately 9.81 m/s² downward."];
    }
    const m=v.satMass,r=v.orbitRadius*1000,K=MU*m/(2*r),U=-MU*m/r,E=-MU*m/(2*r),BE=Math.abs(E),speed=Math.sqrt(MU/r);
    return ["K = GMm/(2r); U = −GMm/r; E = −GMm/(2r)","m = "+fmt(m,0)+" kg; r = "+fmt(r/1000,0)+" km","v = "+fmt(speed/1000,3)+" km/s; K = "+sci(K)+" J; U = "+sci(U)+" J; E = "+sci(E)+" J; BE = "+sci(BE)+" J","Binding energy is positive by definition and equals |E| for a circular bound orbit. Increasing satellite mass scales all energies linearly."];
  }
  function update(){
    const c=calculate();
    $("[data-ga-formula]").textContent=c[0];$("[data-ga-working]").textContent=c[1];$("[data-ga-result]").textContent=c[2];$("[data-ga-note]").textContent=c[3];
    if(state.topic==="fieldlines"&&active.test)active.test.position.x=state.v.radius/1.5;
    if(state.topic==="satellites"&&active.geo&&active.polar){
      const rg=1.55+state.v.altitude/42000*.8;active.geo.position.set(Math.cos(phase*.35)*rg,0,Math.sin(phase*.35)*rg);
      const rp=1.1+state.v.polarAltitude/2000*.65;active.polar.position.set(Math.cos(phase*.35)*rp,Math.sin(phase*.35)*rp,0);
    }
    if(state.topic==="kepler"&&active.sat){
      const a=state.v.semi,e=state.v.ecc;
      const mean=(phase*.012)%(Math.PI*2);let E=mean;
      for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
      const current=ellipsePoint(a,e,E);active.sat.position.copy(current);
      if(sweepMesh&&previousSweep){const focus=new THREE.Vector3(-a*e,0,0);const tri=new THREE.BufferGeometry().setFromPoints([focus,previousSweep,current]);tri.setIndex([0,1,2]);tri.computeVertexNormals();sweepMesh.geometry.dispose();sweepMesh.geometry=tri;}
      if(mean%(Math.PI/6)<.012)previousSweep=current.clone();
    }
    if(state.topic==="freefall"&&active.lift){
      const a=state.v.acceleration/9.81;active.lift.position.y=-.45+Math.sin(phase*.025)*.42;
      active.person.position.y=-.45;
      active.lift.rotation.z=a*.015;
    }
    if(state.topic==="energy"&&active.sat){
      const a=phase*.012,r=active.r;active.sat.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
    }
    drawGraph();
  }
  function select(topic){
    state.topic=topic;sliderMarkup();rebuild();update();
    const meta=topicMeta[topic];
    $("[data-ga-caption]").textContent=meta[0]+". "+meta[2];
    $("[data-ga-related-label]").textContent="Related section: "+meta[3];
    $("[data-ga-topic]").value=topic;
  }
  $("[data-ga-topic]").addEventListener("change",e=>select(e.target.value));
  function openResource(tab,needle){
    const tabButton=document.querySelector('[data-learning-tab="'+tab+'"]');
    tabButton?.click();
    const target=document.querySelector('[data-learning-panel="'+tab+'"]');
    if(target){
      const candidates=[...target.querySelectorAll(":scope > *,article,li,.resource-card,.resource-item,.learning-resource-card,h3,h4,strong")];
      const match=candidates.find(el=>(el.textContent||"").toLowerCase().includes(needle.toLowerCase()));
      (match||target).scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"});
      if(match){match.classList.add("grav-related-highlight");setTimeout(()=>match.classList.remove("grav-related-highlight"),1800);}
    }
  }
  $("[data-ga-notes]").addEventListener("click",()=>openResource("notes",topicMeta[state.topic][3]));
  $("[data-ga-formulas]").addEventListener("click",()=>openResource("formulas",topicMeta[state.topic][1].split("|")[0].trim()));
  const canvas=renderer.domElement;
  canvas.addEventListener("pointerdown",e=>{drag=true;last={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(!drag)return;rotation.y+=(e.clientX-last.x)*.006;rotation.x=clamp(rotation.x+(e.clientY-last.y)*.006,-1,1);last={x:e.clientX,y:e.clientY};});
  ["pointerup","pointercancel","lostpointercapture"].forEach(n=>canvas.addEventListener(n,()=>drag=false));
  const resize=()=>{const w=canvasHost.clientWidth||640,h=canvasHost.clientHeight||400;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);drawGraph();};
  const ro=new ResizeObserver(resize);ro.observe(canvasHost);
  function animate(){if(!document.hidden){if(!reduced)phase++;root.rotation.x+=(rotation.x-root.rotation.x)*.06;root.rotation.y+=(rotation.y-root.rotation.y)*.06;renderer.render(scene,camera);}requestAnimationFrame(animate);}
  select("fieldlines");resize();animate();
  window.addEventListener("pagehide",()=>{ro.disconnect();renderer.dispose();});
  console.info("[EDUVORA Gravitation Advanced] Six advanced labs initialized.");
})();