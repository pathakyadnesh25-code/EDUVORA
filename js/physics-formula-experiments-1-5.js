/* EDUVORA — Phase 1 Formula-by-Formula 3D Lab (Physics Chapters 1–5)
 * Each source formula becomes its own selectable experiment. Controls, calculated
 * output and the scene are bound to that selected formula. Three.js r170.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const packs = window.EDUVORA_LOCAL_CHAPTER_PACKS;
  const chapters = [
    ["units-and-measurements","Chapter 1 · Units and Measurements"],
    ["motion-in-a-straight-line","Chapter 2 · Motion in a Straight Line"],
    ["motion-in-a-plane","Chapter 3 · Motion in a Plane"],
    ["laws-of-motion","Chapter 4 · Laws of Motion"],
    ["work-energy-and-power","Chapter 5 · Work, Energy and Power"]
  ];
  const params = new URLSearchParams(location.search);
  const title = (params.get("chapterName") || params.get("catalogChapter") || document.querySelector("[data-learning-chapter-title]")?.textContent || "").toLowerCase();
  const slug = params.get("catalogChapter") || chapters.find(([key,label]) => title.includes(key.replaceAll("-"," ")) || title.includes(label.split("· ")[1].toLowerCase()))?.[0];
  if (!slug || !chapters.some(x => x[0] === slug)) return;

  const waitForPack = (attempt=0) => {
    if (window.EDUVORA_LOCAL_CHAPTER_PACKS?.[slug]?.formulas?.length) return init();
    if (attempt < 30) setTimeout(() => waitForPack(attempt+1), 150);
  };

  function init() {
    const pack = window.EDUVORA_LOCAL_CHAPTER_PACKS[slug];
    const panel = document.querySelector('[data-learning-panel="formulas"]');
    if (!panel || panel.querySelector("[data-formula-3d-lab]")) return;
    const formulas = pack.formulas.map((f,i)=>({id:slug+"-"+String(i+1).padStart(2,"0"),name:f[0],equation:f[1],note:f[2]||"",index:i}));
    const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const lab = document.createElement("section");
    lab.className="f3d-lab";
    lab.dataset.formula3dLab="";
    lab.innerHTML = `
      <header class="f3d-header"><div><span>EDUVORA · INTERACTIVE PHYSICS</span><h3>Formula-by-formula 3D experiment</h3><p>Choose an equation, change its physical variables and watch the live calculation and 3D model respond together.</p></div><strong>${formulas.length} FORMULAS</strong></header>
      <div class="f3d-picker"><label for="f3d-select">Select a formula</label><select id="f3d-select">${formulas.map((f,i)=>`<option value="${i}">${String(i+1).padStart(2,"0")} · ${esc(f.name)}</option>`).join("")}</select><div class="f3d-equation"><small>ACTIVE EQUATION</small><b data-f3d-equation></b><span data-f3d-note></span></div></div>
      <div class="f3d-main"><div class="f3d-view"><div class="f3d-view-tag">LIVE 3D MODEL · DRAG TO ROTATE · SCROLL TO ZOOM</div><div data-f3d-canvas></div><div class="f3d-scene-caption" data-f3d-caption></div></div>
      <aside class="f3d-controls"><div class="f3d-live-result"><small>LIVE CALCULATED VALUE</small><strong data-f3d-result>—</strong><span data-f3d-unit></span></div><div class="f3d-inputs" data-f3d-inputs></div><div class="f3d-meaning"><b>What changes in the model?</b><p data-f3d-meaning></p></div><div class="f3d-buttons"><button type="button" data-f3d-play>Pause animation</button><button type="button" data-f3d-reset>Reset values & view</button></div></aside></div>
      <footer class="f3d-footer">This is a learning simulation. Idealised assumptions are shown with each equation. Use touch-drag on mobile to rotate the model.</footer>`;
    const formulaList = panel.querySelector("[data-learning-formulas]");
    if (formulaList) formulaList.insertAdjacentElement("afterend",lab); else panel.appendChild(lab);

    const $ = s => lab.querySelector(s);
    const canvasHost=$("[data-f3d-canvas]");
    const scene=new THREE.Scene(); scene.background=new THREE.Color(0x091226); scene.fog=new THREE.Fog(0x091226,13,30);
    const camera=new THREE.PerspectiveCamera(43,1,.1,100); camera.position.set(0,2.3,9);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6)); renderer.outputColorSpace=THREE.SRGBColorSpace; canvasHost.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xc7dcff,0x18213d,2));
    const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(4,7,6);scene.add(key);
    const cyan=new THREE.PointLight(0x32d9ff,28,25);cyan.position.set(-4,2,4);scene.add(cyan);
    const root=new THREE.Group();scene.add(root);
    const mat=(color,metalness=.18,roughness=.3)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
    const movers=[]; let running=true, tick=0, drag=false,lastX=0,lastY=0,rx=0,ry=0,selected=0;
    const disposeRoot=()=>{while(root.children.length){const o=root.children.pop();o.traverse?.(n=>{n.geometry?.dispose();if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose());});}movers.length=0;};
    const box=(w,h,d,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);root.add(o);return o;};
    const sphere=(r,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),mat(c));o.position.set(x,y,z);root.add(o);return o;};
    const line=(pts,c=0x72ddff)=>{const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(...p))),new THREE.LineBasicMaterial({color:c}));root.add(o);return o;};
    const ring=(r,c,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,.035,9,80),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.2}));o.position.set(x,y,z);root.add(o);return o;};

    const configs = (f) => {
      const n=f.name.toLowerCase(), e=f.equation.toLowerCase(), c=chapters.findIndex(x=>x[0]===slug);
      if(c===0) return [{k:"x",label:"Measured value / length",v:5,min:.1,max:10,step:.1,unit:"m"},{k:"dx",label:"Absolute uncertainty",v:.1,min:0,max:1,step:.01,unit:"m"},{k:"factor",label:"Power / scale factor",v:2,min:0,max:5,step:.1,unit:""}];
      if(c===1) return [{k:"u",label:"Initial velocity",v:10,min:-20,max:30,step:.5,unit:"m/s"},{k:"a",label:"Acceleration",v:2,min:-10,max:10,step:.1,unit:"m/s²"},{k:"t",label:"Time",v:4,min:0,max:10,step:.1,unit:"s"}];
      if(c===2) return n.includes("projectile")||n.includes("range")||n.includes("height")||n.includes("flight")||n.includes("trajectory") ? [{k:"u",label:"Launch speed",v:20,min:1,max:50,step:.5,unit:"m/s"},{k:"theta",label:"Launch angle",v:45,min:0,max:90,step:1,unit:"°"},{k:"g",label:"Gravity",v:9.8,min:1,max:20,step:.1,unit:"m/s²"}] : [{k:"a",label:"Vector / speed magnitude",v:10,min:0,max:30,step:.5,unit:""},{k:"theta",label:"Direction / angle",v:45,min:0,max:360,step:1,unit:"°"},{k:"r",label:"Radius / second component",v:4,min:.2,max:15,step:.1,unit:"m"}];
      if(c===3) return [{k:"m",label:"Mass",v:5,min:.1,max:30,step:.1,unit:"kg"},{k:"a",label:"Acceleration",v:2,min:-10,max:10,step:.1,unit:"m/s²"},{k:"mu",label:"Friction coefficient / factor",v:.3,min:0,max:1.5,step:.01,unit:""}];
      return [{k:"m",label:"Mass",v:4,min:.1,max:30,step:.1,unit:"kg"},{k:"v",label:"Speed / displacement",v:5,min:0,max:30,step:.1,unit:"m/s"},{k:"factor",label:"Force / angle / spring factor",v:10,min:0,max:60,step:.5,unit:"N"}];
    };
    const values={};
    function calculate(f,p){
      const n=f.name.toLowerCase(),g=9.8;
      if(n.includes("projectile")||n.includes("range")||n.includes("maximum height")||n.includes("time of flight")||n.includes("time to maximum")){
        const u=p.u,th=p.theta*Math.PI/180,grav=p.g;
        if(n.includes("height"))return {v:u*u*Math.sin(th)**2/(2*grav),unit:"m"};
        if(n.includes("flight"))return {v:2*u*Math.sin(th)/grav,unit:"s"};
        if(n.includes("maximum")&&n.includes("time"))return {v:u*Math.sin(th)/grav,unit:"s"};
        if(n.includes("horizontal position"))return {v:u*Math.cos(th)*p.r,unit:"m"};
        return {v:u*u*Math.sin(2*th)/grav,unit:"m"};
      }
      if(n.includes("centripetal")||n.includes("circular force"))return {v:p.m*p.v*p.v/Math.max(.01,p.factor),unit:n.includes("force")?"N":"m/s²"};
      if(n.includes("vector magnitude"))return {v:Math.hypot(p.a*Math.cos(p.theta*Math.PI/180),p.a*Math.sin(p.theta*Math.PI/180)),unit:""};
      if(n.includes("component"))return {v:p.a*Math.cos(p.theta*Math.PI/180),unit:""};
      if(n.includes("newton")||n.includes("second law")||n.includes("net force"))return {v:p.m*p.a,unit:"N"};
      if(n.includes("momentum"))return {v:p.m*p.v,unit:"kg·m/s"};
      if(n.includes("impulse"))return {v:p.factor*p.v,unit:"N·s"};
      if(n.includes("friction"))return {v:p.mu*p.m*g,unit:"N"};
      if(n.includes("inclined"))return {v:p.m*g*Math.sin(p.theta*Math.PI/180),unit:"N"};
      if(n.includes("kinetic energy"))return {v:.5*p.m*p.v*p.v,unit:"J"};
      if(n.includes("potential energy")||n.includes("gravitational work"))return {v:p.m*g*p.v,unit:"J"};
      if(n.includes("spring"))return {v:.5*p.factor*p.v*p.v,unit:"J"};
      if(n.includes("power"))return {v:p.factor*p.v,unit:"W"};
      if(n.includes("work"))return {v:p.factor*p.v,unit:"J"};
      if(n.includes("speed")||n.includes("velocity"))return {v:p.u+p.a*p.t,unit:"m/s"};
      if(n.includes("acceleration"))return {v:p.a,unit:"m/s²"};
      if(n.includes("displacement")||n.includes("position"))return {v:p.u*p.t+.5*p.a*p.t*p.t,unit:"m"};
      if(n.includes("stopping time"))return {v:Math.abs(p.u/Math.max(.001,p.a)),unit:"s"};
      if(n.includes("stopping distance"))return {v:p.u*p.u/(2*Math.max(.001,Math.abs(p.a))),unit:"m"};
      if(n.includes("error")||n.includes("uncertainty"))return {v:p.x?100*p.dx/p.x:0,unit:"%"};
      if(n.includes("least count"))return {v:p.x/Math.max(1,p.factor),unit:"m"};
      if(n.includes("dimension"))return {v:p.factor,unit:"dimension index"};
      if(n.includes("average")&&n.includes("speed"))return {v:p.x/Math.max(.001,p.dx),unit:"m/s"};
      return {v:NaN,unit:"Formula-specific calculator mapping pending"};
    }
    function meaning(f,p){
      const n=f.name.toLowerCase();
      if(n.includes("projectile")||n.includes("range")||n.includes("height")||n.includes("flight"))return "Increase launch speed: the path becomes longer and higher. Change launch angle: the horizontal and vertical components redistribute. Gravity bends the path more strongly when increased.";
      if(n.includes("centripetal")||n.includes("circular"))return "Increasing speed increases inward acceleration/force strongly; increasing radius reduces centripetal acceleration for fixed speed. The moving object follows a circular path.";
      if(n.includes("friction"))return "The contact force arrow and opposing force scale with the coefficient and normal load. At zero coefficient, the friction arrow disappears.";
      if(n.includes("energy")||n.includes("work")||n.includes("power")||n.includes("spring"))return "The energy/work indicator changes with mass, speed or applied force. Doubling speed makes kinetic energy four times larger; power changes linearly with speed for fixed force.";
      if(n.includes("force")||n.includes("newton")||n.includes("momentum")||n.includes("impulse"))return "The object's motion trail and force/momentum indicators respond to the selected inputs. Increasing mass or acceleration increases the corresponding force or momentum.";
      if(n.includes("error")||n.includes("measurement")||n.includes("least count"))return "The measured bar, uncertainty band and scale marks update as the measurement and resolution change.";
      return "The selected formula owns this experiment. Change each input to see the live numerical output and the corresponding geometric scale, direction or motion update.";
    }
    let sceneRevision = 0;
    function buildScene(f,p){
      sceneRevision++;
      disposeRoot(); const c=chapters.findIndex(x=>x[0]===slug),n=f.name.toLowerCase();
      const intensity=Math.max(.15,Math.min(3,(Math.abs(p.v??p.x??p.a??p.m??1)/10)));
      const ground=box(7,.08,4,0x26365b,0,-1.55,0);ground.material.roughness=.9;
      if(c===0){
        const len=Math.max(.5,Math.min(5,(p.x||1)*.48));box(6,.12,.3,0x7486b8,0,-.6,0);
        for(let i=0;i<=30;i++){const x=-2.9+i*.193;line([[x,-.52,.18],[x,i%5===0?-.12:-.34,.18]],0xb9d6ff);}
        const bar=box(len,.34,.5,0xffc36d,-2.9+len/2,-.25,.35);const uncertainty=box(Math.max(.08,p.dx*.7),.48,.58,0x58dfff,bar.position.x+len/2+.08,-.25,.35);uncertainty.material.transparent=true;uncertainty.material.opacity=.42;
        ring(.5+intensity*.2,0x6ee7ff,0,1,0);movers.push(t=>bar.position.y=-.25+Math.sin(t*1.2)*.12);
      } else if(c===1){
        line([[-3,-1.2,0],[3,-1.2,0]],0x8ca2d8);const obj=sphere(.34,0x61ddff,-2.5,-.85,.2);
        const dist=Math.max(.2,Math.min(4,Math.abs((p.u*p.t+.5*p.a*p.t*p.t)/8)));const trail=line([[-2.5,-.85,.2],[ -2.5+dist,-.85,.2]],0xffc36d);
        const vector=line([[obj.position.x,-.4,.2],[obj.position.x+Math.sign(p.u+p.a*p.t)*Math.min(2,Math.abs(p.u+p.a*p.t)/8),-.4,.2]],0x5de5ba);
        movers.push(t=>{obj.position.x=-2.5+((t*.35)%1)*dist;});
        movers.push(t=>{trail.material.opacity=.35+.4*(.5+.5*Math.sin(t*2));});
      } else if(c===2){
        if(n.includes("projectile")||n.includes("range")||n.includes("height")||n.includes("flight")||n.includes("trajectory")){
          const th=p.theta*Math.PI/180, u=p.u, grav=p.g, T=2*u*Math.sin(th)/grav, pts=[];
          for(let i=0;i<=60;i++){const t=T*i/60;pts.push([u*Math.cos(th)*t/5,-1.25+(u*Math.sin(th)*t-.5*grav*t*t)/5,0]);}
          line(pts,0x65e5d7);const ball=sphere(.22,0xffc36d,pts[0][0],pts[0][1],.2);movers.push(t=>{const q=pts[Math.floor((t*.5%1)*60)];ball.position.set(q[0],q[1],.2);});
          line([[0,-1.3,0],[Math.max(.1,pts[60][0]),-1.3,0]],0x8799d5);
        } else {
          const th=p.theta*Math.PI/180, radius=Math.max(.5,Math.min(2.7,p.r*.25));ring(radius,0x60e1ee);const obj=sphere(.25,0xffc36d,Math.cos(th)*radius,Math.sin(th)*radius,0);
          const vec=line([[0,0,0],[Math.cos(th)*radius,Math.sin(th)*radius,0]],0xffc36d);movers.push(t=>{const a=th+t*.6;obj.position.set(Math.cos(a)*radius,Math.sin(a)*radius,0);vec.geometry.setFromPoints([new THREE.Vector3(0,0,0),obj.position]);});
        }
      } else if(c===3){
        const mass=sphere(.48,0x62dfff,-.8,-.8,0);const block=box(1.4,.65,1,0xffbd69,.8,-1,0);
        const force=Math.max(.1,Math.min(2.8,Math.abs(p.m*p.a)/10));const arrow=line([[1.55,-.7,0],[1.55+force,-.7,0]],0x64e6b6);
        ring(.8+Math.min(1,p.mu),0xffc36d,.8,-1,0);movers.push(t=>{block.position.x=.8+Math.sin(t*.8)*Math.min(1,Math.abs(p.a)/10);});
      } else {
        const mass=sphere(.48,0x64dcff,-1,-.85,0);const target=box(1.1,.9,.9,0xffc36d,1,-1,0);
        const extension=Math.max(.15,Math.min(2.4,Math.abs(p.v)/10));line([[-.5,-.85,0],[1-extension,-.85,0]],0x7ee7d5);
        ring(.55+extension*.2,0xa58aff,1,-.35,0);movers.push(t=>{target.position.y=-1+Math.sin(t*1.3)*Math.min(.45,extension*.2);});
        const energy=box(.24,.3+Math.min(1.6,intensity*.5),.24,0x6de4b7,2.4,-1,0);movers.push(t=>energy.scale.y=1+.15*Math.sin(t*2));
      }
      const glow=ring(2.8,0x5c6ec2,0,-1.48,-.2);glow.material.transparent=true;glow.material.opacity=.35;
    }
    function renderControls(f){
      const cfg=configs(f),p={};cfg.forEach(x=>{p[x.k]=values[x.k]??x.v;});
      $("[data-f3d-inputs]").innerHTML=cfg.map(x=>`<label class="f3d-control"><span>${esc(x.label)}</span><output data-out="${x.k}">${p[x.k].toFixed(x.step<1?2:1)} ${x.unit}</output><input type="range" data-key="${x.k}" min="${x.min}" max="${x.max}" step="${x.step}" value="${p[x.k]}"></label>`).join("");
      cfg.forEach(x=>$("[data-f3d-inputs]").querySelector('[data-key="'+x.k+'"]').addEventListener("input",e=>{values[x.k]=Number(e.target.value);update();}));
      update();
    }
    function update(){
      const f=formulas[selected],cfg=configs(f),p={};cfg.forEach(x=>p[x.k]=values[x.k]??x.v);
      cfg.forEach(x=>{const out=$('[data-out="'+x.k+'"]');if(out)out.textContent=p[x.k].toFixed(x.step<1?2:1)+" "+x.unit;});
      $("[data-f3d-equation]").textContent=f.equation;$("[data-f3d-note]").textContent=f.note;
      const result=calculate(f,p);$("[data-f3d-result]").textContent=Number.isFinite(result.v)?Number(result.v.toPrecision(5)).toString():"—";$("[data-f3d-unit]").textContent=result.unit;
      $("[data-f3d-meaning]").textContent=meaning(f,p);$("[data-f3d-caption]").textContent=f.name+" · "+f.equation;
      buildScene(f,p);
    }
    function selectFormula(i){selected=Math.max(0,Math.min(formulas.length-1,i));Object.keys(values).forEach(k=>delete values[k]);renderControls(formulas[selected]);}
    $("#f3d-select").addEventListener("change",e=>selectFormula(Number(e.target.value)));
    $("[data-f3d-play]").addEventListener("click",e=>{running=!running;e.currentTarget.textContent=running?"Pause animation":"Play animation";});
    $("[data-f3d-reset]").addEventListener("click",()=>{Object.keys(values).forEach(k=>delete values[k]);rx=ry=0;camera.position.set(0,2.3,9);renderControls(formulas[selected]);});
    renderer.domElement.style.touchAction="none";
    renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
    renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-lastX)*.006;rx+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
    ["pointerup","pointercancel","lostpointercapture"].forEach(n=>renderer.domElement.addEventListener(n,()=>drag=false));
    renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();camera.position.z=Math.max(4.5,Math.min(15,camera.position.z+e.deltaY*.008));},{passive:false});
    const resize=()=>{const w=canvasHost.clientWidth||640,h=canvasHost.clientHeight||380;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};new ResizeObserver(resize).observe(canvasHost);
    function frame(){requestAnimationFrame(frame);if(document.hidden)return;if(running)tick+=.016;root.rotation.x+=(rx-root.rotation.x)*.06;root.rotation.y+=(ry-root.rotation.y)*.06;movers.forEach(fn=>fn(tick));renderer.render(scene,camera);}
    if(params.get("physicsTest")==="1")window.__EDUVORA_PHASE1_TEST__={get sceneRevision(){return sceneRevision;}};
    selectFormula(0);resize();frame();
    window.addEventListener("pagehide",()=>{renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});},{once:true});
  }
  waitForPack();
})();
