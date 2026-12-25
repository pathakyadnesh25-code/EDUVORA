/* EDUVORA — Phase 2 Formula-by-Formula 3D Lab · Chapters 6–10
 * 103 formula entries; each selected relation has variable controls, a live
 * calculation and a chapter-specific 3D experiment. Models are idealised.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
"use strict";
const banks={"system-of-particles-and-rotational-motion":[["Centre of mass","rCM = Σmiri / Σmi","Vector weighted average."],["Centre-of-mass dynamics","M aCM = Fexternal","M is total mass."],["Linear momentum","p = mv","Conserved for isolated systems."],["Torque","τ = r × F","Magnitude rF sinθ."],["Angular momentum","L = r × p","For a particle."],["Rotational dynamics","τnet = Iα","Fixed-axis rotation."],["Moment of inertia","I = Σmiri² = ∫r²dm","About specified axis."],["Parallel-axis theorem","I = ICM + Md²","Axes parallel, separation d."],["Perpendicular-axis theorem","Iz = Ix + Iy","For a plane lamina."],["Rolling condition","vCM = Rω","Pure rolling without slipping."],["Angular velocity","ω = dθ/dt","Rate of angular displacement."],["Angular acceleration","α = dω/dt","Rate of angular velocity."],["Rotational kinematics","ω = ω₀ + αt","Constant angular acceleration."],["Angular displacement","θ = ω₀t + ½αt²","Constant angular acceleration."],["Rotational dynamics","τ = Iα","Fixed axis, constant I."],["Rotational kinetic energy","Krot = ½Iω²","Rigid body rotation."],["Angular momentum","L = Iω","Fixed principal axis."],["Rotational work","W = τθ","Constant torque."],["Rotational power","P = τω","Torque and angular velocity along axis."],["Rolling kinetic energy","K = ½Mv² + ½Icmω²","Translation plus rotation."],["Radius of gyration","I = Mk²","k is radius of gyration."]],"gravitation":[["Gravitational force","F = Gm₁m₂/r²","Attractive; along line joining masses."],["Field strength","g = GM/r²","Radially inward."],["Potential","V = −GM/r","Zero at infinity."],["Potential energy","U = −GMm/r","Two-body gravitational energy."],["Acceleration at height","gh = g(R/(R+h))²","Spherical Earth approximation."],["Acceleration at depth","gd ≈ g(1−d/R)","Uniform-density Earth model."],["Escape speed","ve = √(2GM/R) = √(2gR)","From Earth's surface."],["Circular orbital speed","vo = √(GM/r)","Circular orbit."],["Orbital period","T = 2π√(r³/GM)","Circular orbit."],["Satellite total energy","E = −GMm/(2r)","Circular orbit."],["Gravitational field inside shell","g = 0","Uniform spherical shell interior."],["Potential inside shell","V = −GM/R","Constant inside a thin spherical shell."],["Escape speed at radius r","ve = √(2GM/r)","From distance r from centre."],["Kepler third law","T² = 4π²r³/(GM)","Circular orbit; semimajor axis for ellipse."],["Orbital kinetic energy","K = GMm/(2r)","Circular orbit."],["Orbital potential energy","U = −GMm/r","Circular orbit."],["Binding energy of satellite","Eb = GMm/(2r)","Magnitude of total orbital energy."],["Geostationary radius","r = [GMT²/(4π²)]^(1/3)","T equals Earth’s rotation period."],["Gravitational potential energy change","ΔU = GMm(1/r₁ − 1/r₂)","Reference zero at infinity."],["g at height h","gh = g₀[R/(R+h)]²","Spherical Earth."],["g at depth d","gd = g₀(1 − d/R)","Uniform-density Earth approximation."]],"mechanical-properties-of-solids":[["Longitudinal stress","σ = F/A","Normal force per cross-sectional area."],["Longitudinal strain","ε = ΔL/L","Dimensionless."],["Young's modulus","Y = (F/A)/(ΔL/L)","Within linear elastic region."],["Extension of a wire","ΔL = FL/(AY)","Uniform wire."],["Bulk modulus","B = −ΔP/(ΔV/V)","Positive for compression."],["Compressibility","κ = 1/B","Reciprocal of bulk modulus."],["Shear modulus","G = shear stress / shear strain","Small shear deformation."],["Poisson ratio","ν = − lateral strain / longitudinal strain","Sign convention; magnitude often quoted."],["Elastic energy","U = ½FΔL","Linear elastic wire."],["Elastic energy density","u = ½σε","Energy per unit volume."],["Bulk modulus","B = −V(dP/dV)","Resistance to volume change."],["Shear modulus","G = shear stress/shear strain","Small deformation."],["Young modulus","Y = longitudinal stress/longitudinal strain","Within elastic limit."],["Lateral strain","εlat = Δd/d","Transverse fractional change."],["Longitudinal strain","εlong = ΔL/L","Axial fractional change."],["Poisson ratio","ν = −εlat/εlong","For isotropic material."],["Modulus relation","Y = 2G(1 + ν)","Isotropic homogeneous solid."],["Modulus relation","Y = 3B(1 − 2ν)","Isotropic homogeneous solid."],["Elastic energy per volume","u = ½Yε²","Uniaxial linear elasticity."],["Extension due to own weight","ΔL = ρgL²/(2Y)","Uniform vertical wire."],["Breaking stress","σbreak = Fbreak/A","Failure stress."]],"mechanical-properties-of-fluids":[["Pressure","P = F/A","Normal force per unit area; Pa."],["Hydrostatic gauge pressure","P = ρgh","At depth h below the free surface."],["Absolute pressure","Pabs = P₀ + ρgh","P₀ is pressure at the liquid surface."],["Pressure difference","ΔP = ρgΔh","Between two levels in a stationary liquid."],["Pascal's law","F₁/A₁ = F₂/A₂","Ideal hydraulic force relation."],["Ideal hydraulic work","F₁d₁ = F₂d₂","Input work equals output work."],["Buoyant force","FB = ρfluid g Vdisplaced","Weight of displaced fluid."],["Apparent weight","Wapp = mg − FB","For a body immersed in a fluid."],["Floating fraction","Vsub/V = ρbody/ρfluid","Uniform floating body at equilibrium."],["Continuity","A₁v₁ = A₂v₂","Steady incompressible flow."],["Mass continuity","ρ₁A₁v₁ = ρ₂A₂v₂","Steady compressible flow."],["Volume flow rate","Q = Av","SI unit m³/s."],["Bernoulli equation","P + ½ρv² + ρgh = constant","Along a streamline for ideal steady flow."],["Torricelli speed","v = √(2gh)","Ideal efflux from depth h."],["Viscous force","F = ηA(dv/dy)","Newton's law of viscosity."],["Stokes' drag","FD = 6πηrv","Small sphere; low Reynolds number."],["Terminal speed","vt = 2r²(ρs−ρf)g/(9η)","Sphere falling under Stokes' regime."],["Surface tension","T = F/L","Force per unit length."],["Liquid drop excess pressure","ΔP = 2T/r","One liquid-air surface."],["Soap bubble excess pressure","ΔP = 4T/r","Two liquid-air surfaces."],["Capillary rise","h = 2T cosθ/(ρgr)","θ is contact angle; r is tube radius."]],"thermal-properties-of-matter":[["Temperature conversion","K = °C + 273.15","Kelvin is the SI unit."],["Fahrenheit conversion","°F = (9/5)°C + 32","Temperature scale conversion."],["Linear expansion","ΔL = αL₀ΔT","α in K⁻¹."],["Area expansion","ΔA = βA₀ΔT; β ≈ 2α","Isotropic solid, small expansion."],["Volume expansion","ΔV = γV₀ΔT; γ ≈ 3α","Isotropic solid, small expansion."],["Constrained thermal stress","σ = YαΔT","Magnitude for fully constrained rod."],["Apparent expansion","γapp = γliquid − γvessel","Same initial volume and temperature interval."],["Heat capacity","C = Q/ΔT = mc","Unit J/K."],["Specific heat","Q = mcΔT","No phase change; c approximately constant."],["Calorimetry","Heat lost = Heat gained","Isolated system energy balance."],["Latent heat","Q = mL","During phase transition."],["Conduction heat current","H = kA(T₁−T₂)/L","Steady one-dimensional conduction."],["Thermal resistance","Rth = L/(kA)","H = ΔT/Rth."],["Stefan–Boltzmann law","P = εσAT⁴","Radiated power from a surface."],["Net radiation","Pnet = εσA(T⁴−Ts⁴)","Surroundings at absolute temperature Ts."],["Newton cooling","dT/dt = −k(T−Ts)","Small excess temperature approximation."],["Newton cooling solution","T−Ts = (T₀−Ts)e⁻ᵏᵗ","Constant surroundings and cooling coefficient."],["Wien's displacement law","λmax T = 2.898 × 10⁻³ m K","Blackbody peak wavelength."],["Thermal energy in stages","Qtotal = ΣQstage","Add sensible and latent heat stages."]]};
const chapters=[
["system-of-particles-and-rotational-motion","Chapter 6 · System of Particles and Rotational Motion"],
["gravitation","Chapter 7 · Gravitation"],
["mechanical-properties-of-solids","Chapter 8 · Mechanical Properties of Solids"],
["mechanical-properties-of-fluids","Chapter 9 · Mechanical Properties of Fluids"],
["thermal-properties-of-matter","Chapter 10 · Thermal Properties of Matter"]
];
const purl=new URLSearchParams(location.search),ctx=[purl.get("chapterName"),purl.get("catalogChapter"),document.querySelector("[data-learning-chapter-title]")?.textContent,purl.get("chapterNumber")].join(" ").toLowerCase();
const chapterNumber=Number(purl.get("chapterNumber"));
const slug=chapters.find(([s,label],i)=>ctx.includes(s)||ctx.includes(label.split("· ")[1].toLowerCase())||ctx.includes("chapter "+(i+6)))?.[0] || (chapterNumber>=6&&chapterNumber<=10?chapters[chapterNumber-6][0]:null);
if(!slug)return;
const formulas=banks[slug].map((f,i)=>({id:slug+"-"+String(i+1).padStart(2,"0"),name:f[0],equation:f[1],note:f[2],index:i}));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const panel=document.querySelector('[data-learning-panel="formulas"]');
if(!panel||panel.querySelector("[data-formula-3d-lab]"))return;
const lab=document.createElement("section");lab.className="f3d-lab";lab.dataset.formula3dLab="phase2";
lab.innerHTML=`<header class="f3d-header"><div><span>EDUVORA · PHYSICS PHASE 2</span><h3>Formula-by-formula 3D experiment lab</h3><p>Choose an equation. Adjust its physical quantities and watch the calculated result and scientific model update together.</p></div><strong>${formulas.length} FORMULAS</strong></header><div class="f3d-picker"><label for="f3d-p2-select">Select a formula</label><select id="f3d-p2-select">${formulas.map((f,i)=>`<option value="${i}">${String(i+1).padStart(2,"0")} · ${esc(f.name)}</option>`).join("")}</select><div class="f3d-equation"><small>ACTIVE EQUATION</small><b data-p2-equation></b><span data-p2-note></span></div></div><div class="f3d-main"><div class="f3d-view"><div class="f3d-view-tag">LIVE 3D MODEL · DRAG TO ROTATE · SCROLL TO ZOOM</div><div data-p2-canvas></div><div class="f3d-scene-caption" data-p2-caption></div></div><aside class="f3d-controls"><div class="f3d-live-result"><small>LIVE CALCULATED VALUE</small><strong data-p2-result>—</strong><span data-p2-unit></span></div><div class="f3d-inputs" data-p2-inputs></div><div class="f3d-meaning"><b>Physical meaning & visual change</b><p data-p2-meaning></p></div><div class="f3d-buttons"><button type="button" data-p2-play>Pause animation</button><button type="button" data-p2-reset>Reset values & view</button></div></aside></div><footer class="f3d-footer">SI-based idealised learning simulation. Formula assumptions are shown above. Touch-drag to rotate on mobile.</footer>`;
const list=panel.querySelector("[data-learning-formulas]");if(list)list.insertAdjacentElement("afterend",lab);else panel.appendChild(lab);
const $=s=>lab.querySelector(s);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x091226);scene.fog=new THREE.Fog(0x091226,14,32);
const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,2.2,9);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;const host=$("[data-p2-canvas]");host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9e2ff,0x17213c,2));const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(4,7,5);scene.add(key);const glow=new THREE.PointLight(0x55dfff,25,24);glow.position.set(-4,3,4);scene.add(glow);
const root=new THREE.Group();scene.add(root);const movers=[],mat=(c)=>new THREE.MeshStandardMaterial({color:c,metalness:.2,roughness:.32});
const box=(w,h,d,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);root.add(o);return o;};
const ball=(r,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),mat(c));o.position.set(x,y,z);root.add(o);return o;};
const line=(pts,c=0x70e2ef)=>{const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(a=>new THREE.Vector3(...a))),new THREE.LineBasicMaterial({color:c}));root.add(o);return o;};
const ring=(r,c,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(Math.max(.15,r),.035,8,72),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.22}));o.position.set(x,y,z);root.add(o);return o;};
let chosen=0,clock=0,running=true,rx=0,ry=0,drag=false,lx=0,ly=0;const state={};
function cfg(f){
 const n=f.name.toLowerCase(),c=chapters.findIndex(x=>x[0]===slug);
 if(c===0){
  if(n.includes("centre of mass"))return [{k:"m1",l:"Mass 1",v:2,min:.1,max:20,step:.1,u:"kg"},{k:"m2",l:"Mass 2",v:3,min:.1,max:20,step:.1,u:"kg"},{k:"r",l:"Separation",v:4,min:.2,max:10,step:.1,u:"m"}];
  if(n.includes("centre-of-mass dynamics"))return [{k:"M",l:"Total mass",v:5,min:.1,max:100,step:.1,u:"kg"},{k:"a",l:"Acceleration",v:2,min:-20,max:20,step:.1,u:"m/s²"}];
  if(n.includes("linear momentum"))return [{k:"m",l:"Mass",v:5,min:.1,max:100,step:.1,u:"kg"},{k:"v",l:"Velocity",v:4,min:-30,max:30,step:.1,u:"m/s"}];
  if(n.includes("torque"))return [{k:"F",l:"Applied force",v:10,min:0,max:100,step:.5,u:"N"},{k:"r",l:"Lever arm",v:2,min:0,max:5,step:.1,u:"m"},{k:"theta",l:"Force angle",v:90,min:0,max:180,step:1,u:"°"}];
  if(n.includes("parallel-axis"))return [{k:"Icm",l:"Centre-of-mass inertia",v:2,min:0,max:100,step:.1,u:"kg·m²"},{k:"m",l:"Mass",v:4,min:.1,max:30,step:.1,u:"kg"},{k:"d",l:"Axis separation",v:.5,min:0,max:5,step:.1,u:"m"}];
  if(n.includes("perpendicular-axis"))return [{k:"Ix",l:"Inertia about x",v:2,min:0,max:100,step:.1,u:"kg·m²"},{k:"Iy",l:"Inertia about y",v:3,min:0,max:100,step:.1,u:"kg·m²"}];
  if(n.includes("moment of inertia"))return [{k:"m",l:"Mass",v:4,min:.1,max:30,step:.1,u:"kg"},{k:"r",l:"Distance from axis",v:1.5,min:0,max:5,step:.1,u:"m"}];
  if(n.includes("radius of gyration"))return [{k:"I",l:"Moment of inertia",v:8,min:.01,max:200,step:.1,u:"kg·m²"},{k:"M",l:"Mass",v:4,min:.1,max:30,step:.1,u:"kg"}];
  if(n.includes("rotational dynamics"))return [{k:"I",l:"Moment of inertia",v:4,min:.01,max:100,step:.1,u:"kg·m²"},{k:"alpha",l:"Angular acceleration",v:2,min:-10,max:10,step:.1,u:"rad/s²"}];
  if(n.includes("angular momentum")&&f.index===4)return [{k:"m",l:"Particle mass",v:2,min:.1,max:30,step:.1,u:"kg"},{k:"r",l:"Distance from origin",v:1.5,min:0,max:5,step:.1,u:"m"},{k:"v",l:"Tangential speed",v:4,min:-20,max:20,step:.1,u:"m/s"}];
  if(n.includes("rotational kinetic")||n.includes("angular momentum"))return [{k:"I",l:"Moment of inertia",v:4,min:.01,max:100,step:.1,u:"kg·m²"},{k:"omega",l:"Angular speed",v:3,min:-20,max:20,step:.1,u:"rad/s"}];
  if(n.includes("rotational work"))return [{k:"tau",l:"Torque",v:10,min:-100,max:100,step:.5,u:"N·m"},{k:"theta",l:"Angular displacement",v:2,min:-20,max:20,step:.1,u:"rad"}];
  if(n.includes("rotational power"))return [{k:"tau",l:"Torque",v:10,min:-100,max:100,step:.5,u:"N·m"},{k:"omega",l:"Angular speed",v:3,min:-20,max:20,step:.1,u:"rad/s"}];
  if(n.includes("angular acceleration"))return [{k:"omega",l:"Final angular speed",v:5,min:-20,max:20,step:.1,u:"rad/s"},{k:"omega0",l:"Initial angular speed",v:2,min:-20,max:20,step:.1,u:"rad/s"},{k:"t",l:"Time",v:3,min:.01,max:10,step:.1,u:"s"}];
  if(n.includes("angular velocity"))return [{k:"theta",l:"Angular displacement",v:6,min:-30,max:30,step:.1,u:"rad"},{k:"t",l:"Time",v:3,min:.01,max:10,step:.1,u:"s"}];
  if(n.includes("angular displacement")||n.includes("rotational kinematics"))return [{k:"omega0",l:"Initial angular speed",v:2,min:-10,max:20,step:.1,u:"rad/s"},{k:"alpha",l:"Angular acceleration",v:1,min:-5,max:5,step:.1,u:"rad/s²"},{k:"t",l:"Time",v:3,min:0,max:10,step:.1,u:"s"}];
  if(n.includes("rolling"))return [{k:"R",l:"Rolling radius",v:.5,min:.05,max:3,step:.05,u:"m"},{k:"omega",l:"Angular speed",v:4,min:0,max:30,step:.1,u:"rad/s"}];
  if(n.includes("rolling kinetic"))return [{k:"M",l:"Total mass",v:5,min:.1,max:30,step:.1,u:"kg"},{k:"v",l:"Centre-of-mass speed",v:4,min:0,max:20,step:.1,u:"m/s"},{k:"I",l:"Rotational inertia",v:2,min:.01,max:100,step:.1,u:"kg·m²"},{k:"omega",l:"Angular speed",v:4,min:0,max:30,step:.1,u:"rad/s"}];
  return [{k:"m",l:"Total mass",v:5,min:.1,max:30,step:.1,u:"kg"},{k:"v",l:"Velocity",v:4,min:-20,max:20,step:.1,u:"m/s"},{k:"F",l:"External force",v:8,min:-100,max:100,step:1,u:"N"}];
 }
 if(c===1)return [{k:"M",l:"Central mass",v:5.972,min:.1,max:20,step:.01,u:"×10²⁴ kg"},{k:"m",l:"Orbiting mass",v:1000,min:1,max:10000,step:10,u:"kg"},{k:"r",l:"Orbital radius",v:7,min:1,max:30,step:.1,u:"×10⁶ m"},{k:"R",l:"Planet radius",v:6.371,min:1,max:10,step:.01,u:"×10⁶ m"},{k:"h",l:"Height above surface",v:1,min:0,max:30,step:.1,u:"×10⁶ m"},{k:"d",l:"Depth below surface",v:1,min:0,max:6.3,step:.1,u:"×10⁶ m"},{k:"T",l:"Orbital period",v:86400,min:1000,max:200000,step:100,u:"s"},{k:"r1",l:"Initial orbital radius",v:7,min:1,max:30,step:.1,u:"×10⁶ m"},{k:"r2",l:"Final orbital radius",v:10,min:1,max:40,step:.1,u:"×10⁶ m"}];
 if(c===2){
  if(n.includes("bulk")||n.includes("compressibility"))return [{k:"dP",l:"Pressure change",v:100000,min:0,max:5000000,step:1000,u:"Pa"},{k:"dV",l:"Volume change magnitude",v:.0001,min:.000001,max:.01,step:.000001,u:"m³"},{k:"V",l:"Original volume",v:.01,min:.001,max:1,step:.001,u:"m³"},{k:"B",l:"Bulk modulus",v:2e9,min:1e7,max:5e10,step:1e7,u:"Pa"}];
  if(n.includes("poisson"))return [{k:"lat",l:"Lateral strain",v:-.001,min:-.1,max:.1,step:.0001,u:""},{k:"long",l:"Longitudinal strain",v:.002,min:.0001,max:.1,step:.0001,u:""}];
  if(n.includes("shear"))return [{k:"F",l:"Shear force",v:100,min:0,max:1000,step:1,u:"N"},{k:"A",l:"Area",v:.01,min:.001,max:.1,step:.001,u:"m²"},{k:"strain",l:"Shear strain",v:.001,min:.0001,max:.1,step:.0001,u:""}];
  if(n.includes("modulus relation"))return [{k:"G",l:"Shear modulus",v:8e9,min:1e7,max:5e10,step:1e7,u:"Pa"},{k:"B",l:"Bulk modulus",v:1.2e10,min:1e7,max:5e10,step:1e7,u:"Pa"},{k:"nu",l:"Poisson ratio",v:.25,min:0,max:.49,step:.01,u:""}];
  if(n.includes("energy density"))return [{k:"Y",l:"Young modulus",v:2e11,min:1e8,max:4e11,step:1e8,u:"Pa"},{k:"L",l:"Original length",v:2,min:.1,max:10,step:.1,u:"m"},{k:"dL",l:"Extension",v:.001,min:0,max:.02,step:.0001,u:"m"}];
  if(n.includes("extension due"))return [{k:"rho",l:"Wire density",v:7800,min:500,max:20000,step:100,u:"kg/m³"},{k:"L",l:"Wire length",v:2,min:.1,max:20,step:.1,u:"m"},{k:"Y",l:"Young modulus",v:2e11,min:1e8,max:4e11,step:1e8,u:"Pa"}];
  if(n.includes("strain"))return [{k:"L",l:"Original length / diameter",v:2,min:.1,max:10,step:.1,u:"m"},{k:"dL",l:"Change in length / diameter",v:.001,min:0,max:.2,step:.0001,u:"m"}];
  return [{k:"F",l:"Applied force",v:100,min:0,max:1000,step:1,u:"N"},{k:"A",l:"Cross-sectional area",v:.01,min:.001,max:.1,step:.001,u:"m²"},{k:"L",l:"Original length",v:2,min:.1,max:10,step:.1,u:"m"},{k:"Y",l:"Young modulus",v:2e9,min:1e8,max:2e10,step:1e8,u:"Pa"},{k:"dL",l:"Extension",v:.001,min:0,max:.02,step:.0001,u:"m"}];
 }
 if(c===3){
  if(n.includes("pascal")||n.includes("hydraulic"))return [{k:"F",l:"Input force",v:50,min:0,max:500,step:1,u:"N"},{k:"A1",l:"Small piston area",v:.01,min:.001,max:.1,step:.001,u:"m²"},{k:"A2",l:"Large piston area",v:.1,min:.002,max:.5,step:.001,u:"m²"},{k:"d1",l:"Input piston displacement",v:.1,min:.001,max:1,step:.001,u:"m"}];
  if(n.includes("floating"))return [{k:"rhoBody",l:"Body density",v:600,min:100,max:2000,step:10,u:"kg/m³"},{k:"rho",l:"Fluid density",v:1000,min:100,max:2000,step:10,u:"kg/m³"}];
  if(n.includes("surface tension"))return [{k:"F",l:"Surface force",v:.07,min:0,max:2,step:.001,u:"N"},{k:"L",l:"Contact-line length",v:1,min:.001,max:5,step:.001,u:"m"}];
  if(n.includes("bubble")||n.includes("drop")||n.includes("capillary"))return [{k:"T",l:"Surface tension",v:.07,min:.001,max:.2,step:.001,u:"N/m"},{k:"r",l:"Radius / tube radius",v:.01,min:.001,max:.1,step:.001,u:"m"},{k:"theta",l:"Contact angle",v:20,min:0,max:180,step:1,u:"°"},{k:"rho",l:"Fluid density",v:1000,min:100,max:2000,step:10,u:"kg/m³"}];
  if(n==="pressure")return [{k:"F",l:"Normal force",v:100,min:0,max:10000,step:10,u:"N"},{k:"A",l:"Surface area",v:.02,min:.001,max:2,step:.001,u:"m²"}];
  return [{k:"rho",l:"Fluid density",v:1000,min:100,max:2000,step:10,u:"kg/m³"},{k:"h",l:"Depth / height",v:2,min:0,max:10,step:.1,u:"m"},{k:"A",l:"Area / flow section",v:.02,min:.001,max:.2,step:.001,u:"m²"},{k:"v",l:"Flow speed",v:2,min:0,max:20,step:.1,u:"m/s"},{k:"r",l:"Object / tube radius",v:.01,min:.001,max:.1,step:.001,u:"m"},{k:"eta",l:"Dynamic viscosity",v:.001,min:.0001,max:.1,step:.0001,u:"Pa·s"},{k:"m",l:"Object mass",v:2,min:.01,max:100,step:.01,u:"kg"},{k:"V",l:"Displaced volume",v:.001,min:.00001,max:.1,step:.00001,u:"m³"},{k:"F",l:"Applied force",v:100,min:0,max:10000,step:10,u:"N"},{k:"L",l:"Length / flow gradient",v:1,min:.001,max:10,step:.001,u:"m"}];
 }
 if(n.includes("temperature conversion")||n.includes("fahrenheit"))return [{k:"temp",l:"Temperature",v:25,min:-100,max:500,step:1,u:"°C"}];
 if(n.includes("apparent expansion"))return [{k:"gammaLiquid",l:"Liquid volume coefficient",v:2.1e-4,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"},{k:"gammaVessel",l:"Vessel volume coefficient",v:3e-5,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"}];
 if(n.includes("thermal energy in stages"))return [{k:"Q1",l:"Heat in stage 1",v:10000,min:0,max:100000,step:100,u:"J"},{k:"Q2",l:"Heat in stage 2",v:5000,min:0,max:100000,step:100,u:"J"}];
 if(n.includes("cooling"))return [{k:"T",l:"Body temperature",v:350,min:0,max:1000,step:1,u:"K"},{k:"T0",l:"Initial body temperature",v:380,min:0,max:1000,step:1,u:"K"},{k:"Ts",l:"Surrounding temperature",v:300,min:0,max:1000,step:1,u:"K"},{k:"k",l:"Cooling constant",v:.05,min:.001,max:1,step:.001,u:"s⁻¹"},{k:"t",l:"Elapsed time",v:5,min:0,max:100,step:.1,u:"s"}];
 if(n.includes("wien"))return [{k:"T",l:"Absolute temperature",v:5800,min:100,max:20000,step:10,u:"K"}];
 if(n.includes("radiation")||n.includes("stefan"))return [{k:"T",l:"Surface temperature",v:500,min:100,max:2000,step:10,u:"K"},{k:"Ts",l:"Surrounding temperature",v:300,min:50,max:1500,step:10,u:"K"},{k:"A",l:"Surface area",v:1,min:.01,max:10,step:.01,u:"m²"},{k:"eps",l:"Emissivity",v:.9,min:0,max:1,step:.01,u:""}];
 if(n.includes("conduction")||n.includes("thermal resistance"))return [{k:"k",l:"Conductivity",v:1,min:.01,max:400,step:.1,u:"W/mK"},{k:"A",l:"Area",v:1,min:.01,max:10,step:.01,u:"m²"},{k:"dT",l:"Temperature difference",v:50,min:0,max:300,step:1,u:"K"},{k:"L",l:"Thickness / length",v:.1,min:.001,max:2,step:.001,u:"m"}];
 if(n.includes("area expansion"))return [{k:"beta",l:"Area expansion coefficient",v:2.4e-5,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"},{k:"A0",l:"Initial area",v:1,min:.01,max:20,step:.01,u:"m²"},{k:"dT",l:"Temperature change",v:50,min:-100,max:500,step:1,u:"K"}];
 if(n.includes("volume expansion"))return [{k:"gamma",l:"Volume expansion coefficient",v:3.6e-5,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"},{k:"V0",l:"Initial volume",v:.01,min:.0001,max:1,step:.0001,u:"m³"},{k:"dT",l:"Temperature change",v:50,min:-100,max:500,step:1,u:"K"}];
 if(n.includes("constrained thermal stress"))return [{k:"Y",l:"Young modulus",v:2e11,min:1e8,max:4e11,step:1e8,u:"Pa"},{k:"alpha",l:"Linear expansion coefficient",v:1.2e-5,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"},{k:"dT",l:"Temperature change",v:50,min:-100,max:500,step:1,u:"K"}];
 if(n.includes("heat capacity"))return [{k:"m",l:"Mass",v:1,min:.01,max:20,step:.01,u:"kg"},{k:"c",l:"Specific heat",v:4200,min:100,max:10000,step:10,u:"J/kgK"}];
 if(n.includes("calorimetry"))return [{k:"m",l:"Mass",v:1,min:.01,max:20,step:.01,u:"kg"},{k:"c",l:"Specific heat",v:4200,min:100,max:10000,step:10,u:"J/kgK"},{k:"dT",l:"Temperature change",v:20,min:-100,max:300,step:1,u:"K"}];
 if(n.includes("heat")||n.includes("calorimetry")||n.includes("latent")||n.includes("thermal energy"))return [{k:"m",l:"Mass",v:1,min:.01,max:20,step:.01,u:"kg"},{k:"c",l:"Specific heat",v:4200,min:100,max:10000,step:10,u:"J/kgK"},{k:"dT",l:"Temperature change",v:20,min:-100,max:300,step:1,u:"K"},{k:"Lh",l:"Latent heat",v:334000,min:1000,max:1000000,step:1000,u:"J/kg"}];
 return [{k:"alpha",l:"Expansion coefficient",v:1.2e-5,min:1e-7,max:.001,step:1e-7,u:"K⁻¹"},{k:"L",l:"Initial length",v:2,min:.1,max:10,step:.1,u:"m"},{k:"dT",l:"Temperature change",v:50,min:-100,max:500,step:1,u:"K"},{k:"m",l:"Mass / initial amount",v:2,min:.1,max:20,step:.1,u:"kg"}];
}
function calc(f,v){
 const n=f.name.toLowerCase(),G=6.6743e-11,g=9.81;
 if(slug==="system-of-particles-and-rotational-motion"){
  if(n.includes("centre of mass"))return {x:v.m2*v.r/(v.m1+v.m2),u:"m from mass 1"};
  if(n.includes("centre-of-mass dynamics"))return {x:v.M*v.a,u:"N"};
  if(n.includes("torque"))return {x:v.r*v.F*Math.sin(v.theta*Math.PI/180),u:"N·m"};
  if(n.includes("moment of inertia"))return {x:v.m*v.r*v.r,u:"kg·m²"};
  if(n.includes("parallel-axis"))return {x:v.Icm+v.m*v.d*v.d,u:"kg·m²"};
  if(n.includes("perpendicular-axis"))return {x:v.Ix+v.Iy,u:"kg·m²"};
  if(n.includes("rolling condition"))return {x:v.R*v.omega,u:"m/s"};
  if(n.includes("angular acceleration"))return {x:(v.omega-v.omega0)/v.t,u:"rad/s²"};
  if(n.includes("angular velocity"))return {x:v.theta/v.t,u:"rad/s"};
  if(n.includes("rotational kinematics"))return {x:v.omega0+v.alpha*v.t,u:"rad/s"};
  if(n.includes("angular displacement"))return {x:v.omega0*v.t+.5*v.alpha*v.t*v.t,u:"rad"};
  if(n.includes("rotational dynamics"))return {x:v.I*v.alpha,u:"N·m"};
  if(n.includes("rotational kinetic"))return {x:.5*v.I*v.omega*v.omega,u:"J"};
  if(n.includes("angular momentum")&&f.index===4)return {x:v.m*v.r*v.v,u:"kg·m²/s"};
  if(n.includes("angular momentum"))return {x:v.I*v.omega,u:"kg·m²/s"};
  if(n.includes("rotational work"))return {x:v.tau*v.theta,u:"J"};
  if(n.includes("rotational power"))return {x:v.tau*v.omega,u:"W"};
  if(n.includes("rolling kinetic"))return {x:.5*v.M*v.v*v.v+.5*v.I*v.omega*v.omega,u:"J"};
  if(n.includes("radius of gyration"))return {x:Math.sqrt(v.I/v.M),u:"m"};
  if(n.includes("linear momentum"))return {x:v.m*v.v,u:"kg·m/s"};
  return {x:v.M*v.a,u:"N"};
 }
 if(slug==="gravitation"){
  const M=v.M*1e24,m=v.m,r=v.r*1e6,R=v.R*1e6;
  if(n.includes("field inside shell"))return {x:0,u:"m/s²"};
  if(n.includes("g at depth")||n.includes("acceleration at depth"))return {x:9.81*(1-v.d/v.R),u:"m/s²"};
  if(n.includes("g at height")||n.includes("acceleration at height"))return {x:9.81*Math.pow(R/(R+v.h*1e6),2),u:"m/s²"};
  if(n.includes("field strength"))return {x:G*M/(r*r),u:"m/s²"};
  if(n.includes("potential inside shell"))return {x:-G*M/R,u:"J/kg"};
  if(n==="potential")return {x:-G*M/r,u:"J/kg"};
  if(n.includes("potential energy change"))return {x:G*M*m*(1/(v.r1*1e6)-1/(v.r2*1e6)),u:"J"};
  if(n.includes("potential energy")||n.includes("binding energy")||n.includes("total energy"))return {x:-G*M*m/(2*r),u:"J"};
  if(n.includes("orbital kinetic"))return {x:G*M*m/(2*r),u:"J"};
  if(n.includes("geostationary radius"))return {x:Math.pow(G*M*v.T*v.T/(4*Math.PI*Math.PI),1/3),u:"m"};
  if(n.includes("period")||n.includes("kepler"))return {x:2*Math.PI*Math.sqrt(r*r*r/(G*M)),u:"s"};
  if(n.includes("circular orbital speed"))return {x:Math.sqrt(G*M/r),u:"m/s"};
  if(n.includes("escape"))return {x:Math.sqrt(2*G*M/r),u:"m/s"};
  return {x:G*M*m/(r*r),u:"N"};
 }
 if(slug==="mechanical-properties-of-solids"){
  if(n.includes("bulk modulus"))return {x:v.dP/(v.dV/v.V),u:"Pa"};
  if(n.includes("compressibility"))return {x:1/v.B,u:"Pa⁻¹"};
  if(n.includes("poisson"))return {x:-v.lat/v.long,u:""};
  if(n.includes("modulus relation"))return {x:f.index===16?2*v.G*(1+v.nu):3*v.B*(1-2*v.nu),u:"Pa"};
  if(n.includes("shear modulus"))return {x:(v.F/v.A)/v.strain,u:"Pa"};
  if(n.includes("young"))return {x:(v.F/v.A)/(v.dL/v.L||1e-30),u:"Pa"};
  if(n.includes("extension due"))return {x:v.rho*g*v.L*v.L/(2*v.Y),u:"m"};
  if(n.includes("extension"))return {x:v.F*v.L/(v.A*v.Y),u:"m"};
  if(n.includes("longitudinal strain")||n.includes("lateral strain"))return {x:v.dL/v.L,u:""};
  if(n.includes("energy density"))return {x:.5*v.Y*Math.pow(v.dL/v.L,2),u:"J/m³"};
  if(n.includes("energy"))return {x:.5*v.F*v.dL,u:"J"};
  if(n.includes("stress")||n.includes("breaking"))return {x:v.F/v.A,u:"Pa"};
  return {x:v.dL/v.L,u:""};
 }
 if(slug==="mechanical-properties-of-fluids"){
  if(n==="pressure")return {x:v.F/v.A,u:"Pa"};
  if(n.includes("absolute pressure"))return {x:101325+v.rho*g*v.h,u:"Pa"};
  if(n.includes("pressure difference"))return {x:v.rho*g*v.h,u:"Pa"};
  if(n.includes("pressure"))return {x:v.rho*g*v.h,u:"Pa"};
  if(n.includes("pascal"))return {x:v.F*v.A2/v.A1,u:"N"};
  if(n.includes("work"))return {x:v.F*v.d1,u:"J"};
  if(n.includes("buoyant"))return {x:v.rho*g*v.V,u:"N"};
  if(n.includes("apparent"))return {x:v.m*g-v.rho*g*v.V,u:"N"};
  if(n.includes("floating"))return {x:v.rhoBody/v.rho,u:"fraction"};
  if(n.includes("mass continuity"))return {x:v.rho*v.A*v.v,u:"kg/s"};
  if(n.includes("continuity")||n.includes("volume flow"))return {x:v.A*v.v,u:"m³/s"};
  if(n.includes("bernoulli"))return {x:101325+.5*v.rho*v.v*v.v+v.rho*g*v.h,u:"Pa (reference pressure included)"};
  if(n.includes("torricelli"))return {x:Math.sqrt(2*g*v.h),u:"m/s"};
  if(n.includes("viscous"))return {x:v.eta*v.A*v.v/v.L,u:"N"};
  if(n.includes("stokes"))return {x:6*Math.PI*v.eta*v.r*v.v,u:"N"};
  if(n.includes("terminal"))return {x:2*v.r*v.r*(2500-v.rho)*g/(9*v.eta),u:"m/s (sphere density fixed at 2500 kg/m³)"};
  if(n.includes("surface tension"))return {x:v.F/v.L,u:"N/m"};
  if(n.includes("bubble"))return {x:4*v.T/v.r,u:"Pa"};
  if(n.includes("drop"))return {x:2*v.T/v.r,u:"Pa"};
  if(n.includes("capillary"))return {x:2*v.T*Math.cos(v.theta*Math.PI/180)/(v.rho*g*v.r),u:"m"};
  return {x:v.rho*g*v.h,u:"Pa"};
 }
 if(n.includes("temperature conversion"))return {x:v.temp+273.15,u:"K"};
 if(n.includes("fahrenheit"))return {x:1.8*v.temp+32,u:"°F"};
 if(n.includes("area expansion"))return {x:v.beta*v.A0*v.dT,u:"m²"};
 if(n.includes("volume expansion"))return {x:v.gamma*v.V0*v.dT,u:"m³"};
 if(n.includes("constrained thermal stress"))return {x:v.Y*v.alpha*v.dT,u:"Pa"};
 if(n.includes("apparent expansion"))return {x:v.gammaLiquid-v.gammaVessel,u:"K⁻¹"};
 if(n.includes("wien"))return {x:2.898e-3/v.T,u:"m (peak wavelength)"};
 if(n.includes("radiation"))return {x:5.670374419e-8*v.eps*v.A*(Math.pow(v.T,4)-(n.includes("net")?Math.pow(v.Ts,4):0)),u:"W"};
 if(n.includes("conduction"))return {x:v.k*v.A*v.dT/v.L,u:"W"};
 if(n.includes("resistance"))return {x:v.L/(v.k*v.A),u:"K/W"};
 if(n.includes("latent"))return {x:v.m*v.Lh,u:"J"};
 if(n.includes("heat capacity"))return {x:v.m*v.c,u:"J/K"};
 if(n.includes("heat")||n.includes("calorimetry"))return {x:v.m*v.c*v.dT,u:"J"};
 if(n.includes("cooling solution"))return {x:(v.T0-v.Ts)*Math.exp(-v.k*v.t),u:"K excess above surroundings"};
 if(n.includes("cooling"))return {x:-v.k*(v.T-v.Ts),u:"K/s"};
 if(n.includes("thermal energy"))return {x:v.Q1+v.Q2,u:"J"};
 if(n.includes("expansion"))return {x:v.alpha*v.L*v.dT,u:"m"};
 return {x:NaN,u:"Select a mapped formula experiment"};
}
function meaning(f,v){
 const c=chapters.findIndex(x=>x[0]===slug),n=f.name.toLowerCase();
 if(c===0)return "The rotating body, lever arm, axis or centre-of-mass marker responds to the selected masses, radius, force and angular motion. Increasing lever arm or perpendicular force increases torque; mass farther from the axis increases rotational inertia.";
 if(c===1)return "The planet, orbit path and satellite position are linked to the selected central mass and orbital radius. Increasing central mass strengthens gravity; increasing orbital radius weakens field strength and changes orbital speed and period.";
 if(c===2)return "The wire, block or deformed solid changes with applied load, cross-section, length and elastic properties. Greater force increases stress and extension; greater area or Young's modulus reduces extension.";
 if(c===3)return "The fluid column, piston, flow tube, droplet or capillary responds to the chosen density, depth, area, speed and surface properties. Narrower flow sections speed up ideal incompressible flow; deeper fluid produces greater hydrostatic pressure.";
 return "The rod, heat-flow path, thermometer or radiation source changes with temperature, material properties, area and dimensions. Greater temperature change increases expansion and heat transfer; radiation grows strongly with absolute temperature.";
}
function clear(){while(root.children.length){const o=root.children.pop();o.traverse?.(x=>{x.geometry?.dispose();if(x.material)(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m.dispose());});}movers.length=0;}
let sceneRevision = 0;
function draw(f,v){
 sceneRevision++;
 clear();const c=chapters.findIndex(x=>x[0]===slug),n=f.name.toLowerCase();
 box(7,.08,4,0x26365b,0,-1.55,0);
 if(c===0){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,.18,64),mat(0x5c8dce));wheel.rotation.x=Math.PI/2;root.add(wheel);
  ring(1.28,0x70e1ed);for(let i=0;i<8;i++){const a=i*Math.PI/4;line([[0,0,0],[1.2*Math.cos(a),1.2*Math.sin(a),0]],0x8ba7db);}
  const leverRadius=v.r??v.R??1;const arm=line([[0,0,.15],[Math.max(.3,Math.min(2.5,leverRadius)),0,.15]],0xffc36d);const weight=ball(.23,0xffc36d,Math.max(.3,Math.min(2.5,leverRadius)),0,.2);
  movers.push(t=>{wheel.rotation.z=t*.5;const a=t*.5;weight.position.set((v.r||1)*.45*Math.cos(a), (v.r||1)*.45*Math.sin(a),.2);});
 }else if(c===1){
  ball(1,0x4e83c9,0,0,0);ring(2,0x6278e8);ring(2.6,0x5262ad);
  const orbit=ring(Math.max(1.3,Math.min(2.8,(v.r||7)*.25)),0x67e5d5);orbit.rotation.x=Math.PI/2;
  const sat=ball(.17,0xffc36d,2,0,0);movers.push(t=>{const a=t*.55;sat.position.set(2*Math.cos(a),2*Math.sin(a),0);});
  for(let i=0;i<10;i++){const a=i*Math.PI/5;line([[1.1*Math.cos(a),1.1*Math.sin(a),0],[2.8*Math.cos(a),2.8*Math.sin(a),0]],0x536fa5);}
 }else if(c===2){
  const length=Math.max(.7,Math.min(3,(v.L||2)*.7)),ext=Math.max(0,Math.min(1.1,Math.abs(v.dL||v.F/(v.A*v.Y||1))*40));
  box(.3,2,.3,0x7485b8,-1.7,.2,0);box(.3,2,.3,0x7485b8,1.7,.2,0);
  const wire=box(.08,length+ext,.08,0x65e0d2,0,-.1+ext/2,0);const load=box(.65,.45,.65,0xffbd69,0,-1.25-ext,0);
  movers.push(t=>{load.position.y=-1.25-ext+Math.sin(t*1.5)*.025;});
 }else if(c===3){
  if(n.includes("pascal")||n.includes("hydraulic")){const w1=Math.max(.35,Math.min(1.3,Math.sqrt(v.A1||.01)*5)),w2=Math.max(.55,Math.min(2.1,Math.sqrt(v.A2||.1)*5));box(w1,1.3,1,0x376e9d,-1,-.6,0);box(w2,.8,1,0x376e9d,1,-.85,0);box(w1,.16,1.05,0xffc36d,-1,.1+(v.d1||.1)*.3,0);box(w2,.16,1.05,0xffc36d,1,-.35,0);}
  else if(n.includes("surface")||n.includes("bubble")||n.includes("drop")||n.includes("capillary")){const b=ball(Math.max(.25,Math.min(1.2,(v.r||.01)*30)),0x5bd8ed,0,0,0);ring(Math.max(.4,Math.min(1.8,(v.r||.01)*45)),0x6ee8e0);movers.push(t=>b.scale.setScalar(1+.04*Math.sin(t*2)));}
  else {box(5,.35,1.2,0x3776a8,0,-.3,0);box(1,.7,1.25,0x3776a8,-2.5,.1,0);box(.6,.7,1.25,0x3776a8,2.2,.1,0);for(let i=0;i<8;i++){const x=-2.2+i*.62;const b=ball(.07,0x76e9e0,x,-.05,.7);movers.push(t=>b.position.x=-2.2+((t*.65+i/8)%1)*4.4);}}
 }else{
  if(n.includes("radiation")||n.includes("wien")){const sun=ball(.8,0xff8a42,0,0,0);ring(1.4,0xffbd69);for(let i=0;i<8;i++){const a=i*Math.PI/4,reach=1.2+Math.min(1.5,(v.T||500)/1200);line([[.9*Math.cos(a),.9*Math.sin(a),0],[reach*Math.cos(a),reach*Math.sin(a),0]],0xffbd69);}movers.push(t=>sun.scale.setScalar(.65+Math.min(.6,(v.T||500)/1800)+.04*Math.sin(t*2)));}
  else if(n.includes("heat")||n.includes("latent")||n.includes("cooling")){const therm=box(.35,2,.35,0x9aacc8,-1,0,0);const thermalDelta=v.dT??((v.T??v.T0??350)-(v.Ts??300));const mercury=box(.14,Math.max(.2,Math.min(1.6,Math.abs(thermalDelta)/80)),.16,0xff716f,-1,-.65,0);movers.push(t=>mercury.scale.y=1+.1*Math.sin(t*2));}
  else {const rod=box(4,.35,.55,0x7b9ac2,0,0,0);const expansion=box(Math.max(.2,Math.min(1.8,Math.abs(v.dT||30)/100)),.5,.7,0xffad67,2,0,0);movers.push(t=>expansion.position.x=2+Math.sin(t*1.5)*.08);}
 }
 ring(2.8,0x5366b2,0,-1.48,-.2);
}
function update(){
 const f=formulas[chosen],defs=cfg(f),v={};defs.forEach(d=>v[d.k]=state[d.k]??d.v);
 defs.forEach(d=>{const o=$('[data-p2-out="'+d.k+'"]');if(o)o.textContent=Number(v[d.k]).toPrecision(4)+" "+d.u;});
 const res=calc(f,v);$("[data-p2-equation]").textContent=f.equation;$("[data-p2-note]").textContent=f.note;$("[data-p2-result]").textContent=Number.isFinite(res.x)?Number(res.x.toPrecision(5)).toString():"—";$("[data-p2-unit]").textContent=res.u;$("[data-p2-meaning]").textContent=meaning(f,v);$("[data-p2-caption]").textContent=f.name+" · "+f.equation;draw(f,v);
}
function select(i){chosen=i;Object.keys(state).forEach(k=>delete state[k]);const defs=cfg(formulas[i]);$("[data-p2-inputs]").innerHTML=defs.map(d=>`<label class="f3d-control"><span>${esc(d.l)}</span><output data-p2-out="${d.k}">${d.v} ${d.u}</output><input type="range" data-p2-key="${d.k}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.v}"></label>`).join("");defs.forEach(d=>$('[data-p2-key="'+d.k+'"]').addEventListener("input",e=>{state[d.k]=Number(e.target.value);update();}));update();}
$("#f3d-p2-select").addEventListener("change",e=>select(Number(e.target.value)));
$("[data-p2-play]").addEventListener("click",e=>{running=!running;e.currentTarget.textContent=running?"Pause animation":"Play animation";});
$("[data-p2-reset]").addEventListener("click",()=>{Object.keys(state).forEach(k=>delete state[k]);rx=ry=0;camera.position.set(0,2.2,9);select(chosen);});
renderer.domElement.style.touchAction="none";renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lx=e.clientX;ly=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-lx)*.006;rx+=(e.clientY-ly)*.006;lx=e.clientX;ly=e.clientY;});["pointerup","pointercancel","lostpointercapture"].forEach(n=>renderer.domElement.addEventListener(n,()=>drag=false));renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();camera.position.z=Math.max(4.5,Math.min(15,camera.position.z+e.deltaY*.008));},{passive:false});
const resize=()=>{const w=host.clientWidth||640,h=host.clientHeight||380;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};new ResizeObserver(resize).observe(host);
if(purl.get("physicsTest")==="1")window.__EDUVORA_PHASE2_TEST__={get sceneRevision(){return sceneRevision;}};
function frame(){requestAnimationFrame(frame);if(document.hidden)return;if(running)clock+=.016;root.rotation.x+=(rx-root.rotation.x)*.06;root.rotation.y+=(ry-root.rotation.y)*.06;movers.forEach(fn=>fn(clock));renderer.render(scene,camera);}select(0);resize();frame();
window.addEventListener("pagehide",()=>renderer.dispose(),{once:true});
})();
