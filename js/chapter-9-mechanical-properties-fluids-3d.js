import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
"use strict";
const host=document.querySelector("[data-ev3d-studio]"); if(!host||host.dataset.initialized==="chapter9")return;
const p=new URLSearchParams(location.search),title=document.querySelector("[data-learning-chapter-title]")?.textContent||"",subject=(p.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
const ctx=[p.get("chapterName"),p.get("catalogChapter"),title].join(" ").toLowerCase();
const match=ctx.includes("mechanical properties of fluids")||ctx.includes("properties of fluids")||ctx.includes("fluid mechanics")||(p.get("chapterNumber")==="9"&&subject.includes("physics"));
function init(){
if(!match||host.dataset.initialized==="chapter9")return;
const view=host.querySelector("[data-ev3d-canvas]"),side=host.querySelector(".ev3d-side");if(!view||!side||view.querySelector("canvas"))return;
host.dataset.initialized="chapter9";host.classList.add("ev3d-fluids-theme");
const topics=[
["pressure","Pressure with depth","P = P₀ + ρgh","Pressure increases with depth and density. At the same depth in the same connected fluid, pressure is equal."],
["pascal","Pascal's law · hydraulic lift","F₁/A₁ = F₂/A₂","Pressure applied to an enclosed fluid is transmitted undiminished. A larger piston produces a larger force."],
["buoyancy","Buoyancy · Archimedes' principle","Fᵦ = ρfluid g Vdisplaced","Buoyant force equals the weight of displaced fluid. Floating equilibrium requires buoyancy to balance weight."],
["continuity","Equation of continuity","A₁v₁ = A₂v₂","For steady incompressible flow, volume flow rate is conserved. Fluid moves faster through a narrower section."],
["bernoulli","Bernoulli's principle","P + ½ρv² + ρgh = constant","For ideal steady flow, pressure, kinetic energy density and gravitational potential energy density sum to a constant."],
["torricelli","Torricelli's theorem","v = √(2gh)","Ideal efflux speed from a small hole is equal to the free-fall speed through the height difference."],
["viscosity","Viscosity","F = ηA(dv/dy)","Viscosity measures internal resistance to fluid motion. Shear stress is proportional to velocity gradient."],
["terminal","Stokes' law · terminal velocity","vₜ = 2r²(ρₛ−ρf)g/(9η)","For a small sphere in laminar flow, viscous drag balances effective weight at terminal speed."],
["surface","Surface tension · capillarity","h = 2T cosθ/(ρgr)","Surface tension tends to minimise surface area. Wetting liquid rises in a narrow tube."],
["excess","Excess pressure in drops and bubbles","ΔP = 2T/r (drop) · 4T/r (soap bubble)","A soap bubble has two liquid-air surfaces, so its excess pressure is twice that of a liquid drop."]
];
const controls=document.createElement("section");controls.className="ev3d-fluid-controls";
controls.innerHTML='<div class="ev3d-fluid-intro"><b>FLUID MECHANICS · INTERACTIVE 3D LAB</b><span>Choose a concept and formula. Adjust values to update the calculation and model.</span></div><label class="ev3d-fluid-field">Concept / 3D lesson<select data-fluid-topic>'+topics.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join("")+'</select></label><label class="ev3d-fluid-field">Formula filter<select data-fluid-filter>'+topics.map(t=>'<option value="'+t[0]+'">'+t[2]+'</option>').join("")+'</select></label><div class="ev3d-fluid-sliders"><label>Density ρ <output data-rho-o>1000 kg/m³</output><input data-rho type="range" min="500" max="1500" step="10" value="1000"></label><label>Depth / height h <output data-h-o>2.0 m</output><input data-h type="range" min=".2" max="8" step=".1" value="2"></label><label>Gravity g <output data-g-o>9.8 m/s²</output><input data-g type="range" min="1" max="20" step=".1" value="9.8"></label><label>Area ratio A₁/A₂ <output data-ratio-o>4.0</output><input data-ratio type="range" min="1" max="10" step=".1" value="4"></label><label>Inlet speed v₁ <output data-speed-o>2.0 m/s</output><input data-speed type="range" min=".2" max="10" step=".1" value="2"></label><label>Surface tension T <output data-t-o>0.072 N/m</output><input data-t type="range" min=".01" max=".12" step=".001" value=".072"></label><label>Radius r <output data-r-o>1.0 mm</output><input data-r type="range" min=".2" max="5" step=".1" value="1"></label><label>Viscosity η <output data-eta-o>1.0 mPa·s</output><input data-eta type="range" min=".2" max="10" step=".1" value="1"></label></div><div class="ev3d-fluid-equation"><small>LIVE FORMULA</small><b data-fluid-formula></b><span data-fluid-sub></span><strong data-fluid-result></strong><em data-fluid-note></em></div>';
host.insertBefore(controls,host.firstChild);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x071a2c);const camera=new THREE.PerspectiveCamera(42,(view.clientWidth||640)/480,.1,100);camera.position.set(7,5,9);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(view.clientWidth||640,480);view.prepend(renderer.domElement);renderer.domElement.style.cssText="display:block;width:100%;height:480px;touch-action:pan-y";
scene.add(new THREE.HemisphereLight(0xc9edff,0x17243b,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(5,8,6);scene.add(light);const model=new THREE.Group();scene.add(model);
const material=(c,o=1)=>new THREE.MeshStandardMaterial({color:c,roughness:.3,transparent:o<1,opacity:o});
const water=material(0x19a9d6,.78),glass=material(0x8bd7ff,.2),metal=material(0xa8b9cc),gold=material(0xffc66d);
function add(geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);model.add(m);return m;}
function cylinder(rt,rb,h,mat,x,y,z){return add(new THREE.CylinderGeometry(rt,rb,h,40),mat,x,y,z);}
function rod(a,b,r,mat){const d=new THREE.Vector3().subVectors(b,a),m=cylinder(r,r,d.length(),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
function draw(id,v){
for(const child of [...model.children]){
model.remove(child);
child.traverse?.(node=>{if(node.geometry)node.geometry.dispose();});
if(child.geometry)child.geometry.dispose();
}
const {rho,h,ratio,speed,T,radius}=v;
if(id==="pressure"){cylinder(1.1,1.1,3.5,glass,0,0,0);cylinder(1.02,1.02,Math.min(3,h*.5),water,0,-1.75+Math.min(3,h*.5)/2,0);for(let i=0;i<4;i++)rod(new THREE.Vector3(-1.25,-1.3+i*.7,0),new THREE.Vector3(1.25,-1.3+i*.7,0),.025,gold);}
else if(id==="pascal"){cylinder(.42,.42,1.5,water,-1.3,-.6,0);cylinder(.8,.8,1.5,water,1,-.6,0);cylinder(.5,.5,.16,metal,-1.3,.18,0);cylinder(.88,.88,.16,metal,1,.18,0);rod(new THREE.Vector3(-1.3,.25,0),new THREE.Vector3(-1.3,1.2,0),.05,gold);rod(new THREE.Vector3(1,.25,0),new THREE.Vector3(1,2,0),.07,gold);}
else if(id==="buoyancy"){cylinder(1.2,1.2,2.6,glass,0,-.2,0);cylinder(1.1,1.1,1.4,water,0,-.85,0);add(new THREE.BoxGeometry(.8,.8,.8),gold,0,-.15,0);rod(new THREE.Vector3(0,-.1,0),new THREE.Vector3(0,1.35,0),.035,gold);rod(new THREE.Vector3(0,-.1,0),new THREE.Vector3(0,-1.3,0),.035,gold);}
else if(id==="continuity"||id==="bernoulli"){const r2=.85/Math.sqrt(ratio);rod(new THREE.Vector3(-3,0,0),new THREE.Vector3(-1,0,0),.85,water);rod(new THREE.Vector3(-1,0,0),new THREE.Vector3(1,0,0),r2,water);rod(new THREE.Vector3(1,0,0),new THREE.Vector3(3,0,0),.85,water);for(let i=0;i<5;i++)rod(new THREE.Vector3(-2.7,(i-2)*.22,0),new THREE.Vector3(2.7,(i-2)*.22*r2/.85,0),.025,gold);}
else if(id==="torricelli"){cylinder(1.2,1.2,3.4,glass,0,0,0);cylinder(1.1,1.1,2.5,water,0,-.2,0);rod(new THREE.Vector3(1.1,-1.2,0),new THREE.Vector3(2.8,-1.8,0),.06,gold);}
else if(id==="viscosity"||id==="terminal"){cylinder(1.15,1.15,3,glass,0,0,0);cylinder(1.05,1.05,2.7,water,0,-.05,0);if(id==="terminal"){add(new THREE.SphereGeometry(.2,24,18),gold,0,.55,0);rod(new THREE.Vector3(0,.3,0),new THREE.Vector3(0,-1.3,0),.025,gold);}else for(let i=0;i<6;i++)rod(new THREE.Vector3(-.8,-1+i*.38,0),new THREE.Vector3(.8,-1+i*.38,0),.025,gold);}
else if(id==="surface"){cylinder(1.15,1.15,2.6,glass,0,-.1,0);cylinder(1.08,1.08,.08,water,0,.65,0);cylinder(.15,.15,1.5,metal,0,.1,0);cylinder(.11,.11,Math.min(1.2,T*12),water,0,.8+Math.min(1.2,T*12)/2,0);}
else{add(new THREE.SphereGeometry(1,32,24),water,0,0,0);add(new THREE.TorusGeometry(1.15,.035,12,80),gold,0,0,0);add(new THREE.SphereGeometry(.7,32,24),glass,2.1,0,0);add(new THREE.TorusGeometry(.78,.035,12,80),gold,2.1,0,0);}
}
const $=s=>host.querySelector(s),val=s=>+$("[data-"+s+"]").value;
function update(){const id=$("[data-fluid-topic]").value,t=topics.find(x=>x[0]===id),rho=val("rho"),h=val("h"),g=val("g"),ratio=val("ratio"),speed=val("speed"),T=val("t"),r=val("r")/1000,eta=val("eta")/1000;let sub="",result="",note="";
if(id==="pressure"){sub="ρgh = "+rho+" × "+g.toFixed(1)+" × "+h.toFixed(1);result="Gauge pressure = "+(rho*g*h/1000).toFixed(2)+" kPa";note="Absolute pressure = atmospheric + gauge pressure.";}
if(id==="pascal"){sub="F₂ = F₁(A₂/A₁) = 100 × "+ratio.toFixed(1);result="Output force = "+(100*ratio).toFixed(1)+" N";note="Ideal mechanical advantage equals the piston area ratio.";}
if(id==="buoyancy"){sub="Fᵦ = ρgV, with V = 0.001 m³";result="Buoyant force = "+(rho*g*.001).toFixed(2)+" N";note="Example assumes one litre of displaced fluid.";}
if(id==="continuity"){sub="v₂ = v₁(A₁/A₂) = "+speed.toFixed(1)+" × "+ratio.toFixed(1);result="Narrow-section speed = "+(speed*ratio).toFixed(2)+" m/s";note="The area ratio is A₁/A₂.";}
if(id==="bernoulli"){const v2=speed*ratio;sub="P₂−P₁ = ½ρ(v₁²−v₂²), v₂ = "+v2.toFixed(2);result="Pressure difference = "+(.5*rho*(speed*speed-v2*v2)/1000).toFixed(2)+" kPa";note="Same height and ideal flow assumed.";}
if(id==="torricelli"){sub="v = √(2 × "+g.toFixed(1)+" × "+h.toFixed(1)+")";result="Efflux speed = "+Math.sqrt(2*g*h).toFixed(2)+" m/s";note="Ideal small-orifice result; viscosity neglected.";}
if(id==="viscosity"){sub="τ = η(dv/dy), gap assumed 1 cm";result="Shear stress = "+(eta*speed/.01).toFixed(2)+" Pa";note="Linear velocity gradient assumed.";}
if(id==="terminal"){const vt=2*r*r*(2500-rho)*g/(9*eta);sub="Stokes formula; sphere density assumed 2500 kg/m³";result="Terminal speed = "+Math.max(0,vt).toFixed(4)+" m/s";note="Small sphere and laminar-flow assumptions.";}
if(id==="surface"){sub="h = 2T/(ρgr), θ = 0°";result="Capillary rise = "+(2*T/(rho*g*r)*100).toFixed(2)+" cm";note="Perfect wetting assumed (cosθ = 1).";}
if(id==="excess"){sub="Drop = 2T/r; soap bubble = 4T/r";result="Drop = "+(2*T/r).toFixed(1)+" Pa · Bubble = "+(4*T/r).toFixed(1)+" Pa";note="Soap bubble has two surfaces.";}
const set=(s,x)=>$(s).textContent=x;set("[data-fluid-formula]",t[2]);set("[data-fluid-sub]",sub);set("[data-fluid-result]",result);set("[data-fluid-note]",t[3]+" "+note);
for(const [k,suffix] of [["rho"," kg/m³"],["h"," m"],["g"," m/s²"],["ratio",""],["speed"," m/s"],["t"," N/m"],["r"," mm"],["eta"," mPa·s"]])set("[data-"+k+"-o]",val(k).toFixed(k==="rho"?0:1)+suffix);
draw(id,{rho,h,ratio,speed,T,radius:r});renderer.render(scene,camera);const i=topics.findIndex(x=>x[0]===id);set("[data-ev3d-count]","LESSON "+(i+1)+" / 10");set("[data-ev3d-title]",t[1]);set("[data-ev3d-explanation]",t[3]);set("[data-ev3d-keypoint]","Change the controls to see the equation, numerical result and 3D model respond.");set("[data-ev3d-main-title]",t[1]);if($("[data-ev3d-progress]"))$("[data-ev3d-progress]").style.width=((i+1)*10)+"%";}
const topic=$("[data-fluid-topic]"),filter=$("[data-fluid-filter]");topic.addEventListener("change",()=>{filter.value=topic.value;update();});filter.addEventListener("change",()=>{topic.value=filter.value;update();});controls.querySelectorAll("input").forEach(x=>x.addEventListener("input",update));
$("[data-ev3d-prev]")?.addEventListener("click",()=>{topic.selectedIndex=(topic.selectedIndex+9)%10;filter.value=topic.value;update();});$("[data-ev3d-next]")?.addEventListener("click",()=>{topic.selectedIndex=(topic.selectedIndex+1)%10;filter.value=topic.value;update();});
$("[data-ev3d-play]")?.addEventListener("click",e=>{e.currentTarget.textContent=e.currentTarget.textContent==="Play animation"?"Pause animation":"Play animation";});
$("[data-ev3d-reset]")?.addEventListener("click",()=>{camera.position.set(7,5,9);camera.lookAt(0,0,0);model.rotation.set(0,0,0);renderer.render(scene,camera);});
let drag=false,x0=0,y0=0;renderer.domElement.addEventListener("pointerdown",e=>{drag=true;x0=e.clientX;y0=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener("pointerup",()=>drag=false);renderer.domElement.addEventListener("pointercancel",()=>drag=false);renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;model.rotation.y+=(e.clientX-x0)*.008;model.rotation.x+=(e.clientY-y0)*.006;x0=e.clientX;y0=e.clientY;renderer.render(scene,camera);});function animateFluid(){if(!drag)model.rotation.y+=.0018;renderer.render(scene,camera);requestAnimationFrame(animateFluid);}requestAnimationFrame(animateFluid);
new ResizeObserver(()=>{const w=view.clientWidth||640;camera.aspect=w/480;camera.updateProjectionMatrix();renderer.setSize(w,480);renderer.render(scene,camera);}).observe(view);if($("[data-ev3d-lang]"))$("[data-ev3d-lang]").hidden=true;update();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();