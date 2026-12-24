/* EDUVORA Chapter 04 — Laws of Motion: dedicated interactive 3D lab */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "true") return;
  const params = new URLSearchParams(location.search);
  const title = document.querySelector("[data-learning-chapter-title]")?.textContent || "";
  const subject = params.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || "";
  const context = [params.get("chapterName"), params.get("catalogChapter"), title].filter(Boolean).join(" ").toLowerCase();
  const isChapterFourPhysics = params.get("chapterNumber") === "4" && /physics/i.test(subject);
  if (!isChapterFourPhysics && !/(laws?[-\s]+of[-\s]+motion|newton)/.test(context)) return;
  const canvas = host.querySelector("[data-ev3d-canvas]");
  if (!canvas) return;
  host.dataset.initialized = "chapter4";
  host.classList.add("ev3d-laws-theme");
  const $ = s => host.querySelector(s);
  const lab = document.createElement("div");
  lab.className = "ev3d-laws-lab";
  lab.innerHTML = '<strong>LIVE FORCE LAB</strong><label>Model<select data-model><option value="second">Newton second law</option><option value="components">Angled force components</option><option value="friction">Friction</option><option value="third">Newton third law</option></select></label><label>Force <output data-fout>20 N</output><input data-force type="range" min="0" max="100" value="20"></label><label>Mass <output data-mout>5 kg</output><input data-mass type="range" min="1" max="20" step=".5" value="5"></label><label>Angle <output data-aout>30°</output><input data-angle type="range" min="0" max="90" value="30"></label><label>Friction coefficient <output data-muout>0.20</output><input data-mu type="range" min="0" max="1" step=".01" value=".2"></label><div class="ev3d-laws-equation"><small>LIVE FORMULA</small><b data-formula>ΣF = ma</b><span data-sub>20 N = 5 kg × a</span><strong data-result>a = 4.00 m/s²</strong></div>';
  const side = $(".ev3d-side");
  side.insertBefore(lab, side.querySelector(".ev3d-controls"));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
  camera.position.set(5, 4, 7); camera.lookAt(0, .3, 0);
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc8eaff,0x18213c,2));
  const light = new THREE.DirectionalLight(0xffffff,2.4); light.position.set(4,7,5); scene.add(light);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12,8),new THREE.MeshStandardMaterial({color:0x142b3b,roughness:.9}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.45; scene.add(floor);
  const grid = new THREE.GridHelper(12,24,0x42cbd4,0x29445b); grid.position.y=-.44; scene.add(grid);
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.3,1,1.1),new THREE.MeshStandardMaterial({color:0x28b9c8,metalness:.25,roughness:.28}));
  block.position.y=.15; scene.add(block);
  const partner = new THREE.Mesh(new THREE.BoxGeometry(1.2,1,1.1),new THREE.MeshStandardMaterial({color:0xffbd69}));
  partner.position.set(-2,.15,0); scene.add(partner);
  function arrow(color,dir,origin,len){const a=new THREE.ArrowHelper(dir,origin,len,color,.22,.12);scene.add(a);return a;}
  const forceArrow=arrow(0xffc46b,new THREE.Vector3(1,0,0),new THREE.Vector3(.7,.3,0),1);
  const frictionArrow=arrow(0xff6d9b,new THREE.Vector3(-1,0,0),new THREE.Vector3(-.7,.2,0),.3);
  const normalArrow=arrow(0x70e7c1,new THREE.Vector3(0,1,0),new THREE.Vector3(0,.7,0),1);
  const weightArrow=arrow(0x9c8cff,new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-.4,0),1);
  const reactionArrow=arrow(0xffbd69,new THREE.Vector3(-1,0,0),new THREE.Vector3(-2.6,.2,0),1);
  const val = key => lab.querySelector("[data-"+key+"]");
  const fmt = n => Number(n).toFixed(2);
  function update(){
    const F=+val("force").value,m=+val("mass").value,deg=+val("angle").value,mu=+val("mu").value,g=9.8,model=val("model").value,th=deg*Math.PI/180;
    val("fout").textContent=F+" N"; val("mout").textContent=m+" kg"; val("aout").textContent=deg+"°"; val("muout").textContent=mu.toFixed(2);
    partner.visible=model==="third"; reactionArrow.visible=model==="third";
    forceArrow.visible=model!=="third"; frictionArrow.visible=model==="friction"; normalArrow.visible=model!=="third"; weightArrow.visible=model!=="third";
    let formula,sub,result;
    if(model==="components"){
      const fx=F*Math.cos(th),fy=F*Math.sin(th),N=Math.max(0,m*g-fy);
      forceArrow.setDirection(new THREE.Vector3(Math.cos(th),Math.sin(th),0)); forceArrow.setLength(Math.max(.05,F/22),.22,.12);
      formula="Fₓ = F cosθ ; Fᵧ = F sinθ";
      sub="Fₓ = "+fmt(F)+" cos("+deg+"°) = "+fmt(fx)+" N; Fᵧ = "+fmt(fy)+" N";
      result="aₓ = "+fmt(fx/m)+" m/s² · N = "+fmt(N)+" N";
    } else if(model==="friction"){
      const fk=mu*m*g,a=Math.max(0,F-fk)/m;
      forceArrow.setLength(Math.max(.05,F/22),.22,.12); frictionArrow.setLength(Math.max(.05,fk/22),.22,.12);
      formula="fₖ = μN ; a = (F − fₖ)/m";
      sub="fₖ = "+mu.toFixed(2)+" × "+fmt(m*g)+" = "+fmt(fk)+" N";
      result="a = "+fmt(a)+" m/s²";
    } else if(model==="third"){
      formula="F₍A on B₎ = −F₍B on A₎";
      sub="Action = "+fmt(F)+" N; reaction = "+fmt(F)+" N, opposite direction";
      result="For m = "+fmt(m)+" kg, F/m = "+fmt(F/m)+" m/s²";
      reactionArrow.setLength(Math.max(.05,F/22),.22,.12);
    } else {
      formula="ΣF = ma"; sub=fmt(F)+" N = "+fmt(m)+" kg × a"; result="a = F/m = "+fmt(F/m)+" m/s²";
      forceArrow.setLength(Math.max(.05,F/22),.22,.12);
    }
    val("formula").textContent=formula; val("sub").textContent=sub; val("result").textContent=result;
  }
  ["force","mass","angle","mu","model"].forEach(k=>val(k).addEventListener("input",update));
  function resize(){const w=canvas.clientWidth||640,h=canvas.clientHeight||420;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
  const ro=new ResizeObserver(resize); ro.observe(canvas);
  let drag=false,last=0;
  renderer.domElement.addEventListener("pointerdown",e=>{drag=true;last=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),(e.clientX-last)*.006);last=e.clientX;camera.lookAt(0,.3,0);});
  renderer.domElement.addEventListener("pointerup",()=>drag=false);
  renderer.domElement.addEventListener("pointercancel",()=>drag=false);
  function render(){if(!document.hidden)renderer.render(scene,camera);requestAnimationFrame(render);}
  resize(); update(); render();
  $("[data-ev3d-main-title]").textContent="Laws of Motion · Interactive Force Lab";
  $("[data-ev3d-title]").textContent="Explore force, mass and acceleration";
  $("[data-ev3d-explanation]").textContent="Change force, mass, angle and friction. The 3D block, force vectors and numerical calculation update live.";
  $("[data-ev3d-keypoint]").textContent="Newton’s second law links net force, mass and acceleration. Newton’s third-law force pairs act on different bodies.";
  $("[data-ev3d-count]").textContent="LIVE PHYSICS LAB";
  $("[data-ev3d-progress]").style.width="100%";
  const play=$("[data-ev3d-play]"); if(play){play.disabled=true;play.textContent="Live model";}
  const reset=$("[data-ev3d-reset]"); if(reset)reset.addEventListener("click",()=>{camera.position.set(5,4,7);camera.lookAt(0,.3,0);});
  window.addEventListener("pagehide",()=>{ro.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});});
})();