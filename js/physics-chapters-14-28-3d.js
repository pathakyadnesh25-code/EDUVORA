/* EDUVORA Physics Chapters 14–28: formula-reactive 3D concept studio.
 * Each lab uses a chapter-specific physical model. Sliders recalculate the
 * displayed equations and rebuild the model from the same parameter state.
 * Models are conceptual learning aids, not scale drawings.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host=document.querySelector("[data-ev3d-studio]");
  if(!host || host.dataset.initialized==="true" || host.dataset.initialized==="chapter4") return;
  const $=s=>host.querySelector(s);
  const titleNode=document.querySelector("[data-learning-chapter-title]");
  const url=new URLSearchParams(location.search);
  const subject=(url.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
  const raw=[url.get("chapterName"),url.get("catalogChapter"),titleNode?.textContent].filter(Boolean).join(" ").toLowerCase();
  const slug=(url.get("catalogChapter")||"").toLowerCase();
  const number=Number(url.get("chapterNumber")||0);
  if(subject && !/physics/.test(subject)) return;

  const chapters=[
    {n:14,match:/\bwaves?\b|sound|wave motion/,kind:"waves",title:"Waves — Wave Motion & Superposition",desc:"See how amplitude, wavelength and frequency shape a travelling wave.",params:[["A","Amplitude",0.8,0.2,1.6,0.1,"m"],["λ","Wavelength",2.4,0.8,4.8,0.1,"m"],["f","Frequency",1.5,0.5,4,0.1,"Hz"]]},
    {n:15,match:/electric charges|electric field|electrostatics|coulomb/,kind:"charges",title:"Electric Charges & Fields",desc:"Change the source charge and observation distance to see field strength and direction.",params:[["q","Source charge",2,-5,5,0.5,"μC"],["r","Distance",1.5,0.5,4,0.1,"m"]]},
    {n:16,match:/electrostatic potential|capacitance|capacitor/,kind:"capacitor",title:"Electrostatic Potential & Capacitance",desc:"Adjust plate area, separation and voltage to observe a parallel-plate capacitor.",params:[["A","Plate area",2,0.5,5,0.1,"m²"],["d","Plate separation",1,0.3,2.5,0.1,"mm"],["V","Potential difference",12,2,30,1,"V"]]},
    {n:17,match:/current electricity|electric current|conductors|electric circuits/,kind:"current",title:"Current Electricity — Circuit Lab",desc:"Vary voltage and resistance; watch charge flow and power respond.",params:[["V","Battery voltage",12,2,24,1,"V"],["R","Resistance",6,1,20,1,"Ω"]]},
    {n:18,match:/moving charges|magnetic effects of electric current|lorentz|biot|ampere/,kind:"moving",title:"Moving Charges & Magnetism",desc:"Explore the magnetic field around a current-carrying wire and the force on a moving charge.",params:[["I","Current",4,0.5,10,0.5,"A"],["r","Radial distance",1,0.4,2.5,0.1,"cm"],["v","Particle speed",3,0.5,8,0.5,"×10⁶ m/s"]]},
    {n:19,match:/magnetism and matter|bar magnet|magnetic dipole|earth.?s magnet/,kind:"magnetism",title:"Magnetism & Matter — Dipole Field",desc:"Rotate the magnetic dipole and inspect its surrounding field pattern.",params:[["m","Magnetic moment",3,0.5,6,0.5,"A·m²"],["r","Observation distance",1.5,0.6,3,0.1,"m"]]},
    {n:20,match:/electromagnetic induction|faraday|lenz|induced emf/,kind:"induction",title:"Electromagnetic Induction",desc:"Change turns, magnetic field and flux-change rate to observe induced emf.",params:[["N","Coil turns",100,20,300,10,"turns"],["B","Magnetic field",0.5,0.1,1.5,0.05,"T"],["rate","Flux-change rate",2,0.5,5,0.1,"s⁻¹"]]},
    {n:21,match:/alternating current|ac circuits|transformer|impedance/,kind:"ac",title:"Alternating Current — Rotating Coil",desc:"Frequency and peak voltage control the rotating-vector and voltage waveform.",params:[["V","Peak voltage",12,2,24,1,"V"],["f","Frequency",50,10,100,5,"Hz"]]},
    {n:22,match:/electromagnetic waves|em spectrum/,kind:"em",title:"Electromagnetic Waves & Spectrum",desc:"Explore the electric and magnetic oscillations and the wave relation c = fλ.",params:[["f","Frequency",3,1,8,0.5,"×10¹⁴ Hz"]]},
    {n:23,match:/ray optics|optical instruments|optics|refraction|lenses|mirrors/,kind:"optics",title:"Ray Optics — Image Formation",desc:"Move the object and change focal length to see the image position respond.",params:[["u","Object distance",6,3,12,0.5,"cm"],["f","Focal length",3,1,5,0.25,"cm"]]},
    {n:24,match:/wave optics|interference|diffraction|young.?s double/,kind:"waveoptics",title:"Wave Optics — Young’s Double-Slit Experiment",desc:"Change wavelength, screen distance and slit separation to see fringe spacing.",params:[["λ","Wavelength",550,400,700,10,"nm"],["D","Screen distance",2,0.5,4,0.1,"m"],["d","Slit separation",0.5,0.2,1.2,0.05,"mm"]]},
    {n:25,match:/dual nature|photoelectric|radiation and matter|de broglie/,kind:"dual",title:"Dual Nature — Photoelectric Effect",desc:"Change incident-light frequency and work function to see electron emission.",params:[["f","Light frequency",8,4,12,0.5,"×10¹⁴ Hz"],["φ","Work function",2,1,4,0.1,"eV"]]},
    {n:26,match:/\batoms?\b|bohr|atomic models|hydrogen spectrum/,kind:"atoms",title:"Atoms — Bohr Model & Energy Levels",desc:"Change atomic number and principal quantum number to update orbit and energy.",params:[["Z","Atomic number",1,1,4,1,""],["n","Principal level",2,1,4,1,""]]},
    {n:27,match:/\bnuclei\b|radioactivity|nuclear physics|binding energy|radioactive decay/,kind:"nuclei",title:"Nuclei — Radioactive Decay & Binding Energy",desc:"Change half-life and elapsed time to observe the remaining undecayed nuclei.",params:[["T","Half-life",4,1,10,0.5,"s"],["t","Elapsed time",6,0,20,0.5,"s"],["Δm","Mass defect",0.02,0.005,0.05,0.001,"u"]]},
    {n:28,match:/semiconductor|semiconductors|diode|transistor|logic gates/,kind:"semi",title:"Semiconductor Electronics — PN Junction",desc:"Adjust forward bias and temperature to see carrier motion and diode response.",params:[["V","Forward bias",0.55,0,0.9,0.025,"V"],["T","Temperature",300,250,400,5,"K"]]}
  ];
  const chapterContext=raw+" "+slug;
  // Prefer specific chapter names before broad words such as "waves" and "optics".
  let chapter;
  if(/electromagnetic waves|em spectrum/.test(chapterContext)) chapter=chapters.find(c=>c.n===22);
  else if(/wave optics|interference|diffraction|young.?s double/.test(chapterContext)) chapter=chapters.find(c=>c.n===24);
  else if(/electrostatic potential|capacitance|capacitor/.test(chapterContext)) chapter=chapters.find(c=>c.n===16);
  else if(/ray optics|optical instruments|refraction|lenses|mirrors|\boptics\b/.test(chapterContext) && !/wave optics/.test(chapterContext)) chapter=chapters.find(c=>c.n===23);
  else chapter=chapters.find(c=>c.match.test(chapterContext));
  if(!chapter && number>=14 && number<=28 && /physics/.test(subject)) chapter=chapters.find(c=>c.n===number);
  if(!chapter) return;
  if(host.dataset.initialized && host.dataset.initialized!=="true") return;
  host.dataset.initialized="physics-"+chapter.n;

  const canvasHost=$("[data-ev3d-canvas]");
  canvasHost.style.touchAction="none";
  canvasHost.setAttribute("aria-label","Interactive 3D model. Drag to rotate; use the mouse wheel to zoom.");
  if(!canvasHost) return;
  const title=$("[data-ev3d-title]"),explain=$("[data-ev3d-explanation]"),key=$("[data-ev3d-keypoint]"),count=$("[data-ev3d-count]"),progress=$("[data-ev3d-progress]");
  $("[data-ev3d-main-title]").textContent=chapter.title;
  title.textContent=chapter.title;
  explain.textContent=chapter.desc;
  count.textContent="INTERACTIVE PHYSICS LAB · CHAPTER "+chapter.n;
  progress.style.width="100%";
  key.textContent="Change any parameter below. The equation and 3D model update together. Simplified educational model; not to scale.";

  const lab=document.createElement("section");lab.className="ev3d-physics-lab";
  const labTitle=document.createElement("div");labTitle.className="ev3d-physics-lab-title";labTitle.textContent="LIVE FORMULA CONTROLS";
  const controls=document.createElement("div");controls.className="ev3d-physics-controls";
  const outputs=document.createElement("div");outputs.className="ev3d-physics-equations";
  lab.append(labTitle,controls,outputs);
  const side=$(".ev3d-side");side.appendChild(lab);
  const values={};const inputs={};
  chapter.params.forEach(([id,label,initial,min,max,step,unit])=>{
    values[id]=initial;
    const wrap=document.createElement("label");wrap.className="ev3d-physics-field";
    const top=document.createElement("span");top.className="ev3d-physics-field-head";
    const name=document.createElement("b");name.textContent=label;
    const value=document.createElement("output");value.textContent=initial+" "+unit;
    top.append(name,value);
    const input=document.createElement("input");input.type="range";input.min=min;input.max=max;input.step=step;input.value=initial;input.setAttribute("aria-label",label);
    inputs[id]=input;
    input.addEventListener("input",()=>{values[id]=Number(input.value);value.textContent=fmt(values[id])+" "+unit;updateModel();updateEquations();});
    wrap.append(top,input);controls.appendChild(wrap);
  });
  function fmt(n){return Number(n).toLocaleString("en-IN",{maximumFractionDigits:3});}
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x0b1028,12,32);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,0.6,9);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
  canvasHost.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xc5d2ff,1.7));
  const keyLight=new THREE.PointLight(0x9b85ff,38,30);keyLight.position.set(3,5,6);scene.add(keyLight);
  const fill=new THREE.PointLight(0x4bdfff,22,25);fill.position.set(-4,-2,4);scene.add(fill);
  const root=new THREE.Group();scene.add(root);
  const mat=(color,transparent=false,opacity=1)=>new THREE.MeshStandardMaterial({color,metalness:.18,roughness:.35,transparent,opacity});
  const ball=(r,color,x,y,z=0)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),mat(color));o.position.set(x,y,z);root.add(o);return o;};
  const box=(x,y,z,color,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(x,y,z),mat(color));o.position.set(px,py,pz);root.add(o);return o;};
  const line=(pts,color=0x67dcff,opacity=.9)=>{const g=new THREE.BufferGeometry().setFromPoints(pts);const o=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));root.add(o);return o;};
  const tube=(pts,r,color)=>{const curve=new THREE.CatmullRomCurve3(pts);const o=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(40,pts.length*2),r,7,false),mat(color));root.add(o);return o;};
  const ring=(r,color,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,.025,8,72),mat(color));o.position.set(x,y,z);root.add(o);return o;};
  let phase=0,rotating=true,drag=false,last={x:0,y:0},target={x:0,y:0},waveLine=null,acWave=null,emWaveE=null,emWaveB=null,currentElectrons=[],inductionMagnet=null,photoelectrons=[],movingParticle=null;
  function clearRoot(){waveLine=null;acWave=null;emWaveE=null;emWaveB=null;while(root.children.length){const o=root.children[0];root.remove(o);o.traverse?.(n=>{n.geometry?.dispose();if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose());}});}}
  function wavePoints(amplitude,wavelength,offset=0){const pts=[];for(let i=0;i<=120;i++){const x=-3.3+i/120*6.6;pts.push(new THREE.Vector3(x,amplitude*Math.sin((x+offset)*Math.PI*2/wavelength),0));}return pts;}
  function updateModel(){
    clearRoot();currentElectrons=[];inductionMagnet=null;photoelectrons=[];movingParticle=null;const v=values;
    if(chapter.kind==="waves"){
      waveLine=line(wavePoints(v.A,v["λ"],phase*.35),0x66e6ff,1);line([new THREE.Vector3(-3.5,0,0),new THREE.Vector3(3.5,0,0)],0x8793c8,.45);
      for(let i=0;i<7;i++){const x=-3+i;ball(.08,0xffc66d,x,v.A*Math.sin((x+phase*.35)*Math.PI*2/v["λ"])+.04,.08);}
    }else if(chapter.kind==="charges"){
      ball(.38,v.q===0?0xaaaaaa:(v.q>0?0xff6d8c:0x68dfff),0,0);for(let i=0;i<(v.q===0?0:12);i++){const a=i/12*Math.PI*2;const pts=[];for(let j=0;j<=30;j++){const r=.55+j/30*(1.1+v.r*.35);pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0));}line(pts,v.q>=0?0xffa0b5:0x67dfff,.65);ball(.055,0xffd27a,Math.cos(a)*(1+v.r*.35),Math.sin(a)*(1+v.r*.35));}
    }else if(chapter.kind==="capacitor"){
      const gap=.55+v.d*.42,plateHeight=2.2+v.A*.18;box(.12,plateHeight,.18,0x72dfff,-gap,0,0);box(.12,plateHeight,.18,0xff8ba8,gap,0,0);
      for(let i=0;i<Math.max(4,Math.round(v.A*2));i++)for(let j=0;j<4;j++)ball(.04+v.V*.0008,0xffd36c,-gap*.75+i*(gap*1.5/Math.max(3,Math.round(v.A*2)-1)),-1.15+j*.75,.15);
      for(let j=0;j<5;j++)line([new THREE.Vector3(-gap,-1.4+j*.7,.2),new THREE.Vector3(gap,-1.4+j*.7,.2)],0x78dfff,.5);
    }else if(chapter.kind==="current"){
      const pts=[[-2,-1.3],[2,-1.3],[2,1.3],[-2,1.3],[-2,-1.3]].map(p=>new THREE.Vector3(p[0],p[1],0));tube(pts,.045,0x7be4ff);ball(.32,0xffca70,-2,-1.3,.1);ball(.22,0x8a83ff,2,1.3,.1);
      for(let i=0;i<8;i++){const t=i/8;currentElectrons.push(ball(.07,0xfff0a3,-2+4*t,-1.3,.16));}
    }else if(chapter.kind==="moving"){
      box(.16,3.8,.16,0xffc66d,0,0,0);for(let i=0;i<Math.max(3,Math.round(v.I));i++){const r=.45+v.r*.22+i*.25;const pts=[];for(let j=0;j<=100;j++){const a=j/100*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0));}tube(pts,.018,0x64dfff);}
      movingParticle=ball(.16,0xff7d9f,1.5,0,0.2);movingParticle.position.set(1.5,0,.2);
    }else if(chapter.kind==="magnetism"){
      box(2.8,.62,.65,0xe85c79,-1.4,0,0);box(2.8,.62,.65,0x5c9fff,1.4,0,0);
      for(let k=0;k<Math.max(3,Math.round(v.m+2));k++){const r=v.r*.65+k*.18;const pts=[];for(let j=0;j<=100;j++){const a=j/100*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*(1.1+k*.1),.1));}tube(pts,.018,0x74e2ff);}
    }else if(chapter.kind==="induction"){
      for(let i=0;i<Math.max(4,Math.min(12,Math.round(v.N/25)));i++){const tor=new THREE.Mesh(new THREE.TorusGeometry(.65+v.B*.35,.025,8,48),mat(0x72dfff));tor.position.y=-1.5+i*(3/Math.max(3,Math.round(v.N/25)-1));root.add(tor);}
      inductionMagnet=box(.42,2.1,.42,0xffbd6b,0,0,0);ring(1.05+v.B*.2,0xffc66d);
    }else if(chapter.kind==="ac"){
      ring(1.45,0x6fe4ff);const angle=phase*.04;line([new THREE.Vector3(0,0,.2),new THREE.Vector3(Math.cos(angle)*1.45,Math.sin(angle)*1.45,.2)],0xffc66d,1);
      const pts=[];for(let i=0;i<=100;i++){const x=-3+i/100*6;pts.push(new THREE.Vector3(x,-1.5+Math.sin(i/100*Math.PI*4+phase*.05)*.8,0));}acWave=line(pts,0x9e8aff,1);
    }else if(chapter.kind==="em"){
      const pts1=[],pts2=[];for(let i=0;i<=120;i++){const x=-3+i/120*6;const a=x*(2.4*v.f/3)+phase*.04;pts1.push(new THREE.Vector3(x,Math.sin(a)*.85,0));pts2.push(new THREE.Vector3(x,0,Math.cos(a)*.85));}emWaveE=line(pts1,0x65e2ff,1);emWaveB=line(pts2,0xff7fc2,1);line([new THREE.Vector3(-3.2,0,0),new THREE.Vector3(3.2,0,0)],0xa8b1d8,.45);
    }else if(chapter.kind==="optics"){
      box(.12,3.8,.12,0x8793c8,-2.7,0,0);const lens=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat(0x73dfff,true,.25));lens.scale.set(.22,1.55,.5);root.add(lens);
      const u=v.u,f=v.f,image=(f*u)/(u-f);const ix=Math.max(-3.4,Math.min(3.4,1.6+image*.18));
      line([new THREE.Vector3(-2.7,.75,0),new THREE.Vector3(0,.75,0),new THREE.Vector3(ix,-.55,0)],0xffc66d,1);
      line([new THREE.Vector3(-2.7,.75,0),new THREE.Vector3(0,0,0),new THREE.Vector3(ix,-.55,0)],0x6fe2ff,.9);
      ball(.13,0xffc66d,-2.7,.75);ball(.15,0x9b8aff,ix,-.55);
    }else if(chapter.kind==="waveoptics"){
      box(.12,2.5,.12,0x9aa7d6,-2.1,0,0);box(.12,.7,.12,0xffc66d,-2.1,.6,0);box(.12,.7,.12,0xffc66d,-2.1,-.6,0);
      const slitGap=.25+v.d*.35,fringeScale=(v["λ"]/550)*(v.D/2);for(let k=0;k<2;k++){const pts=[];for(let i=0;i<=80;i++){const a=i/80*Math.PI*2;pts.push(new THREE.Vector3(-1.8+Math.cos(a)*(.25+i*.012*fringeScale),Math.sin(a)*(.25+i*.012*fringeScale)+(k?-slitGap:slitGap),0));}tube(pts,.018,k?0xff83c6:0x69ddff);}
      box(.1,3,.12,0x8f82ff,2.5,0,0);for(let i=0;i<9;i++)ball(.055,0xffd16f,2.35,-1.5+i*.37,.1);
    }else if(chapter.kind==="dual"){
      box(.12,2.5,.12,0xff9e6b,-2,0,0);box(.12,2.5,.12,0x70dfff,2,0,0);
      for(let i=0;i<5;i++){const y=-1+i*.5;line([new THREE.Vector3(-1.8,y,0),new THREE.Vector3(1.7,y+.2,0)],0xffd36c,.75);ball(.07,0x9a8aff,-1.2,y,.1);}
      ball(.22,0xffc66d,-2,0,.2);const photonEnergy=4.136e-15*v.f*1e14;if(photonEnergy>v["φ"]){for(let i=0;i<Math.min(8,Math.ceil(photonEnergy-v["φ"]));i++)photoelectrons.push(ball(.08,0x75eaff,-.6,-.8+i*.22,.2));}
    }else if(chapter.kind==="atoms"){
      ball(.28+v.Z*.05,0xff758f,0,0,0);for(let i=0;i<Math.max(1,Math.round(v.n));i++){const r=.65+(.25*i)+(v.n/v.Z)*.12;const pts=[];for(let j=0;j<=120;j++){const a=j/120*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r*.55,Math.sin(a)*r*.45));}tube(pts,.025,i===0?0x72e6ff:0x9d8bff);ball(.09,0xffd36c,r,0,0);}
    }else if(chapter.kind==="nuclei"){
      const remaining=Math.max(1,Math.round(25*Math.pow(2,-v.t/v.T)));for(let i=0;i<remaining;i++){const a=i*2.4,r=.18*Math.sqrt(i);ball(.13,i%2?0x69cfff:0xff7e9b,Math.cos(a)*r,Math.sin(a)*r,Math.sin(a*1.7)*.25);}
      for(let i=0;i<4;i++){const r=1.2+i*.35+v["Δm"]*4;ring(r,0x9c8bff);}
    }else if(chapter.kind==="semi"){
      const depletion=.18+v.V*.55+(v.T-300)*.002;box(1.65,2.8,.7,0x659bff,-.825-depletion/2,0,0);box(1.65,2.8,.7,0xff8b9f,.825+depletion/2,0,0);box(depletion,2.65,.35,0xffe2a0,0,0,.05).material.transparent=true;root.children[root.children.length-1].material.opacity=.18;line([new THREE.Vector3(0,-1.7,0),new THREE.Vector3(0,1.7,0)],0xffe2a0,1);
      for(let i=0;i<9;i++){const y=-1.2+i*.3;ball(.075,i%2?0xffd36c:0x7fe8ff,-.5,y,.45);ball(.075,0xffd36c,.5,y,.45);}
    }
    root.rotation.set(0,0,0);
  }

  // Complete chapter-wise formula reference for the JEE Main Physics sequence.
  const formulaBank = {
    waves: [
      ["Wave equation","y = A sin(kx − ωt + φ)"],["Wave number","k = 2π/λ"],["Angular frequency","ω = 2πf = 2π/T"],["Wave speed","v = fλ = ω/k"],["String wave speed","v = √(T/μ)"],["Average string-wave power","P = ½μω²A²v"],["Intensity","I = P/A"],["Sound level","β = 10 log₁₀(I/I₀) dB"],["Beat frequency","fbeat = |f₁ − f₂|"],["Doppler effect","f′ = f(v ± vo)/(v ∓ vs)"],["Open pipe harmonics","fn = nv/(2L)"],["Closed pipe harmonics","fn = (2n−1)v/(4L)"],["String harmonics","fn = nv/(2L)"],["Sound speed in gas","v = √(γRT/M)"],["Phase difference","Δφ = 2πΔx/λ = 2πΔt/T"]
    ],
    charges: [
      ["Coulomb law","F = (1/4πε₀)|q₁q₂|/r²"],["Electric field","E = F/q₀"],["Point-charge field","E = (1/4πε₀)|q|/r²"],["Superposition","E⃗ = ΣE⃗i"],["Dipole moment","p = q(2a)"],["Axial dipole field (far)","E = (1/4πε₀)2p/r³"],["Equatorial dipole field (far)","E = (1/4πε₀)p/r³"],["Dipole torque","τ = pE sinθ"],["Dipole potential energy","U = −pE cosθ"],["Electric flux","ΦE = EA cosθ"],["Gauss law","∮E⃗·dA⃗ = qencl/ε₀"],["Infinite line charge","E = λ/(2πε₀r)"],["Infinite sheet","E = σ/(2ε₀)"],["Spherical shell outside","E = (1/4πε₀)Q/r²"],["Spherical shell inside","E = 0"]
    ],
    capacitor: [
      ["Potential difference","V = W/q"],["Point-charge potential","V = (1/4πε₀)q/r"],["Potential superposition","V = Σ(1/4πε₀)qi/ri"],["Field-potential relation","E = −dV/dr"],["Dipole potential (far)","V = (1/4πε₀)p cosθ/r²"],["Capacitance","C = Q/V"],["Parallel plate","C = ε₀A/d"],["Dielectric-filled","C = Kε₀A/d"],["Parallel combination","Ceq = C₁ + C₂ + …"],["Series combination","1/Ceq = 1/C₁ + 1/C₂ + …"],["Stored energy","U = ½CV² = Q²/(2C) = ½QV"],["Energy density","u = ½ε₀E²"],["Dielectric constant","K = C/C₀"],["Isolated capacitor with dielectric","C′ = KC; V′ = V/K"],["Force between plates","F = ½ε₀AE²"]
    ],
    current: [
      ["Current","I = dq/dt"],["Drift velocity","vd = I/(neA)"],["Current density","J = I/A = nevd"],["Ohm law","V = IR"],["Resistance","R = ρL/A"],["Conductivity","σ = 1/ρ"],["Temperature dependence","R = R₀[1 + αΔT]"],["Series resistors","Req = R₁ + R₂ + …"],["Parallel resistors","1/Req = 1/R₁ + 1/R₂ + …"],["Power","P = VI = I²R = V²/R"],["Joule heat","H = I²Rt"],["Cell terminal voltage","V = ℰ − Ir"],["Cells in series","ℰeq = nℰ; req = nr"],["Wheatstone bridge","P/Q = R/S"],["Potentiometer","ℰ₁/ℰ₂ = l₁/l₂"]
    ],
    moving: [
      ["Lorentz force","F⃗ = q(E⃗ + v⃗×B⃗)"],["Magnetic force","F = qvB sinθ"],["Force on wire","F = BIL sinθ"],["Biot–Savart law","dB = (μ₀/4π)I dl sinθ/r²"],["Long straight wire","B = μ₀I/(2πr)"],["Circular loop centre","B = μ₀NI/(2R)"],["Long solenoid","B = μ₀nI"],["Ampere law","∮B⃗·dl⃗ = μ₀Iencl"],["Orbit radius","r = mv/(|q|B)"],["Cyclotron frequency","f = |q|B/(2πm)"],["Velocity selector","v = E/B"],["Coil torque","τ = NIAB sinθ"],["Magnetic moment","μ = NIA"],["Parallel-wire force","F/L = μ₀I₁I₂/(2πd)"],["Magnetic flux","ΦB = BA cosθ"]
    ],
    magnetism: [
      ["Axial dipole field (far)","B = (μ₀/4π)2m/r³"],["Equatorial dipole field","B = (μ₀/4π)m/r³"],["Magnetic moment","m = pole strength × magnetic length"],["Dipole torque","τ = mB sinθ"],["Potential energy","U = −mB cosθ"],["Dipole potential","Vm = (μ₀/4π)m cosθ/r²"],["Horizontal component","BH = B cosδ"],["Vertical component","BV = B sinδ"],["Dip angle","tanδ = BV/BH"],["Susceptibility","χm = M/H"],["Relative permeability","μr = 1 + χm"],["Magnetisation","M = magnetic moment/volume"],["Curie law","χ = C/T"]
    ],
    induction: [
      ["Magnetic flux","ΦB = BA cosθ"],["Faraday law","ℰ = −N dΦB/dt"],["Motional emf","ℰ = Blv"],["Induced current","I = ℰ/R"],["Self-induction","ℰ = −L dI/dt"],["Solenoid inductance","L = μ₀N²A/l"],["Inductor energy","U = ½LI²"],["Magnetic energy density","u = B²/(2μ₀)"],["Mutual induction","ℰ₂ = −M dI₁/dt"],["RL time constant","τ = L/R"],["Current growth","I = I₀(1 − e^(−t/τ))"],["Current decay","I = I₀e^(−t/τ)"],["Lenz law","Induced current opposes flux change"],["Flux linkage","NΦB = LI"]
    ],
    ac: [
      ["AC voltage","v = V₀ sinωt"],["AC current","i = I₀ sin(ωt − φ)"],["Angular frequency","ω = 2πf"],["RMS voltage","Vrms = V₀/√2"],["RMS current","Irms = I₀/√2"],["Inductive reactance","XL = ωL"],["Capacitive reactance","XC = 1/(ωC)"],["RLC impedance","Z = √[R² + (XL − XC)²]"],["Current amplitude","I₀ = V₀/Z"],["Phase angle","tanφ = (XL − XC)/R"],["Average power","P = VrmsIrms cosφ"],["Resonance","ω₀ = 1/√(LC)"],["Quality factor","Q = ω₀L/R"],["Transformer ratio","Vs/Vp = Ns/Np"],["Generator emf","ℰ = NBAω sinωt"]
    ],
    em: [
      ["Wave speed","c = 1/√(μ₀ε₀)"],["Wave relation","c = fλ"],["Field ratio","E₀/B₀ = c"],["Electric energy density","uE = ½ε₀E²"],["Magnetic energy density","uB = B²/(2μ₀)"],["Total energy density","u = ε₀E² = B²/μ₀"],["Intensity","I = ½cε₀E₀²"],["Pressure (absorber)","p = I/c"],["Pressure (reflector)","p = 2I/c"],["Photon energy","E = hf = hc/λ"],["Photon momentum","p = h/λ = E/c"],["Displacement current","Id = ε₀ dΦE/dt"]
    ],
    optics: [
      ["Mirror formula","1/f = 1/v + 1/u"],["Mirror focal length","f = R/2"],["Mirror magnification","m = −v/u"],["Snell law","n₁ sin i = n₂ sin r"],["Refractive index","n = c/v"],["Apparent depth","n = real depth/apparent depth"],["Critical angle","sin C = n₂/n₁"],["Total internal reflection","i > C"],["Spherical refracting surface","n₂/v − n₁/u = (n₂ − n₁)/R"],["Thin lens formula","1/f = 1/v − 1/u"],["Lens maker","1/f = (n − 1)(1/R₁ − 1/R₂)"],["Lens magnification","m = v/u"],["Lens power","P = 1/f (f in metres)"],["Lenses in contact","1/F = 1/f₁ + 1/f₂"],["Prism at minimum deviation","n = sin[(A + δm)/2]/sin(A/2)"],["Simple microscope","M = 1 + D/f"],["Astronomical telescope","M = fo/fe"]
    ],
    waveoptics: [
      ["Path difference","Δ = d sinθ"],["Phase difference","φ = 2πΔ/λ"],["Constructive interference","Δ = nλ"],["Destructive interference","Δ = (n + ½)λ"],["Fringe width","β = λD/d"],["Bright fringe position","yn = nλD/d"],["Dark fringe position","yn = (n + ½)λD/d"],["Interference intensity","I = I₁ + I₂ + 2√(I₁I₂)cosφ"],["Equal intensities","I = 4I₀cos²(φ/2)"],["Single-slit minima","a sinθ = nλ"],["Central maximum width","2λ/a"],["Malus law","I = I₀cos²θ"],["Brewster law","tan ip = n₂/n₁"],["Resolving power (microscope)","RP = 2μ sinα/λ"]
    ],
    dual: [
      ["Photon energy","E = hf = hc/λ"],["Einstein equation","Kmax = hf − φ"],["Stopping potential","eVs = Kmax"],["Threshold frequency","f₀ = φ/h"],["Threshold wavelength","λ₀ = hc/φ"],["de Broglie wavelength","λ = h/p = h/mv"],["Electron accelerated by V","λ = h/√(2meV)"],["Compton shift","Δλ = h/(mec)(1 − cosθ)"],["Photon momentum","p = h/λ"],["Work function","φ = hf₀"],["Photoelectric current","I ∝ light intensity (above threshold)"]
    ],
    atoms: [
      ["Bohr quantisation","mvr = nh/(2π)"],["Bohr radius","rn = a₀n²/Z"],["Bohr energy","En = −13.6Z²/n² eV"],["Electron speed","vn = 2.18×10⁶Z/n m s⁻¹"],["Transition energy","hf = Ei − Ef"],["Rydberg formula","1/λ = RZ²(1/nf² − 1/ni²)"],["Ground-state ionisation","Eion = 13.6Z² eV"],["Closest approach","rmin = (1/4πε₀)(Zze²/E)"],["de Broglie standing wave","2πrn = nλ"],["Series limit","1/λlimit = RZ²/nf²"]
    ],
    nuclei: [
      ["Nuclear radius","R = R₀A^(1/3)"],["Mass defect","Δm = Zmp + (A−Z)mn − M"],["Binding energy","BE = Δmc²"],["Binding energy per nucleon","BE/A"],["Decay law","N = N₀e^(−λt)"],["Activity","A = λN"],["Half-life","T½ = 0.693/λ"],["Mean life","τ = 1/λ"],["Half-life form","N = N₀(½)^(t/T½)"],["Q value","Q = (mi − mf)c²"],["Mass conversion","1 u = 931.5 MeV/c²"],["Nuclear density","ρ ≈ constant"]
    ],
    semi: [
      ["Conductivity","σ = neμe + peμh"],["Resistivity","ρ = 1/σ"],["Diode equation","I = I₀(e^(V/ηVT) − 1)"],["Thermal voltage","VT = kT/e"],["Mass action law","ni² = np"],["Forward bias","P-side to +, N-side to −"],["Reverse bias","P-side to −, N-side to +"],["Half-wave ripple frequency","fout = fin"],["Full-wave ripple frequency","fout = 2fin"],["Transistor current","IE = IB + IC"],["CB current gain","α = IC/IE"],["CE current gain","β = IC/IB"],["Gain relation","β = α/(1 − α)"],["OR gate","Y = A + B"],["AND gate","Y = A·B"],["NOT gate","Y = Ā"]
    ]
  };
  function ensureFormulaTab(){
    const target=document.querySelector("[data-learning-formulas]");
    if(!target)return;
    const bank=formulaBank[chapter.kind]||[];
    const existing=target.textContent||"";
    const missing=bank.filter(([,formula])=>!existing.includes(formula));
    if(!missing.length)return;
    if(!target.querySelector(".eduvora-local-formula-heading")){
      const heading=document.createElement("div");heading.className="learning-content-source eduvora-local-formula-heading";
      heading.textContent="EDUVORA complete chapter formula bank · "+bank.length+" core relations";target.appendChild(heading);
    }
    missing.forEach(([label,formula])=>{
      const article=document.createElement("article");article.className="formula-card";
      const h=document.createElement("h3");h.textContent=label;
      const expression=document.createElement("div");expression.className="formula-card__expression";
      const code=document.createElement("code");code.textContent=formula;expression.appendChild(code);
      article.append(h,expression);target.appendChild(article);
    });
  }
  ensureFormulaTab();
  document.addEventListener("eduvora:chapter:loaded",ensureFormulaTab);
  document.addEventListener("eduvora:chapter:contentpending",ensureFormulaTab);
  window.addEventListener("load",ensureFormulaTab,{once:true});
  const formulaTabObserver=new MutationObserver(ensureFormulaTab);
  formulaTabObserver.observe(document.documentElement,{childList:true,subtree:true});
  function equations(){
    const v=values;let rows=[];
    switch(chapter.kind){
      case"waves":rows=[["Wave speed","v = fλ",fmt(v.f*v["λ"])+" m/s"],["Displacement","y = A sin(kx − ωt)","A = "+fmt(v.A)+" m"]];break;
      case"charges":rows=[["Electric field","E = k|q| / r²",fmt(8.99*Math.abs(v.q)/(v.r*v.r))+" × 10³ N/C"],["Force on test charge","F = q₀E","Direction: "+(v.q>=0?"away from +q":"towards −q")]];break;
      case"capacitor":{const C=8.854e-12*v.A/(v.d/1000);rows=[["Capacitance","C = ε₀A/d",fmt(C*1e9)+" nF"],["Stored charge","Q = CV",fmt(C*v.V*1e9)+" nC"]];break;}
      case"current":{const I=v.V/v.R;rows=[["Ohm’s law","I = V/R",fmt(I)+" A"],["Electric power","P = VI",fmt(v.V*I)+" W"]];break;}
      case"moving":{const B=2e-7*v.I/(v.r/100);const F=1.6e-19*(v.v*1e6)*B;rows=[["Field near long wire","B = μ₀I / 2πr",fmt(B*1e6)+" μT"],["Magnetic force","F = qvB (90°)",F.toExponential(2)+" N"]];break;}
      case"magnetism":{const B=1e-7*2*v.m/(v.r**3);rows=[["Axial dipole field","B = μ₀(2m) / 4πr³",fmt(B*1e6)+" μT"],["Dipole moment","τ = mB sin θ","Field strength falls as 1/r³"]];break;}
      case"induction":{const emf=v.N*.01*v.B*v.rate;rows=[["Induced emf","|ε| = N A B (dθ/dt)",fmt(emf)+" V"],["Faraday’s law","ε = −N dΦB/dt","Lenz’s law: opposes flux change"]];break;}
      case"ac":{const w=2*Math.PI*v.f;rows=[["Angular frequency","ω = 2πf",fmt(w)+" rad/s"],["RMS voltage","Vᵣₘₛ = V₀/√2",fmt(v.V/Math.SQRT2)+" V"],["Instantaneous voltage","v = V₀ sin(ωt)","Peak = "+fmt(v.V)+" V"]];break;}
      case"em":{const f=v.f*1e14;rows=[["Wave relation","c = fλ",fmt(3e8/f*1e9)+" nm"],["Photon energy","E = hf",fmt(6.626e-34*f/1.602e-19)+" eV"]];break;}
      case"optics":{const image=v.f*v.u/(v.u-v.f);rows=[["Lens formula","1/f = 1/u + 1/v","v = "+fmt(image)+" cm"],["Magnification","m = v/u",fmt(-image/v.u)+" ×"]];break;}
      case"waveoptics":{const beta=v["λ"]*1e-9*v.D/(v.d*1e-3);rows=[["Fringe width","β = λD/d",fmt(beta*1e3)+" mm"],["Path difference","Δ = d sin θ","Bright: Δ = nλ · Dark: (n+½)λ"]];break;}
      case"dual":{const E=4.136e-15*v.f*1e14;rows=[["Photon energy","E = hf",fmt(E)+" eV"],["Maximum kinetic energy","Kmax = hf − φ",fmt(Math.max(0,E-v["φ"]))+" eV"],["Threshold frequency","f₀ = φ/h",fmt(v["φ"]/4.136e-15/1e14)+" × 10¹⁴ Hz"]];break;}
      case"atoms":{const E=-13.6*v.Z*v.Z/(v.n*v.n);rows=[["Bohr energy","Eₙ = −13.6 Z²/n²",fmt(E)+" eV"],["Orbit radius","rₙ = a₀n²/Z",fmt(.0529*v.n*v.n/v.Z)+" nm"]];break;}
      case"nuclei":{const N=Math.pow(2,-v.t/v.T)*100;rows=[["Radioactive decay","N = N₀(½)ᵗ/ᵀ",fmt(N)+"% remaining"],["Mass-energy","E = Δmc²",fmt(v["Δm"]*931.5)+" MeV"]];break;}
      case"semi":{const VT=8.617e-5*v.T;const current=1e-12*(Math.exp(Math.min(30,v.V/(.026* v.T/300)))-1);rows=[["Diode equation","I = Iₛ(eᵛ/ηVᵀ − 1)",current.toExponential(2)+" A (η≈1)"],["Thermal voltage","Vᵀ = kT/q",fmt(VT*1000)+" mV"]];break;}
    }
    outputs.replaceChildren();
    const liveTitle=document.createElement("h3");liveTitle.className="ev3d-formula-section-title";liveTitle.textContent="LIVE CALCULATIONS — UPDATE WITH THE CONTROLS";outputs.append(liveTitle);
    rows.forEach(([label,formula,result])=>{const row=document.createElement("div");row.className="ev3d-physics-equation";const l=document.createElement("small");l.textContent=label;const f=document.createElement("b");f.textContent=formula;const r=document.createElement("strong");r.textContent=result;row.append(l,f,r);outputs.append(row);});
    const bankTitle=document.createElement("h3");bankTitle.className="ev3d-formula-section-title";bankTitle.textContent="COMPLETE CHAPTER FORMULA BANK · "+(formulaBank[chapter.kind]?.length||0)+" FORMULAS";outputs.append(bankTitle);
    (formulaBank[chapter.kind]||[]).forEach(([label,formula],i)=>{const row=document.createElement("div");row.className="ev3d-physics-equation ev3d-formula-reference";const l=document.createElement("small");l.textContent=(i+1)+". "+label;const f=document.createElement("b");f.textContent=formula;row.append(l,f);outputs.append(row);});
  }
  function updateEquations(){equations();}
  function resize(){const w=canvasHost.clientWidth||640,h=canvasHost.clientHeight||300;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  const observer=new ResizeObserver(resize);observer.observe(canvasHost);
  renderer.domElement.addEventListener("pointerdown",e=>{drag=true;last={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;target.y+=(e.clientX-last.x)*.006;target.x+=(e.clientY-last.y)*.006;last={x:e.clientX,y:e.clientY};});
  ["pointerup","pointercancel","lostpointercapture"].forEach(n=>renderer.domElement.addEventListener(n,()=>drag=false));
  renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();camera.position.z=Math.max(4.5,Math.min(14,camera.position.z+e.deltaY*.008));},{passive:false});
  function animate(){
    if(!document.hidden){
      if(currentElectrons.length){currentElectrons.forEach((o,i)=>{const u=(phase*.08+i/currentElectrons.length)%1;if(u<.25)o.position.set(-2+u*16,-1.3,.16);else if(u<.5)o.position.set(2,-1.3+(u-.25)*10.4,.16);else if(u<.75)o.position.set(2-(u-.5)*16,1.3,.16);else o.position.set(-2,1.3-(u-.75)*10.4,.16);});}
      if(inductionMagnet)inductionMagnet.position.y=Math.sin(phase*.12)*.8;
      if(movingParticle){const a=phase*.025*(values.v/3);movingParticle.position.set(Math.cos(a)*1.35,Math.sin(a)*1.35,.2);}
      if(photoelectrons.length)photoelectrons.forEach((o,i)=>{o.position.x=-.6+((phase*.05+i*.13)%1)*2.2;});
      if(rotating&&!matchMedia("(prefers-reduced-motion: reduce)").matches)phase+=.018*(chapter.kind==="waves"?values.f/1.5:chapter.kind==="induction"?values.rate/2:chapter.kind==="current"?Math.max(.2,values.V/values.R):1);
      if(waveLine){waveLine.geometry.setFromPoints(wavePoints(values.A,values["λ"],phase*.35));waveLine.geometry.computeBoundingSphere();}
      if(acWave){const pts=[];for(let i=0;i<=100;i++){const x=-3+i/100*6;pts.push(new THREE.Vector3(x,-1.5+Math.sin(i/100*Math.PI*4+phase*.05*(values.f/50))*(values.V/15),0));}acWave.geometry.setFromPoints(pts);acWave.geometry.computeBoundingSphere();}
      if(emWaveE&&emWaveB){const e=[],b=[];for(let i=0;i<=120;i++){const x=-3+i/120*6,a=x*(2.4*values.f/3)+phase*.04;e.push(new THREE.Vector3(x,Math.sin(a)*.85,0));b.push(new THREE.Vector3(x,0,Math.cos(a)*.85));}emWaveE.geometry.setFromPoints(e);emWaveB.geometry.setFromPoints(b);emWaveE.geometry.computeBoundingSphere();emWaveB.geometry.computeBoundingSphere();}
      root.rotation.x+=(target.x-root.rotation.x)*.06;root.rotation.y+=(target.y-root.rotation.y)*.06;if(rotating&&!drag)root.rotation.y+=.0015;renderer.render(scene,camera);
    }
    requestAnimationFrame(animate);
  }
  updateModel();updateEquations();resize();animate();
  $("[data-ev3d-lang]")?.remove();$("[data-ev3d-prev]")?.remove();$("[data-ev3d-next]")?.remove();
  $("[data-ev3d-play]")?.addEventListener("click",e=>{rotating=!rotating;e.currentTarget.textContent=rotating?"Pause animation":"Play animation";});
  $("[data-ev3d-reset]")?.addEventListener("click",()=>{target={x:0,y:0};root.rotation.set(0,0,0);phase=0;});
  window.addEventListener("pagehide",()=>{observer.disconnect();formulaTabObserver.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});},{once:true});
  console.info("[EDUVORA Physics 3D] Chapter "+chapter.n+" formula-reactive lab initialized.");
})();