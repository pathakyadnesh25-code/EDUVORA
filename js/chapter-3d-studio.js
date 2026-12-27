/* EDUVORA 3D Learning Studio
 * Chapter-scoped interactive visual lessons. Three.js r170.
 * A scene is selected from the chapter context; unknown chapters are not
 * presented as scientifically authored lessons until a matching scene exists.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "true" || host.dataset.initialized === "chapter4") return;

  const $ = (s) => host.querySelector(s);
  const canvasHost = $("[data-ev3d-canvas]");
  const titleNode = document.querySelector("[data-learning-chapter-title]");
  const params = new URLSearchParams(location.search);
  // Resolve chapter identity before claiming the shared studio. Dedicated modules own chapters 1–4.
  const chapterTitle = (params.get("chapterName") || params.get("catalogChapter") || titleNode?.textContent || "").trim();
  const subject = (params.get("subjectName") || document.querySelector("[data-learning-subject]")?.textContent || "").trim();
  const chapterSlug = (params.get("catalogChapter") || "").toLowerCase();
  const chapterNumber = params.get("chapterNumber") || "";
  const context = (chapterTitle + " " + subject + " " + params.get("exam") + " " + chapterSlug).toLowerCase();
  // Chemistry Chapter 01 has a dedicated comprehensive concept-film module.
  if (/chemistry/i.test(subject) && (/some basic concepts of chemistry|some-basic-concepts-of-chemistry/i.test(context) || chapterNumber === "1")) return;
  // Chemistry Chapter 02 is handled by its dedicated Structure of Atom 40-scene film.
  // Chemistry Chapter 03 has a dedicated periodicity 3D learning film.
  // Chemistry Chapter 04 has a dedicated chemical bonding and molecular structure film.
  if (/chemistry/i.test(subject) && (/chemical bonding|molecular structure|chemical-bonding-and-molecular-structure/i.test(context) || chapterNumber === "4")) return;
  if (/chemistry/i.test(subject) && (/classification of elements|periodicity in properties|classification-of-elements-and-periodicity/i.test(context) || chapterNumber === "3")) return;
  if (/chemistry/i.test(subject) && (/structure of atom|structure-of-atom/i.test(context) || chapterNumber === "2")) return;
  // Chapters 14–28 are owned by the dedicated formula-reactive Physics lab module.
  if (/physics/i.test(subject) && ((Number(chapterNumber) >= 14 && Number(chapterNumber) <= 28) || /waves?|sound|electric charges|electric field|electrostatic potential|capacitance|current electricity|electric current through|moving charges|magnetic effects of electric current|magnetism and matter|electromagnetic induction|alternating current|electromagnetic waves|ray optics|wave optics|optics|dual nature|atoms?|nuclei|semiconductor|radioactivity|photoelectric|interference|diffraction/.test(context))) return;
  if (/units?[-\s]+and[-\s]+measurements|measurement[-\s]+and[-\s]+units/.test(context) || (chapterNumber === "1" && /physics/i.test(subject))) return;
  if (/motion[-\s]+in[-\s]+a[-\s]+straight[-\s]+line|straight[-\s]+line|motion[-\s]+in[-\s]+a[-\s]+plane/.test(context) || (chapterNumber === "2" && /physics/i.test(subject)) || (chapterNumber === "3" && /physics/i.test(subject))) return;
  if (/laws?[-\s]+of[-\s]+motion|newton/.test(context) || (chapterNumber === "4" && /physics/i.test(subject))) return;
  if (/work,?\s*energy|work[-\s]+energy|power/.test(context) || (chapterNumber === "5" && /physics/i.test(subject))) return;
  if (/system of particles|rotational motion|centre of mass|center of mass|moment of inertia/.test(context) || (chapterNumber === "6" && /physics/i.test(subject))) return;
  // Chapter 13 has its own formula-driven Oscillations lab.\n  if (/oscillation|simple harmonic motion|\\bshm\\b/.test(context) || chapterSlug === "oscillations" || (chapterNumber === "13" && /physics/i.test(subject))) return;\n  // Chapter 12 has its own formula-driven Kinetic Theory lab.
  if (/kinetic theory/.test(context) || chapterSlug === "kinetic-theory" || (chapterNumber === "12" && /physics/i.test(subject))) return;
  // Chapter 11 has its own formula-driven Thermodynamics lab.
  if (/thermodynamics/.test(context) || chapterSlug === "thermodynamics" || (chapterNumber === "11" && /physics/i.test(subject))) return;
  // Chapter 10 has its own formula-driven Thermal Properties of Matter lab.
  if (context.includes("thermal properties of matter") || context.includes("thermal properties") || context.includes("heat and temperature") || chapterSlug === "thermal-properties-of-matter" || (chapterNumber === "10" && /physics/i.test(subject))) return;
  // Chapter 09 has its own formula-driven Mechanical Properties of Fluids lab.
  if (context.includes("mechanical properties of fluids") || context.includes("properties of fluids") || context.includes("fluid mechanics") || chapterSlug === "mechanical-properties-of-fluids" || (chapterNumber === "9" && /physics/i.test(subject))) return;
  // Chapter 08 has its own formula-driven Mechanical Properties of Solids lab.
  if (/mechanical properties of solids|young.?s modulus|stress.?strain|elasticity/.test(context) || chapterSlug === "mechanical-properties-of-solids" || (chapterNumber === "8" && /physics/i.test(subject))) return;
  // Chapter 07 has its own formula-driven Gravitation lab; leave the shared canvas unclaimed.
  if (/gravitation/.test(context) || chapterSlug === "gravitation" || (chapterNumber === "7" && /physics/i.test(subject))) return;
  host.dataset.initialized = "true";

  const lessons = {
    motion: {
      title: "Projectile Motion: Explore the Trajectory",
      steps: [
        ["Launch and trajectory","A projectile moves forward while gravity pulls it downward. Its path is a curve called a parabola.","प्रक्षेप्य आगे बढ़ता है, जबकि गुरुत्वाकर्षण उसे नीचे खींचता है। इसका पथ परवलय कहलाता है।","Watch the ball follow a curved path. The horizontal and vertical motions happen together."],
        ["Resolve the velocity","The initial velocity can be resolved into horizontal and vertical components: u cos θ and u sin θ.","प्रारंभिक वेग को दो घटकों में बाँट सकते हैं: क्षैतिज u cos θ और ऊर्ध्वाधर u sin θ।","The horizontal component stays constant when air resistance is ignored; gravity changes the vertical component."],
        ["At the highest point","At the top of the trajectory, vertical velocity becomes zero for an instant. Horizontal velocity remains.","सबसे ऊँचे बिंदु पर ऊर्ध्वाधर वेग क्षणभर के लिए शून्य होता है। क्षैतिज वेग बना रहता है।","The object is still moving horizontally at the highest point."],
        ["Return to launch level","For an ideal projectile landing at its launch height, the ascent and descent times are equal.","यदि प्रक्षेप्य उसी ऊँचाई पर लौटे जहाँ से छोड़ा गया था, तो ऊपर जाने और नीचे आने का समय बराबर होता है।","Range depends on launch speed and angle: R = u² sin(2θ) / g."]
      ]
    },
    atom: {
      title: "Atomic Structure: A 3D Atom Model",
      steps: [
        ["Explore the atom","The nucleus sits at the centre. It contains positively charged protons and neutral neutrons.","परमाणु के केंद्र में नाभिक होता है। इसमें धनावेशित प्रोटॉन और उदासीन न्यूट्रॉन होते हैं।","The model is a learning illustration, not a scale drawing of an atom."],
        ["Electron cloud","Electrons are described by orbitals and probability distributions, not tiny planets following fixed tracks.","इलेक्ट्रॉनों को कक्षकों और प्रायिकता वितरण से समझते हैं, न कि निश्चित ग्रह-जैसे रास्तों से।","The orbit-like paths here are a simplified visual aid."],
        ["Energy levels","Electrons occupy allowed energy states. Absorbing or emitting energy can change the state.","इलेक्ट्रॉन निश्चित अनुमत ऊर्जा अवस्थाओं में रहते हैं। ऊर्जा लेने या छोड़ने से अवस्था बदल सकती है।","Energy is exchanged in discrete amounts in the simplified atomic model."]
      ]
    },
    dna: {
      title: "DNA: Double Helix Structure",
      steps: [
        ["Two strands","DNA consists of two complementary strands twisted into a double helix.","DNA दो पूरक strands से बना होता है, जो double helix बनाते हैं।","The outer strands form the backbone; base pairs connect the strands."],
        ["Base pairing","Adenine pairs with thymine, and guanine pairs with cytosine.","Adenine, thymine के साथ और guanine, cytosine के साथ जोड़ा बनाता है।","A–T and G–C are complementary base pairs."],
        ["Genetic information","The order of bases stores biological information that cells can copy and use.","Bases का क्रम जैविक जानकारी संग्रहीत करता है, जिसे कोशिकाएँ कॉपी और उपयोग करती हैं।","DNA replication copies the genetic information before cell division."]
      ]
    },
    neuron: {
      title: "Neuron: How a Nerve Cell Works",
      steps: [
        ["Neuron structure","Dendrites receive signals, the cell body integrates them, and the axon carries an electrical impulse.","Dendrites संकेत ग्रहण करते हैं, cell body उन्हें जोड़ता है और axon विद्युत संकेत आगे ले जाता है।","Identify dendrites, soma, nucleus and axon in the 3D model."],
        ["Impulse travels","An action potential travels along the axon through coordinated changes in membrane voltage.","Action potential, membrane voltage में बदलाव के कारण axon के साथ आगे बढ़ता है।","The moving pulse is a simplified representation of signal propagation."],
        ["Synaptic communication","At a chemical synapse, neurotransmitters help pass a signal to the next cell.","Chemical synapse पर neurotransmitters अगले cell तक संकेत पहुँचाने में मदद करते हैं।","The synapse is the communication junction between cells."]
      ]
    },
    cell: {
      title: "Cell: Explore the Cell Structure",
      steps: [
        ["Cell boundary","The cell membrane forms a selective boundary between the cell and its surroundings.","Cell membrane, कोशिका और उसके वातावरण के बीच चयनात्मक सीमा बनाती है।","The membrane controls movement of substances in and out."],
        ["Nucleus","The nucleus contains most of the cell's genetic material in eukaryotic cells.","Eukaryotic कोशिकाओं में nucleus में अधिकांश आनुवंशिक पदार्थ होता है।","The nucleus helps regulate cell activities."],
        ["Organelles","Organelles perform specialised jobs, such as energy conversion and protein production.","Organelles विशेष कार्य करते हैं, जैसे ऊर्जा रूपांतरण और protein निर्माण।","Mitochondria and ribosomes are examples of specialised cell structures."]
      ]
    },
    energy: {
      title: "Work, Energy and Power",
      steps: [
        ["Work is energy transfer","A force does work when it causes displacement. Work depends on force, displacement and their angle.","जब बल के कारण विस्थापन होता है, तब कार्य होता है। कार्य बल, विस्थापन और उनके बीच के कोण पर निर्भर करता है।","W = F s cos θ for a constant force."],
        ["Kinetic energy","A moving object has kinetic energy: K = ½mv².","गतिमान वस्तु में गतिज ऊर्जा होती है: K = ½mv²।","The moving ball represents energy associated with motion."],
        ["Potential energy","Near Earth's surface, gravitational potential energy change is mgh.","पृथ्वी की सतह के पास गुरुत्वीय स्थितिज ऊर्जा में परिवर्तन mgh होता है।","Energy can transfer between kinetic and potential forms."]
      ]
    }
  };

  let kind = null;
  if (/dna|molecular basis|genetic|replication|nucleic acid/.test(context)) kind = "dna";
  else if (/neuron|neural|nervous|nerve|impulse/.test(context)) kind = "neuron";
  else if (/cell|cellular|organelles|biomolecule/.test(context)) kind = "cell";
  else if (/atom|atomic|electron|periodic|chemical bonding/.test(context)) kind = "atom";
  else if (/work.*energy|energy.*power|kinetic|potential energy/.test(context)) kind = "energy";
  else if (/motion|kinematic|projectile|straight line|plane/.test(context)) kind = "motion";
  if (!kind) {
    // Do not let the shared fallback claim the viewer while chapter metadata
    // is still loading. Dedicated chapter modules (including Chapter 05)
    // must get a chance to initialize after Supabase fills the chapter title.
    const hasResolvedChapter = Boolean(
      params.get("chapterName") ||
      params.get("catalogChapter") ||
      (chapterTitle && !/^chapter learning$/i.test(chapterTitle))
    );
    if (!hasResolvedChapter) return;
    kind = "generic";
  }

  const lesson = lessons[kind] || {
    title: "Your chapter-specific 3D lesson is being prepared",
    steps: [[
      "3D lesson coming soon",
      "This chapter has been identified, but its dedicated scientific 3D model and verified explanation are not available yet. This preview is not a substitute for the chapter lesson.",
      "इस अध्याय का विशेष 3D मॉडल और सत्यापित व्याख्या अभी तैयार की जा रही है। यह preview अध्याय के वास्तविक पाठ का विकल्प नहीं है।",
      "EDUVORA will add a dedicated model and reviewed explanation for this chapter."
    ]]
  };
  let step = 0, playing = true, language = "en", frame = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b1028, 14, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
  camera.position.set(0, 1.2, 9);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.setSize(canvasHost.clientWidth || 640, canvasHost.clientHeight || 380);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasHost.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xbac8ff, 1.5));
  const keyLight = new THREE.PointLight(0x8e7bff, 42, 30); keyLight.position.set(3,5,7); scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x48dfff, 22, 25); fillLight.position.set(-5,-2,4); scene.add(fillLight);
  const root = new THREE.Group(); scene.add(root);
  const movers = [];
  const material = (color, metalness=.2, roughness=.35) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const sphere = (r,c,x,y,z,parent=root) => {const m=new THREE.Mesh(new THREE.SphereGeometry(r,32,24),material(c));m.position.set(x,y,z);parent.add(m);return m;};
  const line = (points,color=0x70dcff,opacity=.8,parent=root) => {const g=new THREE.BufferGeometry().setFromPoints(points);const m=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity}));parent.add(m);return m;};
  const tube = (points,r,color,parent=root) => {const curve=new THREE.CatmullRomCurve3(points);const m=new THREE.Mesh(new THREE.TubeGeometry(curve,100,r,8,false),material(color,.35,.3));parent.add(m);return m;};
  const ring = (radius,color,x,y,z,parent=root) => {const m=new THREE.Mesh(new THREE.TorusGeometry(radius,.018,8,120),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65}));m.position.set(x,y,z);parent.add(m);return m;};

  function buildMotion(){
    const pts=[];for(let i=0;i<=100;i++){const t=i/100;pts.push(new THREE.Vector3(-3.4+6.8*t, -1.55+2.7*4*t*(1-t),0));}
    tube(pts,.025,0x61dfff);
    line([new THREE.Vector3(-3.4,-1.55,0),new THREE.Vector3(3.4,-1.55,0)],0x9ba7d6,.4);
    const ball=sphere(.19,0xffc66d,-3.4,-1.55,0);movers.push({object:ball,update:t=>{const u=(t%1);ball.position.set(-3.4+6.8*u,-1.55+2.7*4*u*(1-u),0);}});
    const apex=sphere(.07,0xff7bc5,0,1.15,0);ring(.22,0xff7bc5,0,1.15,0);
    for(let i=0;i<7;i++){const x=-2.7+i*.9;line([new THREE.Vector3(x,-1.2,0),new THREE.Vector3(x,-.7,0)],0x9b8bff,.4);}
  }
  function buildAtom(){
    sphere(.48,0xff668f,0,0,0);
    sphere(.2,0xffd36c,-.18,.2,.15);sphere(.18,0x7ee7ff,.2,-.18,.16);
    for(let i=0;i<3;i++){const g=new THREE.Group();root.add(g);const o=ring(1.35, i===1?0x65e4ff:0x9a83ff,0,0,0,g);o.rotation.x=Math.PI/2*(i/3);o.rotation.y=i*Math.PI/3;
      const e=sphere(.105,0x73eaff,1.35,0,0,g);movers.push({object:g,update:t=>{g.rotation.y=.5+t*.35+i*.9;g.rotation.x=.35+Math.sin(t*.3+i)*.2;}});}
  }
  function buildDNA(){
    const a=[],b=[];for(let i=0;i<=120;i++){const t=i/120*Math.PI*5.5,y=-2.3+i/120*4.6;a.push(new THREE.Vector3(Math.cos(t)*.85,y,Math.sin(t)*.85));b.push(new THREE.Vector3(Math.cos(t+Math.PI)*.85,y,Math.sin(t+Math.PI)*.85));}
    tube(a,.075,0x63dfff);tube(b,.075,0xff7fc9);
    for(let i=0;i<=28;i++){const t=i/28*Math.PI*5.5,y=-2.3+i/28*4.6;line([new THREE.Vector3(Math.cos(t)*.85,y,Math.sin(t)*.85),new THREE.Vector3(Math.cos(t+Math.PI)*.85,y,Math.sin(t+Math.PI)*.85)],i%2?0xffd36c:0xa9a0ff,.85);}
    movers.push({object:root,update:t=>{root.rotation.y=t*.28;}});
  }
  function buildNeuron(){
    sphere(.55,0xffbb73,0,0,0);
    sphere(.2,0xff6d91,0,0,0);
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const pts=[new THREE.Vector3(Math.cos(a)*.4,Math.sin(a)*.4,0),new THREE.Vector3(Math.cos(a)*1.05,Math.sin(a)*.95,.05),new THREE.Vector3(Math.cos(a)*1.55,Math.sin(a)*1.35,.1)];tube(pts,.055,0x6adfff);for(let j=0;j<2;j++){const q=pts[1+j];const end=q.clone().add(new THREE.Vector3(Math.cos(a+j*.35)*.42,Math.sin(a+j*.35)*.42,0));tube([q,end],.025,0x6adfff);}}
    const axonPts=[new THREE.Vector3(.45,-.15,0),new THREE.Vector3(1.25,-.45,0),new THREE.Vector3(2.25,-.6,0),new THREE.Vector3(3.25,-.3,0)];tube(axonPts,.09,0xffc66d);
    for(let i=0;i<5;i++){const x=.8+i*.48;const m=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.38,4,10),material(0x78a8ff));m.position.set(x,-.3-Math.sin(i/4)*.2,.02);m.rotation.z=Math.PI/2;root.add(m);}
    const pulse=sphere(.1,0xffffff,.55,-.18,.12);movers.push({object:pulse,update:t=>{const u=(t%2)/2;pulse.position.set(.55+2.7*u,-.18-.35*u,.14);pulse.visible=u<.99;}});
  }
  function buildCell(){
    const outer=new THREE.Mesh(new THREE.SphereGeometry(2.05,48,32),new THREE.MeshPhysicalMaterial({color:0x5c9dff,transparent:true,opacity:.16,roughness:.25,side:THREE.DoubleSide}));root.add(outer);
    const nucleus=sphere(.67,0xff789e,0,0,0);ring(.78,0xffa6c5,0,0,0);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const m=sphere(.17,i%2?0x7ce5c1:0xffcf72,Math.cos(a)*1.2,Math.sin(a)*.9,.2);m.scale.set(1.6,.7,.7);}
    for(let i=0;i<3;i++){const pts=[];for(let j=0;j<20;j++){const t=j/19*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(t)*(.9+i*.28),Math.sin(t)*(.55+i*.18),Math.sin(t*2)*.12));}tube(pts,.025,0x7ce5c1);}
  }
  function buildGeneric(){
    const grid = new THREE.GridHelper(7, 14, 0x6474bd, 0x28345f); grid.position.y = -1.7; root.add(grid);
    const a = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), material(0x7f75ff, .35, .25)); root.add(a);
    const b = new THREE.Mesh(new THREE.TorusKnotGeometry(.62, .12, 100, 12), material(0x55dfff, .25, .3)); b.position.set(1.7, .35, .1); root.add(b);
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(.55, 0), material(0xffbf73)); c.position.set(-1.7, -.25, .2); root.add(c);
    movers.push({object:root,update:t=>{root.rotation.y=t*.16;root.rotation.x=Math.sin(t*.12)*.08;}});
  }
  function buildEnergy(){
    line([new THREE.Vector3(-3,-1.8,0),new THREE.Vector3(3,-1.8,0)],0x8995c6,.5);
    const ramp=[];for(let i=0;i<=50;i++){const x=-2.8+i/50*5.6;ramp.push(new THREE.Vector3(x,-1.4+x*.42,0));}tube(ramp,.035,0x64dfff);
    const ball=sphere(.24,0xffc76c,-2.6,-.2,.1);movers.push({object:ball,update:t=>{const u=(t%4)/4;const x=-2.6+5.2*u;ball.position.set(x,-.2+x*.42+Math.sin(u*Math.PI)*.15,.1);}});
    for(let i=0;i<4;i++){const m=sphere(.055,0x8b8cff,-2.2+i*1.25,-1.5+i*.45,.1);movers.push({object:m,update:t=>{m.scale.setScalar(.8+.25*Math.sin(t*2+i));}});}
  }
  ({motion:buildMotion,atom:buildAtom,dna:buildDNA,neuron:buildNeuron,cell:buildCell,energy:buildEnergy,generic:buildGeneric}[kind])();

  const starGeo=new THREE.BufferGeometry(), starPos=[];for(let i=0;i<350;i++)starPos.push((Math.random()-.5)*18,(Math.random()-.5)*11,(Math.random()-.5)*7-2);
  starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPos,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x9daaff,size:.018,transparent:true,opacity:.7}));scene.add(stars);

  let dragging=false,lastX=0,lastY=0,rotX=0,rotY=0;
  renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;rotY+=(e.clientX-lastX)*.006;rotX+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
  renderer.domElement.addEventListener("pointerup",()=>dragging=false);
  renderer.domElement.addEventListener("pointercancel",()=>dragging=false);
  function resize(){const w=canvasHost.clientWidth||640,h=canvasHost.clientHeight||380;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
  const ro=new ResizeObserver(resize);ro.observe(canvasHost);
  function render(){if(!document.hidden){frame += (playing && !reduced) ? .012 : 0;root.rotation.x+=(rotX-root.rotation.x)*.06;if(kind!=="dna")root.rotation.y+=(rotY-root.rotation.y)*.06;else root.rotation.y += playing ? .0015 : 0;movers.forEach(m=>m.update(frame));stars.rotation.y=frame*.006;renderer.render(scene,camera);}requestAnimationFrame(render);}
  resize();render();

  const title=$("[data-ev3d-title]"), explanation=$("[data-ev3d-explanation]"), keypoint=$("[data-ev3d-keypoint]"), count=$("[data-ev3d-count]"), progress=$("[data-ev3d-progress]");
  function updateStep(){const s=lesson.steps[step];title.textContent=s[0];explanation.textContent=language==="en"?s[1]:s[2];keypoint.textContent=s[3];count.textContent="LESSON "+(step+1)+" / "+lesson.steps.length;progress.style.width=((step+1)/lesson.steps.length*100)+"%";$("[data-ev3d-prev]")?.toggleAttribute("disabled",step===0);$("[data-ev3d-next]")?.toggleAttribute("disabled",step===lesson.steps.length-1);}
  $("[data-ev3d-main-title]").textContent=lesson.title;
  $("[data-ev3d-lang]").addEventListener("click",e=>{language=language==="en"?"hi":"en";e.currentTarget.textContent=language==="en"?"हिन्दी":"English";updateStep();});
  $("[data-ev3d-prev]").addEventListener("click",()=>{step=Math.max(0,step-1);updateStep();});
  $("[data-ev3d-next]").addEventListener("click",()=>{step=Math.min(lesson.steps.length-1,step+1);updateStep();});
  $("[data-ev3d-play]").addEventListener("click",e=>{playing=!playing;e.currentTarget.textContent=playing?"Pause animation":"Play animation";});
  $("[data-ev3d-reset]").addEventListener("click",()=>{frame=0;rotX=0;rotY=0;root.rotation.set(0,0,0);});
  updateStep();
  host.querySelectorAll("[data-ev3d-play],[data-ev3d-next],[data-ev3d-prev],[data-ev3d-reset],[data-ev3d-lang]").forEach(b=>b.addEventListener("click",()=>{}));
  window.addEventListener("pagehide",()=>{ro.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});});
})();
