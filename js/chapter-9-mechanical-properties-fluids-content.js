/* EDUVORA Chapter 09 — Mechanical Properties of Fluids
 * Curated local learning pack used only when a Supabase resource category is empty.
 * Authentic PYQs are intentionally not fabricated or placed in this pack.
 */
(() => {
  "use strict";
  const chapterMatch = () => {
    const p = new URLSearchParams(location.search);
    const title = (p.get("chapterName") || p.get("catalogChapter") ||
      document.querySelector("[data-learning-chapter-title]")?.textContent || "").toLowerCase();
    return title.includes("mechanical properties of fluids") ||
      title.includes("properties of fluids") || title.includes("fluid mechanics") ||
      p.get("chapterNumber") === "9";
  };

  const notes = [
    ["1. Fluids and pressure", `<p>A <b>fluid</b> is a substance that can flow and takes the shape of its container. Liquids have nearly fixed volume; gases expand to fill the available container.</p><p><b>Pressure</b> is normal force per unit area: <b>P = F/A</b>. Its SI unit is pascal (Pa), where 1 Pa = 1 N m⁻². In a fluid at rest, pressure at a point acts equally in every direction.</p><p>Pressure increases when the same force acts on a smaller area. Fluid pressure acts perpendicular to every surface in contact with the fluid.</p>`],
    ["2. Pressure variation with depth", `<p>For a liquid of density ρ at depth h below its free surface, the gauge pressure is <b>P = ρgh</b>. If atmospheric pressure P₀ acts on the surface, absolute pressure is <b>Pabs = P₀ + ρgh</b>.</p><p>At the same depth in the same connected stationary fluid, pressure is equal. The result is independent of the vessel's shape. The pressure difference between two levels separated vertically by Δh is ρgΔh.</p><p><b>Hydrostatic paradox:</b> containers with different shapes but the same liquid density and liquid height exert the same pressure at their bases (for equal base areas).</p>`],
    ["3. Pascal's law and hydraulic machines", `<p>Pascal's law: a pressure change applied to an enclosed fluid is transmitted undiminished to every part of the fluid and the container walls.</p><p>For two pistons in equilibrium, <b>F₁/A₁ = F₂/A₂</b>. Hence F₂ = F₁(A₂/A₁). A larger output piston can provide a larger force, but it moves a proportionally smaller distance in an ideal system.</p><p>Work is conserved ideally: F₁d₁ = F₂d₂. Hydraulic lifts, brakes and presses use this principle.</p>`],
    ["4. Buoyancy and Archimedes' principle", `<p>A body immersed partly or completely in a fluid experiences an upward buoyant force because pressure is greater at its lower surface than its upper surface.</p><p><b>Archimedes' principle:</b> buoyant force equals the weight of the fluid displaced: <b>FB = ρfluid g Vdisplaced</b>.</p><p>Apparent weight = actual weight − buoyant force. A body floats when its weight equals buoyant force. For a floating body, the fraction of volume submerged is ρbody/ρfluid (for uniform bodies and static equilibrium).</p><p>If ρbody is less than ρfluid, the body can float; if greater, it sinks when fully immersed, subject to the usual assumptions.</p>`],
    ["5. Fluid flow: streamline and turbulent", `<p>In <b>steady flow</b>, the velocity at a fixed point does not change with time. A streamline is a curve whose tangent gives the instantaneous fluid velocity direction. Streamlines do not intersect in a regular flow field.</p><p>Laminar flow occurs in smooth layers; turbulent flow contains irregular fluctuations and mixing. The Reynolds number helps estimate the flow regime: Re = ρvd/η for characteristic length d.</p><p>For ideal-fluid models, assume incompressible, non-viscous flow and steady motion unless the question states otherwise.</p>`],
    ["6. Equation of continuity", `<p>Conservation of mass gives the continuity equation. For steady incompressible flow, <b>A₁v₁ = A₂v₂</b>. The volume flow rate Q = Av remains constant along a pipe.</p><p>Therefore, fluid speed increases in a narrow section and decreases in a wider section. For compressible steady flow, the more general relation is ρ₁A₁v₁ = ρ₂A₂v₂.</p>`],
    ["7. Bernoulli's principle", `<p>For steady, incompressible, non-viscous flow along a streamline, <b>P + ½ρv² + ρgh = constant</b>. The terms represent pressure energy, kinetic energy and gravitational potential energy per unit volume.</p><p>At equal height, a region of higher speed has lower static pressure in the ideal Bernoulli model. Applications include Venturimeters, atomisers and lift explanations (with appropriate flow assumptions).</p><p>Between two points: P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂. Do not apply this relation blindly to strongly viscous, turbulent or unsteady flow.</p>`],
    ["8. Torricelli's theorem", `<p>For a large tank open to atmosphere with a small outlet at depth h below the free surface, ideal efflux speed is <b>v = √(2gh)</b>. This equals the speed acquired by a body falling freely through height h.</p><p>The result follows from Bernoulli's equation when the tank surface speed is negligible and both points are at atmospheric pressure. Real flow can be slower because of viscosity and contraction.</p>`],
    ["9. Viscosity and Stokes' law", `<p>Viscosity measures a fluid's internal resistance to relative motion between adjacent layers. Newton's law of viscosity is <b>F = ηA(dv/dy)</b>, or shear stress τ = η(dv/dy). Dynamic viscosity η has SI unit Pa·s.</p><p>For a small sphere of radius r moving slowly through a viscous fluid, Stokes' drag is <b>FD = 6πηrv</b>. It is valid for low Reynolds number (creeping/laminar flow) and a sphere sufficiently far from boundaries.</p><p>For a sphere falling at terminal speed, effective weight balances viscous drag. Thus <b>vt = 2r²(ρs−ρf)g/(9η)</b>, where ρs and ρf are sphere and fluid densities.</p>`],
    ["10. Surface tension", `<p>Surface tension T is tangential force per unit length acting perpendicular to an imaginary line on a liquid surface: T = F/L. Its SI unit is N m⁻¹ (equivalent to J m⁻²).</p><p>Surface energy tends to minimise the free surface area. Small liquid drops tend to be spherical because a sphere has minimum surface area for a fixed volume. Temperature and impurities can change surface tension.</p><p>For a liquid film with one movable wire, force due to surface tension is commonly F = 2TL because the film has two surfaces.</p>`],
    ["11. Excess pressure in drops and bubbles", `<p>For a spherical liquid drop of radius r, excess pressure inside is <b>ΔP = 2T/r</b>. For a soap bubble, which has two liquid-air surfaces, <b>ΔP = 4T/r</b>.</p><p>For an air bubble inside a liquid, there is one liquid-gas interface, so ΔP = 2T/r (using the relevant surface tension). Smaller radius gives larger excess pressure.</p>`],
    ["12. Capillarity", `<p>Capillary action is the rise or fall of a liquid in a narrow tube due to surface tension and adhesive/cohesive interactions. The height is <b>h = 2T cosθ/(ρgr)</b>, where θ is the contact angle and r is tube radius.</p><p>For a wetting liquid with θ less than 90°, cosθ is positive and the liquid rises. For a non-wetting liquid with θ greater than 90°, cosθ is negative and the level is depressed. Capillary rise is inversely proportional to tube radius.</p>`]
  ];

  const formulas = [
    ["Pressure","P = F/A","Normal force per unit area; Pa."],
    ["Hydrostatic gauge pressure","P = ρgh","At depth h below the free surface."],
    ["Absolute pressure","Pabs = P₀ + ρgh","P₀ is pressure at the liquid surface."],
    ["Pressure difference","ΔP = ρgΔh","Between two levels in a stationary liquid."],
    ["Pascal's law","F₁/A₁ = F₂/A₂","Ideal hydraulic force relation."],
    ["Ideal hydraulic work","F₁d₁ = F₂d₂","Input work equals output work."],
    ["Buoyant force","FB = ρfluid g Vdisplaced","Weight of displaced fluid."],
    ["Apparent weight","Wapp = mg − FB","For a body immersed in a fluid."],
    ["Floating fraction","Vsub/V = ρbody/ρfluid","Uniform floating body at equilibrium."],
    ["Continuity","A₁v₁ = A₂v₂","Steady incompressible flow."],
    ["Mass continuity","ρ₁A₁v₁ = ρ₂A₂v₂","Steady compressible flow."],
    ["Volume flow rate","Q = Av","SI unit m³/s."],
    ["Bernoulli equation","P + ½ρv² + ρgh = constant","Along a streamline for ideal steady flow."],
    ["Torricelli speed","v = √(2gh)","Ideal efflux from depth h."],
    ["Viscous force","F = ηA(dv/dy)","Newton's law of viscosity."],
    ["Stokes' drag","FD = 6πηrv","Small sphere; low Reynolds number."],
    ["Terminal speed","vt = 2r²(ρs−ρf)g/(9η)","Sphere falling under Stokes' regime."],
    ["Surface tension","T = F/L","Force per unit length."],
    ["Liquid drop excess pressure","ΔP = 2T/r","One liquid-air surface."],
    ["Soap bubble excess pressure","ΔP = 4T/r","Two liquid-air surfaces."],
    ["Capillary rise","h = 2T cosθ/(ρgr)","θ is contact angle; r is tube radius."]
  ];

  const questions = [
    {q:"A liquid has density 1000 kg m⁻³. Find the gauge pressure at 3 m depth. Take g = 10 m s⁻².",o:["3 kPa","30 kPa","300 kPa","3000 kPa"],a:1,e:"P = ρgh = 1000 × 10 × 3 = 30,000 Pa = 30 kPa."},
    {q:"A hydraulic press has piston areas 2 cm² and 50 cm². An input force of 40 N is applied to the smaller piston. Ideal output force is:",o:["80 N","400 N","1000 N","2000 N"],a:2,e:"F₂ = F₁(A₂/A₁) = 40 × 50/2 = 1000 N."},
    {q:"A body displaces 2 × 10⁻³ m³ of water. Take ρ = 1000 kg m⁻³ and g = 10 m s⁻². Buoyant force is:",o:["2 N","10 N","20 N","200 N"],a:2,e:"FB = ρgV = 1000 × 10 × 0.002 = 20 N."},
    {q:"Water flows through a pipe whose area becomes one-fourth. If the initial speed is 2 m/s, the new speed is:",o:["0.5 m/s","2 m/s","4 m/s","8 m/s"],a:3,e:"A₁v₁ = A₂v₂ and A₂ = A₁/4, so v₂ = 4v₁ = 8 m/s."},
    {q:"In ideal horizontal flow, speed increases from 2 m/s to 4 m/s. For water of density 1000 kg/m³, P₂−P₁ equals:",o:["−2 kPa","−6 kPa","+4 kPa","+6 kPa"],a:1,e:"P₂−P₁ = ½ρ(v₁²−v₂²) = 500(4−16) = −6000 Pa = −6 kPa."},
    {q:"The ideal speed of efflux from a hole 1.25 m below a large tank's surface (g = 10 m/s²) is:",o:["2.5 m/s","5 m/s","10 m/s","25 m/s"],a:1,e:"v = √(2gh) = √(2 × 10 × 1.25) = √25 = 5 m/s."},
    {q:"If the radius of a small sphere falling in a viscous fluid is doubled, terminal speed becomes (all else unchanged):",o:["2 times","4 times","8 times","Half"],a:1,e:"Stokes terminal speed is proportional to r², so doubling r makes speed four times."},
    {q:"The excess pressure inside a soap bubble of radius r and surface tension T is:",o:["T/r","2T/r","3T/r","4T/r"],a:3,e:"A soap bubble has two surfaces, giving ΔP = 4T/r."},
    {q:"For a wetting liquid in a capillary tube, the contact angle is less than 90°. The liquid level:",o:["Rises","Falls","Remains unchanged","Becomes independent of tube radius"],a:0,e:"cosθ is positive, so h = 2Tcosθ/(ρgr) is positive and the liquid rises."},
    {q:"The SI unit of dynamic viscosity is:",o:["N/m","Pa·s","N/m²","kg/m³"],a:1,e:"Dynamic viscosity η has SI unit Pa·s, equivalent to N·s/m²."}
  ];

  function card(title, body, cls="learning-note") {
    return '<article class="'+cls+'"><h3>'+title+'</h3>'+body+'</article>';
  }
  function render() {
    if (!chapterMatch()) return;
    const learning = window.EDUVORA_LEARNING;
    const state = learning?.getState?.();
    if (state?.chapter && !/mechanical properties of fluids/i.test(state.chapter.name || state.chapter.chapter_name || "")) return;
    const put = (selector, html) => {
      const node = document.querySelector(selector);
      if (node) node.innerHTML = html;
    };
    const current = learning?.getResources?.("notes") || [];
    if (!current.length) put("[data-learning-notes]", '<div class="learning-content-source">EDUVORA chapter learning pack · curated study notes</div>'+notes.map((n,i)=>card(n[0],n[1])).join(""));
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
    if (!(learning?.getResources?.("practice") || []).length) {
      const html = questions.map((q,i)=>'<article class="question-card"><h3>Q'+(i+1)+'. '+q.q+'</h3><ol type="A">'+q.o.map(o=>'<li>'+o+'</li>').join("")+'</ol><details><summary>Show answer and explanation</summary><p><b>Answer: '+q.o[q.a]+'</b></p><p>'+q.e+'</p></details></article>').join("");
      put("[data-learning-practice]", '<div class="learning-content-source">Original JEE Main-style practice · 10 questions</div>'+html);
    }
  }
  document.addEventListener("eduvora:chapter:loaded", render);
  document.addEventListener("eduvora:chapter:contentpending", render);
  document.addEventListener("DOMContentLoaded", () => setTimeout(render, 0), {once:true});
  window.addEventListener("load", () => setTimeout(render, 0), {once:true});
})();
