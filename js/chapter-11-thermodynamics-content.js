/* EDUVORA Chapter 11 — Thermodynamics
 * Curated frontend learning pack. Original practice only; no fabricated PYQs.
 */
(() => {
  "use strict";
  const isChapter=()=>{const p=new URLSearchParams(location.search);const title=(p.get("chapterName")||p.get("catalogChapter")||document.querySelector("[data-learning-chapter-title]")?.textContent||"").toLowerCase();return title.includes("thermodynamics")||p.get("chapterNumber")==="11";};
  const notes=[
    ["1. Thermal equilibrium and the zeroth law",`<p>Two systems are in <b>thermal equilibrium</b> when no net heat flows between them on thermal contact. The <b>zeroth law</b> states: if A is in thermal equilibrium with C and B is in thermal equilibrium with C, then A and B are in thermal equilibrium with each other. This provides the basis for temperature measurement.</p><p>Temperature is a state variable. Heat is energy transferred because of a temperature difference, not a property stored in a body.</p>`],
    ["2. Thermodynamic system, surroundings and state variables",`<p>A <b>system</b> is the part selected for study; everything outside it is the surroundings. A boundary may be real or imaginary, fixed or movable. An open system exchanges matter and energy; a closed system exchanges energy but not matter; an isolated system exchanges neither.</p><p>Pressure P, volume V and temperature T are state variables. Internal energy U is a state function: its change depends only on initial and final states. Heat Q and work W are path-dependent transfers.</p>`],
    ["3. Equation of state and ideal gas",`<p>An ideal gas obeys <b>PV = nRT = NkBT</b>. Here n is moles, N is number of molecules, R is the molar gas constant and kB is Boltzmann's constant. For a fixed amount of gas, PV/T remains constant between equilibrium states.</p><p>Use absolute pressure and kelvin temperature. The ideal-gas model is a good approximation at sufficiently low density and high temperature.</p>`],
    ["4. Work done by a gas",`<p>For a quasistatic volume change, work done <b>by</b> the gas is W = ∫P dV. Expansion gives positive work; compression gives negative work under this convention. On a P–V graph, work is the signed area under the process curve.</p><p>At constant pressure, W = P(V₂−V₁). At constant volume, W = 0. A cycle has net work equal to the area enclosed by its P–V loop.</p>`],
    ["5. First law of thermodynamics",`<p>With W defined as work done by the system, the first law is <b>ΔU = Q − W</b>. Heat supplied to the system is positive; heat leaving is negative. Work done by the system is positive; work done on it is negative.</p><p>The law is conservation of energy applied to thermodynamic processes. For a complete cycle, ΔU = 0, so net heat supplied equals net work done.</p>`],
    ["6. Internal energy of an ideal gas",`<p>For an ideal gas, internal energy depends only on temperature. For a fixed amount, ΔU = nCVΔT. For a monatomic ideal gas U = (3/2)nRT; for a diatomic gas at ordinary temperatures, rotational degrees of freedom contribute and U is approximately (5/2)nRT.</p><p>In an isothermal ideal-gas process, ΔT = 0 and therefore ΔU = 0, even though heat and work may both be nonzero.</p>`],
    ["7. Thermodynamic processes",`<p><b>Isothermal:</b> T constant. For an ideal gas ΔU = 0 and Q = W. <b>Adiabatic:</b> Q = 0, so ΔU = −W. <b>Isochoric:</b> V constant, W = 0 and Q = ΔU. <b>Isobaric:</b> P constant and W = PΔV.</p><p>For a reversible adiabatic ideal-gas process, PVᵞ = constant and TVᵞ⁻¹ = constant, where γ = CP/CV. These relations do not apply to arbitrary irreversible adiabatic changes.</p>`],
    ["8. Specific heats and Mayer's relation",`<p>CV is molar heat capacity at constant volume and CP at constant pressure. For an ideal gas, <b>CP − CV = R</b> (Mayer's relation), and γ = CP/CV. At constant volume no boundary work occurs, so supplied heat changes internal energy.</p><p>At constant pressure, some supplied heat also performs expansion work; hence CP is greater than CV. For a monatomic ideal gas CV = 3R/2 and CP = 5R/2.</p>`],
    ["9. Heat engines and efficiency",`<p>A heat engine absorbs heat QH from a hot reservoir, performs work W and rejects QC to a cold reservoir. Energy conservation gives W = QH − QC. Efficiency is η = W/QH = 1 − QC/QH.</p><p>No cyclic engine can convert all absorbed heat into work while operating between a single reservoir. Real engines have losses; efficiency is below the reversible limit for the same reservoir temperatures.</p>`],
    ["10. Second law and direction of processes",`<p>The second law gives a direction to natural processes. Kelvin–Planck statement: no cyclic engine can take heat from a single reservoir and convert it completely into work. Clausius statement: heat cannot, by itself, flow from a colder body to a hotter body.</p><p>Refrigerators move heat from cold to hot by consuming external work. The two statements are equivalent ways of expressing the second law.</p>`],
    ["11. Carnot engine and refrigerator",`<p>A reversible Carnot engine operating between TH and TC has maximum possible efficiency <b>ηC = 1 − TC/TH</b>, with temperatures in kelvin. Its ideal cycle consists of two isothermal and two adiabatic processes.</p><p>A refrigerator's coefficient of performance is COPR = QC/W; for a reversible Carnot refrigerator COPR = TC/(TH−TC). A heat pump has COPHP = QH/W = TH/(TH−TC).</p>`],
    ["12. Entropy and exam problem strategy",`<p>Entropy is a state function. For a reversible transfer, dS = δQrev/T. The entropy of an isolated system never decreases: it remains constant for a reversible process and increases for an irreversible process. For a reversible Carnot cycle, total entropy change of system plus reservoirs is zero.</p><p>For numerical problems, fix the sign convention first, identify the process, write the first law, then use the appropriate equation of state or process relation. Keep temperatures in kelvin and distinguish heat capacity per mole from per unit mass.</p>`]
  ];
  const formulas=[
    ["Ideal gas equation","PV = nRT = NkBT","Use kelvin and absolute pressure."],
    ["Quasistatic work","W = ∫P dV","Work done by the gas; signed P–V area."],
    ["Constant-pressure work","W = P(V₂−V₁)","Expansion positive."],
    ["First law","ΔU = Q − W","W is work done by the system."],
    ["Ideal-gas internal energy change","ΔU = nCVΔT","Depends only on temperature change."],
    ["Mayer's relation","CP − CV = R","Molar heat capacities of an ideal gas."],
    ["Heat capacity ratio","γ = CP/CV","γ > 1 for an ideal gas."],
    ["Monatomic gas","CV = 3R/2; CP = 5R/2","Three translational degrees of freedom."],
    ["Isothermal ideal gas","ΔU = 0; Q = W","Temperature remains constant."],
    ["Isothermal work","W = nRT ln(V₂/V₁)","Reversible ideal-gas process."],
    ["Adiabatic condition","Q = 0; ΔU = −W","No heat transfer."],
    ["Reversible adiabatic relation","PVᵞ = constant","Ideal gas, quasistatic adiabatic path."],
    ["Adiabatic temperature-volume relation","TVᵞ⁻¹ = constant","Same assumptions as PVᵞ relation."],
    ["Isochoric process","W = 0; Q = ΔU","Volume is constant."],
    ["Isobaric process","W = PΔV","Pressure is constant."],
    ["Engine efficiency","η = W/QH = 1 − QC/QH","For a cyclic engine."],
    ["Carnot efficiency","ηC = 1 − TC/TH","Reversible engine; temperatures in kelvin."],
    ["Refrigerator COP","COPR = QC/W","Heat removed from cold reservoir per work input."],
    ["Carnot refrigerator COP","COPR = TC/(TH−TC)","Reversible refrigerator."],
    ["Entropy change","dS = δQrev/T","For a reversible infinitesimal transfer."]
  ];
  const questions=[
    {q:"A gas absorbs 500 J of heat and does 200 J of work. Its change in internal energy is:",o:["−700 J","−300 J","300 J","700 J"],a:2,e:"ΔU = Q − W = 500 − 200 = 300 J."},
    {q:"In an isochoric process, the work done by the gas is:",o:["Positive","Negative","Zero","Equal to heat supplied"],a:2,e:"Since ΔV = 0, W = ∫P dV = 0."},
    {q:"For one mole of a monatomic ideal gas, CV equals:",o:["R/2","R","3R/2","5R/2"],a:2,e:"A monatomic ideal gas has three translational degrees of freedom: CV = 3R/2."},
    {q:"For an ideal gas, Mayer's relation is:",o:["CP + CV = R","CP − CV = R","CP/CV = R","CV − CP = R"],a:1,e:"The molar heat capacities satisfy CP − CV = R."},
    {q:"During an isothermal process of an ideal gas, which quantity is zero?",o:["Work","Heat","Change in internal energy","Pressure"],a:2,e:"Ideal-gas internal energy depends only on temperature; ΔT = 0 gives ΔU = 0."},
    {q:"A reversible engine works between 600 K and 300 K. Its maximum efficiency is:",o:["25%","40%","50%","75%"],a:2,e:"ηC = 1 − TC/TH = 1 − 300/600 = 0.50."},
    {q:"In an adiabatic process:",o:["Temperature must remain constant","No heat is exchanged","Work must be zero","Internal energy is constant"],a:1,e:"Adiabatic means Q = 0; temperature and internal energy may change."},
    {q:"A gas expands at constant pressure 2×10⁵ Pa from 1 L to 3 L. Work done is:",o:["40 J","200 J","400 J","800 J"],a:2,e:"W = PΔV = 2×10⁵ × 2×10⁻³ = 400 J."},
    {q:"A refrigerator removes 600 J from its cold space using 200 J of work. Its COP is:",o:["0.33","2","3","4"],a:2,e:"COPR = QC/W = 600/200 = 3."},
    {q:"For an isolated system, entropy in a natural irreversible process:",o:["Decreases","Increases","Remains zero","Can only be negative"],a:1,e:"The second law states that total entropy of an isolated system does not decrease; it increases for irreversible processes."}
  ];
  const card=(title,body,cls="learning-note")=>'<article class="'+cls+'"><h3>'+title+'</h3>'+body+'</article>';
  function render(){if(!isChapter())return;const L=window.EDUVORA_LEARNING,state=L?.getState?.();if(state?.chapter&&!/thermodynamics/i.test(state.chapter.name||state.chapter.chapter_name||""))return;const put=(s,h)=>{const n=document.querySelector(s);if(n)n.innerHTML=h;};if(!(L?.getResources?.("notes")||[]).length)put("[data-learning-notes]",'<div class="learning-content-source">EDUVORA study notes · Thermodynamics</div>'+notes.map(n=>card(n[0],n[1])).join(""));{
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
    }if(!(L?.getResources?.("practice")||[]).length)put("[data-learning-practice]",'<div class="learning-content-source">Original JEE Main-style practice · 10 questions</div>'+questions.map((q,i)=>'<article class="question-card"><h3>Q'+(i+1)+'. '+q.q+'</h3><ol type="A">'+q.o.map(o=>'<li>'+o+'</li>').join("")+'</ol><details><summary>Show answer and explanation</summary><p><b>Answer: '+q.o[q.a]+'</b></p><p>'+q.e+'</p></details></article>').join("")); }
  document.addEventListener("eduvora:chapter:loaded",render);document.addEventListener("eduvora:chapter:contentpending",render);document.addEventListener("DOMContentLoaded",()=>setTimeout(render,0),{once:true});window.addEventListener("load",()=>setTimeout(render,0),{once:true});
})();