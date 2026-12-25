/* EDUVORA Chapter 07 — Gravitation Interactive 3D Laboratory
 * Live formula-driven Three.js models. All visual dimensions are illustrative;
 * numerical calculations use SI units and the stated ideal-model assumptions.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host=document.querySelector("[data-ev3d-studio]");
  if(!host || host.dataset.initialized==="gravitation") return;
  const params=new URLSearchParams(location.search);
  const title=document.querySelector("[data-learning-chapter-title]");
  const context=[params.get("chapterName"),params.get("catalogChapter"),title?.textContent,params.get("chapter"),params.get("subjectName")].join(" ").toLowerCase();
  const isChapter7=params.get("chapterNumber")==="7" || /gravitation/.test(context) || params.get("catalogChapter")==="gravitation";
  if(!isChapter7) return;

  const G=6.67430e-11, ME=5.972e24, RE=6.371e6, g0=9.81, C=299792458;
  const fmt=(n,d=3)=>Number.isFinite(n)?n.toLocaleString("en-IN",{maximumFractionDigits:d}):"—";
  const sci=n=>Number.isFinite(n)?n.toExponential(3):"—";
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const $=s=>host.querySelector(s);
  const viewport=$("[data-ev3d-canvas]"),side=$(".ev3d-side");
  if(!viewport||!side||viewport.querySelector("canvas")) return;
  host.dataset.initialized="gravitation";
  host.classList.add("ev3d-gravitation-theme");
  const lessonTitle=$("[data-ev3d-title]"),lessonText=$("[data-ev3d-explanation]"),lessonKey=$("[data-ev3d-keypoint]");
  if($("[data-ev3d-main-title]")) $("[data-ev3d-main-title]").textContent="Gravitation · Interactive Physics Lab";
  if(lessonTitle) lessonTitle.textContent="Explore gravity by changing the values";
  if(lessonText) lessonText.textContent="Choose an experiment, adjust its variables and watch the 3D model, equation and numerical answer respond instantly.";
  if(lessonKey) lessonKey.textContent="All calculations use SI units. Earth and spherical-body scenes are simplified learning models.";
  const foot=$(".ev3d-foot");
  if(foot) foot.textContent="Nine interactive Gravitation experiments · Change values to update the 3D model and live calculation · Drag the scene to explore.";

  const experiments=[
    ["force","Newton’s universal law","F = Gm₁m₂ / r²"],
    ["field","Field and potential","g = GM/r² · V = −GM/r"],
    ["superposition","Superposition","g⃗net = Σg⃗ᵢ · Vnet = ΣVᵢ"],
    ["variation","Gravity with height and depth","gh = g[R/(R+h)]² · gd = g(1−d/R)"],
    ["escape","Escape vs orbital velocity","ve = √(2GM/r) · vo = √(GM/r)"],
    ["satellite","Satellite motion and energy","T = 2π√(r³/GM)"],
    ["sphere","Uniform solid sphere","ginside = gsurface(r/R)"],
    ["rotation","Earth’s rotation","g′ = g − ω²R cos²λ"],
    ["kepler","Kepler’s third law","T² ∝ r³"]
  ];
  const controls=document.createElement("section");
  controls.className="ev3d-grav-controls";
  controls.innerHTML=
    '<div class="ev3d-grav-control-head"><strong>LIVE GRAVITATION SIMULATOR</strong><span>Change a value. The scene and calculation update together.</span></div>'+
    '<label class="ev3d-grav-select">Choose concept<select data-grav-topic>'+experiments.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join("")+'</select></label>'+
    '<div class="ev3d-grav-sliders" data-grav-sliders></div>'+
    '<div class="ev3d-grav-formula"><small>LIVE FORMULA</small><b data-grav-formula></b><span data-grav-working></span><strong data-grav-result aria-live="polite"></strong><em data-grav-note></em></div>';
  side.insertBefore(controls,side.querySelector("[data-ev3d-explanation]")||side.firstChild);

  const sliderDefs={
    force:[["m1","Mass 1",1,20,.5,5,"kg"],["m2","Mass 2",1,20,.5,10,"kg"],["r","Separation",1,10,.25,2,"m"]],
    field:[["planetMass","Planet mass",1,10,.5,5,"×10²⁴ kg"],["radius","Distance from centre",1,5,.1,2,"×10⁷ m"]],
    superposition:[["m1","Each source mass",1,20,1,5,"×10²⁴ kg"],["separation","Mass separation",2,10,.5,4,"×10⁷ m"],["offset","Test-point offset",-1.8,1.8,.1,0,"×10⁷ m"]],
    variation:[["height","Height above surface",0,20000,100,1000,"km"],["depth","Depth below surface",0,6371,50,1000,"km"]],
    escape:[["planetMass","Planet mass",1,10,.5,5,"×10²⁴ kg"],["radius","Distance from centre",1,10,.25,6.371,"×10⁶ m"],["speedFactor","Launch speed / orbital speed",0,2.5,.05,1,"× vo"]],
    satellite:[["altitude","Orbital altitude",200,40000,100,400,"km"],["satMass","Satellite mass",100,10000,100,1000,"kg"]],
    sphere:[["fraction","Position r/R",0,2,.02,.5,"R"]],
    rotation:[["latitude","Latitude",0,90,1,0,"°"],["omega","Rotation rate",0,3,.05,1,"× Earth ω"]],
    kepler:[["radiusRatio","New orbital radius / initial",.5,8,.1,2,"× r₁"]]
  };
  const state={topic:"force",values:{m1:5,m2:10,r:2,planetMass:5,radius:2,separation:4,offset:0,height:1000,depth:1000,speedFactor:1,altitude:400,satMass:1000,fraction:.5,latitude:0,omega:1,radiusRatio:2},playing:true,step:0};
  function buildSliders(){
    const defs=sliderDefs[state.topic],wrap=$("[data-grav-sliders]");
    wrap.innerHTML=defs.map(([id,label,min,max,step,value,unit])=>{
      state.values[id]=value;
      return '<label class="ev3d-grav-slider"><span>'+label+'</span><output data-out="'+id+'">'+fmt(value,2)+' '+unit+'</output><input type="range" data-value="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><small>'+min+' to '+max+' '+unit+'</small></label>';
    }).join("");
    wrap.querySelectorAll("input").forEach(input=>input.addEventListener("input",()=>{
      state.values[input.dataset.value]=Number(input.value);
      const def=defs.find(x=>x[0]===input.dataset.value);
      wrap.querySelector('[data-out="'+input.dataset.value+'"]').textContent=fmt(Number(input.value),2)+" "+def[6];
      updateModel();
    }));
  }

  const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x071526,.035);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,3.4,10);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(640,460);renderer.domElement.style.width="100%";renderer.domElement.style.height="100%";renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.className="ev3d-grav-canvas";renderer.domElement.setAttribute("aria-label","Interactive 3D gravitation model. Drag to rotate.");
  viewport.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc9e8ff,0x17223b,2));
  const keyLight=new THREE.PointLight(0x8acbff,75,30);keyLight.position.set(4,6,6);scene.add(keyLight);
  const fill=new THREE.PointLight(0x8e75ff,35,25);fill.position.set(-5,-2,4);scene.add(fill);
  const root=new THREE.Group();scene.add(root);
  const starsGeo=new THREE.BufferGeometry(),starPositions=[];
  for(let i=0;i<420;i++)starPositions.push((Math.random()-.5)*24,(Math.random()-.5)*14,(Math.random()-.5)*10-3);
  starsGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  const stars=new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0x9bbcff,size:.025,transparent:true,opacity:.75}));scene.add(stars);
  const mat=(color,emissive=color)=>new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:.2,roughness:.42,metalness:.12});
  const sphere=(r,color,pos)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,48,32),mat(color));o.position.copy(pos||new THREE.Vector3());root.add(o);return o;};
  const line=(points,color=0x68dcff,opacity=.85)=>{
    const geo=new THREE.BufferGeometry().setFromPoints(points);
    const obj=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity}));root.add(obj);return obj;
  };
  const ring=(radius,color=0x6bdfff)=>{
    const pts=[];for(let i=0;i<=180;i++){const a=i/180*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*radius,0,Math.sin(a)*radius));}
    return line(pts,color,.8);
  };
  const arrow=(origin,direction,color=0xffc477,length=1)=>{
    const dir=direction.clone();if(dir.lengthSq()<1e-8)return null;dir.normalize();
    const a=new THREE.ArrowHelper(dir,origin,length,color,.18,.1);root.add(a);return a;
  };
  const earth=()=>sphere(1,0x237ac0,new THREE.Vector3());
  const clearRoot=()=>{while(root.children.length){const o=root.children.pop();o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}};
  let objects={},drag=false,last={x:0,y:0},targetRot={x:0,y:0},playing=true,frame=0;
  function buildScene(){
    clearRoot();objects={};
    const v=state.values,t=state.topic;
    if(t==="force"){
      const a=sphere(.35,0x6bdfff,new THREE.Vector3(-2,0,0)),b=sphere(.48,0xffb75e,new THREE.Vector3(2,0,0));
      objects={a,b};line([new THREE.Vector3(-2,0,0),new THREE.Vector3(2,0,0)],0xffffff,.3);
      objects.arrowA=arrow(new THREE.Vector3(-1.45,.25,0),new THREE.Vector3(-1,0,0),0x69e3ff,Math.min(1.7,8/v.r));
      objects.arrowB=arrow(new THREE.Vector3(1.45,.25,0),new THREE.Vector3(1,0,0),0xffbd70,Math.min(1.7,8/v.r));
    }else if(t==="field"||t==="escape"||t==="satellite"||t==="kepler"){
      const p=earth();objects.planet=p;
      const radius=t==="satellite"?1.65:t==="kepler"?2.3:2.05;
      if(t==="escape"){
        const orbit=ring(1.75);objects.orbit=orbit;
        const sat=sphere(.12,0xffcf76,new THREE.Vector3(1.75,0,0));objects.sat=sat;
        arrow(new THREE.Vector3(1.35,.25,0),new THREE.Vector3(-1,0,0),0x65ddff,.7);
        const path=[];for(let i=0;i<70;i++){const a=i/69*Math.PI*2;path.push(new THREE.Vector3(Math.cos(a)*1.75,0,Math.sin(a)*1.75));}line(path,0x7be0ff,.45);
      }else{
        objects.orbit=ring(radius);const sat=sphere(.14,0xffcf76,new THREE.Vector3(radius,0,0));objects.sat=sat;
        for(let i=0;i<12;i++){const a=i*Math.PI/6;arrow(new THREE.Vector3(Math.cos(a)*1.25,Math.sin(a)*1.25,0),new THREE.Vector3(-Math.cos(a),-Math.sin(a),0),0x6edcff,.5);}
      }
    }else if(t==="superposition"){
      const a=sphere(.34,0x68dcff,new THREE.Vector3(-2,0,0)),b=sphere(.34,0xffbd70,new THREE.Vector3(2,0,0));
      const x=clamp(v.offset/2,-.9,.9),test=sphere(.16,0xffffff,new THREE.Vector3(x,0,0));
      objects={a,b,test};line([new THREE.Vector3(-2,0,0),new THREE.Vector3(2,0,0)],0xffffff,.35);
      arrow(new THREE.Vector3(x,0,0),new THREE.Vector3(-1,0,0),0x68dcff,.65);
      arrow(new THREE.Vector3(x,0,0),new THREE.Vector3(1,0,0),0xffbd70,.65);
    }else if(t==="variation"||t==="sphere"){
      const p=earth();objects.planet=p;
      const r=t==="sphere"?Math.max(.08,v.fraction*1.9):1.55;
      const sat=sphere(.14,0xffd080,new THREE.Vector3(r,0,0));objects.sat=sat;
      if(t==="variation"){objects.depthSat=sphere(.11,0x8ef0d0,new THREE.Vector3(.82,0,0));}
      ring(1,0x85cfff);
      if(t==="sphere"){
        const cut=new THREE.Mesh(new THREE.SphereGeometry(.995,48,32,0,Math.PI),new THREE.MeshBasicMaterial({color:0x6ad9ff,wireframe:true,transparent:true,opacity:.12,side:THREE.DoubleSide}));root.add(cut);
      }
      arrow(new THREE.Vector3(r,0,0),new THREE.Vector3(-1,0,0),0xffbd70,.55);
    }else if(t==="rotation"){
      const p=earth();objects.planet=p;
      const lat=v.latitude*Math.PI/180;
      const pos=new THREE.Vector3(Math.cos(lat)*1.02,Math.sin(lat)*1.02,0);
      const dot=sphere(.14,0xffd080,pos);objects.sat=dot;
      const axis=line([new THREE.Vector3(0,-1.7,0),new THREE.Vector3(0,1.7,0)],0x9b8aff,.8);
      ring(1.04,0x73dcff);arrow(pos,new THREE.Vector3(1,0,0),0xffbd70,.5);
    }
  }
  function calculate(){
    const v=state.values,t=state.topic;
    if(t==="force"){
      const F=G*v.m1*v.m2/(v.r*v.r);
      return {formula:"F = Gm₁m₂ / r²",work:"F = 6.67430×10⁻¹¹ × "+v.m1+" × "+v.m2+" / "+v.r+"²",result:"Gravitational force = "+sci(F)+" N",note:"Doubling r makes force one-fourth. Force is attractive and acts along the line joining the masses."};
    }
    if(t==="field"){
      const M=v.planetMass*1e24,r=v.radius*1e7,g=G*M/(r*r),V=-G*M/r;
      return {formula:"g = GM/r²   |   V = −GM/r",work:"M = "+sci(M)+" kg, r = "+sci(r)+" m",result:"Field = "+sci(g)+" N/kg  ·  Potential = "+sci(V)+" J/kg",note:"Field is a vector directed towards the source. Potential is a scalar and is negative when zero is chosen at infinity."};
    }
    if(t==="superposition"){
      const M=v.m1*1e24,d=v.separation*1e7,x=v.offset*1e7;
      const r1=Math.abs(x+d/2),r2=Math.abs(x-d/2);
      const g1=-Math.sign(x+d/2)*G*M/(r1*r1),g2=-Math.sign(x-d/2)*G*M/(r2*r2);
      const net=g1+g2,V=-G*M/r1-G*M/r2;
      return {formula:"g⃗net = g⃗₁ + g⃗₂   |   Vnet = V₁ + V₂",work:"g₁ = "+sci(g1)+";  g₂ = "+sci(g2)+" m/s²",result:"Net field = "+sci(net)+" N/kg  ·  Potential = "+sci(V)+" J/kg",note:"At the midpoint of equal masses, the field cancels to zero but the potential remains negative. Do not add field magnitudes without directions."};
    }
    if(t==="variation"){
      const h=v.height*1000,d=v.depth*1000;
      const gh=g0*Math.pow(RE/(RE+h),2),gd=g0*Math.max(0,1-d/RE);
      return {formula:"gh = g[R/(R+h)]²   |   gd = g(1−d/R)",work:"h = "+fmt(v.height,0)+" km; d = "+fmt(v.depth,0)+" km (uniform-density depth model)",result:"At height: "+fmt(gh,4)+" m/s²  ·  At depth: "+fmt(gd,4)+" m/s²",note:"Height formula is inverse-square. Depth formula is linear only for a uniform-density Earth. The two sliders are independent comparisons."};
    }
    if(t==="escape"){
      const M=v.planetMass*1e24,r=v.radius*1e6,vo=Math.sqrt(G*M/r),ve=Math.sqrt(2*G*M/r),speed=v.speedFactor*vo;
      const escaped=speed>=ve;
      return {formula:"vo = √(GM/r)   |   ve = √(2GM/r)",work:"vo = "+fmt(vo/1000,3)+" km/s; ve = "+fmt(ve/1000,3)+" km/s",result:"Launch speed = "+fmt(speed/1000,3)+" km/s · "+(escaped?"At or above escape threshold":"Below escape threshold"),note:"At the same radius ve = √2 vo. This ideal comparison neglects atmosphere and other celestial bodies."};
    }
    if(t==="satellite"){
      const r=RE+v.altitude*1000,m=v.satMass,vo=Math.sqrt(G*ME/r),T=2*Math.PI*Math.sqrt(r*r*r/(G*ME)),K=G*ME*m/(2*r),U=-G*ME*m/r,E=-G*ME*m/(2*r);
      return {formula:"v = √(GM/r)   |   T = 2π√(r³/GM)",work:"r = R + h = "+fmt(r/1000,1)+" km",result:"v = "+fmt(vo/1000,3)+" km/s · T = "+fmt(T/3600,3)+" h",note:"K = "+sci(K)+" J; U = "+sci(U)+" J; E = "+sci(E)+" J. For a circular orbit U = −2K and E = −K. Satellite mass changes energy, not v or T."};
    }
    if(t==="sphere"){
      const x=v.fraction,R=RE,M=ME,r=x*R,gs=G*M/(R*R);
      const field=x<=1?gs*x:gs/(x*x);
      const potential=x<=1?-(G*M/(2*R))*(3-x*x):-G*M/(x*R);
      return {formula:"Inside: g = gₛ(r/R)   |   Outside: g = GM/r²",work:"r/R = "+fmt(x,2)+"; surface g = "+fmt(gs,4)+" m/s²",result:"Field magnitude = "+fmt(field,4)+" m/s² · Potential = "+sci(potential)+" J/kg",note:"Uniform solid sphere assumption. At centre g = 0 but V = −3GM/(2R), not zero. Potential is continuous at the surface."};
    }
    if(t==="rotation"){
      const w=7.2921159e-5*v.omega,lat=v.latitude*Math.PI/180;
      const ge=g0-w*w*RE*Math.cos(lat)**2;
      return {formula:"g′ = g − ω²R cos²λ",work:"λ = "+v.latitude+"°; ω = "+sci(w)+" rad/s",result:"Effective gravity ≈ "+fmt(ge,5)+" m/s²",note:"Simplified spherical-Earth model. The rotational correction is largest at the equator and zero at the poles; real Earth is also oblate."};
    }
    const ratio=v.radiusRatio,Tfactor=Math.pow(ratio,1.5);
    return {formula:"T² ∝ r³   |   T₂/T₁ = (r₂/r₁)³ᐟ²",work:"r₂/r₁ = "+ratio, result:"T₂/T₁ = "+fmt(Tfactor,4),note:"For bodies orbiting the same central mass, doubling orbital radius multiplies the period by 2√2."};
  }
  function updateModel(){
    const v=state.values,t=state.topic,c=calculate();
    $("[data-grav-formula]").textContent=c.formula;
    $("[data-grav-working]").textContent=c.work;
    $("[data-grav-result]").textContent=c.result;
    $("[data-grav-note]").textContent=c.note;
    if(t==="force"&&objects.a&&objects.b){
      const scale=clamp(.4+v.m1/20,.5,1.35);objects.a.scale.setScalar(scale);
      objects.b.scale.setScalar(clamp(.4+v.m2/20,.5,1.35));
      objects.a.position.x=-clamp(v.r/2,.8,3);objects.b.position.x=clamp(v.r/2,.8,3);
      const arrowLength=clamp(2.2/v.r,.22,1.7);objects.arrowA?.setLength(arrowLength);objects.arrowB?.setLength(arrowLength);
    }
    if((t==="field"||t==="satellite"||t==="kepler"||t==="escape")&&objects.sat){
      if(t==="field")objects.sat.position.set(1.05+v.radius/5*.95,0,0);
      if(t==="satellite"){const orbitRadius=1.4+v.altitude/40000*1.1;objects.sat.position.set(orbitRadius,0,0);objects.orbit?.scale.setScalar(orbitRadius/1.65);}
      if(t==="kepler"){const orbitRadius=1.2+v.radiusRatio*.55;objects.sat.position.set(orbitRadius,0,0);objects.orbit?.scale.setScalar(orbitRadius/2.3);}
      if(t==="escape")objects.sat.position.set(1.75,0,0);
    }
    if(t==="superposition"&&objects.test)objects.test.position.x=clamp(v.offset/2,-.9,.9);
    if((t==="variation"||t==="sphere")&&objects.sat){
      const x=t==="sphere"?Math.max(.08,v.fraction*1.9):1.2+v.height/20000*.9;
      objects.sat.position.x=x;
      if(t==="variation"&&objects.depthSat)objects.depthSat.position.x=1-Math.min(1,v.depth/6371)*.92;
    }
    if(t==="rotation"&&objects.sat){
      const a=v.latitude*Math.PI/180;objects.sat.position.set(Math.cos(a)*1.02,Math.sin(a)*1.02,0);
    }
  }
  function selectTopic(topic){
    state.topic=topic;buildSliders();buildScene();updateModel();
    const index=experiments.findIndex(x=>x[0]===topic);
    const ex=experiments[index];
    if($("[data-ev3d-title]"))$("[data-ev3d-title]").textContent=ex[1];
    if($("[data-ev3d-explanation]"))$("[data-ev3d-explanation]").textContent="Adjust the controls to explore this concept. Watch the 3D model and live result together.";
    if($("[data-ev3d-count]"))$("[data-ev3d-count]").textContent="EXPERIMENT "+(index+1)+" / "+experiments.length;
    if($("[data-ev3d-progress]"))$("[data-ev3d-progress]").style.width=((index+1)/experiments.length*100)+"%";
  }
  $("[data-grav-topic]").addEventListener("change",e=>selectTopic(e.target.value));
  const prev=$("[data-ev3d-prev]"),next=$("[data-ev3d-next]"),play=$("[data-ev3d-play]"),reset=$("[data-ev3d-reset]");
  if(prev)prev.addEventListener("click",()=>{const i=Math.max(0,experiments.findIndex(x=>x[0]===state.topic)-1);$("[data-grav-topic]").value=experiments[i][0];selectTopic(experiments[i][0]);});
  if(next)next.addEventListener("click",()=>{const i=(experiments.findIndex(x=>x[0]===state.topic)+1)%experiments.length;$("[data-grav-topic]").value=experiments[i][0];selectTopic(experiments[i][0]);});
  if(play)play.addEventListener("click",()=>{playing=!playing;play.textContent=playing?"Pause animation":"Play animation";});
  if(reset)reset.addEventListener("click",()=>{targetRot={x:0,y:0};camera.position.set(0,3.4,10);camera.lookAt(0,0,0);});
  renderer.domElement.addEventListener("pointerdown",e=>{drag=true;last={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;targetRot.y+=(e.clientX-last.x)*.006;targetRot.x=clamp(targetRot.x+(e.clientY-last.y)*.006,-1.2,1.2);last={x:e.clientX,y:e.clientY};});
  ["pointerup","pointercancel","lostpointercapture"].forEach(n=>renderer.domElement.addEventListener(n,()=>drag=false));
  function resize(){const w=viewport.clientWidth||640,h=viewport.clientHeight||460;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  const ro=new ResizeObserver(resize);ro.observe(viewport);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function render(){
    if(!document.hidden){
      if(playing&&!reduced)frame+=.012;
      root.rotation.x+=(targetRot.x-root.rotation.x)*.07;
      root.rotation.y+=(targetRot.y-root.rotation.y)*.07;
      if(state.topic==="satellite"&&objects.sat){const r=1.4+state.values.altitude/40000*1.1;objects.sat.position.set(Math.cos(frame)*r,0,Math.sin(frame)*r);}
      if(state.topic==="kepler"&&objects.sat){const r=1.2+state.values.radiusRatio*.55;objects.sat.position.set(Math.cos(frame/Math.pow(state.values.radiusRatio,1.5))*r,0,Math.sin(frame/Math.pow(state.values.radiusRatio,1.5))*r);}
      if(state.topic==="escape"&&objects.sat&&state.values.speedFactor>=Math.SQRT2){const dist=1.75+Math.min(4,(state.values.speedFactor-Math.SQRT2)*2+frame*.025);objects.sat.position.set(dist,0,0);}
      renderer.render(scene,camera);
    }
    requestAnimationFrame(render);
  }
  selectTopic("force");resize();render();
  window.addEventListener("pagehide",()=>{ro.disconnect();renderer.dispose();});
  console.info("[EDUVORA Gravitation 3D] Interactive lab initialized.");
})();
