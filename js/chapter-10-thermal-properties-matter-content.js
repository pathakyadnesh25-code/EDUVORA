/* EDUVORA Chapter 10 — Thermal Properties of Matter
 * Curated frontend learning pack. Authentic PYQs are never fabricated here.
 */
(() => {
  "use strict";
  const isChapter = () => {
    const p = new URLSearchParams(location.search);
    const title = (p.get("chapterName") || p.get("catalogChapter") ||
      document.querySelector("[data-learning-chapter-title]")?.textContent || "").toLowerCase();
    return title.includes("thermal properties of matter") || title.includes("thermal properties") ||
      title.includes("heat and temperature") || p.get("chapterNumber") === "10";
  };
  const notes = [
    ["1. Temperature, heat and thermal equilibrium", `<p><b>Temperature</b> indicates the thermal state of a body and determines the direction of heat transfer. <b>Heat</b> is energy transferred because of a temperature difference; it is measured in joules.</p><p>Two bodies in thermal equilibrium have the same temperature and no net heat flows between them. The zeroth law of thermodynamics makes temperature measurement meaningful: if A is in thermal equilibrium with C, and B is in thermal equilibrium with C, then A and B are in thermal equilibrium.</p><p>Temperature scales: K = °C + 273.15; °F = (9/5)°C + 32. Kelvin is the SI unit and is an absolute scale.</p>`],
    ["2. Thermal expansion of solids", `<p>Most solids expand when heated. For a small temperature change ΔT, linear expansion is <b>ΔL = αL₀ΔT</b>, where α is the coefficient of linear expansion.</p><p>For an isotropic solid and small expansion, area expansion coefficient β ≈ 2α and volume expansion coefficient γ ≈ 3α. Thus ΔA = βA₀ΔT and ΔV = γV₀ΔT. These approximations assume small temperature changes and nearly constant coefficients.</p><p>If a rod is heated while both ends are constrained, thermal stress may develop. For a fully constrained rod, stress magnitude is approximately YαΔT.</p>`],
    ["3. Expansion of liquids and apparent expansion", `<p>Liquids expand in volume. The observed (apparent) expansion in a vessel is less than the liquid's real expansion because the vessel also expands.</p><p>Coefficient of apparent volume expansion: γapp = γliquid − γvessel. Hence γliquid = γapp + γvessel. The relation is valid for the same initial volume and temperature interval.</p><p>For a liquid in a container, the overflow measures apparent expansion, not the liquid's unconstrained real expansion.</p>`],
    ["4. Anomalous expansion of water", `<p>Water behaves unusually between 0°C and 4°C. When heated from 0°C to 4°C, its volume decreases and density increases. At 4°C, water has maximum density (approximately 1000 kg m⁻³ at standard pressure).</p><p>Above 4°C, water expands normally on heating. This anomaly helps lakes freeze from the top: colder, less-dense water remains near the surface while denser 4°C water sinks.</p>`],
    ["5. Heat capacity and specific heat", `<p>Heat required to change a body's temperature is <b>Q = mcΔT</b>, where m is mass and c is specific heat capacity. Specific heat capacity is heat required per unit mass per kelvin; SI unit J kg⁻¹ K⁻¹.</p><p>Heat capacity C = Q/ΔT = mc, measured in J K⁻¹. Specific heat depends on material and may depend on temperature and physical conditions.</p><p>For a temperature interval with approximately constant c, use Q = mcΔT. For varying c, integrate c(T) over the temperature range.</p>`],
    ["6. Calorimetry and principle of mixtures", `<p>In an insulated calorimeter, energy conservation gives <b>heat lost = heat gained</b>, provided there is no phase change or external heat exchange beyond what is included.</p><p>For two bodies with constant specific heats, m₁c₁(T₁−Tf) = m₂c₂(Tf−T₂) when T₁ is hotter. Include the calorimeter's heat capacity when it is not negligible.</p><p>Always use consistent units and distinguish initial, final and equilibrium temperatures.</p>`],
    ["7. Change of state and latent heat", `<p>During a phase change at fixed pressure, a pure substance can absorb or release heat while its temperature remains constant. The heat is <b>Q = mL</b>, where L is specific latent heat.</p><p>Latent heat of fusion refers to solid-liquid transition; latent heat of vaporisation refers to liquid-gas transition. SI unit is J kg⁻¹. A heating curve has sloping regions (temperature changes) and plateaus (phase changes).</p><p>When a question includes warming, melting and further warming, calculate each stage separately and add the energies.</p>`],
    ["8. Heat transfer: conduction", `<p>Conduction transfers thermal energy through a material without bulk motion of the material. For a uniform slab in steady state, <b>H = Q/t = kA(T₁−T₂)/L</b>, where k is thermal conductivity.</p><p>Thermal resistance of a slab is Rth = L/(kA), so heat current H = ΔT/Rth. For layers in series, thermal resistances add. For parallel paths, conductances add.</p><p>Good conductors have large k; insulating materials have small k. The formula assumes one-dimensional steady conduction and negligible edge losses.</p>`],
    ["9. Convection and radiation", `<p><b>Convection</b> transfers heat through bulk fluid motion. Natural convection is driven by density differences; forced convection is driven by an external fan or pump.</p><p><b>Thermal radiation</b> is electromagnetic energy transfer and does not require a material medium. All bodies above absolute zero emit radiation. A blackbody is an ideal absorber and emitter.</p><p>Stefan–Boltzmann law: power radiated by a surface is proportional to its area and the fourth power of absolute temperature. Net exchange with surroundings depends on T⁴ − Ts⁴.</p>`],
    ["10. Newton's law of cooling", `<p>For a small temperature difference between a body and its surroundings, the rate of cooling is approximately proportional to the excess temperature: <b>dT/dt = −k(T−Ts)</b>.</p><p>Under constant conditions, T−Ts = (T₀−Ts)e⁻ᵏᵗ. The cooling curve is exponential, not a straight line. Newton's law is an approximation that works best when the temperature difference is not too large.</p>`],
    ["11. Blackbody spectrum and Wien's displacement law", `<p>A blackbody emits a continuous spectrum whose distribution depends on absolute temperature. As temperature rises, the peak shifts toward shorter wavelengths.</p><p>Wien's displacement law: <b>λmax T = b</b>, where b ≈ 2.898 × 10⁻³ m K. This is useful for estimating the surface temperature of stars from their peak emission wavelength.</p>`],
    ["12. Strategy for thermal physics problems", `<p>First identify whether the process involves temperature change, expansion, phase change or heat transfer. Choose the matching equation and write all quantities in SI units.</p><p>For mixed-stage heating, separate the stages. For calorimetry, write energy conservation with a clear sign convention. For radiation and Wien's law, always convert temperatures to kelvin.</p><p>Check limiting behaviour: more mass or specific heat requires more heat; a longer insulating slab reduces steady heat current; a higher absolute temperature greatly increases radiated power.</p>`]
  ];
  const formulas = [
    ["Temperature conversion","K = °C + 273.15","Kelvin is the SI unit."],
    ["Fahrenheit conversion","°F = (9/5)°C + 32","Temperature scale conversion."],
    ["Linear expansion","ΔL = αL₀ΔT","α in K⁻¹."],
    ["Area expansion","ΔA = βA₀ΔT; β ≈ 2α","Isotropic solid, small expansion."],
    ["Volume expansion","ΔV = γV₀ΔT; γ ≈ 3α","Isotropic solid, small expansion."],
    ["Constrained thermal stress","σ = YαΔT","Magnitude for fully constrained rod."],
    ["Apparent expansion","γapp = γliquid − γvessel","Same initial volume and temperature interval."],
    ["Heat capacity","C = Q/ΔT = mc","Unit J/K."],
    ["Specific heat","Q = mcΔT","No phase change; c approximately constant."],
    ["Calorimetry","Heat lost = Heat gained","Isolated system energy balance."],
    ["Latent heat","Q = mL","During phase transition."],
    ["Conduction heat current","H = kA(T₁−T₂)/L","Steady one-dimensional conduction."],
    ["Thermal resistance","Rth = L/(kA)","H = ΔT/Rth."],
    ["Stefan–Boltzmann law","P = εσAT⁴","Radiated power from a surface."],
    ["Net radiation","Pnet = εσA(T⁴−Ts⁴)","Surroundings at absolute temperature Ts."],
    ["Newton cooling","dT/dt = −k(T−Ts)","Small excess temperature approximation."],
    ["Newton cooling solution","T−Ts = (T₀−Ts)e⁻ᵏᵗ","Constant surroundings and cooling coefficient."],
    ["Wien's displacement law","λmax T = 2.898 × 10⁻³ m K","Blackbody peak wavelength."],
    ["Thermal energy in stages","Qtotal = ΣQstage","Add sensible and latent heat stages."]
  ];
  const questions = [
    {q:"A 2 m rod has α = 1.2 × 10⁻⁵ K⁻¹. Its temperature rises by 50 K. Its increase in length is:",o:["0.12 mm","1.2 mm","12 mm","0.012 mm"],a:1,e:"ΔL = αLΔT = 1.2×10⁻⁵ × 2 × 50 = 1.2×10⁻³ m = 1.2 mm."},
    {q:"For an isotropic solid with linear expansion coefficient α, the volume expansion coefficient is approximately:",o:["α/3","α","2α","3α"],a:3,e:"For small expansion of an isotropic solid, γ ≈ 3α."},
    {q:"How much heat is needed to raise 0.5 kg of water by 10 K? Take c = 4200 J kg⁻¹ K⁻¹.",o:["2.1 kJ","21 kJ","210 kJ","420 kJ"],a:1,e:"Q = mcΔT = 0.5 × 4200 × 10 = 21,000 J = 21 kJ."},
    {q:"A 0.2 kg sample melts at its melting point. If Lf = 3.0 × 10⁵ J/kg, heat required is:",o:["6 kJ","30 kJ","60 kJ","600 kJ"],a:2,e:"Q = mL = 0.2 × 3.0×10⁵ = 60,000 J = 60 kJ."},
    {q:"Water has its maximum density approximately at:",o:["0°C","4°C","25°C","100°C"],a:1,e:"Water has maximum density near 4°C at standard pressure."},
    {q:"A slab has k = 0.5 W m⁻¹ K⁻¹, area 2 m², thickness 0.1 m and temperature difference 10 K. Steady heat current is:",o:["10 W","50 W","100 W","200 W"],a:2,e:"H = kAΔT/L = 0.5×2×10/0.1 = 100 W."},
    {q:"During melting of a pure substance at fixed pressure, its temperature:",o:["Always rises","Always falls","Remains constant during the phase change","Becomes 0 K"],a:2,e:"Energy changes the phase (latent heat) while temperature remains constant."},
    {q:"If the absolute temperature of a blackbody doubles, its emitted power per unit area becomes:",o:["2 times","4 times","8 times","16 times"],a:3,e:"Stefan–Boltzmann law gives power per area proportional to T⁴; 2⁴ = 16."},
    {q:"The peak wavelength of a blackbody is 580 nm. Its approximate temperature using Wien's law is:",o:["500 K","1000 K","5000 K","10,000 K"],a:2,e:"T = 2.898×10⁻³ / 580×10⁻⁹ ≈ 5000 K."},
    {q:"Newton's law of cooling is most accurate when:",o:["Temperature difference is very large","Excess temperature is relatively small","There is no temperature difference","The body is at absolute zero"],a:1,e:"It is an approximation for relatively small temperature differences and otherwise similar conditions."}
  ];
  function card(title, body, cls="learning-note") { return '<article class="'+cls+'"><h3>'+title+'</h3>'+body+'</article>'; }
  function render() {
    if (!isChapter()) return;
    const L=window.EDUVORA_LEARNING, state=L?.getState?.();
    if(state?.chapter && !/thermal properties/i.test(state.chapter.name||state.chapter.chapter_name||"")) return;
    const put=(s,h)=>{const n=document.querySelector(s);if(n)n.innerHTML=h;};
    if(!(L?.getResources?.("notes")||[]).length) put("[data-learning-notes]",'<div class="learning-content-source">EDUVORA study notes · Thermal Properties of Matter</div>'+notes.map(n=>card(n[0],n[1])).join(""));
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
})();
