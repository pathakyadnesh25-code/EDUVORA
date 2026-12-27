/* EDUVORA Chemistry Chapter 04 — Chemical Bonding and Molecular Structure.
   Guided interactive 3D film. Atom labels are attached to their corresponding models.
   Geometry and orbital pictures are schematic teaching models, not quantum-density calculations. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
(() => {
"use strict";
const host=document.querySelector("[data-ev3d-studio]");
if(!host||host.dataset.chemistry04Initialized==="true")return;
const p=new URLSearchParams(location.search);
const chapter=(p.get("chapterName")||p.get("catalogChapter")||document.querySelector("[data-learning-chapter-title]")?.textContent||"").toLowerCase();
const subject=(p.get("subjectName")||document.querySelector("[data-learning-subject]")?.textContent||"").toLowerCase();
const number=p.get("chapterNumber")||"";
if(!(/chemistry/.test(subject)||/chemical bonding|molecular structure/.test(chapter))||
   (number&&number!=="4"&&!/chemical bonding|molecular structure/.test(chapter)))return;
host.dataset.chemistry04Initialized="true";
host.classList.add("ev3d-chemistry-theme","ev3d-chemistry-bonding-theme");
const $=q=>host.querySelector(q),view=$("[data-ev3d-canvas]");
if(!view)return;
const lang=$("[data-ev3d-lang]");if(lang)lang.hidden=true;
const lessons=[
["Why atoms bond","Atoms combine when the total system can reach a lower-energy, more stable arrangement. Attractive and repulsive interactions both matter.","Bond formation is associated with a favourable energy change.","atoms"],
["Bond types overview","Compare ionic attraction, shared-electron covalent bonds, coordinate donation and metallic bonding. Hydrogen bonding is a distinct intermolecular or intramolecular interaction.","The model shows representative examples, not a single universal bond mechanism.","bondtypes"],
["Lewis symbols","Valence electrons are shown as dots around element symbols. Hydrogen has 1, carbon 4, nitrogen 5, oxygen 6, fluorine 7 and neon 8.","Dots represent valence electrons only.","lewis"],
["Octet and duplet","Sodium transfers one electron to chlorine in the ionic model; hydrogen shares one pair in H₂ to complete a duplet.","The octet rule is a useful model, not a universal law.","octet"],
["Octet rule exceptions","BF₃ has an incomplete octet; NO has an odd electron count; PCl₅ and SF₆ are traditional expanded-octet examples.","Modern hypervalent bonding is not simply d-orbital expansion.","exceptions"],
["Ionic bond formation","Sodium (Na) transfers an electron to Chlorine (Cl), forming Na⁺ and Cl⁻. Opposite charges attract.","The crystal is an extended ionic lattice, not an isolated NaCl molecule.","ionic"],
["Ionic crystal lattice","Alternating sodium and chloride ions form a repeating rock-salt arrangement. Rotate and zoom to inspect neighbouring ions.","Each ion is surrounded by oppositely charged nearest neighbours.","lattice"],
["Lattice enthalpy","The energy magnitude generally increases with larger ionic charges and shorter interionic distance.","Distinguish negative lattice-formation enthalpy from positive lattice-dissociation enthalpy.","latticeenergy"],
["Born–Haber cycle","Follow sodium sublimation, ionisation, chlorine bond dissociation, electron gain and lattice formation in a Hess-law energy cycle.","Use one consistent lattice enthalpy sign convention.","bornhaber"],
["Covalent bonds","Hydrogen, oxygen and nitrogen share one, two and three electron pairs respectively to form single, double and triple bonds.","For comparable atoms, bond order generally rises as bond length falls.","covalent"],
["Coordinate covalent bond","Nitrogen in ammonia donates its lone pair to H⁺ to form NH₄⁺. Water can donate a lone pair to form H₃O⁺.","After formation, the coordinate bond is not necessarily distinguishable from other covalent bonds.","coordinate"],
["Lewis structure builder","Choose a molecule to inspect its connectivity, bonding pairs and lone pairs. The electron-pair count is shown with each model.","The displayed Lewis structures are verified teaching examples.","lewisbuilder"],
["Formal charge","Formal charge = V − L − B/2. For nitrogen in NH₃: 5 − 2 − 6/2 = 0.","The sum of formal charges equals the overall species charge.","formal"],
["Resonance hybrid","Ozone and carbonate are represented by contributing Lewis structures; the real electronic structure is delocalised.","Atoms stay in place; electron distribution changes.","resonance"],
["Bond length and bond order","Compare C–C, C=C and C≡C. For comparable bonds between the same atoms, increasing bond order generally shortens the bond.","Molecular environment also affects measured bond lengths.","bondlength"],
["Bond angle","Explore ideal tetrahedral, trigonal-planar and bent arrangements. Lone pairs compress bond angles in NH₃ and H₂O.","CH₄ 109.5°, NH₃ about 107°, H₂O about 104.5°.","bondangle"],
["Bond enthalpy","Bond dissociation enthalpy is the energy required to break one mole of a specified gaseous bond homolytically.","Bond enthalpy depends on the molecular environment.","bondenthalpy"],
["Dipole moment and polarity","Bond dipoles are vectors. In CO₂ and BF₃, symmetry makes the vector sum zero; in H₂O and NH₃ it is non-zero.","Polar bonds do not guarantee a polar molecule.","dipole"],
["VSEPR: electron domains","Bonding domains and lone pairs repel. A multiple bond counts as one domain in basic VSEPR counting, though it can repel more strongly.","LP–LP > LP–BP > BP–BP in the simple model.","vsepr"],
["Linear and trigonal planar","BeCl₂ is linear (180°); BF₃ is trigonal planar (120°). Inspect each atom's full name and symbol.","The displayed geometries are idealised textbook structures.","shapes"],
["Tetrahedral, pyramidal and bent","CH₄ is tetrahedral; NH₃ is trigonal pyramidal; H₂O is bent. Lone pairs reduce the bond angle.","Electron-domain arrangement and molecular shape are different concepts.","shapes"],
["Trigonal bipyramidal family","PCl₅ is trigonal bipyramidal; SF₄ is see-saw; ClF₃ is T-shaped; XeF₂ is linear.","Lone pairs preferentially occupy equatorial sites in this VSEPR family.","shapes"],
["Octahedral family","SF₆ is octahedral; BrF₅ is square pyramidal; XeF₄ is square planar.","The latter two have one and two lone pairs respectively.","shapes"],
["Valence Bond Theory","A covalent bond forms through effective overlap of suitable atomic orbitals with opposite-spin electron pairing.","Greater effective overlap generally gives a stronger bond.","vbt"],
["Sigma and pi bonds","Head-on overlap forms sigma bonds. Sideways overlap of parallel p orbitals forms pi bonds above and below the internuclear axis.","Double = 1σ + 1π; triple = 1σ + 2π.","sigmapi"],
["Hybridisation: sp and sp²","sp combines one s and one p orbital to form two linear hybrids. sp² combines one s and two p orbitals to form three trigonal-planar hybrids.","Hybrid orbitals are directed bonding models.","hybrid"],
["Hybridisation: sp³","One s and three p orbitals form four sp³ hybrids directed tetrahedrally. Lone pairs alter the molecular shape.","CH₄, NH₃ and H₂O have different shapes despite sp³ electron-domain descriptions.","hybrid"],
["Hypervalent textbook geometries","Traditional sp³d and sp³d² descriptions are often used for trigonal-bipyramidal and octahedral arrangements.","Do not interpret these labels as proof of substantial d-orbital participation; MO descriptions are more appropriate for hypervalent bonding.","hyper"],
["Molecular Orbital Theory","Atomic orbitals combine across the molecule. Constructive combination gives a lower-energy bonding MO; destructive combination gives an antibonding MO.","The number of MOs formed equals the number of AOs combined.","mot"],
["MO energy ordering","Compare the second-period MO order for B₂–N₂ with O₂–Ne₂. s–p mixing changes the relative σ2p and π2p order.","Use the correct ordering for the species being filled.","moenergy"],
["Bond order and magnetic nature","Bond order = (Nᵦ − Nₐ)/2. Unpaired electrons indicate paramagnetism; all paired electrons indicate diamagnetism.","N₂: bond order 3 and diamagnetic; O₂: bond order 2 and paramagnetic.","bondorder"],
["Why oxygen is paramagnetic","O₂ has two unpaired electrons in the degenerate antibonding π*2p orbitals in its ground-state MO configuration.","This observation is explained by Molecular Orbital Theory.","oxygen"],
["Hydrogen bonding","Water molecules form hydrogen bonds between H attached to O and a lone-pair-bearing O on a neighbouring molecule.","Hydrogen bonds affect boiling point, viscosity and water's structure.","hbond"],
["Ice and water network","Ordinary ice has an open hydrogen-bonded structure, making it less dense than liquid water.","The open lattice explains why ice floats.","ice"],
["Molecular geometry and polarity lab","Switch among representative molecules and inspect their three-dimensional shape, atom labels and net dipole direction.","Geometry and bond polarity together determine molecular polarity.","polaritylab"],
["Revision: compare bonding models","Lewis, VSEPR, Valence Bond and Molecular Orbital models answer different structural questions.","Choose the model that matches the question being asked.","revision"]
];
const element={H:["Hydrogen",1,0xe8f1ff],C:["Carbon",6,0x454b59],N:["Nitrogen",7,0x477bff],O:["Oxygen",8,0xf05b65],F:["Fluorine",9,0x56c878],Na:["Sodium",11,0xc6a5ff],Cl:["Chlorine",17,0x55c878],B:["Boron",5,0xe5b34c],Be:["Beryllium",4,0x63c6b6],P:["Phosphorus",15,0xe39a48],S:["Sulfur",16,0xe8d34e],Xe:["Xenon",54,0x8c85e8],Br:["Bromine",35,0xb77a56]};
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x10152d,15,42);
const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,0,9);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;view.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0xdce6ff,1.55));const keyLight=new THREE.PointLight(0x6bdcff,48,35);keyLight.position.set(4,5,7);scene.add(keyLight);const rim=new THREE.PointLight(0x987cff,28,28);rim.position.set(-5,-2,4);scene.add(rim);
const root=new THREE.Group();scene.add(root);let movers=[],i=0,playing=true,elapsed=0,speed=1,rx=0,ry=0,dist=9,drag=false,x0=0,y0=0;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const mat=(c,metal=.18,rough=.35)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
const v=(x,y,z=0)=>new THREE.Vector3(x,y,z);
function ball(r,c,x,y,z=0){const o=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),mat(c,.25,.25));o.position.set(x,y,z);root.add(o);return o;}
function rod(a,b,r=.035,c=0x9aa9cf){const d=new THREE.Vector3().subVectors(b,a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),12),mat(c));o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(v(0,1),d.normalize());root.add(o);return o;}
function line(a,b,c=0x9b8bff){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.8}));root.add(o);return o;}
function ring(r,c,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.TorusGeometry(r,.025,8,64),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.78}));o.position.set(x,y,z);root.add(o);return o;}
function labelSprite(text){const canvas=document.createElement("canvas");canvas.width=512;canvas.height=112;const ctx=canvas.getContext("2d");ctx.fillStyle="rgba(8,15,38,.94)";ctx.strokeStyle="rgba(139,178,255,.95)";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(5,5,502,102,20);ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.font="bold 30px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,256,56,470);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));s.scale.set(1.4,.31,1);return s;}
function atom(sym,x,y,z=0,r=.34){const info=element[sym]||[sym,0,0x9ab4ff],g=new THREE.Group();g.position.set(x,y,z);root.add(g);const sphere=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),mat(info[2],.3,.22));g.add(sphere);const label=labelSprite(info[0]+" ("+sym+")");label.position.set(0,-r-.32,.05);g.add(label);g.userData={symbol:sym,name:info[0],atomicNumber:info[1]};return g;}
function bond(a,b,order=1){const start=a.position,end=b.position,dir=new THREE.Vector3().subVectors(end,start),perp=new THREE.Vector3(-dir.y,dir.x,0).normalize().multiplyScalar(.075);for(let n=0;n<order;n++){const off=(n-(order-1)/2)*.13;rod(start.clone().add(perp.clone().multiplyScalar(n-(order-1)/2)),end.clone().add(perp.clone().multiplyScalar(n-(order-1)/2)),.035,n===0?0xc4d6ff:0x8b9ee0);}}
function reset(){root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});root.clear();movers=[];root.rotation.set(0,0,0);rx=ry=0;}
function molecule(spec,scale=1){const nodes=spec.map(a=>atom(a[0],a[1]*scale,a[2]*scale,a[3]||0,a[4]||.3));spec.forEach((a,j)=>{if(a[5]!==undefined&&nodes[a[5]])bond(nodes[j],nodes[a[5]],a[6]||1);});return nodes;}
function electronPair(x,y,c=0x76e5ff){const a=ball(.065,c,x-.09,y),b=ball(.065,c,x+.09,y);return [a,b];}
function valenceCount(name){return ({H2:2,He2:4,Li2:2,C2:8,N2:10,O2:12,F2:14,Ne2:16}[name]||2);}
function build(k){
 reset();
 if(k==="atoms"){const specs=[["H",-2.8,0],["O",-1.65,0],["C",-.45,0],["N",.75,0],["Na",2,0],["Cl",3.05,0]];specs.forEach(([s,x,y])=>{const a=atom(s,x,y,0,.27);ring(.45,0x6c85bb,x,y);});}
 else if(k==="bondtypes"){const a=atom("Na",-2,0),b=atom("Cl",-1,0);line(v(-1.4,0),v(1,0),0xffca72);const c=atom("H",1.5,.5),d=atom("H",2.3,.5);bond(c,d);const e=atom("C",1.5,-1.1),f=atom("O",2.4,-1.1);bond(e,f,2);}
 else if(k==="lewis"||k==="octet"||k==="exceptions"){const symbols=k==="lewis"?["C","N","O","F"]:k==="octet"?["Na","Cl","H"]:["B","N","P","S"];symbols.forEach((s,j)=>{const x=(j-(symbols.length-1)/2)*1.65,a=atom(s,x,0,0,.3),val={H:1,C:4,N:5,O:6,F:7,Na:1,Cl:7,B:3,P:5,S:6}[s]||0;for(let q=0;q<val;q++){const ang=q/Math.max(val,1)*Math.PI*2;const d=ball(.055,0x7de7ff,x+Math.cos(ang)*.52,Math.sin(ang)*.52);}});}
 else if(k==="ionic"||k==="lattice"){if(k==="ionic"){atom("Na",-1.6,0,0,.4);atom("Cl",1.6,0,0,.48);ring(.72,0x9b83ff,-1.6);ring(.9,0x63dfff,1.6);const e=ball(.08,0xffd66f,-1.1,.25,.2),start=v(-1.1,.25,.2),end=v(1.1,.25,.2);let transfer=0;movers.push(()=>{transfer=Math.min(1,transfer+.012);e.position.lerpVectors(start,end,transfer);});line(v(-.9,0),v(.9,0),0xffd66f);}else{for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++){const sym=(x+y+z)%2===0?"Na":"Cl";atom(sym,(x-.5)*1.55,(y-.5)*1.55,(z-.5)*1.55,sym==="Na"?.24:.29);}}}
 else if(k==="latticeenergy"||k==="bornhaber"){const steps=k==="bornhaber"?["Na(s)","Na(g)","Na⁺(g)","Cl(g)","Cl⁻(g)","NaCl(s)"]:["low charge","high charge","large ions","small ions"];steps.forEach((s,j)=>{const x=-2.7+j*(5.4/(steps.length-1));ball(.19,k==="bornhaber"?[0x61c8ee,0x7b9af0,0xffbd69,0x65c7a8,0x9c83f0,0xff8a9d][j]:j<2?0x65c7ee:0xffbd69,x,0);const l=labelSprite(s);l.position.set(x,-.48,0);root.add(l);if(j)line(v(x-5.4/(steps.length-1),0),v(x,0),0x8d9bd1);});const caption=labelSprite(k==="bornhaber"?"Sodium (Na) + Chlorine (Cl)" :"Sodium (Na) + Chloride (Cl⁻) · lattice energy and radius");caption.position.set(0,1.65,0);root.add(caption);}
 else if(k==="covalent"||k==="coordinate"||k==="lewisbuilder"){const choices=k==="covalent"?["H2","O2","N2","Cl2"]:k==="coordinate"?["NH4+","H3O+"]:["H2O","NH3","CH4","CO2","BF3"];const sel=document.createElement("select");sel.setAttribute("aria-label","Choose molecule");choices.forEach(q=>{const o=document.createElement("option");o.value=q;o.textContent=q;sel.append(o);});tools.querySelector("[data-molecule-picker]")?.replaceWith(sel);sel.dataset.moleculePicker="";sel.addEventListener("change",()=>drawMolecule(sel.value));drawMolecule(choices[0]);}
 else if(k==="formal"){const n=atom("N",0,0);for(let j=0;j<3;j++){const a=atom("H",Math.cos(j*2*Math.PI/3)*1.2,Math.sin(j*2*Math.PI/3)*1.2);bond(n,a);}electronPair(.55,.52);const t=labelSprite("FC = 5 − 2 − 6/2 = 0");t.position.set(0,-1.8,0);root.add(t);}
 else if(k==="resonance"){const c=atom("C",0,0,0,.32);for(let j=0;j<3;j++){const ang=j*2*Math.PI/3-Math.PI/2,o=atom("O",Math.cos(ang)*1.65,Math.sin(ang)*1.65,0,.27);bond(c,o,j===0?2:1);}const note=labelSprite("CO₃²⁻ · 3 equivalent contributors");note.position.set(0,-2.3,0);root.add(note);for(let j=0;j<3;j++){const q=ring(.15,0x75e5ff,Math.cos(j*2.09)*1.65,Math.sin(j*2.09)*1.65);movers.push(t=>q.rotation.z=t*.7+j);}}
 else if(k==="bondlength"){for(let j=0;j<3;j++){const x=-2.25+j*2.25,a=atom("C",x-.42,0,0,.24),b=atom("C",x+.42,0,0,.24);bond(a,b,j+1);const l=labelSprite(["C–C","C=C","C≡C"][j]);l.position.set(x,-.82,0);root.add(l);}}
 else if(k==="bondangle"){const c=atom("C",0,0,0,.32),pts=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].map(q=>q.map(z=>z*.9));pts.forEach(q=>{const h=atom("H",q[0],q[1],q[2],.2);bond(c,h);});const angle=labelSprite("Tetrahedral H–C–H = 109.5°");angle.position.set(0,-1.85,0);root.add(angle);}
 else if(k==="bondenthalpy"){for(let j=0;j<3;j++){const x=-2+j*2;const a=atom("C",x-.4,0),b=atom("C",x+.4,0);bond(a,b,j+1);const l=labelSprite(["single","double","triple"][j]);l.position.set(x,-.85,0);root.add(l);}}
 else if(k==="dipole"||k==="polaritylab"){const sets=k==="dipole"?["CO2","BF3","H2O","NH3"]:["H2O","CO2","CH4","BF3"];sets.forEach((s,j)=>{const x=(j-1.5)*1.8;const center=atom(s==="H2O"?"O":s==="NH3"?"N":s==="BF3"?"B":"C",x,0,0,.27);const count=s==="CO2"?2:s==="BF3"?3:s==="CH4"?4:2;for(let q=0;q<count;q++){const a=q/count*Math.PI*2+(s==="H2O"?-.8:0),sym=s==="CO2"?"O":s==="BF3"?"F":"H",o=atom(sym,x+Math.cos(a)*.8,Math.sin(a)*.8,0,.18);bond(center,o);}const label=labelSprite(s+" · "+(s==="CO2"||s==="CH4"||s==="BF3"?"non-polar":"polar"));label.position.set(x,-1.3,0);root.add(label);});}
 else if(k==="vsepr"||k==="shapes"){const names=["BeCl2","BF3","CH4","NH3","H2O","PCl5","SF4","ClF3","XeF2","SF6","BrF5","XeF4"];const sel=tools.querySelector("[data-molecule-picker]");sel.replaceChildren(...names.map(n=>new Option(n,n)));sel.value=names[i===18?0:i===19?1:i===20?2:i===21?5:i===22?9:0];sel.onchange=()=>drawShape(sel.value);drawShape(sel.value);}
 else if(k==="vbt"||k==="sigmapi"){const c1=atom(k==="vbt"?"H":"C",-1,0,0,.28),c2=atom(k==="vbt"?"H":"C",1,0,0,.28);if(k==="vbt"){ring(.8,0x65dfff,-1);ring(.8,0xa78bfa,1);bond(c1,c2);}else{rod(v(-.55,0),v(.55,0),.08,0xffd16d);const pi1=ball(.28,0x67dfff,0,.7),pi2=ball(.28,0x67dfff,0,-.7);pi1.scale.set(1.4,.55,.55);pi2.scale.set(1.4,.55,.55);const tag=labelSprite("Carbon (C) · p orbital overlap");tag.position.set(0,-1.3,0);root.add(tag);}}
 else if(k==="hybrid"||k==="hyper"){const type=["sp","sp²","sp³","sp³d","sp³d²"][Math.min(4,i-24)],central=type==="sp"?"Be":type==="sp²"?"B":type==="sp³"?"C":type==="sp³d"?"P":"S";atom(central,0,0,.3,.3);let pts=[];if(type==="sp")pts=[[-1.65,0,0],[1.65,0,0]];else if(type==="sp²")pts=[[1.45,0,0],[-.725,1.26,0],[-.725,-1.26,0]];else if(type==="sp³")pts=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].map(q=>q.map(z=>z*.95));else if(type==="sp³d")pts=[[0,0,1.5],[0,0,-1.5],[1.5,0,0],[-.75,1.3,0],[-.75,-1.3,0]];else pts=[[1.45,0,0],[-1.45,0,0],[0,1.45,0],[0,-1.45,0],[0,0,1.45],[0,0,-1.45]];pts.forEach((q,j)=>{ball(.23,[0x65dfff,0xa78bfa,0xffbd69,0x63c9a8,0xf080a4,0x9e9af7][j],q[0],q[1],q[2]);const l=labelSprite(type+" hybrid");l.position.set(q[0],q[1]-.42,q[2]);root.add(l);});}}
 else if(k==="mot"||k==="moenergy"||k==="bondorder"||k==="oxygen"){const names=["H2","He2","Li2","C2","N2","O2","F2","Ne2"],sel=tools.querySelector("[data-molecule-picker]");sel.replaceChildren(...names.map(n=>new Option(n,n)));sel.value=k==="oxygen"?"O2":k==="bondorder"?"N2":"H2";let extra=0;const draw=()=>drawMO(sel.value,extra);sel.onchange=()=>{extra=0;draw();};tools.querySelector(".ev3d-mo-controls")?.remove();const controls=document.createElement("div");controls.className="ev3d-mo-controls";controls.innerHTML='<button type="button" data-mo-minus aria-label="Remove one electron">− Electron</button><button type="button" data-mo-plus aria-label="Add one electron">+ Electron</button>';tools.appendChild(controls);controls.querySelector("[data-mo-minus]").addEventListener("click",()=>{extra=Math.max(-valenceCount(sel.value),extra-1);draw();});controls.querySelector("[data-mo-plus]").addEventListener("click",()=>{extra=Math.min((["H2","He2","Li2"].includes(sel.value)?4:16)-valenceCount(sel.value),extra+1);draw();});draw();}
 else if(k==="hbond"||k==="ice"){const coords=k==="ice"?[[0,0,0],[-1,1,.5],[1,1,-.5],[-1,-1,1],[1,-1,-1],[-2,0,-.8],[2,0,.8]]:[[0,0,0],[-1.8,.3,.55],[1.8,.3,-.55],[0,1.6,.9]];const oxy=[];coords.forEach(([x,y,z])=>{const o=atom("O",x,y,z,.3);oxy.push(o);const h1=atom("H",x-.36,y-.48,z+.18,.16),h2=atom("H",x+.36,y-.48,z-.18,.16);bond(o,h1);bond(o,h2);});for(let j=1;j<oxy.length;j++)line(oxy[0].position.clone().add(v(0,.4,0)),oxy[j].position.clone().add(v(0,.4,0)),0x67dfff);}
 else if(k==="revision"){const labels=["Lewis","VSEPR","VB","MO","H-bond"];labels.forEach((s,j)=>{const x=-2.4+j*1.2;ball(.28,[0x65dfff,0xa78bfa,0xffbd69,0x63c9a8,0xf080a4][j],x,0);const l=labelSprite(s);l.position.set(x,-.55,0);root.add(l);});const elements=labelSprite("Hydrogen (H) · Carbon (C) · Nitrogen (N) · Oxygen (O) · Fluorine (F)");elements.position.set(0,-1.55,0);root.add(elements);}
}
function drawMolecule(name){
 reset();
 const maps={
 "H2":[["H",-0.7,0],["H",.7,0]],
 "O2":[["O",-.75,0],["O",.75,0]],
 "N2":[["N",-.75,0],["N",.75,0]],
 "Cl2":[["Cl",-.75,0],["Cl",.75,0]],
 "NH4+":[["N",0,0],["H",0,1.15],["H",1.15,0],["H",0,-1.15],["H",-1.15,0]],
 "H3O+":[["O",0,0],["H",0,1.15],["H",1.05,-.58],["H",-1.05,-.58]],
 "H2O":[["O",0,0],["H",-.78,.95],["H",.78,.95]],
 "NH3":[["N",0,0],["H",0,1.15],["H",1.08,-.58],["H",-1.08,-.58]],
 "CH4":[["C",0,0],["H",0,1.2],["H",1.1,0],["H",0,-1.2],["H",-1.1,0]],
 "CO2":[["C",0,0],["O",-1.35,0],["O",1.35,0]],
 "BF3":[["B",0,0],["F",0,1.25],["F",1.08,-.62],["F",-1.08,-.62]]
 };
 const atoms=maps[name]||maps.H2;
 const nodes=atoms.map((q,j)=>atom(q[0],q[1],q[2],0,j===0&&atoms.length>2?.32:.23));
 const pairs=name==="O2"?[[0,1,2]]:name==="N2"?[[0,1,3]]:name==="CO2"?[[0,1,2],[0,2,2]]:atoms.length===2?[[0,1,1]]:atoms.slice(1).map((_,j)=>[0,j+1,1]);
 pairs.forEach(([a,b,order])=>bond(nodes[a],nodes[b],order));
 if(["H2","O2","N2","Cl2"].includes(name)){const order=name==="O2"?2:name==="N2"?3:1;for(let j=0;j<order;j++){const e1=ball(.05,0xffd36d,0,.12,0),e2=ball(.05,0xffd36d,0,-.12,0);movers.push(t=>{const a=t*1.8+j*2.1;e1.position.set(0,Math.cos(a)*.16,Math.sin(a)*.16);e2.position.set(0,-Math.cos(a)*.16,-Math.sin(a)*.16);});}}
 if(name==="NH3"||name==="H2O"||name==="H3O+")electronPair(.48,-.28,0xffcf70);
 const caption=labelSprite(name+" · molecular model");caption.position.set(0,-2,0);root.add(caption);
}
function drawMO(name,extra=0){
 reset();
 const valence={H2:2,He2:4,Li2:2,C2:8,N2:10,O2:12,F2:14,Ne2:16};
 const cap=["H2","He2","Li2"].includes(name)?4:16;const total=Math.max(0,Math.min(cap,(valence[name]||2)+extra));
 let orbitals;
 if(name==="H2"||name==="He2"){
  orbitals=[{label:"σ 1s",energy:-.8,group:0,bond:true},{label:"σ* 1s",energy:.8,group:1,anti:true}];
 }else{
  const late=["O2","F2","Ne2"].includes(name);
  orbitals=late?[
   {label:"σ 2s",energy:-1.35,group:0,bond:true},{label:"σ* 2s",energy:-.85,group:1,anti:true},
   {label:"σ 2p_z",energy:-.05,group:2,bond:true},{label:"π 2pₓ",energy:.18,group:3,bond:true},{label:"π 2pᵧ",energy:.18,group:3,bond:true},
   {label:"π* 2pₓ",energy:.78,group:4,anti:true},{label:"π* 2pᵧ",energy:.78,group:4,anti:true},{label:"σ* 2p_z",energy:1.25,group:5,anti:true}
  ]:[
   {label:"σ 2s",energy:-1.35,group:0,bond:true},{label:"σ* 2s",energy:-.85,group:1,anti:true},
   {label:"π 2pₓ",energy:-.1,group:2,bond:true},{label:"π 2pᵧ",energy:-.1,group:2,bond:true},{label:"σ 2p_z",energy:.35,group:3,bond:true},
   {label:"π* 2pₓ",energy:.82,group:4,anti:true},{label:"π* 2pᵧ",energy:.82,group:4,anti:true},{label:"σ* 2p_z",energy:1.25,group:5,anti:true}
  ];
  if(name==="Li2")orbitals=orbitals.slice(0,2);
 }
 let remaining=total,bonding=0,antibonding=0,unpaired=0;
 const groups=[...new Set(orbitals.map(o=>o.group))];
 groups.forEach(group=>{
  const set=orbitals.filter(o=>o.group===group);
  // Hund filling: singly occupy degenerate orbitals before pairing.
  set.forEach(o=>{if(remaining>0){o.fill=1;remaining--;}else o.fill=0;});
  set.forEach(o=>{if(remaining>0&&o.fill<2){o.fill++;remaining--;}});
 });
 orbitals.forEach(o=>{o.fill=o.fill||0;if(o.anti)antibonding+=o.fill;else bonding+=o.fill;if(o.fill===1)unpaired++;});
 const min=Math.min(...orbitals.map(o=>o.energy)),max=Math.max(...orbitals.map(o=>o.energy));
 orbitals.forEach(o=>{
  const y=o.energy,x=o.label.includes("π")?-1.05:0;
  rod(v(x-.48,y),v(x+.48,y),.035,o.anti?0xffbd69:0x68dfff);
  const tag=labelSprite(o.label);tag.position.set(x,y+.23,0);root.add(tag);
  for(let e=0;e<o.fill;e++){const dot=ball(.075,0xffffff,x-.13+e*.26,y+.02,.2);}
 });
 const bo=(bonding-antibonding)/2,el={H2:"Hydrogen (H)",He2:"Helium (He)",Li2:"Lithium (Li)",C2:"Carbon (C)",N2:"Nitrogen (N)",O2:"Oxygen (O)",F2:"Fluorine (F)",Ne2:"Neon (Ne)"}[name]||"Element";
 const caption=labelSprite(el+" · "+name+" · BO "+bo+" · "+(unpaired?"paramagnetic":"diamagnetic"));caption.position.set(0,-1.9,0);root.add(caption);
 const totalTag=labelSprite("Valence electrons: "+total+" · Unpaired: "+unpaired);totalTag.position.set(0,2.05,0);root.add(totalTag);
}function drawShape(name){
 reset();
 const defs={
 "BeCl2":["Be","Cl","linear"],"BF3":["B","F","trigonal planar"],"CH4":["C","H","tetrahedral"],"NH3":["N","H","trigonal pyramidal"],"H2O":["O","H","bent"],"PCl5":["P","Cl","trigonal bipyramidal"],"SF4":["S","F","see-saw"],"ClF3":["Cl","F","T-shaped"],"XeF2":["Xe","F","linear"],"SF6":["S","F","octahedral"],"BrF5":["Br","F","square pyramidal"],"XeF4":["Xe","F","square planar"]};
 const [central,outer,shape]=defs[name],c=atom(central,0,0,0,.35);let pts=[];
 if(name==="BeCl2"||name==="XeF2")pts=[[-1.7,0,0],[1.7,0,0]];
 else if(name==="BF3")pts=[[0,1.5,0],[1.3,-.75,0],[-1.3,-.75,0]];
 else if(name==="CH4")pts=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].map(q=>q.map(z=>z*.88));
 else if(name==="NH3"){const polar=68.1*Math.PI/180;pts=Array.from({length:3},(_,j)=>{const a=j*2*Math.PI/3;return [Math.sin(polar)*Math.cos(a)*1.5,Math.sin(polar)*Math.sin(a)*1.5,Math.cos(polar)*1.5];});}
 else if(name==="H2O"){const a=104.5*Math.PI/180;pts=[[-Math.sin(a/2)*1.5,Math.cos(a/2)*1.5,0],[Math.sin(a/2)*1.5,Math.cos(a/2)*1.5,0]];}
 else if(name==="PCl5")pts=[[0,0,1.55],[0,0,-1.55],[1.5,0,0],[-.75,1.3,0],[-.75,-1.3,0]];
 else if(name==="SF4")pts=[[0,0,1.5],[0,0,-1.5],[1.5,0,0],[-.75,-1.3,0]];
 else if(name==="ClF3")pts=[[0,0,1.5],[0,0,-1.5],[1.5,0,0]];
 else if(name==="SF6")pts=[[1.45,0,0],[-1.45,0,0],[0,1.45,0],[0,-1.45,0],[0,0,1.45],[0,0,-1.45]];
 else if(name==="BrF5")pts=[[1.45,0,0],[-1.45,0,0],[0,1.45,0],[0,-1.45,0],[0,0,1.45]];
 else if(name==="XeF4")pts=[[1.45,0,0],[-1.45,0,0],[0,1.45,0],[0,-1.45,0]];
 pts.forEach(q=>{const a=atom(outer,q[0],q[1],q[2],.23);bond(c,a);});
 const l=labelSprite(name+" · "+shape);l.position.set(0,-2.15,0);root.add(l);
 const lone=name==="NH3"?1:name==="H2O"?2:name==="SF4"?1:name==="ClF3"?2:name==="XeF2"?3:name==="BrF5"?1:name==="XeF4"?2:0;
 for(let j=0;j<lone;j++){const a=j/lone*Math.PI*2;electronPair(Math.cos(a)*.55,Math.sin(a)*.55,0xffcc6b);}
}
const title=$("[data-ev3d-title]"),desc=$("[data-ev3d-explanation]"),point=$("[data-ev3d-keypoint]"),count=$("[data-ev3d-count]"),bar=$("[data-ev3d-progress]"),prev=$("[data-ev3d-prev]"),next=$("[data-ev3d-next]"),play=$("[data-ev3d-play]"),resetBtn=$("[data-ev3d-reset]");
const tools=document.createElement("div");tools.className="ev3d-chemistry-tools";tools.innerHTML='<label>Playback speed <select aria-label="Playback speed"><option value=".75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></label><label data-picker-wrap>Model <select data-molecule-picker aria-label="Choose model"><option>Use lesson controls</option></select></label><span>36 guided lessons · drag to rotate · scroll to zoom</span>';$(".ev3d-side").appendChild(tools);tools.querySelector("select[aria-label='Playback speed']").addEventListener("change",e=>speed=Number(e.target.value)||1);
function show(){const lesson=lessons[i];title.textContent=String(i+1).padStart(2,"0")+" · "+lesson[0];desc.textContent=lesson[1];point.textContent=lesson[2];count.textContent="LESSON "+(i+1)+" / "+lessons.length;bar.style.width=((i+1)/lessons.length*100)+"%";prev.disabled=i===0;next.disabled=i===lessons.length-1;tools.querySelector(".ev3d-mo-controls")?.remove();const picker=tools.querySelector("[data-molecule-picker]");picker.onchange=null;picker.replaceChildren(new Option("Use lesson model",""));build(lesson[3]);elapsed=0;}
function step(n){i=Math.max(0,Math.min(lessons.length-1,n));show();}
function setPlay(v){playing=v;play.textContent=v?"Pause film":"Play film";play.setAttribute("aria-pressed",String(v));}
prev.addEventListener("click",()=>step(i-1));next.addEventListener("click",()=>step(i+1));play.addEventListener("click",()=>setPlay(!playing));resetBtn.textContent="Replay film";resetBtn.addEventListener("click",()=>{dist=9;camera.position.z=dist;setPlay(true);step(0);});
renderer.domElement.addEventListener("pointerdown",e=>{drag=true;x0=e.clientX;y0=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;ry+=(e.clientX-x0)*.006;rx+=(e.clientY-y0)*.006;x0=e.clientX;y0=e.clientY;});
renderer.domElement.addEventListener("pointerup",()=>drag=false);renderer.domElement.addEventListener("pointercancel",()=>drag=false);
renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();dist=Math.max(5.5,Math.min(14,dist+Math.sign(e.deltaY)*.5));camera.position.z=dist;},{passive:false});
function resize(){const w=view.clientWidth||640,h=view.clientHeight||320;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
const observer=new ResizeObserver(resize);observer.observe(view);let last=performance.now();
function render(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!document.hidden){if(playing&&!reduced){elapsed+=dt*speed;if(elapsed>18&&i<lessons.length-1)step(i+1);movers.forEach(fn=>fn(now/1000*speed));}root.rotation.x+=(rx-root.rotation.x)*.06;root.rotation.y+=(ry-root.rotation.y)*.06;if(playing&&!drag&&!reduced)root.rotation.y+=dt*.08;renderer.render(scene,camera);}requestAnimationFrame(render);}
show();setPlay(!reduced);resize();requestAnimationFrame(render);window.addEventListener("pagehide",()=>{observer.disconnect();renderer.dispose();},{once:true});
})();