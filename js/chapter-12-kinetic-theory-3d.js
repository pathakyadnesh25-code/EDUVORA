import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
  "use strict";
  const host=document.querySelector("[data-ev3d-studio]");
  if(!host||host.dataset.initialized==="chapter12")return;
  const params=new URLSearchParams(location.search);
  const context=()=>[params.get("chapterName"),params.get("catalogChapter"),document.querySelector("[data-learning-chapter-title]")?.textContent||""].join(" ").toLowerCase();
  const subject=(params.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
  const matches=()=>context().includes("kinetic theory")||(params.get("chapterNumber")==="12"&&subject.includes("physics"));
  function init(){
    if(!matches()||host.dataset.initialized==="chapter12")return;
    const view=host.querySelector("[data-ev3d-canvas]"),side=host.querySelector(".ev3d-side");
    if(!view||!side||!view.clientWidth)return;
    host.dataset.initialized="chapter12";host.classList.add("ev3d-kinetic-theme");
    const topics=[
      ["gas","Molecular motion in a container","PV = NkBT","Watch random molecular motion and change particle count, volume and temperature."],
      ["pressure","Pressure from wall collisions","P = ⅓ρcrms²","See momentum-transfer impacts and the pressure response."],
      ["rms","Root-mean-square speed","crms = √(3RT/M)","Change temperature and molar mass to change molecular speed."],
      ["distribution","Maxwell speed distribution","cmp &lt; cavg &lt; crms","Compare the speed distribution as temperature and molecular mass change."],
      ["energy","Average kinetic energy","⟨K⟩ = ³⁄₂kBT","Particle kinetic energy follows absolute temperature."],
      ["degrees","Degrees of freedom","U = (f/2)nRT","Explore translational and rotational energy modes."],
      ["meanfree","Mean free path","λ = kBT/(√2πd²P)","Change pressure, temperature and molecular diameter to see collision spacing."]
    ];
    const lessonSteps={
      gas:[["Molecules in random motion","Gas molecules move continuously and randomly in every direction.","गैस के अणु लगातार और अनियमित रूप से सभी दिशाओं में चलते रहते हैं।","The animated spheres are a tiny visual sample of the molecules in a gas."],["Effect of temperature","Increasing absolute temperature raises the average molecular speed and kinetic energy.","तापमान बढ़ने पर अणुओं की औसत चाल और गतिज ऊर्जा बढ़ती है।","Watch particle motion become faster as temperature rises."],["Effect of volume","Changing the container volume changes the available space and the number density for a fixed molecule count.","निश्चित अणु संख्या के लिए आयतन बदलने से उपलब्ध स्थान और संख्या घनत्व बदलता है।","The container dimensions respond to the volume control."]],
      pressure:[["Molecular collisions create pressure","Molecules transfer momentum to the container walls during collisions.","टक्कर के समय अणु पात्र की दीवारों को संवेग देते हैं।","The wall arrows represent the pressure effect of molecular impacts."],["Temperature and pressure","At fixed volume and particle count, faster molecules transfer momentum more rapidly as temperature increases.","निश्चित आयतन और अणु संख्या पर तापमान बढ़ने से अणुओं की चाल बढ़ती है।","Change temperature and observe the molecular speed and collision indicators."],["Pressure and density","More molecules per unit volume produce more frequent wall impacts.","प्रति इकाई आयतन अधिक अणु होने पर दीवारों से टक्कर अधिक बार होती है।","Use the pressure control to change the pressure indicator."]],
      rms:[["Root-mean-square speed","The RMS speed is the square root of the mean of the squares of molecular speeds.","RMS चाल, अणुओं की चालों के वर्गों के माध्य का वर्गमूल है।","crms = √(3RT/M)."],["Temperature dependence","RMS speed is proportional to the square root of absolute temperature.","RMS चाल, परम तापमान के वर्गमूल के समानुपाती होती है।","Increase T and the velocity arrows and particle motion respond."],["Molar-mass dependence","At the same temperature, heavier molecules have a lower RMS speed.","समान तापमान पर भारी अणुओं की RMS चाल कम होती है।","Increase M and observe the velocity indicators shorten."]],
      distribution:[["Not all molecules have one speed","A gas contains a distribution of molecular speeds, rather than a single common speed.","गैस के सभी अणुओं की चाल समान नहीं होती; चालों का वितरण होता है।","The curve represents the Maxwell speed distribution."],["Temperature shifts the curve","Increasing temperature broadens the distribution and shifts characteristic speeds higher.","तापमान बढ़ने पर वितरण फैलता है और अधिक चाल की ओर खिसकता है।","Change T and compare the curve and its three speed markers."],["Compare characteristic speeds","The most probable speed is less than the mean speed, which is less than the RMS speed.","सर्वाधिक संभावित चाल, औसत चाल से कम और औसत चाल RMS चाल से कम होती है।","cmp < cavg < crms."]],
      energy:[["Average translational kinetic energy","For an ideal gas, average translational kinetic energy per molecule is 3kBT/2.","आदर्श गैस के प्रति अणु की औसत स्थानांतरीय गतिज ऊर्जा 3kBT/2 होती है।","The glowing rings are a conceptual energy indicator."],["Temperature controls energy","Average translational kinetic energy is directly proportional to absolute temperature.","औसत स्थानांतरीय गतिज ऊर्जा परम तापमान के समानुपाती होती है।","Change T and watch molecular speed and energy indicators."],["Gas identity does not change the average","At equal temperature, all ideal-gas molecules have the same average translational kinetic energy.","समान तापमान पर सभी आदर्श गैस अणुओं की औसत स्थानांतरीय गतिज ऊर्जा समान होती है।","Molar mass changes speed, not average translational kinetic energy at fixed T."]],
      degrees:[["What is a degree of freedom?","A degree of freedom is an independent way a molecule can store energy.","स्वतंत्रता की डिग्री ऊर्जा संग्रह करने का एक स्वतंत्र तरीका है।","The rings represent active energy modes."],["Equipartition of energy","Each active quadratic degree contributes an average kBT/2 per molecule.","प्रत्येक सक्रिय quadratic degree प्रति अणु औसतन kBT/2 ऊर्जा देता है।","Change f to change the number of displayed energy-mode rings."],["Total internal energy","For f active degrees of freedom, U = (f/2)nRT.","f सक्रिय degrees के लिए U = (f/2)nRT होता है।","The live calculation updates with f and T."]],
      meanfree:[["Mean free path","Mean free path is the average distance a molecule travels between successive collisions.","औसत मुक्त पथ, लगातार दो टक्करों के बीच तय की गई औसत दूरी है।","The dashed guide represents a sample collision-free path."],["Pressure effect","At fixed temperature and molecular diameter, increasing pressure decreases mean free path.","निश्चित तापमान और अणु व्यास पर दबाव बढ़ने से औसत मुक्त पथ घटता है।","Increase P and the calculated mean free path decreases."],["Temperature and diameter","Mean free path increases with temperature and decreases with the square of molecular diameter at fixed pressure.","निश्चित दबाव पर तापमान बढ़ने से औसत मुक्त पथ बढ़ता है और अणु व्यास के वर्ग से घटता है।","Change T or d and watch the live mean-free-path result."]]
    };
    let lessonStep=0,lessonLanguage="en",lessonPlaying=true;
    function renderLesson(topic){
      const steps=lessonSteps[topic]||lessonSteps.gas;lessonStep=Math.min(lessonStep,steps.length-1);
      const step=steps[lessonStep],title=host.querySelector("[data-ev3d-title]"),explain=host.querySelector("[data-ev3d-explanation]"),key=host.querySelector("[data-ev3d-keypoint]"),count=host.querySelector("[data-ev3d-count]"),progress=host.querySelector("[data-ev3d-progress]");
      if(title)title.textContent=step[0];if(explain)explain.textContent=step[lessonLanguage==="en"?1:2];if(key)key.textContent=step[3];
      if(count)count.textContent="LESSON "+(lessonStep+1)+" / "+steps.length;if(progress)progress.style.width=((lessonStep+1)/steps.length*100)+"%";
      const prev=host.querySelector("[data-ev3d-prev]"),next=host.querySelector("[data-ev3d-next]");
      if(prev)prev.disabled=lessonStep===0;if(next)next.disabled=lessonStep===steps.length-1;
    }
    host.querySelector("[data-ev3d-prev]")?.addEventListener("click",()=>{lessonStep=Math.max(0,lessonStep-1);renderLesson($("[data-kt-topic]").value);});
    host.querySelector("[data-ev3d-next]")?.addEventListener("click",()=>{const steps=lessonSteps[$("[data-kt-topic]").value]||lessonSteps.gas;lessonStep=Math.min(steps.length-1,lessonStep+1);renderLesson($("[data-kt-topic]").value);});
    host.querySelector("[data-ev3d-lang]")?.addEventListener("click",e=>{lessonLanguage=lessonLanguage==="en"?"hi":"en";e.currentTarget.textContent=lessonLanguage==="en"?"हिन्दी":"English";renderLesson($("[data-kt-topic]").value);});
    host.querySelector("[data-ev3d-play]")?.addEventListener("click",e=>{lessonPlaying=!lessonPlaying;e.currentTarget.textContent=lessonPlaying?"Pause animation":"Play animation";});
    const controls=document.createElement("section");controls.className="ev3d-fluid-controls ev3d-kinetic-controls";
    controls.innerHTML='<div class="ev3d-fluid-intro"><b>KINETIC THEORY · INTERACTIVE 3D LAB</b><span>Adjust the gas parameters. The live calculation, molecular motion, density, collision spacing and speed distribution respond together.</span></div><label class="ev3d-fluid-field">Concept / 3D experiment<select data-kt-topic>'+topics.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join("")+'</select></label><label class="ev3d-fluid-field">Formula filter<select data-kt-filter>'+topics.map(t=>'<option value="'+t[0]+'">'+t[2]+'</option>').join("")+'</select></label><div class="ev3d-fluid-sliders"><label>Temperature T <output data-kt-t-o>300 K</output><input data-kt-t type="range" min="100" max="1200" step="10" value="300"></label><label>Molar mass M <output data-kt-m-o>28 g/mol</output><input data-kt-m type="range" min="2" max="100" step="1" value="28"></label><label>Particle count N (model) <output data-kt-n-o>60</output><input data-kt-n type="range" min="10" max="120" step="5" value="60"></label><label>Volume V <output data-kt-v-o>0.024 m³</output><input data-kt-v type="range" min="0.01" max="0.08" step="0.001" value="0.024"></label><label>Pressure P <output data-kt-p-o>101 kPa</output><input data-kt-p type="range" min="20" max="500" step="5" value="101"></label><label>Molecular diameter d <output data-kt-d-o>0.37 nm</output><input data-kt-d type="range" min="0.2" max="0.8" step="0.01" value="0.37"></label><label>Degrees of freedom f <output data-kt-f-o>3</output><input data-kt-f type="range" min="3" max="7" step="1" value="3"></label></div><div class="ev3d-fluid-equation"><small>LIVE FORMULA</small><b data-kt-formula></b><span data-kt-sub></span><strong data-kt-result></strong><em data-kt-note></em></div>';
    host.insertBefore(controls,host.firstChild);
    const $=s=>host.querySelector(s);
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x0e1d2b);
    const camera=new THREE.PerspectiveCamera(42,(view.clientWidth||640)/480,.1,100);camera.position.set(6,5.2,8);camera.lookAt(0,0,0);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setSize(view.clientWidth||640,480);renderer.domElement.style.cssText="display:block;width:100%;height:480px;touch-action:pan-y";view.prepend(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xdffcff,0x26304a,2));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(5,8,6);scene.add(light);
    const root=new THREE.Group();scene.add(root);
    const mat=(color,opacity=1,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.32,transparent:opacity<1,opacity,emissive});
    const glass=mat(0x9bdfff,.12),cyan=mat(0x49d9ef,1,0x073d4b),gold=mat(0xffc56d,1,0x50300a),pink=mat(0xff7ea9,1,0x481024),wall=mat(0x93a8bd,.8),white=mat(0xeaf5ff);
    let particles=[],impactMarkers=[],arrows=[],curve=null,anim=0,drag=false,lastX=0,lastY=0,rx=0,ry=0,currentPressure=101;
    const dynamicMaterials=[];function makeLineMaterial(color,options={}){const m=new THREE.LineBasicMaterial({color,...options});dynamicMaterials.push(m);return m;}function clear(){for(const o of [...root.children]){root.remove(o);o.traverse(x=>{x.geometry?.dispose();});}dynamicMaterials.splice(0).forEach(m=>m.dispose());particles=[];impactMarkers=[];arrows=[];curve=null;}
    function val(){return {T:+$("[data-kt-t]").value,M:+$("[data-kt-m]").value,N:+$("[data-kt-n]").value,V:+$("[data-kt-v]").value,P:+$("[data-kt-p]").value,d:+$("[data-kt-d]").value*1e-9,f:+$("[data-kt-f]").value};}
    function box(v){const scale=Math.cbrt(v.V/.024);return {x:2.8*scale,y:2.1*scale,z:2.3*scale};}
    function add(geo,material,x=0,y=0,z=0){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);root.add(o);return o;}
    function wireBox(b){const g=new THREE.BoxGeometry(b.x*2,b.y*2,b.z*2);const e=new THREE.EdgesGeometry(g);const l=new THREE.LineSegments(e,makeLineMaterial(0x76cfe3,{transparent:true,opacity:.75}));root.add(l);}
    function drawGas(v,topic){
      const b=box(v);wireBox(b);
      const radius=.045+Math.min(.045,Math.sqrt(v.T/1200)*.035);
      const visibleCount=Math.max(10,Math.min(120,Math.round(v.N*(v.P/101)*(300/v.T)*(.024/v.V))));
      for(let i=0;i<visibleCount;i++){
        const m=add(new THREE.SphereGeometry(radius,12,10),i%7===0?gold:(i%5===0?pink:cyan));
        m.position.set((Math.random()-.5)*b.x*1.8,(Math.random()-.5)*b.y*1.8,(Math.random()-.5)*b.z*1.8);
        const speed=Math.sqrt(v.T/300)*Math.sqrt(28/v.M);
        const dir=new THREE.Vector3(Math.sin(i*12.31),Math.cos(i*7.73),Math.sin(i*4.17+1)).normalize();
        particles.push({mesh:m,dir,speed,b});
      }
      if(topic==="pressure"){
        for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const arrow=new THREE.ArrowHelper(new THREE.Vector3(Math.cos(a),0,Math.sin(a)),new THREE.Vector3(Math.cos(a)*b.x*.98,0,Math.sin(a)*b.z*.98),.42,0xffbd70,.15,.1);root.add(arrow);arrows.push(arrow);}
        const wallPanel=add(new THREE.BoxGeometry(.08,b.y*1.6,b.z*1.6),wall,b.x,0,0);
      }
      if(topic==="meanfree"){
        const lambda=1.380649e-23*v.T/(Math.sqrt(2)*Math.PI*v.d*v.d*v.P*1000);
        const relative=Math.max(.18,Math.min(1.35,lambda/68e-9));
        const span=b.x*1.55*relative;
        const linePts=[new THREE.Vector3(-span,0,0),new THREE.Vector3(span,0,0)];
        const g=new THREE.BufferGeometry().setFromPoints(linePts);root.add(new THREE.Line(g,makeLineMaterial(0xffd07c,{dashSize:.12,gapSize:.08})));
        add(new THREE.SphereGeometry(.09,12,10),gold,-span,0,0);
        add(new THREE.SphereGeometry(.09,12,10),pink,span,0,0);
      }
    }
    function drawDistribution(v){
      const M=v.M/1000,R=8.314462618;
      const mp=Math.sqrt(2*R*v.T/M),avg=Math.sqrt(8*R*v.T/(Math.PI*M)),rms=Math.sqrt(3*R*v.T/M);
      const max=rms*2.7,pts=[];
      for(let i=0;i<=100;i++){const c=max*i/100;const a=4/Math.sqrt(Math.PI)*Math.pow(M/(2*R*v.T),1.5)*c*c*Math.exp(-M*c*c/(2*R*v.T));pts.push(new THREE.Vector3(-3.2+6.4*i/100,-1.5+a*950,0));}
      const geometry=new THREE.BufferGeometry().setFromPoints(pts);curve=new THREE.Line(geometry,makeLineMaterial(0x65e4d1,{linewidth:2}));root.add(curve);
      const base=add(new THREE.BoxGeometry(6.5,.025,.05),white,0,-1.52,0);
      [[mp,0xffbd70],[avg,0x73dfff],[rms,0xff7ea9]].forEach(([speed,color])=>{const x=-3.2+6.4*speed/max;const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,-1.5,.05),new THREE.Vector3(x,1.3,.05)]),makeLineMaterial(color));root.add(l);const dot=add(new THREE.SphereGeometry(.09,12,10),(color===0xffbd70?gold:(color===0x73dfff?cyan:pink)),x,-1.5,.08);});
      const b=box(v);wireBox({x:b.x*.55,y:b.y*.6,z:b.z*.5});
      for(let i=0;i<Math.min(28,v.N);i++){const m=add(new THREE.SphereGeometry(.035,10,8),i%2?cyan:gold,(Math.random()-.5)*3,(-1.1+Math.random()*2.2),.35);particles.push({mesh:m,dir:new THREE.Vector3(Math.random()-.5,Math.random()-.5,0).normalize(),speed:.2,b:{x:3.1,y:1.2,z:1}});}
    }
    function draw(v,topic){
      clear();
      if(topic==="distribution"){drawDistribution(v);return;}
      drawGas(v,topic);
      if(topic==="energy"||topic==="degrees"){
        const count=topic==="degrees"?v.f:3;
        for(let i=0;i<count;i++){const a=i/count*Math.PI*2;const ring=new THREE.Mesh(new THREE.TorusGeometry(.55+i*.16,.018,8,90),new THREE.MeshBasicMaterial({color:i%2?0xffbd70:0x77e5da,transparent:true,opacity:.8}));ring.position.set(0,0,0);ring.rotation.set(i*.55,a*.3,0);root.add(ring);}
      }
      if(topic==="rms"){for(let i=0;i<6;i++){const a=i*Math.PI/3;const start=new THREE.Vector3(0,0,0);const dir=new THREE.Vector3(Math.cos(a),Math.sin(a*.7),Math.sin(a)).normalize();const ar=new THREE.ArrowHelper(dir,start,1.2*Math.sqrt(v.T/300)*Math.sqrt(28/v.M),0xffc36d,.18,.12);root.add(ar);}}
    }
    function update(){
      const v=val(),topic=$("[data-kt-topic]").value;currentPressure=v.P;renderLesson(topic);
      $("[data-kt-t-o]").textContent=v.T+" K";$("[data-kt-m-o]").textContent=v.M+" g/mol";$("[data-kt-n-o]").textContent=v.N;$("[data-kt-v-o]").textContent=v.V.toFixed(3)+" m³";$("[data-kt-p-o]").textContent=v.P+" kPa";$("[data-kt-d-o]").textContent=(v.d*1e9).toFixed(2)+" nm";$("[data-kt-f-o]").textContent=v.f;
      const R=8.314462618,k=1.380649e-23,M=v.M/1000,m=M/6.02214076e23;
      const rms=Math.sqrt(3*R*v.T/M),avg=Math.sqrt(8*R*v.T/(Math.PI*M)),mp=Math.sqrt(2*R*v.T/M);
      const rho=(v.P*1000)*M/(R*v.T),pressure=rho*rms*rms/3;
      const lambda=k*v.T/(Math.sqrt(2)*Math.PI*v.d*v.d*v.P*1000);
      let formula="",sub="",result="",note="";
      if(topic==="gas"){formula="PV = NkBT";sub="P = "+v.P+" kPa, V = "+v.V.toFixed(3)+" m³, T = "+v.T+" K";result="Ideal-gas molecule count N = "+(v.P*1000*v.V/(k*v.T)).toExponential(3)+" molecules";note="The animated particles are a small visual sample of the much larger molecular population.";}
      if(topic==="pressure"){formula="P = ⅓ρcrms²";sub="ρ = "+rho.toFixed(3)+" kg/m³; crms = "+rms.toFixed(1)+" m/s";result="Kinetic-theory pressure = "+(pressure/1000).toFixed(1)+" kPa";note="The slider pressure sets the number density through the ideal-gas equation; pressure is also calculated from molecular motion.";}
      if(topic==="rms"){formula="crms = √(3RT/M)";sub="√(3 × 8.314 × "+v.T+" / "+M.toFixed(3)+")";result="RMS speed = "+rms.toFixed(1)+" m/s";note="At fixed temperature, lighter molecules move faster on average.";}
      if(topic==="distribution"){formula="cmp < cavg < crms";sub="cmp = "+mp.toFixed(1)+"; cavg = "+avg.toFixed(1)+"; crms = "+rms.toFixed(1)+" m/s";result="Most probable < mean < RMS speed";note="The curve shifts and broadens as T or M changes. Vertical markers show the three characteristic speeds.";}
      if(topic==="energy"){formula="⟨K⟩ = ³⁄₂kBT";sub="(3/2) × 1.380649×10⁻²³ × "+v.T;result="Average KE = "+(1.5*k*v.T).toExponential(3)+" J per molecule";note="Temperature controls average translational kinetic energy, independent of gas species.";}
      if(topic==="degrees"){formula="U = (f/2)nRT";sub="f = "+v.f+"; energy per molecule = (f/2)kBT";result="Average molecular energy = "+(v.f/2*k*v.T).toExponential(3)+" J";note="Each active quadratic degree contributes ½kBT per molecule.";}
      if(topic==="meanfree"){formula="λ = kBT/(√2πd²P)";sub="T = "+v.T+" K; d = "+(v.d*1e9).toFixed(2)+" nm; P = "+v.P+" kPa";result="Mean free path = "+(lambda*1e9).toFixed(2)+" nm";note="Higher pressure shortens the mean free path; higher temperature lengthens it at fixed pressure.";}
      $("[data-kt-formula]").textContent=formula;$("[data-kt-sub]").textContent=sub;$("[data-kt-result]").textContent=result;$("[data-kt-note]").textContent=note;
      draw(v,topic);
    }
    $("[data-kt-topic]").addEventListener("change",e=>{lessonStep=0;$("[data-kt-filter]").value=e.target.value;update();});
    $("[data-kt-filter]").addEventListener("change",e=>{lessonStep=0;$("[data-kt-topic]").value=e.target.value;update();});
    host.querySelectorAll(".ev3d-kinetic-controls input").forEach(el=>el.addEventListener("input",update));
    renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
    renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-lastX)*.006;rx+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
    ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>renderer.domElement.addEventListener(ev,()=>drag=false));
    function resize(){const w=view.clientWidth||640,h=480;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    const ro=new ResizeObserver(resize);ro.observe(view);
    let raf=0,last=0;
    function animate(now){raf=requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000||.016);last=now;anim+=dt;root.rotation.y+=(ry-root.rotation.y)*.06;root.rotation.x+=(rx-root.rotation.x)*.06;
      particles.forEach(p=>{const q=p.mesh.position;if(lessonPlaying)p.mesh.position.addScaledVector(p.dir,p.speed*dt*1.8);["x","y","z"].forEach(axis=>{const lim=p.b[axis];if(Math.abs(q[axis])>lim){q[axis]=Math.sign(q[axis])*lim;p.dir[axis]*=-1;}});});
      arrows.forEach(a=>{a.setLength((.35+.15*Math.sin(anim*4))*Math.min(2.2,Math.max(.45,currentPressure/101)),.12,.08);});renderer.render(scene,camera);}
    update();resize();raf=requestAnimationFrame(animate);
    const cleanup=()=>{cancelAnimationFrame(raf);ro.disconnect();renderer.dispose();clear();};window.addEventListener("pagehide",cleanup,{once:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{init();const title=document.querySelector("[data-learning-chapter-title]");if(title)new MutationObserver(()=>init()).observe(title,{childList:true,subtree:true,characterData:true});},{once:true});
  else {init();const title=document.querySelector("[data-learning-chapter-title]");if(title)new MutationObserver(()=>init()).observe(title,{childList:true,subtree:true,characterData:true});}
  window.addEventListener("load",init,{once:true});
})();