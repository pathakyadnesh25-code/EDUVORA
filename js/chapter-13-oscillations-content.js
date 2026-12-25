/* EDUVORA Chapter 13 — Oscillations
 * Chapter-specific frontend learning pack. Practice questions are original, not PYQs.
 */
(() => {
  "use strict";
  const params=new URLSearchParams(location.search);
  const isChapter=()=>[params.get("chapterName"),params.get("catalogChapter"),document.querySelector("[data-learning-chapter-title]")?.textContent].join(" ").toLowerCase().includes("oscillation")||params.get("chapterNumber")==="13";
  const notes=[
    ["1. Periodic and oscillatory motion","<p>Periodic motion repeats itself after equal intervals of time. Oscillatory motion is a to-and-fro motion about a stable equilibrium position. Every oscillation has a mean position and two extreme positions.</p><p>Examples include a mass attached to a spring and a small-angle simple pendulum. The amplitude is the maximum displacement from equilibrium.</p>"],
    ["2. Simple harmonic motion (SHM)","<p>Simple harmonic motion is an oscillatory motion in which acceleration is directly proportional to displacement from the mean position and always directed towards it: a = −ω²x. The negative sign indicates the restoring direction.</p><p>The differential equation is d²x/dt² + ω²x = 0. Its solutions are sinusoidal.</p>"],
    ["3. Displacement, velocity and acceleration","<p>For x = A cos(ωt + φ), velocity is v = −Aω sin(ωt + φ) and acceleration is a = −Aω² cos(ωt + φ) = −ω²x.</p><p>At the mean position, speed is maximum Aω and acceleration is zero. At the extremes, speed is zero and acceleration magnitude is maximum Aω².</p>"],
    ["4. Time period, frequency and angular frequency","<p>Frequency f is the number of oscillations per second, period T is the time for one oscillation, and f = 1/T. Angular frequency ω = 2πf = 2π/T.</p><p>Phase specifies the state of oscillation. Initial phase φ determines the starting position and direction for a chosen sine or cosine convention.</p>"],
    ["5. Spring–mass system","<p>For an ideal spring, restoring force is F = −kx. Combining this with Newton's second law gives ω = √(k/m) and T = 2π√(m/k).</p><p>Increasing mass increases the period; increasing spring constant decreases it. For vertical oscillations, gravity shifts the equilibrium position but does not change the ideal period.</p>"],
    ["6. Energy in SHM","<p>Total mechanical energy is E = ½kA² = ½mω²A². Potential energy is U = ½kx² and kinetic energy is K = ½k(A²−x²).</p><p>At the mean position, kinetic energy is maximum and potential energy is minimum. At the extremes, kinetic energy is zero and potential energy is maximum. Total energy remains constant in ideal undamped SHM.</p>"],
    ["7. Simple pendulum","<p>For a simple pendulum of length L and small angular displacement, the restoring torque leads to SHM. Its time period is T = 2π√(L/g), independent of bob mass and approximately independent of amplitude for small angles.</p><p>The small-angle approximation sin θ ≈ θ (in radians) is essential. Large-amplitude pendulum motion is not exactly SHM.</p>"],
    ["8. Combination of springs","<p>For springs in parallel, kₑq = k₁ + k₂. For springs in series, 1/kₑq = 1/k₁ + 1/k₂. The effective spring constant is then used in T = 2π√(m/kₑq).</p>"],
    ["9. Damped and forced oscillations","<p>Damping dissipates mechanical energy and reduces amplitude over time. For viscous damping, the amplitude envelope is proportional to e^(−bt/2m) in the underdamped case.</p><p>A periodic external force produces forced oscillations. Resonance occurs when the driving frequency is near the natural frequency; damping limits the response amplitude.</p>"],
    ["10. Graphs and JEE problem strategy","<p>In SHM, x–t, v–t and a–t graphs are sinusoidal with phase differences. Velocity leads displacement by π/2 for a sine convention; acceleration is opposite in phase to displacement.</p><p>Identify the equilibrium, amplitude and angular frequency first. Check units, distinguish frequency from angular frequency, and use energy or the differential equation when direct kinematics is lengthy.</p>"]
  ];
  const formulas=[
    ["SHM condition","a = −ω²x","Acceleration is proportional to displacement and directed towards equilibrium."],
    ["SHM equation","d²x/dt² + ω²x = 0","Differential equation of ideal SHM."],
    ["Displacement","x = A cos(ωt + φ)","A is amplitude and φ is initial phase."],
    ["Velocity","v = −Aω sin(ωt + φ)","For the cosine displacement convention."],
    ["Acceleration","a = −ω²x","Acceleration and displacement are opposite in phase."],
    ["Maximum speed","vmax = Aω","Occurs at the mean position."],
    ["Maximum acceleration","amax = Aω²","Occurs at either extreme."],
    ["Time period and frequency","T = 1/f = 2π/ω","Use seconds and hertz."],
    ["Spring angular frequency","ω = √(k/m)","Ideal mass–spring oscillator."],
    ["Spring time period","T = 2π√(m/k)","Independent of amplitude in ideal SHM."],
    ["Pendulum time period","T = 2π√(L/g)","Valid for small angular oscillations."],
    ["Total energy","E = ½kA² = ½mω²A²","Constant in undamped SHM."],
    ["Potential energy","U = ½kx²","Measured from equilibrium."],
    ["Kinetic energy","K = ½k(A² − x²)","Maximum at x = 0."],
    ["Energy relation","K + U = E","Conservation of mechanical energy."],
    ["Parallel springs","keq = k₁ + k₂","Equivalent spring constant."],
    ["Series springs","1/keq = 1/k₁ + 1/k₂","Equivalent spring constant."],
    ["Damped amplitude envelope","A(t) = A₀e^(−bt/2m)","Underdamped viscous oscillator."],
    ["Driving angular frequency","ωd = 2πfd","External periodic driving."],
    ["Resonance condition","ωd ≈ ω₀","Peak response occurs near natural frequency; damping matters."]
  ];
  const questions=[
    {q:"A particle executes SHM with amplitude 5 cm and angular frequency 4 rad s⁻¹. Its maximum speed is:",o:["0.05 m s⁻¹","0.10 m s⁻¹","0.20 m s⁻¹","0.80 m s⁻¹"],a:2,e:"vmax = Aω = 0.05 × 4 = 0.20 m s⁻¹."},
    {q:"In SHM, acceleration is zero at:",o:["Both extreme positions","Mean position","Every quarter period","No position"],a:1,e:"a = −ω²x, so acceleration is zero at x = 0."},
    {q:"If the mass on an ideal spring is made four times, its time period becomes:",o:["Half","Twice","Four times","Unchanged"],a:1,e:"T ∝ √m, so the period doubles."},
    {q:"A spring oscillator has k = 100 N m⁻¹ and m = 1 kg. Its period is approximately:",o:["0.314 s","0.628 s","1.00 s","6.28 s"],a:1,e:"T = 2π√(1/100) = 0.2π ≈ 0.628 s."},
    {q:"At displacement x = A/2, the fraction of total energy that is potential is:",o:["1/4","1/2","3/4","1"],a:0,e:"U/E = x²/A² = 1/4."},
    {q:"The time period of a small-angle simple pendulum is doubled if its length is:",o:["Doubled","Tripled","Four times","Halved"],a:2,e:"T ∝ √L, so four times the length doubles T."},
    {q:"Two identical springs of spring constant k are connected in parallel. Their equivalent spring constant is:",o:["k/2","k","2k","4k"],a:2,e:"For parallel springs, keq = k + k = 2k."},
    {q:"At the extreme position of an ideal spring oscillator:",o:["Speed and acceleration are zero","Speed is maximum","Kinetic energy is maximum","Speed is zero and acceleration magnitude is maximum"],a:3,e:"At x = ±A, v = 0 and |a| = ω²A."},
    {q:"The phase difference between displacement and acceleration in SHM is:",o:["0","π/2","π","2π"],a:2,e:"Since a = −ω²x, they are opposite in phase."},
    {q:"A periodic force drives an oscillator at a frequency close to its natural frequency. This phenomenon is:",o:["Damping","Resonance","Beats only","Static equilibrium"],a:1,e:"A large steady-state response occurs near resonance; damping limits the amplitude."}
  ];
  const card=(title,body,cls="learning-note")=>'<article class="'+cls+'"><h3>'+title+'</h3>'+body+'</article>';
  function render(){
    if(!isChapter())return;
    const L=window.EDUVORA_LEARNING,state=L?.getState?.();
    if(state?.chapter&&!/oscillation/i.test(state.chapter.name||state.chapter.chapter_name||""))return;
    const put=(s,h)=>{const n=document.querySelector(s);if(n)n.innerHTML=h;};
    if(!(L?.getResources?.("notes")||[]).length)put("[data-learning-notes]",'<div class="learning-content-source">EDUVORA study notes · Oscillations</div>'+notes.map(n=>card(n[0],n[1])).join(""));
    {
      const formulaTarget=document.querySelector("[data-learning-formulas]");
      if(formulaTarget){
        const existing=formulaTarget.textContent||"";
        const missing=formulas.filter(f=>!existing.includes(f[1]));
        if(missing.length){
          if(!formulaTarget.querySelector(".eduvora-local-formula-heading")){
            const heading=document.createElement("div");heading.className="learning-content-source eduvora-local-formula-heading";heading.textContent="EDUVORA chapter formula supplement · "+formulas.length+" core relations";formulaTarget.appendChild(heading);
          }
          formulaTarget.insertAdjacentHTML("beforeend",missing.map(f=>card(f[0],'<div class="formula-card__expression"><code>'+f[1]+'</code></div><p>'+f[2]+'</p>',"formula-card")).join(""));
        }
      }
    }
    if(!(L?.getResources?.("practice")||[]).length)put("[data-learning-practice]",'<div class="learning-content-source">Original JEE Main-style practice · 10 questions</div>'+questions.map((q,i)=>'<article class="question-card"><h3>Q'+(i+1)+'. '+q.q+'</h3><ol type="A">'+q.o.map(o=>'<li>'+o+'</li>').join("")+'</ol><details><summary>Show answer and explanation</summary><p><b>Answer: '+q.o[q.a]+'</b></p><p>'+q.e+'</p></details></article>').join(""));
  }
  document.addEventListener("eduvora:chapter:loaded",render);
  document.addEventListener("eduvora:chapter:contentpending",render);
  document.addEventListener("DOMContentLoaded",()=>setTimeout(render,0),{once:true});
  window.addEventListener("load",()=>setTimeout(render,0),{once:true});
  const observer=new MutationObserver(()=>render());
  document.addEventListener("DOMContentLoaded",()=>{const title=document.querySelector("[data-learning-chapter-title]");if(title)observer.observe(title,{childList:true,subtree:true,characterData:true});},{once:true});
})();
