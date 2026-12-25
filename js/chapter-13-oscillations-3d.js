import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
  "use strict";
  const host=document.querySelector("[data-ev3d-studio]");
  if(!host||host.dataset.initialized==="chapter13")return;
  const params=new URLSearchParams(location.search);
  const titleNode=document.querySelector("[data-learning-chapter-title]");
  const subject=(params.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
  const matches=()=>[params.get("chapterName"),params.get("catalogChapter"),titleNode?.textContent].join(" ").toLowerCase().includes("oscillation")||(params.get("chapterNumber")==="13"&&subject.includes("physics"));
  function init(){
    if(!matches()||host.dataset.initialized==="chapter13")return;
    const view=host.querySelector("[data-ev3d-canvas]"),side=host.querySelector(".ev3d-side");
    if(!view||!side||!view.clientWidth)return;
    host.dataset.initialized="chapter13";host.classList.add("ev3d-osc-theme");
    const topics=[
      ["spring","Mass–spring oscillator","T = 2π√(m/k)"],
      ["pendulum","Simple pendulum","T = 2π√(L/g)"],
      ["projection","Circular motion projection","x = A cos(ωt + φ)"],
      ["energy","Energy exchange in SHM","E = ½kA²"],
      ["velocity","Velocity and acceleration","vmax = Aω; amax = Aω²"],
      ["damping","Damped oscillations","A(t) = A₀e^(−bt/2m)"],
      ["springs","Springs in series and parallel","keq(series), keq(parallel)"],
      ["resonance","Forced oscillation and resonance","ωd ≈ ω₀"]
    ];
    const steps={
      spring:[["Restoring force","Displacing the mass stretches or compresses the spring. The spring exerts a restoring force F = −kx.","द्रव्यमान को खिसकाने पर स्प्रिंग पुनर्स्थापन बल F = −kx लगाता है।","Move the mass slider and watch the spring extension and oscillation rate change."],["Natural frequency","Newton's law gives ω = √(k/m), so T = 2π√(m/k).","ω = √(k/m), इसलिए T = 2π√(m/k)।","A stiffer spring oscillates faster; a heavier mass oscillates more slowly."],["Energy exchange","Kinetic and spring potential energy exchange while total energy remains constant in ideal SHM.","आदर्श SHM में गतिज और स्प्रिंग स्थितिज ऊर्जा बदलती रहती हैं, कुल ऊर्जा स्थिर रहती है।","Watch the live energy bars as the mass moves."]],
      pendulum:[["Restoring torque","Gravity provides a restoring torque when the bob is displaced from its lowest equilibrium position.","Bob को संतुलन से हटाने पर गुरुत्व पुनर्स्थापन torque देता है।","The pendulum swings about its equilibrium position."],["Small-angle approximation","For small θ in radians, sin θ ≈ θ and the motion is approximately SHM.","छोटे θ (radian) के लिए sin θ ≈ θ और गति लगभग SHM होती है।","The small-angle model is an approximation, not exact at large amplitudes."],["Length and gravity","The period is T = 2π√(L/g), independent of bob mass for small oscillations.","T = 2π√(L/g), छोटे दोलनों में bob के द्रव्यमान से स्वतंत्र।","Change length or g to see the period and swing rate respond."]],
      projection:[["Uniform circular motion","The projection of a point moving uniformly on a circle performs simple harmonic motion along a diameter.","वृत्त पर समान चाल से चलता बिंदु व्यास पर SHM का projection देता है।","The rotating point and its projected position are shown together."],["Sinusoidal displacement","The projected coordinate is x = A cos(ωt + φ).","Projection का विस्थापन x = A cos(ωt + φ) है।","Amplitude sets the circle radius and maximum displacement."],["Phase","Initial phase φ sets the starting position and direction of motion.","प्रारंभिक phase φ प्रारंभिक स्थिति और गति की दिशा तय करता है।","Adjust phase and watch the projection start at a different point."]],
      energy:[["Potential energy","Spring potential energy is U = ½kx², measured from equilibrium.","स्प्रिंग स्थितिज ऊर्जा U = ½kx² है।","Potential energy is largest at the turning points."],["Kinetic energy","K = ½m v² = ½k(A² − x²).","K = ½mv² = ½k(A² − x²)।","Kinetic energy is largest at the mean position."],["Conservation","For ideal undamped motion, K + U = E = ½kA².","आदर्श undamped गति में K + U = E = ½kA²।","The energy bars trade height while total energy stays fixed."]],
      velocity:[["Velocity","For x = A cos(ωt + φ), v = −Aω sin(ωt + φ).","x = A cos(ωt + φ) के लिए v = −Aω sin(ωt + φ)।","Velocity is zero at the extremes and maximum at equilibrium."],["Acceleration","Acceleration is a = −ω²x and points towards equilibrium.","त्वरण a = −ω²x है और संतुलन की ओर होता है।","The acceleration arrow reverses when the mass crosses equilibrium."],["Extremes and mean","vmax = Aω at x = 0; amax = Aω² at x = ±A.","x=0 पर vmax=Aω; x=±A पर amax=Aω²।","Compare the live values while changing amplitude and frequency."]],
      damping:[["Energy loss","Damping removes mechanical energy, so successive oscillations become smaller.","Damping से ऊर्जा घटती है और क्रमिक दोलनों का आयाम कम होता है।","The amplitude envelope shrinks with time."],["Exponential envelope","For an underdamped viscous oscillator, A(t) = A₀e^(−bt/2m).","Underdamped viscous oscillator के लिए A(t)=A₀e^(−bt/2m)।","Increase damping to make the envelope decay faster."],["Damped motion","The oscillator continues to move while its amplitude decays.","आयाम घटने के साथ oscillator चलता रहता है।","The damping slider changes both the envelope and the visible motion."]],
      springs:[["Parallel springs","In parallel, both springs have the same extension and their forces add: keq = k₁ + k₂.","Parallel में दोनों springs का extension समान और बल जुड़ते हैं: keq=k₁+k₂।","Change k₂ to see the combined stiffness."],["Series springs","In series, the same force acts through both springs: 1/keq = 1/k₁ + 1/k₂.","Series में दोनों springs में समान बल: 1/keq=1/k₁+1/k₂।","Series combination is softer than either spring alone."],["Period comparison","Use the effective spring constant in T = 2π√(m/keq).","T = 2π√(m/keq) में effective spring constant रखें।","The live period compares series and parallel combinations."]],
      resonance:[["Driving force","An external periodic force drives the oscillator at angular frequency ωd.","बाहरी आवर्ती बल oscillator को ωd आवृत्ति से चलाता है।","The forcing frequency control changes the response."],["Near resonance","The response becomes large when the driving frequency approaches the natural frequency.","Driving frequency प्राकृतिक आवृत्ति के पास आने पर response बढ़ता है।","Watch the amplitude indicator peak near resonance."],["Damping limits response","Damping limits the resonant amplitude and broadens the response peak.","Damping resonance amplitude को सीमित करता है और peak को चौड़ा करता है।","Increase damping to reduce the peak response."]]
    };
    let lessonStep=0,language="en",playing=true,time=0,drag=false,lastX=0,lastY=0,rx=0,ry=0;
    function lesson(topic){const s=steps[topic]||steps.spring;lessonStep=Math.min(lessonStep,s.length-1);const q=s[lessonStep];host.querySelector("[data-ev3d-title]").textContent=q[0];host.querySelector("[data-ev3d-explanation]").textContent=q[language==="en"?1:2];host.querySelector("[data-ev3d-keypoint]").textContent=q[3];host.querySelector("[data-ev3d-count]").textContent="LESSON "+(lessonStep+1)+" / "+s.length;host.querySelector("[data-ev3d-progress]").style.width=((lessonStep+1)/s.length*100)+"%";host.querySelector("[data-ev3d-prev]").disabled=lessonStep===0;host.querySelector("[data-ev3d-next]").disabled=lessonStep===s.length-1;}
    const controls=document.createElement("section");controls.className="ev3d-osc-controls";
    controls.innerHTML='<div class="ev3d-osc-intro"><b>OSCILLATIONS · INTERACTIVE 3D LAB</b><span>Change the physical parameters. The motion, model geometry, graph and live equations respond together.</span></div><label class="ev3d-osc-field">3D experiment / concept<select data-osc-topic>'+topics.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join("")+'</select></label><label class="ev3d-osc-field">Formula filter<select data-osc-filter>'+topics.map(t=>'<option value="'+t[0]+'">'+t[2]+'</option>').join("")+'</select></label><div class="ev3d-osc-grid"><label>Amplitude A <output data-osc-a-o>0.50 m</output><input data-osc-a type="range" min=".1" max="1.5" step=".05" value=".5"></label><label>Mass m <output data-osc-m-o>1.00 kg</output><input data-osc-m type="range" min=".2" max="5" step=".1" value="1"></label><label>Spring constant k <output data-osc-k-o>20 N/m</output><input data-osc-k type="range" min="2" max="100" step="1" value="20"></label><label>Pendulum length L <output data-osc-l-o>1.00 m</output><input data-osc-l type="range" min=".2" max="3" step=".05" value="1"></label><label>Gravity g <output data-osc-g-o>9.81 m/s²</output><input data-osc-g type="range" min="1" max="20" step=".1" value="9.81"></label><label>Phase φ <output data-osc-p-o>0°</output><input data-osc-p type="range" min="0" max="360" step="5" value="0"></label><label>Damping b <output data-osc-b-o>0.20 kg/s</output><input data-osc-b type="range" min="0" max="4" step=".05" value=".2"></label><label>Drive frequency fd <output data-osc-f-o>0.70 Hz</output><input data-osc-f type="range" min=".1" max="3" step=".05" value=".7"></label><label>Second spring k₂ <output data-osc-k2-o>30 N/m</output><input data-osc-k2 type="range" min="2" max="100" step="1" value="30"></label></div><div class="ev3d-osc-equation"><small>LIVE FORMULA & CALCULATION</small><b data-osc-formula></b><span data-osc-sub></span><strong data-osc-result></strong><em data-osc-note></em></div><div class="ev3d-osc-graph"><b>LIVE SHM DISPLACEMENT GRAPH</b><canvas data-osc-graph width="900" height="220"></canvas></div>';
    host.insertBefore(controls,host.firstChild);
    const $=s=>host.querySelector(s);
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x111326);
    const camera=new THREE.PerspectiveCamera(42,(view.clientWidth||640)/480,.1,100);camera.position.set(5,3.8,8);camera.lookAt(0,0,0);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.setSize(view.clientWidth||640,480);renderer.domElement.style.cssText="display:block;width:100%;height:480px;touch-action:pan-y";view.prepend(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xe5e6ff,0x29243c,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(5,8,6);scene.add(light);
    const root=new THREE.Group();scene.add(root);
    const mat=(c,metal=.15,rough=.35)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
    const gold=mat(0xffc36b,.45),cyan=mat(0x62dff2,.35),pink=mat(0xff77ad,.25),dark=mat(0x6d7d9d,.7),glow=mat(0x8c83ff,.2);
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(.2,32,24),gold);root.add(sphere);
    const anchor=new THREE.Mesh(new THREE.BoxGeometry(1.1,.12,.35),dark);anchor.position.set(0,2.25,0);root.add(anchor);
    const spring=new THREE.Group();root.add(spring);
    const rail=new THREE.Mesh(new THREE.BoxGeometry(6,.06,.35),dark);rail.position.set(0,-1.65,0);root.add(rail);
    const pendulum=new THREE.Group();root.add(pendulum);
    const pivot=new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),cyan);pivot.position.set(0,1.8,0);pendulum.add(pivot);
    const bob=new THREE.Mesh(new THREE.SphereGeometry(.18,28,20),pink);pendulum.add(bob);
    const stringGeo=new THREE.BufferGeometry();const string=new THREE.Line(stringGeo,new THREE.LineBasicMaterial({color:0xe4e8ff}));pendulum.add(string);
    const circle=new THREE.Mesh(new THREE.TorusGeometry(1,.018,8,100),glow);circle.position.set(0,.1,-.8);root.add(circle);
    const projection=new THREE.Mesh(new THREE.SphereGeometry(.09,18,12),cyan);root.add(projection);
    const energyGroup=new THREE.Group();root.add(energyGroup);
    const driveBob=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),gold);root.add(driveBob);
    const springMat=new THREE.MeshStandardMaterial({color:0x70dff0,metalness:.65,roughness:.25});
    function read(){return {A:+$("[data-osc-a]").value,m:+$("[data-osc-m]").value,k:+$("[data-osc-k]").value,L:+$("[data-osc-l]").value,g:+$("[data-osc-g]").value,phi:+$("[data-osc-p]").value*Math.PI/180,b:+$("[data-osc-b]").value,fd:+$("[data-osc-f]").value,k2:+$("[data-osc-k2]").value};}
    function coil(length,turns=12){const pts=[];for(let i=0;i<=turns*18;i++){const u=i/(turns*18),a=u*turns*Math.PI*2;pts.push(new THREE.Vector3(.16*Math.cos(a),-u*length,.16*Math.sin(a)));}return new THREE.CatmullRomCurve3(pts);}
    let springLine=null,energyBars=[];
    let currentSpringLength=0;function rebuildSpring(length){if(springLine&&Math.abs(length-currentSpringLength)<.025)return;if(springLine){spring.remove(springLine);springLine.geometry.dispose();}currentSpringLength=length;springLine=new THREE.Mesh(new THREE.TubeGeometry(coil(length),240,.025,8,false),springMat);spring.add(springLine);}
    function rebuildEnergy(){energyGroup.clear();energyBars=[];for(let i=0;i<2;i++){const mesh=new THREE.Mesh(new THREE.BoxGeometry(.36,1,.18),i?pink:cyan);mesh.position.set(i?-.35:.35,-.8,0);energyGroup.add(mesh);energyBars.push(mesh);}const base=new THREE.Mesh(new THREE.BoxGeometry(1.2,.05,.25),dark);base.position.set(0,-1.32,0);energyGroup.add(base);}
    rebuildSpring(2);rebuildEnergy();
    function drawGraph(v,omega,topic){const c=$("[data-osc-graph]"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.fillStyle="#10182c";ctx.fillRect(0,0,w,h);ctx.strokeStyle="rgba(255,255,255,.16)";ctx.lineWidth=1;for(let i=0;i<=8;i++){const x=i*w/8;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();ctx.strokeStyle="#67dff1";ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=w;i++){const t=i/w*2*Math.PI*2,x=i,y=h/2-v.A*Math.cos(2*Math.PI*2*i/w+v.phi)/1.7*h/2;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();ctx.fillStyle="#ffc36b";ctx.font="18px sans-serif";ctx.fillText("x(t) = A cos(ωt + φ)",18,25);}
    function update(){
      const v=read(),topic=$("[data-osc-topic]").value,omega=Math.sqrt(v.k/v.m),period=2*Math.PI/omega,pendPeriod=2*Math.PI*Math.sqrt(v.L/v.g),t=time;
      const phase=omega*t+v.phi,x=v.A*Math.cos(phase),vel=-v.A*omega*Math.sin(phase),acc=-omega*omega*x;
      const decay=Math.exp(-v.b*t/(2*v.m)),xd=x*decay;
      const ratio=v.fd/(omega/(2*Math.PI)),resAmp=v.A/Math.sqrt(Math.pow(1-ratio*ratio,2)+Math.pow((v.b*2*Math.PI*v.fd)/(v.m*omega*omega),2)+.0001);
      const outputs=[["a",v.A.toFixed(2)+" m"],["m",v.m.toFixed(2)+" kg"],["k",v.k+" N/m"],["l",v.L.toFixed(2)+" m"],["g",v.g.toFixed(2)+" m/s²"],["p",Math.round(v.phi*180/Math.PI)+"°"],["b",v.b.toFixed(2)+" kg/s"],["f",v.fd.toFixed(2)+" Hz"],["k2",v.k2+" N/m"]];
      outputs.forEach(([n,s])=>{$("[data-osc-"+n+"-o]").textContent=s;});
      const kpar=v.k+v.k2,kser=v.k*v.k2/(v.k+v.k2);
      let formula="x = A cos(ωt + φ)",sub="ω = √(k/m) = "+omega.toFixed(3)+" rad/s; t = "+t.toFixed(2)+" s",result="x = "+xd.toFixed(3)+" m · v = "+vel.toFixed(3)+" m/s · a = "+acc.toFixed(3)+" m/s²",note="The mass position, spring extension and graph follow the selected amplitude, mass, stiffness and phase.";
      if(topic==="pendulum"){formula="T = 2π√(L/g)";sub="2π√("+v.L.toFixed(2)+" / "+v.g.toFixed(2)+")";result="Pendulum period = "+pendPeriod.toFixed(3)+" s · frequency = "+(1/pendPeriod).toFixed(3)+" Hz";note="Small-angle approximation. Bob mass does not appear in the period formula.";}
      if(topic==="projection"){formula="x = A cos(ωt + φ)";sub="A = "+v.A.toFixed(2)+" m; phase = "+(v.phi*180/Math.PI).toFixed(0)+"°";result="Projected displacement = "+xd.toFixed(3)+" m";note="Projection of uniform circular motion onto a diameter is SHM.";}
      if(topic==="energy"){const U=.5*v.k*x*x,K=.5*v.k*(v.A*v.A-x*x),E=.5*v.k*v.A*v.A;formula="E = K + U = ½kA²";sub="U = ½kx²; K = ½k(A² − x²)";result="K = "+K.toFixed(3)+" J · U = "+U.toFixed(3)+" J · E = "+E.toFixed(3)+" J";note="Ideal undamped energy is conserved; displayed bars show instantaneous K and U.";}
      if(topic==="velocity"){formula="vmax = Aω; amax = Aω²";sub="A = "+v.A+" m; ω = "+omega.toFixed(3)+" rad/s";result="vmax = "+(v.A*omega).toFixed(3)+" m/s · amax = "+(v.A*omega*omega).toFixed(3)+" m/s²";note="At equilibrium speed is maximum; at extremes acceleration magnitude is maximum.";}
      if(topic==="damping"){formula="A(t) = A₀e^(−bt/2m)";sub="A(t) = "+v.A+" × e^(−"+v.b+" × "+t.toFixed(2)+" / (2 × "+v.m+"))";result="Damped amplitude = "+(v.A*decay).toFixed(3)+" m";note="Underdamped illustrative envelope; the exact damped angular frequency differs slightly from the undamped value.";}
      if(topic==="springs"){formula="kparallel = k₁+k₂; kseries = k₁k₂/(k₁+k₂)";sub="k₁ = "+v.k+" N/m; k₂ = "+v.k2+" N/m";result="Parallel = "+kpar.toFixed(2)+" N/m · Series = "+kser.toFixed(2)+" N/m";note="The two effective stiffnesses are compared using the same oscillating mass.";}
      if(topic==="resonance"){formula="ωd ≈ ω₀";sub="f₀ = "+(omega/(2*Math.PI)).toFixed(3)+" Hz; fd = "+v.fd.toFixed(2)+" Hz";result="Relative steady-state amplitude indicator = "+Math.min(10,resAmp).toFixed(2);note="Illustrative driven-oscillator response; damping controls the resonance peak.";}
      $("[data-osc-formula]").textContent=formula;$("[data-osc-sub]").textContent=sub;$("[data-osc-result]").textContent=result;$("[data-osc-note]").textContent=note;
      const springX=topic==="spring"||topic==="energy"||topic==="velocity"||topic==="damping"?xd: x;
      sphere.position.set(springX,-.15,0);const length=Math.max(.65,2.0-springX*.65);rebuildSpring(length);
      const theta=Math.min(.8,Math.max(-.8,(v.A/1.5)*Math.sin(2*Math.PI*t/pendPeriod+v.phi)));
      const bobX=Math.sin(theta)*Math.min(2.4,v.L*1.4),bobY=1.8-Math.cos(theta)*Math.min(2.4,v.L*1.4);
      bob.position.set(bobX,bobY,0);string.geometry.dispose();string.geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,1.8,0),new THREE.Vector3(bobX,bobY,0)]);
      projection.position.set(Math.cos(phase),.1,-.8);circle.scale.setScalar(Math.max(.35,v.A));
      driveBob.position.set(2.5,Math.sin(2*Math.PI*v.fd*t)*Math.min(1.2,resAmp*.15),.1);
      energyBars[0].scale.y=Math.max(.04,K/(.5*v.k*v.A*v.A));energyBars[1].scale.y=Math.max(.04,U/(.5*v.k*v.A*v.A));energyBars[0].position.y=-1.3+energyBars[0].scale.y*.5;energyBars[1].position.y=-1.3+energyBars[1].scale.y*.5;
      pendulum.visible=topic==="pendulum";circle.visible=topic==="projection";projection.visible=topic==="projection";energyGroup.visible=topic==="energy";driveBob.visible=topic==="resonance";spring.visible=topic!=="pendulum"&&topic!=="projection"&&topic!=="resonance";
      anchor.visible=spring.visible;sphere.visible=spring.visible;
      if(topic==="springs"){const effective=kpar;rebuildSpring(Math.max(.7,2.2-effective/70));}
    }
    function refresh(){update();const v=read();drawGraph(v,Math.sqrt(v.k/v.m),$("[data-osc-topic]").value);}
    function setTopic(topic){$("[data-osc-topic]").value=topic;$("[data-osc-filter]").value=topic;lessonStep=0;lesson(topic);refresh();}
    $("[data-osc-topic]").addEventListener("change",e=>setTopic(e.target.value));$("[data-osc-filter]").addEventListener("change",e=>setTopic(e.target.value));
    host.querySelectorAll(".ev3d-osc-controls input").forEach(el=>el.addEventListener("input",refresh));
    host.querySelector("[data-ev3d-prev]").addEventListener("click",()=>{lessonStep=Math.max(0,lessonStep-1);lesson($("[data-osc-topic]").value);});
    host.querySelector("[data-ev3d-next]").addEventListener("click",()=>{lessonStep=Math.min(2,lessonStep+1);lesson($("[data-osc-topic]").value);});
    host.querySelector("[data-ev3d-lang]").addEventListener("click",e=>{language=language==="en"?"hi":"en";e.currentTarget.textContent=language==="en"?"हिन्दी":"English";lesson($("[data-osc-topic]").value);});
    host.querySelector("[data-ev3d-play]").addEventListener("click",e=>{playing=!playing;e.currentTarget.textContent=playing?"Pause animation":"Play animation";});
    host.querySelector("[data-ev3d-reset]").addEventListener("click",()=>{time=0;rx=0;ry=0;root.rotation.set(0,0,0);});
    renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
    renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-lastX)*.006;rx+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
    ["pointerup","pointercancel","lostpointercapture"].forEach(e=>renderer.domElement.addEventListener(e,()=>drag=false));
    function resize(){const w=view.clientWidth||640;camera.aspect=w/480;camera.updateProjectionMatrix();renderer.setSize(w,480);}
    const ro=new ResizeObserver(resize);ro.observe(view);
    let raf=0,last=0;
    function animate(now){raf=requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000||.016);last=now;if(playing)time+=dt;root.rotation.x+=(rx-root.rotation.x)*.06;root.rotation.y+=(ry-root.rotation.y)*.06;update();renderer.render(scene,camera);}
    lesson("spring");refresh();resize();raf=requestAnimationFrame(animate);
    const cleanup=()=>{cancelAnimationFrame(raf);ro.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});};
    window.addEventListener("pagehide",cleanup,{once:true});
  }
  function schedule(){init();if(!host.dataset.initialized)requestAnimationFrame(schedule);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",schedule,{once:true});else schedule();
  if(titleNode)new MutationObserver(()=>{if(!host.dataset.initialized)init();}).observe(titleNode,{childList:true,subtree:true,characterData:true});
})();
