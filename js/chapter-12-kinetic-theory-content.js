/* EDUVORA Chapter 12 — Kinetic Theory of Gases
 * Chapter-specific frontend learning pack. Practice questions are original, not PYQs.
 */
(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const isChapter = () => {
    const title = [params.get("chapterName"), params.get("catalogChapter"), document.querySelector("[data-learning-chapter-title]")?.textContent].join(" ").toLowerCase();
    return title.includes("kinetic theory") || params.get("chapterNumber") === "12";
  };
  const notes = [
    ["1. Molecular picture of matter", "<p>Kinetic theory explains macroscopic properties of gases using the motion of a very large number of molecules. A gas contains molecules in continuous random motion. Their collisions with one another and with the container walls transfer momentum.</p><p>Pressure, temperature and internal energy emerge from the collective behaviour of microscopic particles. The model is statistical: it predicts averages and distributions, not the exact path of every molecule.</p>"],
    ["2. Assumptions of an ideal gas", "<p>An ideal gas is modelled as a large number of identical molecules whose own volume is negligible compared with the container volume. Molecules move randomly, exert no intermolecular force except during collisions, and undergo perfectly elastic collisions.</p><p>The time spent in collisions is negligible compared with the time between collisions. Newtonian mechanics applies between collisions. These assumptions work best for dilute gases at relatively high temperature and low pressure.</p>"],
    ["3. Pressure from molecular collisions", "<p>Gas pressure is caused by molecules colliding with the walls and changing their normal momentum. For N molecules of mass m in volume V, the kinetic-theory result is P = (1/3)(Nm/V)⟨c²⟩ = (1/3)ρc<sub>rms</sub>².</p><p>Pressure is proportional to number density and mean-square molecular speed. Faster molecules or more molecules per unit volume produce greater pressure, all else equal.</p>"],
    ["4. Temperature and average translational kinetic energy", "<p>For an ideal gas, the average translational kinetic energy per molecule is (3/2)k<sub>B</sub>T. Temperature in kelvin is therefore a measure of the average random translational kinetic energy.</p><p>At the same temperature, different ideal gases have the same average translational kinetic energy per molecule, even though their molecular speeds differ because their masses differ.</p>"],
    ["5. RMS, average and most probable speeds", "<p>The root-mean-square speed is c<sub>rms</sub> = √(3k<sub>B</sub>T/m) = √(3RT/M). The mean speed is √(8RT/πM), while the most probable speed is √(2RT/M).</p><p>For a Maxwell speed distribution, c<sub>mp</sub> &lt; c<sub>avg</sub> &lt; c<sub>rms</sub>. Do not confuse the arithmetic mean speed with the RMS speed.</p>"],
    ["6. Maxwell–Boltzmann speed distribution", "<p>Molecules in a gas do not all have the same speed. The Maxwell–Boltzmann distribution gives the fraction of molecules in a small speed interval. The curve begins at zero, rises to a peak, and approaches zero at high speed.</p><p>Increasing temperature broadens the distribution, lowers its peak and shifts it towards higher speeds. At the same temperature, a heavier gas has a distribution shifted towards lower speeds.</p>"],
    ["7. Degrees of freedom", "<p>A degree of freedom is an independent way in which a molecule can store energy. A monatomic molecule has three translational degrees of freedom. A rigid diatomic molecule at ordinary temperatures has three translational and two rotational degrees of freedom.</p><p>Vibrational modes may become important at higher temperatures. The active degrees of freedom depend on temperature because quantum energy levels can restrict access to some modes.</p>"],
    ["8. Law of equipartition of energy", "<p>At thermal equilibrium, each independent quadratic degree of freedom contributes an average energy of (1/2)k<sub>B</sub>T per molecule. If f degrees of freedom are active, average energy per molecule is (f/2)k<sub>B</sub>T.</p><p>For n moles, U = (f/2)nRT for an ideal gas with fixed active f. This classical result is a useful approximation; quantum effects can freeze out modes.</p>"],
    ["9. Specific heat capacities and gamma", "<p>For an ideal gas with f active degrees of freedom, C<sub>V</sub> = (f/2)R and C<sub>P</sub> = C<sub>V</sub> + R. The heat-capacity ratio is γ = C<sub>P</sub>/C<sub>V</sub> = (f+2)/f.</p><p>For a monatomic gas, f = 3, C<sub>V</sub> = 3R/2 and γ = 5/3. For a rigid diatomic gas at ordinary temperature, f = 5 and γ = 7/5.</p>"],
    ["10. Mean free path and collision frequency", "<p>The mean free path λ is the average distance travelled by a molecule between successive collisions. For hard-sphere molecules of diameter d, λ = 1/(√2 πd² n<sub>number</sub>) = k<sub>B</sub>T/(√2 πd²P).</p><p>At fixed temperature, increasing pressure increases number density and decreases mean free path. At fixed pressure, increasing temperature increases mean free path in this idealised model.</p>"],
    ["11. Avogadro number, Boltzmann constant and gas constant", "<p>The number of molecules is N = nN<sub>A</sub>. The constants are related by R = N<sub>A</sub>k<sub>B</sub>. Use k<sub>B</sub> when working per molecule and R when working per mole.</p><p>Keep molecular mass in kg, molar mass in kg mol⁻¹, temperature in kelvin and volume in m³ when using SI equations.</p>"],
    ["12. JEE problem-solving approach", "<p>First identify whether the question is per molecule or per mole. Convert Celsius to kelvin, grams to kilograms and litres to cubic metres. Then choose the appropriate relation: PV = Nk<sub>B</sub>T, P = ρc<sub>rms</sub>²/3, average kinetic energy = 3k<sub>B</sub>T/2, or c<sub>rms</sub> = √(3RT/M).</p><p>For ratios, cancel constants before substituting. At equal temperature, average translational kinetic energies are equal, while RMS speeds vary as 1/√m.</p>"]
  ];
  const formulas = [
    ["Ideal gas equation","PV = NkBT = nRT","Use absolute temperature and SI units."],
    ["Number of molecules","N = nNA","n is amount in moles."],
    ["Gas constant relation","R = NAkB","Molar and molecular forms are equivalent."],
    ["Pressure from molecular motion","P = (1/3)(Nm/V)⟨c²⟩","Also P = ρcrms²/3."],
    ["RMS speed","crms = √(3kBT/m) = √(3RT/M)","m is molecular mass; M is molar mass."],
    ["Mean speed","cavg = √(8RT/πM)","Maxwell distribution."],
    ["Most probable speed","cmp = √(2RT/M)","Maxwell distribution."],
    ["Speed ordering","cmp &lt; cavg &lt; crms","For a Maxwellian gas."],
    ["Average translational KE","⟨K⟩ = (3/2)kBT","Per molecule."],
    ["Total translational KE","Ktotal = (3/2)NkBT = (3/2)nRT","Ideal gas."],
    ["Equipartition energy","U = (f/2)NkBT = (f/2)nRT","f active quadratic degrees of freedom."],
    ["Energy per degree of freedom","(1/2)kBT","Per molecule, per quadratic degree."],
    ["Molar Cv","CV = (f/2)R","Ideal gas with f active degrees."],
    ["Molar Cp","CP = CV + R","Mayer's relation."],
    ["Heat capacity ratio","γ = CP/CV = (f+2)/f","For fixed active f."],
    ["Monatomic gas","CV = 3R/2; CP = 5R/2; γ = 5/3","Three translational degrees."],
    ["Diatomic rigid gas","CV = 5R/2; CP = 7R/2; γ = 7/5","At ordinary temperature."],
    ["Mean free path","λ = 1/(√2 πd² nnumber)","d is molecular diameter."],
    ["Mean free path using P","λ = kBT/(√2 πd²P)","Ideal hard-sphere model."],
    ["Density relation","ρ = PM/(RT)","Ideal gas; M is molar mass."]
  ];
  const questions = [
    {q:"The average translational kinetic energy of an ideal-gas molecule at temperature T is:",o:["kBT","(3/2)kBT","(5/2)kBT","3kBT"],a:1,e:"Equipartition over three translational degrees gives (3/2)kBT."},
    {q:"At the same temperature, the ratio of RMS speeds of hydrogen and oxygen molecules is approximately (M(H₂)=2, M(O₂)=32):",o:["1:4","4:1","2:1","1:2"],a:1,e:"crms ∝ 1/√M, so √(32/2) = 4."},
    {q:"The pressure of an ideal gas can be written as:",o:["ρcrms²","ρcrms²/2","ρcrms²/3","3ρcrms²"],a:2,e:"Kinetic theory gives P = ρ⟨c²⟩/3 = ρcrms²/3."},
    {q:"For a monatomic ideal gas, the value of γ is:",o:["7/5","5/3","4/3","9/7"],a:1,e:"f=3, so γ=(f+2)/f=5/3."},
    {q:"If the absolute temperature of a gas is increased four times, its RMS speed becomes:",o:["4 times","2 times","half","one-fourth"],a:1,e:"At fixed molecular mass, crms ∝ √T."},
    {q:"At equal temperature, two ideal gases have equal:",o:["RMS speed","Momentum","Average translational kinetic energy per molecule","Mean free path"],a:2,e:"Average translational kinetic energy per molecule depends only on T."},
    {q:"A rigid diatomic ideal gas at ordinary temperature has active degrees of freedom:",o:["3","4","5","6"],a:2,e:"Three translational plus two rotational degrees are active."},
    {q:"For a fixed gas at constant temperature, if pressure is doubled, mean free path becomes:",o:["Double","Half","Four times","Unchanged"],a:1,e:"λ = kBT/(√2πd²P), hence λ ∝ 1/P."},
    {q:"The relation between molar heat capacities of an ideal gas is:",o:["CP+CV=R","CP−CV=R","CP/CV=R","CV−CP=R"],a:1,e:"Mayer's relation is CP−CV=R."},
    {q:"A gas has density 1.2 kg m⁻³ and RMS speed 500 m s⁻¹. Its pressure is:",o:["1.0×10⁴ Pa","5.0×10⁴ Pa","1.0×10⁵ Pa","1.5×10⁵ Pa"],a:2,e:"P=ρc²/3=1.2×250000/3=100000 Pa."}
  ];
  const card=(title,body,cls="learning-note")=>'<article class="'+cls+'"><h3>'+title+'</h3>'+body+'</article>';
  function render(){
    if(!isChapter()) return;
    const L=window.EDUVORA_LEARNING, state=L?.getState?.();
    if(state?.chapter&&!/kinetic theory/i.test(state.chapter.name||state.chapter.chapter_name||"")) return;
    const put=(s,h)=>{const n=document.querySelector(s);if(n)n.innerHTML=h;};
    if(!(L?.getResources?.("notes")||[]).length) put("[data-learning-notes]",'<div class="learning-content-source">EDUVORA study notes · Kinetic Theory</div>'+notes.map(n=>card(n[0],n[1])).join(""));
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
    if(!(L?.getResources?.("practice")||[]).length) put("[data-learning-practice]",'<div class="learning-content-source">Original JEE Main-style practice · 10 questions</div>'+questions.map((q,i)=>'<article class="question-card"><h3>Q'+(i+1)+'. '+q.q+'</h3><ol type="A">'+q.o.map(o=>'<li>'+o+'</li>').join("")+'</ol><details><summary>Show answer and explanation</summary><p><b>Answer: '+q.o[q.a]+'</b></p><p>'+q.e+'</p></details></article>').join(""));
  }
  document.addEventListener("eduvora:chapter:loaded",render);
  document.addEventListener("eduvora:chapter:contentpending",render);
  document.addEventListener("DOMContentLoaded",()=>setTimeout(render,0),{once:true});
  window.addEventListener("load",()=>setTimeout(render,0),{once:true});
  const observer=new MutationObserver(()=>render());
  document.addEventListener("DOMContentLoaded",()=>{const title=document.querySelector("[data-learning-chapter-title]");if(title)observer.observe(title,{childList:true,subtree:true,characterData:true});},{once:true});
})();