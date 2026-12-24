/* EDUVORA — Chapter 02: Motion in a Straight Line
 * 3D concept masterclass built from the supplied chapter syllabus.
 * Three.js r170; English/Hindi explanations; browser speech narration.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const host = document.querySelector("[data-ev3d-studio]");
  if (!host || host.dataset.initialized === "true") return;
  const params = new URLSearchParams(location.search);
  const context = [params.get("chapterName"), params.get("catalogChapter"), document.querySelector("[data-learning-chapter-title]")?.textContent].filter(Boolean).join(" ").toLowerCase();
  if (!/motion[-\s]+in[-\s]+a[-\s]+straight[-\s]+line|straight[-\s]+line/.test(context)) return;
  host.dataset.initialized = "true";
  const $ = s => host.querySelector(s);
  const canvasHost = $("[data-ev3d-canvas]");
  if (!canvasHost) return;

  // Each scene is a lesson, not merely a chapter title. All 34 roadmap areas are represented.
  const lessons = [
    ["Module 1 · Foundations","What is motion?","An object is in motion when its position changes with time relative to a chosen reference frame. Kinematics describes position, displacement, velocity and acceleration without studying the forces that cause motion.","किसी चुने हुए reference frame के सापेक्ष समय के साथ स्थिति बदलती है तो वस्तु गति में है। Kinematics में गति का वर्णन करते हैं, उसके कारणों का नहीं।","Motion is always described relative to a reference frame.","path"],
    ["Module 1 · Foundations","Rest and motion are relative","A passenger is at rest relative to a seated co-passenger, but moving relative to a person on the platform. Rest and motion are not absolute descriptions.","ट्रेन में बैठा यात्री दूसरे बैठे यात्री के सापेक्ष विराम में, लेकिन प्लेटफॉर्म पर खड़े व्यक्ति के सापेक्ष गतिमान है।","The same object can be at rest in one frame and moving in another.","reference"],
    ["Module 1 · Foundations","Reference point and reference frame","A reference point is a selected location. A reference frame adds an origin, coordinate axis, positive direction and clock to describe motion consistently.","Reference point चुना हुआ स्थान है। Reference frame में origin, coordinate axis, positive direction और समय मापने की clock शामिल होती है।","Choose a sign convention once and use it consistently.","reference"],
    ["Module 1 · Foundations","Position and position coordinate","Position x locates an object relative to the origin. Positive and negative coordinates indicate opposite sides of the origin; x = 0 is the origin.","Position x, origin के सापेक्ष वस्तु का स्थान बताता है। Positive और negative चिन्ह origin के विपरीत पक्ष दर्शाते हैं।","Initial position x₁; final position x₂.","position"],
    ["Module 2 · Distance and displacement","Distance: actual path length","Distance is the total length of the path travelled. It is scalar, non-negative and depends on the route, including every reversal.","Distance वास्तविक रास्ते की कुल लंबाई है। यह scalar और non-negative है तथा पूरे रास्ते पर निर्भर करती है।","Distance never decreases as the journey continues.","distance"],
    ["Module 2 · Distance and displacement","Displacement: change in position","Displacement is final position minus initial position: Δx = x₂ − x₁. It is signed in one dimension and depends only on the endpoints.","Displacement = अंतिम स्थिति − प्रारंभिक स्थिति: Δx = x₂ − x₁। यह केवल शुरुआती और अंतिम स्थान पर निर्भर है।","Distance ≥ |displacement|.","displacement"],
    ["Module 2 · Distance and displacement","A journey with reversal","Move 5 m east and 3 m west. The path length is 8 m, while the net displacement is +2 m if east is positive.","5 m पूर्व और फिर 3 m पश्चिम चलें। कुल distance 8 m है, जबकि पूर्व को positive लेने पर displacement +2 m है।","For a round trip, displacement is zero but distance is not.","distance"],
    ["Module 2 · Distance and displacement","Scalar and vector quantities","Scalars need magnitude only: distance, speed and time. Vectors need magnitude and direction: displacement, velocity and acceleration. In 1D, signs encode direction.","Scalar में केवल परिमाण चाहिए; vector में परिमाण और दिशा दोनों। 1D में direction को + और − चिन्ह से दिखाते हैं।","Negative velocity does not mean negative speed.","vector"],
    ["Module 3 · Speed and velocity","Speed: how fast distance changes","Speed is distance travelled per unit time. It is scalar, with SI unit m/s and dimension LT⁻¹.","Speed प्रति इकाई समय में तय की गई distance है। SI unit m/s और dimension LT⁻¹ है।","Speed = distance / time.","speed"],
    ["Module 3 · Speed and velocity","Average speed: total distance / total time","Average speed uses the entire path length divided by total elapsed time. Do not substitute displacement in this formula.","Average speed = कुल distance / कुल समय। इस formula में displacement का उपयोग नहीं करें।","Use total distance, including return journeys.","speed"],
    ["Module 3 · Speed and velocity","Equal distances: harmonic mean","For equal distances travelled at speeds v₁ and v₂, average speed is 2v₁v₂/(v₁+v₂). Example: 30 and 60 km/h give 40 km/h, not 45.","समान दूरी के लिए average speed = 2v₁v₂/(v₁+v₂)। 30 और 60 km/h के लिए उत्तर 40 km/h है, 45 नहीं।","Equal distances → harmonic mean.","average"],
    ["Module 3 · Speed and velocity","Equal times: arithmetic mean","For equal time intervals at speeds v₁ and v₂, average speed is (v₁+v₂)/2. For unequal intervals use total distance divided by total time.","समान समयांतराल के लिए average speed = (v₁+v₂)/2। असमान समय के लिए कुल distance/कुल समय लें।","Equal times → arithmetic mean.","average"],
    ["Module 3 · Speed and velocity","Velocity and average velocity","Velocity is the rate of change of displacement. Average velocity is Δx/Δt, a signed vector. A round trip has zero average velocity even though average speed is positive.","Velocity, displacement के बदलने की दर है। Average velocity = Δx/Δt। Round trip में यह zero हो सकती है।","Average velocity depends on net displacement.","velocity"],
    ["Module 3 · Speed and velocity","Instantaneous velocity and speed","Instantaneous velocity is v = dx/dt, the tangent slope of an x–t graph. Instantaneous speed is |v|, the magnitude of velocity.","Instantaneous velocity v = dx/dt है और x–t graph की tangent slope है। Instantaneous speed = |v|।","A negative velocity has positive speed magnitude.","velocity"],
    ["Module 4 · Acceleration","Acceleration: change in velocity","Average acceleration is (v−u)/Δt. Its SI unit is m/s² and dimension LT⁻². Instantaneous acceleration is a = dv/dt = d²x/dt².","Average acceleration = velocity में बदलाव / समय। Instantaneous acceleration a = dv/dt = d²x/dt²।","Acceleration is a vector; its sign depends on the chosen axis.","acceleration"],
    ["Module 4 · Acceleration","Positive and negative acceleration","Positive acceleration points along the positive axis; negative acceleration points opposite. Neither sign alone tells whether speed increases or decreases.","Positive acceleration positive दिशा में और negative acceleration विपरीत दिशा में है। केवल चिन्ह से speed बढ़ना या घटना तय नहीं होता।","Speed increases when velocity and acceleration have the same sign.","acceleration"],
    ["Module 4 · Acceleration","Speeding up versus slowing down","If velocity and acceleration have the same sign, speed increases. If their signs are opposite, speed decreases. Check all four sign combinations.","Velocity और acceleration के चिन्ह समान हों तो speed बढ़ती है; विपरीत हों तो घटती है।","v>0,a>0 and v<0,a<0 mean speeding up.","acceleration"],
    ["Module 4 · Acceleration","Uniform and non-uniform acceleration","Uniform acceleration changes velocity by equal amounts in equal time intervals. Non-uniform acceleration varies with time or position.","Uniform acceleration में बराबर समय में velocity बराबर मात्रा से बदलती है। Non-uniform acceleration बदलता रहता है।","The standard three motion equations require constant acceleration.","acceleration"],
    ["Module 5 · Equations of motion","First equation: v = u + at","For constant acceleration, a = (v−u)/t. Rearranging gives final velocity v = u + at.","Constant acceleration के लिए a = (v−u)/t, इसलिए v = u + at।","This equation connects velocity, time and acceleration.","equations"],
    ["Module 5 · Equations of motion","Second equation: s = ut + ½at²","For constant acceleration, average velocity is (u+v)/2. Multiply by time and substitute v = u+at to obtain s = ut + ½at².","Constant acceleration में average velocity (u+v)/2 है। v = u+at रखने पर s = ut + ½at² मिलता है।","Displacement is signed; it is not always distance.","equations"],
    ["Module 5 · Equations of motion","Third equation: v² = u² + 2as","Eliminate time between v = u+at and s = (u+v)t/2. The result is v² = u² + 2as.","दो equations से time हटाने पर v² = u² + 2as मिलता है।","Useful when time is not given.","equations"],
    ["Module 5 · Equations of motion","Choose the equation from known data","Use v=u+at, s=ut+½at², v²=u²+2as, or s=(u+v)t/2. These are valid only for constant acceleration.","दिए गए data के अनुसार equation चुनें। ये चारों relations केवल constant acceleration में लागू हैं।","Never apply constant-acceleration equations across a changing-acceleration interval.","equations"],
    ["Module 5 · Equations of motion","Successive time intervals","Split motion into stages whenever acceleration changes. The final velocity of one stage becomes the initial velocity of the next; add signed displacements.","Acceleration बदलने पर motion को अलग stages में बाँटें। एक stage की final velocity अगली की initial velocity होगी।","Solve each stage separately, then combine displacement.","stages"],
    ["Module 6 · Motion graphs","Position–time graph: slope is velocity","A horizontal x–t line means rest. A straight line has constant velocity; positive or negative slope gives its sign. A curved line means changing velocity.","x–t graph की horizontal line rest दर्शाती है। Slope velocity है; curved graph में velocity बदलती है।","Instantaneous velocity is tangent slope; average velocity is secant slope.","graphxt"],
    ["Module 6 · Motion graphs","Velocity–time graph: slope and area","The slope of a v–t graph is acceleration. Signed area under it is displacement; add absolute areas to obtain total distance.","v–t graph की slope acceleration है। इसके नीचे signed area displacement और absolute areas का योग distance देते हैं।","Area below the time axis is negative for displacement.","graphvt"],
    ["Module 6 · Motion graphs","Acceleration–time graph: area is Δv","The signed area under an a–t graph gives change in velocity, Δv = ∫a dt. A horizontal line means constant acceleration.","a–t graph के नीचे signed area velocity में बदलाव देता है: Δv = ∫a dt।","Area under a–t is not displacement.","graphat"],
    ["Module 6 · Motion graphs","Read graph areas without sign mistakes","For v–t graphs, rectangles, triangles and trapezia give signed displacement. Distance counts every region positively; direction reversal occurs when velocity changes sign.","v–t graph में rectangle, triangle और trapezium के signed area से displacement निकालें। Distance में हर क्षेत्रफल positive जोड़ें।","A zero velocity instant is not automatically a direction reversal.","graphvt"],
    ["Module 7 · Gravity","Free fall: gravity alone","Neglecting air resistance, all bodies near Earth have acceleration g ≈ 9.8 m/s² (often 10 m/s² when instructed), independent of mass.","Air resistance न मानने पर सभी वस्तुओं का gravitational acceleration समान g होता है।","Choose upward or downward as positive before writing equations.","gravity"],
    ["Module 7 · Gravity","Dropped from rest","For downward positive and u=0: v=gt, h=½gt² and v²=2gh. A body dropped through 45 m takes 3 s if g=10 m/s².","नीचे positive और u=0 लेने पर v=gt, h=½gt² और v²=2gh। 45 m गिरने में g=10 पर 3 s लगते हैं।","Gravity acts throughout the fall.","gravity"],
    ["Module 7 · Gravity","Vertical projection upwards","Taking upward positive: a=−g, v=u−gt and h=ut−½gt². At the highest point v=0 but acceleration remains −g.","ऊपर positive लेने पर a=−g, v=u−gt और h=ut−½gt²। Highest point पर v=0, लेकिन a=−g रहता है।","Zero velocity at the top does not mean zero acceleration.","throw"],
    ["Module 7 · Gravity","Maximum height and time of flight","For return to the launch height: t_up=u/g, H=u²/(2g), and total flight time T=2u/g. Return velocity is −u for upward positive.","उसी ऊँचाई पर लौटने पर t_up=u/g, H=u²/(2g), T=2u/g और final velocity −u है।","These results assume negligible air resistance and equal launch/landing heights.","throw"],
    ["Module 8 · Relative motion","Relative position, velocity and acceleration","For A relative to B: x_AB=x_A−x_B, v_AB=v_A−v_B and a_AB=a_A−a_B. Always subtract signed quantities.","B के सापेक्ष A: x_AB=x_A−x_B, v_AB=v_A−v_B और a_AB=a_A−a_B। Signed quantities घटाएँ।","Relative velocity changes sign when observer and object are exchanged.","relative"],
    ["Module 8 · Relative motion","Meeting and overtaking","For constant speeds, approaching objects have relative speed v₁+v₂. Same-direction catch-up uses v_fast−v_slow. Time = initial gap / relative speed.","विपरीत दिशा में relative speed जोड़ते हैं; समान दिशा में तेज़ और धीमे की speed घटाते हैं। समय = gap/relative speed।","For acceleration, solve relative position as a function of time.","relative"],
    ["Module 9 · Variable acceleration","Differentiate position to obtain v and a","If x=f(t), then v=dx/dt and a=d²x/dt². Example x=3t²+2t+5 gives v=6t+2 and a=6.","यदि x=f(t), तो v=dx/dt और a=d²x/dt²।","Differentiate once for velocity and twice for acceleration.","calculus"],
    ["Module 9 · Variable acceleration","Integrate acceleration or velocity","For a(t), integrate to get velocity change. For v(t), integrate to get displacement: Δv=∫a dt and Δx=∫v dt. Apply initial conditions.","a(t) को integrate करके velocity change और v(t) को integrate करके displacement पाएँ। Initial conditions लगाएँ।","Definite integrals give change over the stated interval.","calculus"],
    ["Module 9 · Variable acceleration","When acceleration depends on position","Using the chain rule, a=dv/dt=(dv/dx)(dx/dt)=v dv/dx. Thus v dv=a(x) dx can be integrated.","Chain rule से a=v dv/dx मिलता है। इसलिए v dv=a(x) dx integrate कर सकते हैं।","For a=kx, integration gives v²=kx²+C.","calculus"],
    ["Module 9 · Variable acceleration","Turning points and direction reversal","Find v=dx/dt, solve v=0, then check the sign before and after. A true reversal requires a sign change; zero velocity alone is not enough.","v=dx/dt निकालें, v=0 हल करें और पहले-बाद का sign जाँचें। Direction reversal के लिए sign बदलना चाहिए।","Split distance calculations at every reversal.","turning"],
    ["Module 10 · Exam applications","Stopping distance and reaction time","During reaction time, distance is vt_r. With constant braking retardation r, braking distance is v²/(2r). Total stopping distance is their sum.","Reaction distance vt_r है। Constant retardation r में braking distance v²/(2r) है। दोनों जोड़कर total stopping distance मिलता है।","Doubling speed quadruples braking distance if retardation is unchanged.","stopping"],
    ["Module 10 · Exam applications","Nth-second displacement","For constant acceleration, signed displacement in the nth one-second interval is s_n=u+½a(2n−1). If reversal occurs inside that second, split to find distance.","Constant acceleration में nth second का signed displacement u+½a(2n−1) है। बीच में reversal हो तो distance अलग निकालें।","The formula gives displacement, not always distance.","nth"],
    ["Module 10 · Exam applications","JEE Main problem-solving workflow","Identify the motion type, list known quantities, fix the positive direction, choose equations or graph/calculus methods, split stages and check units and direction.","Motion का प्रकार पहचानें, data लिखें, positive दिशा चुनें, सही method अपनाएँ, stages बाँटें और units जाँचें।","Distance vs displacement and speed vs velocity are common traps.","mastery"]
  ];

  let index=0, language="en", playing=true, frame=0, rotX=0, rotY=0, dragging=false, lastX=0,lastY=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene=new THREE.Scene(); scene.fog=new THREE.Fog(0x090d24,14,36);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100); camera.position.set(0,1.1,9);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7)); renderer.setSize(canvasHost.clientWidth||640,canvasHost.clientHeight||380); renderer.outputColorSpace=THREE.SRGBColorSpace; canvasHost.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xc5d0ff,1.6));
  const key=new THREE.PointLight(0x927aff,45,32); key.position.set(3,5,7); scene.add(key);
  const fill=new THREE.PointLight(0x42dfff,26,28); fill.position.set(-5,-2,4); scene.add(fill);
  const root=new THREE.Group(); scene.add(root); const movers=[];
  const mat=(c,metal=.18,rough=.34)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
  const ball=(r,c,x,y,z=0)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),mat(c));m.position.set(x,y,z);root.add(m);return m;};
  const box=(w,h,d,c,x,y,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);root.add(m);return m;};
  const line=(pts,c=0x76dcff,opacity=.9)=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(...p)));const m=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity}));root.add(m);return m;};
  const tube=(pts,r,c)=>{const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,100,r,8,false),mat(c,.25,.3));root.add(m);return m;};
  const label=(txt,x,y,z=0,color="#ffffff")=>{const c=document.createElement("canvas");c.width=512;c.height=128;const g=c.getContext("2d");g.font="bold 42px Arial";g.fillStyle=color;g.textAlign="center";g.fillText(txt,256,78);const tex=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));s.position.set(x,y,z);s.scale.set(3,.75,1);root.add(s);};
  function clear(){while(root.children.length){const o=root.children.pop();o.traverse?.(n=>{n.geometry?.dispose();if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{m.map?.dispose();m.dispose();});});}movers.length=0;root.rotation.set(0,0,0);rotX=0;rotY=0;frame=0;}
  function axis(){line([[-3.6,-1.35,0],[3.6,-1.35,0]],0x8a9bd0,.55);for(let i=0;i<=12;i++){const x=-3+i*.5;line([[x,-1.43,0],[x,-1.25,0]],0x9aa8d9,.6);}}
  function graph(kind){line([[-3.1,-1.4,0],[-3.1,2,0]],0x9ba9d7,.85);line([[-3.2,-1.35,0],[3.2,-1.35,0]],0x9ba9d7,.85);label("t",3,-1.75);label(kind==="x"?"x":kind==="v"?"v":"a",-3.35,1.9);
    if(kind==="x"){tube([[-2.8,-.9,0],[-1.8,-.35,0],[-.8,.05,0],[.2,.35,0],[1.2,.65,0],[2.6,1.15,0]],.035,0x64dcff);label("slope = velocity",.2,1.55);}
    if(kind==="v"){line([[-2.8,-.9,0],[2.6,1.25,0]],0xffc56c,.95);line([[-2.8,-1.35,0],[2.6,-1.35,0]],0x7d8bb8,.4);label("slope = a · area = Δx",.1,1.65);}
    if(kind==="a"){line([[-2.8,.55,0],[2.6,.55,0]],0x9b83ff,.95);label("area = Δv",.1,1.1);}
  }
  function build(type){
    clear(); axis();
    if(["path","reference","position","distance","displacement","vector","speed","average","velocity","relative","stages","stopping","nth"].includes(type)){
      const a=ball(.2,0xffc56c,-2.8,-1.08), b=ball(.2,0x5de4ff,2.7,-1.08);
      if(type==="path"||type==="distance"||type==="displacement"){tube([[-2.8,-1.08,0],[-1.2,.55,0],[.6,.55,0],[2.7,-1.08,0]],.045,type==="distance"?0xffbd69:0x65e5ff);const p=ball(.14,0xffffff,-2.8,-1.08);movers.push(t=>{const u=(t%5)/5;p.position.set(-2.8+5.5*u,-1.08+Math.sin(u*Math.PI)*1.55,0);});label(type==="distance"?"PATH LENGTH":"Δx = x₂ − x₁",0,1.55);}
      else if(type==="reference"){const train=box(1.8,.65,.8,0x667fe0,-.8,-.45);const passenger=ball(.18,0xffc56c,-.8,.05,.3);const observer=ball(.18,0x5de4ff,2.3,-1.05);movers.push(t=>{train.position.x=-1.3+Math.sin(t*.35)*.65;passenger.position.x=train.position.x;});label("Different observers",0,1.55);}
      else if(type==="position"){label("x = −2 m  ·  x = 0  ·  x = +3 m",0,1.55);line([[0,-1.3,0],[0,1.2,0]],0xffc56c,.8);}
      else if(type==="vector"){const ar=line([[-2,-.9,0],[2,.85,0]],0x65e5ff,1);const head=ball(.14,0xffc56c,2,.85);movers.push(t=>{head.position.x=2;head.scale.setScalar(.8+.2*Math.sin(t*2));});label("magnitude + direction",0,1.55);}
      else if(type==="speed"||type==="average"||type==="velocity"){const p=ball(.22,0xffc56c,-2.8,-1.08);line([[-2.8,-.7,0],[2.8,-.7,0]],0x6adfff,.75);movers.push(t=>{p.position.x=-2.8+((t*.6)%1)*5.6;});label(type==="average"?"total distance / total time":type==="velocity"?"Δx / Δt":"distance / time",0,1.55);}
      else if(type==="relative"){const p=ball(.22,0xffc56c,-2,-1.08),q=ball(.22,0x5de4ff,1,-1.08);movers.push(t=>{p.position.x=-2+Math.sin(t*.6)*.8;q.position.x=1+Math.sin(t*.25)*.3;});label("vAB = vA − vB",0,1.55);}
      else if(type==="stages"){const p=ball(.2,0xffc56c,-2.8,-1.08);movers.push(t=>{const u=(t%6);p.position.x=u<3?-2.8+u*1.1:.5+(u-3)*.55;});label("Stage 1  →  Stage 2",0,1.55);}
      else if(type==="stopping"){const p=ball(.22,0xffc56c,-2.7,-1.08);movers.push(t=>{const u=(t%4)/4;p.position.x=-2.7+5.4*(1-Math.pow(1-u,2));});label("reaction + braking distance",0,1.55);}
      else {label("sₙ = u + ½a(2n−1)",0,1.55);for(let i=0;i<5;i++)box(.32,.3+i*.18,.35,0x6adfff,-2+i,.0+i*.0,.25);}
    }
    else if(type==="acceleration"||type==="equations"){const p=ball(.24,0xffc56c,-2.8,-1.08);const arrow=line([[-2.4,-.25,0],[-.3,-.25,0]],0x67e5ff);movers.push(t=>{p.position.x=-2.8+((t*.45)%1)*5.6;arrow.scale.x=.65+.35*Math.sin(t*1.5);});label(type==="equations"?"v = u + at":"a = Δv / Δt",0,1.55);for(let i=0;i<3;i++)ring(.35+i*.3,[0x67e5ff,0xffc56c,0x9c8aff][i],-1+i,0,0);}
    else if(type.startsWith("graph")){graph(type==="graphxt"?"x":type==="graphvt"?"v":"a");}
    else if(type==="gravity"||type==="throw"){const ground=box(6,.12,.4,0x5b6c9f,0,-1.45);const p=ball(.25,0xffc56c,-1.7,1.6);if(type==="gravity"){movers.push(t=>{p.position.y=1.6-((t%2.3)/2.3)*2.8;});line([[-1.7,1.25,0],[-1.7,-.7,0]],0xffc56c,.8);label("a = g downward",0,1.8);}else{const curve=[];for(let i=0;i<=60;i++){const u=i/60;curve.push([-2.5+5*u,-1.35+2.7*4*u*(1-u),0]);}tube(curve,.035,0x66ddff);movers.push(t=>{const u=(t%4)/4;p.position.set(-2.5+5*u,-1.35+2.7*4*u*(1-u),0);});label("v = 0, a = −g at top",0,1.8);}}
    else if(type==="calculus"||type==="turning"){const curve=[];for(let i=0;i<=60;i++){const u=i/60;curve.push([-2.8+5.6*u,-.8+1.25*Math.sin(u*Math.PI*2),0]);}tube(curve,.045,0x65e5ff);const p=ball(.2,0xffc56c,-2.8,-.8);movers.push(t=>{const u=(t%5)/5;p.position.set(-2.8+5.6*u,-.8+1.25*Math.sin(u*Math.PI*2),0);});label(type==="turning"?"v = 0 → check sign":"v = dx/dt · a = dv/dt",0,1.7);}
    else if(type==="mastery"){for(let i=0;i<8;i++){const m=box(.42,.5,.42,[0x65ddff,0xffc56c,0x9c8aff,0x65e5b8][i%4],(i-3.5)*.7,-.8,0);movers.push(t=>{m.position.y=-.8+Math.sin(t*1.2+i)*.25;});}label("CONCEPT → MODEL → PYQ",0,1.55);}
    else {const p=ball(.25,0xffc56c,-2,-.5);movers.push(t=>p.position.x=Math.sin(t)*2);label("Motion in one dimension",0,1.5);}
  }

  // Live Motion Lab: every lesson gets adjustable physical values and a model
  // whose position/trajectory is recalculated from those values.
  const values={u:8,a:2,t:4,g:9.8,v2:5,d:30};
  const labFormula=document.createElement("div");
  labFormula.className="ev3d-live-equation";
  labFormula.setAttribute("aria-live","polite");
  labFormula.innerHTML='<span class="ev3d-equation-label">LIVE FORMULA</span><strong class="ev3d-equation-main"></strong><span class="ev3d-equation-work"></span><span class="ev3d-equation-result"></span>';
  canvasHost.appendChild(labFormula);
  const lab=document.createElement("section");
  lab.className="ev3d-motion-lab";
  lab.innerHTML='<div class="ev3d-lab-head"><strong>Interactive Motion Lab</strong><span>Change a value · watch the model</span></div><div class="ev3d-lab-grid">'+
    [['u','Initial velocity u','m/s',-20,30,1],['a','Acceleration a','m/s²',-10,10,.5],['t','Time t','s',0,10,.5],['g','Gravity g','m/s²',1,15,.1],['v2','Second velocity v₂','m/s',1,40,1],['d','Initial gap d','m',1,100,1]].map(([k,n,unit,min,max,step])=>'<label class="ev3d-slider-row"><span>'+n+' <output data-value="'+k+'"></output></span><input type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+values[k]+'"><small>'+unit+'</small></label>').join('')+
    '</div><p class="ev3d-lab-note">The displayed calculation and animated particle update when you move a slider.</p>';
  $(".ev3d-side").appendChild(lab);
  let simulationBall=null;
  function buildLive(type){
    clear();axis();
    const {u,a,t,g,v2,d}=values;
    const T=Math.max(.25,t), v=u+a*T, s=u*T+.5*a*T*T;
    const sx=n=>Math.max(-3,Math.min(3,n/Math.max(1,Math.abs(n))*2.7));
    if(type==="reference"){
      const train=box(1.8,.58,.65,0x278ca8,-1,-.48,.1), rider=ball(.16,0xffc36d,-1,.05,.35), observer=ball(.2,0x6de8ef,2.2,-1.05,.1);
      movers.push(time=>{train.position.x=-1+Math.sin(time*.5)*.8;rider.position.x=train.position.x;});
      line([[-3,-1.35,0],[3,-1.35,0]],0x55ddeb,.6);label("TRAIN FRAME  ≠  PLATFORM FRAME",0,1.55);
    }else if(type==="position"||type==="vector"){
      line([[0,-1.35,0],[0,1.35,0]],0xffc36d,.8);const p=ball(.2,0xffc36d,sx(u),-.9,.2);
      line([[0,-.55,0],[sx(u),-.55,0]],0x55e2ee,.95);label("x = "+u+" m  ·  signed coordinate",0,1.55);
      movers.push(time=>{p.position.y=-.9+.12*Math.sin(time*2);});
    }else if(type==="path"||type==="distance"||type==="displacement"){
      const turn=sx(u*T*.55), end=sx(s);
      tube([[-2.8,-1.05,0],[turn,-.1,0],[end,-1.05,0]],.045,type==="distance"?0xffc36d:0x55e2ee);
      const p=ball(.19,0xffc36d,-2.8,-1.05,.2);movers.push(time=>{const q=(time%4)/4;p.position.x=q<.5?-2.8+(turn+2.8)*q*2:turn+(end-turn)*(q-.5)*2;p.position.y=q<.5?-1.05+1.9*q*2:-.1-1.9*(q-.5)*2;});
      label(type==="distance"?"TOTAL PATH LENGTH":"NET DISPLACEMENT",0,1.55);
    }else if(type==="speed"||type==="average"||type==="velocity"){
      const p=ball(.22,0xffc36d,-2.8,-.8,.2);line([[-2.8,-.8,0],[2.8,-.8,0]],0x55e2ee,.7);
      movers.push(time=>{p.position.x=-2.8+((time*(Math.abs(u)/8+.15))%1)*5.6;});
      label(type==="average"?"EQUAL DISTANCE / EQUAL TIME":"RATE OF POSITION CHANGE",0,1.55);
    }else if(type==="relative"){
      const p=ball(.2,0xffc36d,-2,-.8,.2),q=ball(.2,0x55e2ee,1,-.8,.2);
      movers.push(time=>{const k=(time%4)/4;p.position.x=-2+Math.sign(u)*k*2;q.position.x=1+Math.sign(v2)*k*2;});
      line([[-3,-1.35,0],[3,-1.35,0]],0x7b8eae,.5);label("vAB = vA − vB",0,1.55);
    }else if(type==="gravity"||type==="throw"){
      box(6,.12,.5,0x496b83,0,-1.55,0);
      const initial=type==="gravity"?0:u, maxH=Math.max(1,Math.abs(initial*T-.5*g*T*T));
      const curve=[];for(let i=0;i<=60;i++){const q=i/60, h=initial*T*q-.5*g*T*T*q*q;curve.push([-1.7,h/maxH*2.7-.9,0]);}
      tube(curve,.045,0x55e2ee);const p=ball(.22,0xffc36d,-1.7,-.9,.2);
      movers.push(time=>{const q=(time%4)/4,h=initial*T*q-.5*g*T*T*q*q;p.position.y=h/maxH*2.7-.9;});
      label(type==="gravity"?"FREE FALL · a = g":"VERTICAL THROW · a = −g",0,1.55);
    }else if(type==="graphxt"||type==="graphvt"||type==="graphat"){
      line([[-2.8,-1.35,0],[-2.8,1.8,0]],0x9cb3c9,.8);line([[-3,-1.35,0],[3,-1.35,0]],0x9cb3c9,.8);
      if(type==="graphxt"){const pts=[];for(let i=0;i<=40;i++){const q=i/40;pts.push([-2.7+5.4*q,-.9+Math.max(-1.5,Math.min(2,sx(u*T*q+.5*a*T*T*q*q)))*.65,0]);}tube(pts,.04,0x55e2ee);label("x–t · slope = velocity",0,1.55);}
      if(type==="graphvt"){const y0=-.8+u/20, y1=-.8+v/20;line([[-2.7,y0,0],[2.7,y1,0]],0xffc36d,1);label("v–t · slope = a · area = Δx",0,1.55);}
      if(type==="graphat"){const y=-.7+a/12;line([[-2.7,y,0],[2.7,y,0]],0x55e2ee,1);label("a–t · signed area = Δv",0,1.55);}
    }else if(type==="stopping"){
      const r=Math.max(.1,Math.abs(a)), stop=u*u/(2*r), p=ball(.23,0xffc36d,-2.8,-.8,.2);
      line([[-2.8,-.8,0],[sx(stop),-.8,0]],0xffc36d,.9);
      movers.push(time=>{const q=(time%4)/4;p.position.x=-2.8+(sx(stop)+2.8)*(1-Math.pow(1-q,2));});
      label("BRAKING DISTANCE = u² / 2r",0,1.55);
    }else if(type==="stages"){
      const p=ball(.2,0xffc36d,-2.8,-.8,.2);line([[-2.8,-.8,0],[0,-.8,0],[2.8,-.8,0]],0x55e2ee,.8);
      movers.push(time=>{const q=(time%4)/4;p.position.x=q<.5?-2.8+q*2*2.8:q*2*2.8;});
      label("STAGE 1  →  STAGE 2",0,1.55);
    }else if(type==="nth"){
      for(let n=1;n<=6;n++){const h=Math.max(.15,Math.abs(u+.5*a*(2*n-1))*.08);box(.48,h,.35,n%2?0x55e2ee:0xffc36d,-2.5+(n-1),-1.3+h/2,.1);}
      label("sₙ = u + ½a(2n − 1)",0,1.55);
    }else if(type==="calculus"||type==="turning"){
      const pts=[];for(let i=0;i<=60;i++){const q=i/60;pts.push([-2.8+5.6*q,-.8+Math.sin(q*Math.PI*2)*Math.min(1.1,Math.abs(a)*.1),0]);}
      tube(pts,.045,0x55e2ee);const p=ball(.2,0xffc36d,-2.8,-.8,.2);
      movers.push(time=>{const q=(time%5)/5;p.position.set(-2.8+5.6*q,-.8+Math.sin(q*Math.PI*2)*Math.min(1.1,Math.abs(a)*.1),.2);});
      label(type==="turning"?"v = 0 · CHECK SIGN CHANGE":"v = dx/dt · a = dv/dt",0,1.55);
    }else if(type==="acceleration"||type==="equations"){
      const p=ball(.22,0xffc36d,sx(u),-.8,.2);line([[sx(u),-.25,0],[sx(v),-.25,0]],0x55e2ee,.9);
      movers.push(time=>{p.position.x=sx(u+a*((time%T)));});
      label("v = u + at  ·  Δx = ut + ½at²",0,1.55);
    }else{
      const p=ball(.25,0xffc36d,-2.8,-.8,.2);movers.push(time=>{p.position.x=-2.8+((time*.35)%1)*5.6;});label("MOTION MODEL · "+type.toUpperCase(),0,1.55);
    }
  }
  function resultFor(type){
    const {u,a,t,g,v2,d}=values;
    const v=u+a*t, s=u*t+.5*a*t*t, fallV=g*t, fallH=.5*g*t*t;
    if(type==="gravity")return {formula:"v = gt  ·  h = ½gt²",work:"v = "+g+" × "+t+"  |  h = ½ × "+g+" × "+t+"²",result:"v = "+fallV.toFixed(2)+" m/s downward  ·  h = "+fallH.toFixed(2)+" m"};
    if(type==="throw")return {formula:"v = u − gt  ·  h = ut − ½gt²",work:"v = "+u+" − "+g+" × "+t+"  |  h = "+u+" × "+t+" − ½ × "+g+" × "+t+"²",result:"v = "+(u-g*t).toFixed(2)+" m/s  ·  h = "+(u*t-.5*g*t*t).toFixed(2)+" m"};
    if(type==="relative")return {formula:"v₍A/B₎ = vA − vB",work:"v₍A/B₎ = "+u+" − "+v2,result:"Relative velocity = "+(u-v2).toFixed(2)+" m/s"};
    if(type==="average")return {formula:"v̄ = 2v₁v₂ / (v₁ + v₂)",work:"v̄ = 2 × "+u+" × "+v2+" / ("+u+" + "+v2+")",result:"Average speed = "+(u+v2!==0?2*u*v2/(u+v2):0).toFixed(2)+" m/s"};
    if(type==="stopping")return {formula:"tstop = u/r  ·  sstop = u²/(2r)",work:"Using |a| = "+Math.abs(a)+" m/s² and u = "+u+" m/s",result:"Stopping time = "+(Math.abs(a)?Math.abs(u/a).toFixed(2):"—")+" s  ·  distance = "+(Math.abs(a)?(u*u/(2*Math.abs(a))).toFixed(2):"—")+" m"};
    if(type==="distance"||type==="displacement"||type==="path")return {formula:"Δx = ut + ½at²",work:"Δx = "+u+" × "+t+" + ½ × "+a+" × "+t+"²",result:"Displacement = "+s.toFixed(2)+" m  ·  final velocity = "+v.toFixed(2)+" m/s"};
    if(type==="speed"||type==="velocity")return {formula:type==="speed"?"speed = distance / time":"v̄ = Δx / Δt",work:"distance/gap = "+d+" m  ·  time = "+t+" s",result:(d/Math.max(t,.001)).toFixed(2)+" m/s"};
    if(type==="graphxt")return {formula:"slope of x–t graph = v",work:"v = u + at = "+u+" + "+a+" × "+t,result:"Instantaneous model velocity = "+v.toFixed(2)+" m/s"};
    if(type==="graphvt"||type==="equations"||type==="acceleration"||type==="stages")return {formula:"v = u + at  ·  s = ut + ½at²",work:"v = "+u+" + "+a+" × "+t+"  |  s = "+u+" × "+t+" + ½ × "+a+" × "+t+"²",result:"v = "+v.toFixed(2)+" m/s  ·  s = "+s.toFixed(2)+" m"};
    if(type==="graphat")return {formula:"Δv = a × t",work:"Δv = "+a+" × "+t,result:"Change in velocity = "+(a*t).toFixed(2)+" m/s"};
    if(type==="nth")return {formula:"sₙ = u + ½a(2n − 1)",work:"n = "+Math.max(1,Math.round(t))+"  |  sₙ = "+u+" + ½ × "+a+" × ("+(2*Math.max(1,Math.round(t))-1)+")",result:"Nth-second displacement = "+(u+.5*a*(2*Math.max(1,Math.round(t))-1)).toFixed(2)+" m"};
    if(type==="calculus"||type==="turning")return {formula:"v = dx/dt  ·  a = dv/dt",work:"For this constant-a interactive model: v = u + at",result:"v("+t+" s) = "+v.toFixed(2)+" m/s  ·  Δx = "+s.toFixed(2)+" m"};
    if(type==="relative")return {formula:"vAB = vA − vB",work:"vAB = "+u+" − "+v2,result:"vAB = "+(u-v2).toFixed(2)+" m/s"};
    return {formula:"v = u + at  ·  Δx = ut + ½at²",work:"v = "+u+" + "+a+" × "+t+"  |  Δx = "+u+" × "+t+" + ½ × "+a+" × "+t+"²",result:"v = "+v.toFixed(2)+" m/s  ·  Δx = "+s.toFixed(2)+" m"};
  }
  function updateLab(type){
    const r=resultFor(type);
    labFormula.querySelector(".ev3d-equation-main").textContent=r.formula;
    labFormula.querySelector(".ev3d-equation-work").textContent=r.work;
    labFormula.querySelector(".ev3d-equation-result").textContent=r.result;
    Object.keys(values).forEach(k=>{const out=lab.querySelector('[data-value="'+k+'"]');const input=lab.querySelector('[data-param="'+k+'"]');if(out)out.textContent=values[k];if(input)input.value=values[k];});
  }
  lab.querySelectorAll("[data-param]").forEach(input=>input.addEventListener("input",()=>{
    values[input.dataset.param]=Number(input.value);
    updateLab(lessons[index][5]);
    buildLive(lessons[index][5]);
  }));
  function addLiveParticle(){
    const track=line([[-3,-.78,.3],[3,-.78,.3]],0x42dff4,.45);
    simulationBall=ball(.17,0xffc16d,-2.8,-.78,.35);
    simulationBall.userData.targetX=0;
    movers.push(time=>{
      const type=lessons[index][5];
      const duration=Math.max(.8,values.t);
      const phase=(time%duration)/duration;
      const elapsed=values.t*phase;
      if(type==="gravity"||type==="throw"){
        const initial=type==="gravity"?0:values.u;
        const height=initial*elapsed-.5*values.g*elapsed*elapsed;
        const maxHeight=Math.max(1,Math.abs(initial*values.t)+.5*values.g*values.t*values.t);
        const targetY=type==="gravity"?1.55-2.65*phase*phase:-1.15+Math.max(-.2,Math.min(3, height/maxHeight*2.7));
        simulationBall.position.y+=(targetY-simulationBall.position.y)*.12;
        simulationBall.position.x=-2.45;
      }else{
        const displacement=values.u*elapsed+.5*values.a*elapsed*elapsed;
        const total=values.u*values.t+.5*values.a*values.t*values.t;
        const target=Math.max(-2.8,Math.min(2.8,displacement/Math.max(1,Math.abs(total))*2.8));
        simulationBall.position.x+=(target-simulationBall.position.x)*.12;
        simulationBall.position.y=-.78+.08*Math.sin(time*3);
      }
    });
  }
  const themeStyle=document.createElement("style");
  themeStyle.textContent='.ev3d-studio.ev3d-motion-theme{--motion-cyan:#42dff4;--motion-amber:#ffbf69}.ev3d-studio.ev3d-motion-theme .ev3d-head{background:linear-gradient(115deg,rgba(10,40,58,.96),rgba(24,20,52,.96));border-color:rgba(66,223,244,.2)}.ev3d-studio.ev3d-motion-theme .ev3d-kicker{color:#64e9f4}.ev3d-studio.ev3d-motion-theme .ev3d-step-count{color:#ffca7c}.ev3d-studio.ev3d-motion-theme .ev3d-btn.primary{background:linear-gradient(110deg,#0e9cae,#e39a43)}.ev3d-studio.ev3d-motion-theme .ev3d-keypoint{background:rgba(15,157,174,.12);border-color:rgba(66,223,244,.24)}';
  host.appendChild(themeStyle);host.classList.add("ev3d-motion-theme");

  const starGeo=new THREE.BufferGeometry(), starPos=[];for(let i=0;i<260;i++)starPos.push((Math.random()-.5)*18,(Math.random()-.5)*11,(Math.random()-.5)*7-2);starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPos,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x9daaff,size:.018,transparent:true,opacity:.7}));scene.add(stars);
  renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;rotY+=(e.clientX-lastX)*.006;rotX+=(e.clientY-lastY)*.006;lastX=e.clientX;lastY=e.clientY;});
  renderer.domElement.addEventListener("pointerup",()=>dragging=false);renderer.domElement.addEventListener("pointercancel",()=>dragging=false);
  function resize(){const w=canvasHost.clientWidth||640,h=canvasHost.clientHeight||380;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
  const ro=new ResizeObserver(resize);
  const title=$("[data-ev3d-title]"), explanation=$("[data-ev3d-explanation]"), keypoint=$("[data-ev3d-keypoint]"), count=$("[data-ev3d-count]"), progress=$("[data-ev3d-progress]");
  function update(){const s=lessons[index];$("[data-ev3d-main-title]").textContent="Motion in a Straight Line · 3D Masterclass";title.textContent=s[1];explanation.textContent=language==="en"?s[2]:s[3];keypoint.textContent=s[4];count.textContent=s[0]+" · LESSON "+(index+1)+" / "+lessons.length;progress.style.width=((index+1)/lessons.length*100)+"%";$("[data-ev3d-prev]").disabled=index===0;$("[data-ev3d-next]").disabled=index===lessons.length-1;buildLive(s[5]);updateLab(s[5]);}
  function speak(){if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const s=lessons[index];const u=new SpeechSynthesisUtterance(language==="en"?s[2]:s[3]);u.lang=language==="en"?"en-IN":"hi-IN";window.speechSynthesis.speak(u);}
  const controls=[["[data-ev3d-prev]",()=>{index=Math.max(0,index-1);update();}],["[data-ev3d-next]",()=>{index=Math.min(lessons.length-1,index+1);update();}],["[data-ev3d-play]",e=>{playing=!playing;e.currentTarget.textContent=playing?"Pause animation":"Play animation";}],["[data-ev3d-reset]",()=>{rotX=0;rotY=0;root.rotation.set(0,0,0);frame=0;}],["[data-ev3d-lang]",e=>{language=language==="en"?"hi":"en";e.currentTarget.textContent=language==="en"?"हिन्दी":"English";update();}]];
  controls.forEach(([sel,fn])=>$(sel)?.addEventListener("click",e=>fn(e)));
  const speakBtn=document.createElement("button");speakBtn.type="button";speakBtn.className="ev3d-btn";speakBtn.textContent="▶ Narrate lesson";speakBtn.addEventListener("click",speak);$(".ev3d-controls")?.appendChild(speakBtn);
  function render(){if(!document.hidden){if(playing&&!reduced)frame+=.016;root.rotation.x+=(rotX-root.rotation.x)*.06;root.rotation.y+=(rotY-root.rotation.y)*.06;movers.forEach(fn=>fn(frame));stars.rotation.y=frame*.006;renderer.render(scene,camera);}requestAnimationFrame(render);}
  update();ro.observe(canvasHost);resize();render();
  window.addEventListener("pagehide",()=>{lab.remove();labFormula.remove();themeStyle.remove();window.speechSynthesis?.cancel();ro.disconnect();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map?.dispose();m.dispose();});});});
})();
