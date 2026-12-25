import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
"use strict";
const host=document.querySelector("[data-ev3d-studio]");
if(!host||host.dataset.initialized==="chapter10")return;
const p=new URLSearchParams(location.search);
const subject=(p.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
const context=()=>[p.get("chapterName"),p.get("catalogChapter"),document.querySelector("[data-learning-chapter-title]")?.textContent||""].join(" ").toLowerCase();
const match=()=>{const ctx=context();return ctx.includes("thermal properties of matter")||ctx.includes("thermal properties")||ctx.includes("heat and temperature")||(p.get("chapterNumber")==="10"&&subject.includes("physics"));};
function init(){
if(!match()||host.dataset.initialized==="chapter10")return;
const view=host.querySelector("[data-ev3d-canvas]"),side=host.querySelector(".ev3d-side");
if(!view||!side||view.querySelector("canvas"))return;
host.dataset.initialized="chapter10";host.classList.add("ev3d-thermal-theme");
const topics=[
["linear","Linear expansion","ΔL = αL₀ΔT","A heated rod expands. The amount depends on its original length, material coefficient and temperature change."],
["volume","Area and volume expansion","ΔV = γV₀ΔT","An isotropic solid expands in three dimensions; for small expansion γ is approximately 3α."],
["water","Anomalous expansion of water","ρ is maximum near 4°C","Water contracts when heated from 0°C to 4°C, then expands above 4°C."],
["specific","Specific heat and calorimetry","Q = mcΔT","Heat raises the temperature according to mass, specific heat and temperature change."],
["latent","Latent heat and phase change","Q = mL","During melting or boiling, energy changes the phase while temperature remains constant."],
["conduction","Thermal conduction","H = kAΔT/L","Heat current increases with conductivity and area, and decreases with slab thickness."],
["convection","Convection currents","Bulk fluid motion transfers heat","Warm fluid becomes less dense and rises; cooler fluid sinks, producing circulation."],
["radiation","Thermal radiation","Pnet = εσA(T⁴−Ts⁴)","A hot surface radiates energy; the net exchange depends on its temperature and surroundings."],
["cooling","Newton's law of cooling","T−Ts = (T₀−Ts)e⁻ᵏᵗ","The excess temperature decays exponentially under approximately constant cooling conditions."],
["blackbody","Blackbody spectrum · Wien's law","λmax T = 2.898 × 10⁻³ m K","As temperature increases, the peak wavelength shifts toward shorter wavelengths."]
];
const controls=document.createElement("section");controls.className="ev3d-fluid-controls ev3d-thermal-controls";
controls.innerHTML='<div class="ev3d-fluid-intro"><b>THERMAL PROPERTIES · INTERACTIVE 3D LAB</b><span>Select a lesson, filter by formula, then change values to update the calculation and visual model.</span></div><label class="ev3d-fluid-field">Concept / 3D lesson<select data-thermal-topic>'+topics.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join("")+'</select></label><label class="ev3d-fluid-field">Formula filter<select data-thermal-filter>'+topics.map(t=>'<option value="'+t[0]+'">'+t[2]+'</option>').join("")+'</select></label><div class="ev3d-fluid-sliders"><label>Temperature change ΔT <output data-dt-o>50 K</output><input data-dt type="range" min="1" max="200" value="50"></label><label>Expansion coefficient α <output data-alpha-o>0.000012 K⁻¹</output><input data-alpha type="range" min="0.000001" max="0.00003" step="0.000001" value="0.000012"></label><label>Mass m <output data-mass-o>1.0 kg</output><input data-mass type="range" min=".1" max="5" step=".1" value="1"></label><label>Specific heat c <output data-c-o>900 J/kg·K</output><input data-c type="range" min="400" max="4200" step="50" value="900"></label><label>Area A <output data-area-o>0.50 m²</output><input data-area type="range" min=".1" max="2" step=".05" value=".5"></label><label>Conductivity k <output data-k-o>200 W/m·K</output><input data-k type="range" min=".1" max="400" step=".1" value="200"></label><label>Thickness L <output data-thick-o>0.10 m</output><input data-thick type="range" min=".01" max=".5" step=".01" value=".1"></label><label>Emissivity ε <output data-eps-o>0.80</output><input data-eps type="range" min=".05" max="1" step=".05" value=".8"></label><label>Surface temperature <output data-temp-o>500 K</output><input data-temp type="range" min="280" max="1200" step="10" value="500"></label><label>Surroundings temperature <output data-ambient-o>300 K</output><input data-ambient type="range" min="250" max="500" step="5" value="300"></label><label>Elapsed cooling time <output data-time-o>10 s</output><input data-time type="range" min="0" max="60" step="1" value="10"></label><label>Wavelength λ <output data-wave-o>580 nm</output><input data-wave type="range" min="200" max="1200" step="10" value="580"></label></div><div class="ev3d-fluid-equation"><small>LIVE FORMULA</small><b data-thermal-formula></b><span data-thermal-sub></span><strong data-thermal-result></strong><em data-thermal-note></em></div>';
host.insertBefore(controls,host.firstChild);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101426);
const camera=new THREE.PerspectiveCamera(42,(view.clientWidth||640)/480,.1,100);camera.position.set(7,5,9);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(view.clientWidth||640,480);view.prepend(renderer.domElement);renderer.domElement.style.cssText="display:block;width:100%;height:480px;touch-action:pan-y";
scene.add(new THREE.HemisphereLight(0xe4edff,0x30213c,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(5,8,6);scene.add(light);
const model=new THREE.Group();scene.add(model);
const mat=(color,opacity=1,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.35,transparent:opacity<1,opacity,emissive});
const metal=mat(0x9ba9bc),hot=mat(0xff623f,1,0x8f210c),cool=mat(0x43a8e8),water=mat(0x258dcc,.72),gold=mat(0xffca70),glass=mat(0x9bd9ff,.18),white=mat(0xe9f0ff);
function add(geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);model.add(o);return o;}
function rod(a,b,r,m){const d=new THREE.Vector3().subVectors(b,a),o=add(new THREE.CylinderGeometry(r,r,d.length(),20),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
function arrow(x,y,z,up,m){const end=new THREE.Vector3(x,y+(up?1:-1),z);rod(new THREE.Vector3(x,y,z),end,.035,m);const cone=add(new THREE.ConeGeometry(.12,.28,16),m,end.x,end.y+(up?.12:-.12),end.z);cone.rotation.z=up?0:Math.PI;}
function clear(){for(const o of [...model.children]){model.remove(o);o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();});if(o.geometry)o.geometry.dispose();}}
function draw(id,v){
clear();
if(id==="linear"){const length=3+Math.min(1.4,v.alpha*v.dt*100000);add(new THREE.BoxGeometry(length,.24,.24),hot,0,0,0);for(let x=-1.6;x<=1.6;x+=.4)rod(new THREE.Vector3(x,-.4,-.25),new THREE.Vector3(x,.4,-.25),.018,metal);rod(new THREE.Vector3(-2,-.65,0),new THREE.Vector3(2,-.65,0),.025,gold);}
else if(id==="volume"){const scale=1+Math.min(.45,v.alpha*v.dt*120);const cube=add(new THREE.BoxGeometry(1.7*scale,1.7*scale,1.7*scale),hot);cube.rotation.set(.3,.4,.2);for(let i=0;i<8;i++)add(new THREE.SphereGeometry(.07,12,8),gold,((i&1)?1:-1)*1.1,((i&2)?1:-1)*1.1,((i&4)?1:-1)*1.1);}
else if(id==="water"){add(new THREE.CylinderGeometry(.9,.9,3,40,1,true),glass);const celsius=v.temp-273.15;const h=1.35+Math.max(0,Math.min(.6,Math.abs(celsius-4)*.025));add(new THREE.CylinderGeometry(.82,.82,h,40),water,0,-.5,0);for(let i=0;i<6;i++)add(new THREE.SphereGeometry(.06,12,8),i%2?cool:gold,Math.cos(i)*.45,-.4+Math.sin(i)*.4,Math.sin(i)*.45);}
else if(id==="specific"){add(new THREE.CylinderGeometry(1,1,2,40,1,true),glass);const q=v.mass*v.c*v.dt;const level=.55+Math.min(1.1,q/25000);add(new THREE.CylinderGeometry(.85,.85,level,40),water,0,-.65+level/2,0);add(new THREE.BoxGeometry(.5,.5,.5),hot,0,.6,0);for(let i=0;i<5;i++)arrow(Math.cos(i*1.25)*1.1,-.8,Math.sin(i*1.25)*1.1,true,hot);}
else if(id==="latent"){const iceScale=.65+Math.min(.9,v.mass*.22);const ice=add(new THREE.BoxGeometry(iceScale,iceScale,iceScale),cool,-1.1,0,0);ice.rotation.set(.2,.3,.1);add(new THREE.CylinderGeometry(.65,.65,1.5,32),water,1.2,0,0);for(let i=0;i<5;i++)arrow(-1.1+i*.5,1.05,0,true,hot);}
else if(id==="conduction"){add(new THREE.BoxGeometry(3,.5,1.1),metal);add(new THREE.BoxGeometry(.35,.75,1.25),hot,-1.3,.1,0);add(new THREE.BoxGeometry(.35,.75,1.25),cool,1.3,.1,0);const heatCurrent=(v.k*v.area*v.dt)/v.thick;const flow=Math.max(2,Math.min(12,Math.round(heatCurrent/1200)));for(let i=0;i<flow;i++)arrow(-.9+i*(1.8/Math.max(1,flow-1)),.5,0,true,gold);}
else if(id==="convection"){add(new THREE.CylinderGeometry(1,1,2.8,32,1,true),glass);add(new THREE.CylinderGeometry(.9,.9,1.7,32),water,0,-.5,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;rod(new THREE.Vector3(Math.cos(a)*.45,-.8,Math.sin(a)*.45),new THREE.Vector3(Math.cos(a)*.45,.7,Math.sin(a)*.45),.035,i%2?cool:hot);arrow(Math.cos(a)*.45,.4,Math.sin(a)*.45,i%2===0,i%2?cool:hot);}}
else if(id==="radiation"){add(new THREE.SphereGeometry(.8,32,24),hot);const powerFactor=v.eps*v.area*Math.max(0,Math.pow(v.temp,4)-Math.pow(v.ambient,4))/1e12;const rayLength=1.1+Math.min(1.8,powerFactor);for(let i=0;i<12;i++){const a=i*Math.PI/6,b=new THREE.Vector3(Math.cos(a),Math.sin(a),0);rod(b.clone().multiplyScalar(.9),b.clone().multiplyScalar(rayLength),.025,gold);}}
else if(id==="cooling"){const cooled=v.ambient+(v.temp-v.ambient)*Math.exp(-.04*v.time);const thermalColor=new THREE.Color().setHSL(Math.max(0,Math.min(.62,(cooled-ambient)/500)),.85,.52);add(new THREE.SphereGeometry(.55+cooled/1500,32,24),new THREE.MeshStandardMaterial({color:thermalColor,emissive:thermalColor,emissiveIntensity:.25}));for(let i=0;i<8;i++){const a=i*Math.PI/4;rod(new THREE.Vector3(Math.cos(a)*1.1,Math.sin(a)*1.1,0),new THREE.Vector3(Math.cos(a)*1.8,Math.sin(a)*1.8,0),.025,cool);}}
else {add(new THREE.SphereGeometry(.8,32,24),hot);const peak=2.898e-3/v.temp;const length=1.1+Math.max(.2,Math.min(1.2,peak*1e6));for(let i=0;i<10;i++){const a=i*Math.PI/5;rod(new THREE.Vector3(0,0,0),new THREE.Vector3(Math.cos(a)*length,Math.sin(a)*length,0),.025,gold);}add(new THREE.TorusGeometry(1.15,.025,10,64),white,0,0,0);}
}
const $=s=>host.querySelector(s),v=s=>+ $("[data-"+s+"]").value;
function update(){
const id=$("[data-thermal-topic]").value,t=topics.find(x=>x[0]===id);
const dt=v("dt"),alpha=v("alpha"),mass=v("mass"),c=v("c"),area=v("area"),k=v("k"),thick=v("thick"),eps=v("eps"),temp=v("temp"),ambient=v("ambient"),time=v("time"),wave=v("wave");
let sub="",result="",note="";
if(id==="linear"){const dL=alpha*2*dt;sub="ΔL = "+alpha.toExponential(2)+" × 2.0 × "+dt;result="Extension of 2 m rod = "+(dL*1000).toFixed(3)+" mm";note="The visual extension is exaggerated for clarity.";}
if(id==="volume"){const gamma=3*alpha,dV=gamma*.001*dt;sub="γ ≈ 3α = "+gamma.toExponential(2)+" K⁻¹";result="ΔV for 1 litre = "+(dV*1e6).toFixed(2)+" cm³";note="Small-expansion isotropic-solid approximation.";}
if(id==="water"){const density=temp<=4?1000-0.012*(temp-4)*(temp-4):1000-0.25*(temp-4);sub="Illustrative density-temperature relation near 0–20°C";result="Maximum density occurs at approximately 4°C";note="Curve is schematic; water density is maximum near 4°C.";}
if(id==="specific"){const Q=mass*c*dt;sub="Q = "+mass.toFixed(1)+" × "+c.toFixed(0)+" × "+dt;result="Heat absorbed = "+(Q/1000).toFixed(2)+" kJ";note="Specific heat treated as constant; no phase change.";}
if(id==="latent"){const L=334000,Q=mass*L;sub="Q = mL = "+mass.toFixed(1)+" × 334000";result="Heat to melt ice = "+(Q/1000).toFixed(2)+" kJ";note="Illustration uses latent heat of fusion of ice ≈ 334 kJ/kg.";}
if(id==="conduction"){const H=k*area*dt/thick;sub="H = "+k.toFixed(1)+" × "+area.toFixed(2)+" × "+dt+" / "+thick.toFixed(2);result="Heat current = "+H.toFixed(2)+" W";note="Steady one-dimensional conduction; ΔT uses slider value.";}
if(id==="convection"){sub="Warm fluid rises; cooler fluid sinks";result="Convection circulation illustrated";note="Schematic flow arrows, not a computational fluid simulation.";}
if(id==="radiation"){const sigma=5.670374419e-8,P=eps*sigma*area*(Math.pow(temp,4)-Math.pow(ambient,4));sub="Pnet = εσA(T⁴−Ts⁴)";result="Net radiated power = "+P.toFixed(2)+" W";note="Temperatures are absolute kelvin.";}
if(id==="cooling"){const kcool=.04,T=ambient+(temp-ambient)*Math.exp(-kcool*time);sub="T(t) = "+ambient.toFixed(0)+" + ("+temp.toFixed(0)+" − "+ambient.toFixed(0)+")e⁻⁰·⁰⁴×"+time.toFixed(0);result="Body temperature = "+T.toFixed(1)+" K";note="Illustrative initial temperature 500 K and constant surroundings.";}
if(id==="blackbody"){const b=2.898e-3,peak=b/temp;sub="λmax = 2.898×10⁻³ / "+temp+" K";result="Peak wavelength = "+(peak*1e9).toFixed(1)+" nm";note="Compare with wavelength slider: "+wave+" nm.";}
const set=(s,x)=>{const n=$(s);if(n)n.textContent=x;};
set("[data-thermal-formula]",t[2]);set("[data-thermal-sub]",sub);set("[data-thermal-result]",result);set("[data-thermal-note]",t[3]+" "+note);
for(const [key,suffix,digits] of [["dt"," K",0],["alpha"," K⁻¹",6],["mass"," kg",1],["c"," J/kg·K",0],["area"," m²",2],["k"," W/m·K",1],["thick"," m",2],["eps","",2],["temp"," K",0],["ambient"," K",0],["time"," s",0],["wave"," nm",0]])set("[data-"+key+"-o]",v(key).toFixed(digits)+suffix);
draw(id,{dt,alpha,mass,c,area,k,thick,eps,temp,ambient,time,wave});renderer.render(scene,camera);
const i=topics.findIndex(x=>x[0]===id);set("[data-ev3d-count]","LESSON "+(i+1)+" / 10");set("[data-ev3d-title]",t[1]);set("[data-ev3d-explanation]",t[3]);set("[data-ev3d-keypoint]","Adjust a parameter to update the calculation and 3D illustration.");set("[data-ev3d-main-title]",t[1]);if($("[data-ev3d-progress]"))$("[data-ev3d-progress]").style.width=((i+1)*10)+"%";
}
const topic=$("[data-thermal-topic]"),filter=$("[data-thermal-filter]");
topic.addEventListener("change",()=>{filter.value=topic.value;update();});filter.addEventListener("change",()=>{topic.value=filter.value;update();});
controls.querySelectorAll("input").forEach(el=>el.addEventListener("input",update));
$("[data-ev3d-prev]")?.addEventListener("click",()=>{topic.selectedIndex=(topic.selectedIndex+topics.length-1)%topics.length;filter.value=topic.value;update();});
$("[data-ev3d-next]")?.addEventListener("click",()=>{topic.selectedIndex=(topic.selectedIndex+1)%topics.length;filter.value=topic.value;update();});
let playing=true;const play=$("[data-ev3d-play]");play?.addEventListener("click",e=>{playing=!playing;e.currentTarget.textContent=playing?"Pause animation":"Play animation";});
$("[data-ev3d-reset]")?.addEventListener("click",()=>{camera.position.set(7,5,9);camera.lookAt(0,0,0);model.rotation.set(0,0,0);renderer.render(scene,camera);});
let drag=false,x0=0,y0=0;renderer.domElement.addEventListener("pointerdown",e=>{drag=true;x0=e.clientX;y0=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener("pointerup",()=>drag=false);renderer.domElement.addEventListener("pointercancel",()=>drag=false);renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;model.rotation.y+=(e.clientX-x0)*.008;model.rotation.x+=(e.clientY-y0)*.006;x0=e.clientX;y0=e.clientY;renderer.render(scene,camera);});
function animate(){if(playing&&!drag)model.rotation.y+=.0016;renderer.render(scene,camera);requestAnimationFrame(animate);}requestAnimationFrame(animate);
new ResizeObserver(()=>{const w=view.clientWidth||640;camera.aspect=w/480;camera.updateProjectionMatrix();renderer.setSize(w,480);renderer.render(scene,camera);}).observe(view);
if($("[data-ev3d-lang]"))$("[data-ev3d-lang]").hidden=true;
update();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
if(!match()){
const target=document.querySelector(".chapter-hero")||document.body;
const observer=new MutationObserver(()=>{if(match()){observer.disconnect();init();}});
observer.observe(target,{childList:true,subtree:true,characterData:true});
window.addEventListener("pagehide",()=>observer.disconnect(),{once:true});
}
})();