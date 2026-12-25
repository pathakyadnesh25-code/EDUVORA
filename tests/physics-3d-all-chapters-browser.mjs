import { chromium } from "playwright";

const chapters = [
  { n:1, name:"Units and Measurements", slug:"units-and-measurements", expected:21, phase:1 },
  { n:2, name:"Motion in a Straight Line", slug:"motion-in-a-straight-line", expected:21, phase:1 },
  { n:3, name:"Motion in a Plane", slug:"motion-in-a-plane", expected:21, phase:1 },
  { n:4, name:"Laws of Motion", slug:"laws-of-motion", expected:21, phase:1 },
  { n:5, name:"Work, Energy and Power", slug:"work-energy-and-power", expected:21, phase:1 },
  { n:6, name:"System of Particles and Rotational Motion", slug:"system-of-particles-and-rotational-motion", expected:21, phase:2 },
  { n:7, name:"Gravitation", slug:"gravitation", expected:21, phase:2 },
  { n:8, name:"Mechanical Properties of Solids", slug:"mechanical-properties-of-solids", expected:21, phase:2 },
  { n:9, name:"Mechanical Properties of Fluids", slug:"mechanical-properties-of-fluids", expected:21, phase:2 },
  { n:10, name:"Thermal Properties of Matter", slug:"thermal-properties-of-matter", expected:19, phase:2 },
  { n:11, name:"Thermodynamics", slug:"thermodynamics", expected:20, phase:3 },
  { n:12, name:"Kinetic Theory", slug:"kinetic-theory", expected:20, phase:3 },
  { n:13, name:"Oscillations", slug:"oscillations", expected:20, phase:3 },
  { n:14, name:"Waves", slug:"waves", expected:20, phase:3 },
  { n:15, name:"Electric Charges and Fields", slug:"electric-charges-and-fields", expected:20, phase:3 },
  { n:16, name:"Electrostatic Potential and Capacitance", slug:"electrostatic-potential-and-capacitance", expected:20, phase:4 },
  { n:17, name:"Current Electricity", slug:"current-electricity", expected:20, phase:4 },
  { n:18, name:"Moving Charges and Magnetism", slug:"moving-charges-and-magnetism", expected:20, phase:4 },
  { n:19, name:"Magnetism and Matter", slug:"magnetism-and-matter", expected:20, phase:4 },
  { n:20, name:"Electromagnetic Induction", slug:"electromagnetic-induction", expected:20, phase:4 },
  { n:21, name:"Alternating Current", slug:"alternating-current", expected:20, phase:5 },
  { n:22, name:"Electromagnetic Waves", slug:"electromagnetic-waves", expected:20, phase:5 },
  { n:23, name:"Ray Optics and Optical Instruments", slug:"ray-optics-and-optical-instruments", expected:20, phase:5 },
  { n:24, name:"Wave Optics", slug:"wave-optics", expected:20, phase:5 },
  { n:25, name:"Dual Nature of Radiation and Matter", slug:"dual-nature-of-radiation-and-matter", expected:20, phase:5 },
  { n:26, name:"Atoms", slug:"atoms", expected:20, phase:5 },
  { n:27, name:"Nuclei", slug:"nuclei", expected:20, phase:5 },
  { n:28, name:"Semiconductor Electronics", slug:"semiconductor-electronics", expected:20, phase:5 }
];

const phaseConfig = {
  1: { select:"#f3d-select", inputs:"[data-f3d-inputs]", result:"[data-f3d-result]", equation:"[data-f3d-equation]", canvas:"[data-f3d-canvas] canvas", play:"[data-f3d-play]", api:"__EDUVORA_PHASE1_TEST__", lab:"[data-formula-3d-lab]" },
  2: { select:"#f3d-p2-select", inputs:"[data-p2-inputs]", result:"[data-p2-result]", equation:"[data-p2-equation]", canvas:"[data-p2-canvas] canvas", play:"[data-p2-play]", api:"__EDUVORA_PHASE2_TEST__", lab:"[data-formula-3d-lab]" },
  3: { select:"[data-p3-select]", inputs:"[data-p3-inputs]", result:"[data-p3-result]", equation:"[data-p3-equation]", canvas:"[data-p3-canvas] canvas", play:"[data-p3-play]", api:"__EDUVORA_PHASE3_TEST__", lab:"[data-phase3-lab]" },
  4: { select:"[data-p4-select]", inputs:"[data-p4-inputs]", result:"[data-p4-result]", equation:"[data-p4-equation]", canvas:"[data-p4-view] canvas", play:"[data-p4-play]", api:"__EDUVORA_PHASE4_TEST__", lab:"[data-phase4-lab]" },
  5: { select:"[data-p5-select]", inputs:"[data-p5-controls]", result:"[data-p5-result]", equation:"[data-p5-equation]", canvas:"[data-p5-canvas] canvas", play:"[data-p5-play]", api:"__EDUVORA_PHASE5_TEST__", lab:"[data-phase5-lab]" }
};

const browser = await chromium.launch({
  headless:true,
  args:["--no-sandbox","--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader"]
});
const errors = [];
const report = [];
let total = 0;

async function choose(select, index) {
  await select.evaluate((el, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event("change", { bubbles:true }));
  }, index);
}

function numericResult(value) {
  const cleaned = String(value ?? "").replace(/,/g,"").trim();
  if (!cleaned || cleaned === "—") return NaN;
  return Number(cleaned);
}

try {
  for (const chapter of chapters) {
    const cfg = phaseConfig[chapter.phase];
    const page = await browser.newPage({ viewport:{width:1365,height:900}, deviceScaleFactor:1 });
    page.on("pageerror", error => errors.push("Ch"+chapter.n+" pageerror: "+error.message));
    page.on("console", message => {
      if (message.type()==="error" && !/favicon|supabase/i.test(message.text())) {
        errors.push("Ch"+chapter.n+" console: "+message.text());
      }
    });

    const params = new URLSearchParams({
      chapterNumber:String(chapter.n),
      chapterName:chapter.name,
      catalogChapter:chapter.slug,
      subjectName:"Physics",
      physicsTest:"1"
    });
    await page.goto("http://127.0.0.1:4173/chapter.html?"+params.toString(), {
      waitUntil:"domcontentloaded", timeout:60000
    });
    await page.locator('[data-learning-tab="formulas"]').evaluate(el=>el.click());
    await page.waitForSelector(cfg.canvas, { timeout:60000 });
    await page.waitForFunction(apiName => !!window[apiName], cfg.api, { timeout:45000 });

    const select = page.locator(cfg.select);
    const options = await select.locator("option").count();
    if (options !== chapter.expected) {
      throw new Error("Chapter "+chapter.n+": expected "+chapter.expected+" formula options, found "+options);
    }

    const canvasState = await page.locator(cfg.canvas).evaluate(canvas => {
      const rect = canvas.getBoundingClientRect();
      return { width:canvas.width, height:canvas.height, clientWidth:rect.width, clientHeight:rect.height };
    });
    if (!canvasState.width || !canvasState.height || !canvasState.clientWidth || !canvasState.clientHeight) {
      throw new Error("Chapter "+chapter.n+": 3D canvas is not visibly sized");
    }

    // Freeze the animation loop so each subsequent check isolates a control update.
    const play = page.locator(cfg.play);
    if (await play.count()) await play.click();

    let chapterControls = 0;
    for (let i=0; i<chapter.expected; i++) {
      await choose(select, i);
      await page.waitForFunction(({result,equation}) => {
        const r=document.querySelector(result)?.textContent?.trim();
        const e=document.querySelector(equation)?.textContent?.trim();
        return !!r && r!=="—" && !!e;
      }, {result:cfg.result,equation:cfg.equation}, {timeout:10000});

      const formulaState = await page.evaluate(({cfg, apiName}) => {
        const api=window[apiName];
        const result=document.querySelector(cfg.result)?.textContent?.trim();
        const equation=document.querySelector(cfg.equation)?.textContent?.trim();
        const sliders=[...document.querySelectorAll(cfg.inputs+" input[type=range]")];
        return {
          result,
          equation,
          value:Number(String(result||"").replace(/,/g,"")),
          sliderCount:sliders.length,
          sliderBounds:sliders.map(el=>({min:Number(el.min),max:Number(el.max),value:Number(el.value)})),
          revision:api.sceneRevision
        };
      }, {cfg,apiName:cfg.api});

      if (!formulaState.equation) throw new Error("Chapter "+chapter.n+" formula "+(i+1)+": equation missing");
      if (!Number.isFinite(formulaState.value)) throw new Error("Chapter "+chapter.n+" formula "+(i+1)+": calculated output is not finite ("+formulaState.result+")");
      if (formulaState.sliderBounds.some(v=>!Number.isFinite(v.min)||!Number.isFinite(v.max)||!Number.isFinite(v.value)||v.max<=v.min)) {
        throw new Error("Chapter "+chapter.n+" formula "+(i+1)+": invalid adjustable-variable range");
      }

      if (formulaState.sliderCount) {
        chapterControls += formulaState.sliderCount;
        for (let j=0; j<formulaState.sliderCount; j++) {
          const before = await page.evaluate(apiName=>window[apiName].sceneRevision,cfg.api);
          const slider = page.locator(cfg.inputs+" input[type=range]").nth(j);
          const bounds = await slider.evaluate(el=>({min:Number(el.min),max:Number(el.max),value:Number(el.value)}));
          const target = Math.abs(bounds.value-bounds.max) > Math.abs(bounds.value-bounds.min) ? bounds.max : bounds.min;
          await slider.evaluate((el,value)=>{
            el.value=String(value);
            el.dispatchEvent(new Event("input",{bubbles:true}));
          },target);
          await page.waitForFunction(({apiName,before})=>window[apiName]?.sceneRevision>before,{apiName:cfg.api,before},{timeout:5000});
          const updated = await page.locator(cfg.result).textContent();
          if (!Number.isFinite(numericResult(updated))) {
            throw new Error("Chapter "+chapter.n+" formula "+(i+1)+": output became invalid after changing slider "+(j+1));
          }
        }
      } else {
        // A formula without independent variables must still rebuild its scene when selected.
        const revision = await page.evaluate(apiName=>window[apiName].sceneRevision,cfg.api);
        await choose(select,i===chapter.expected-1?0:i+1);
        await choose(select,i);
        await page.waitForFunction(({apiName,revision})=>window[apiName]?.sceneRevision>revision,{apiName:cfg.api,revision},{timeout:5000});
      }
      total++;
    }

    for (const width of [768,390,360]) {
      await page.setViewportSize({width,height:844});
      await page.waitForTimeout(120);
      const layout = await page.locator(cfg.lab).evaluate(el=>({
        width:el.clientWidth,
        scrollWidth:el.scrollWidth,
        canvasWidth:el.querySelector("canvas")?.getBoundingClientRect().width||0
      }));
      if (layout.scrollWidth>layout.width+2) {
        throw new Error("Chapter "+chapter.n+": horizontal overflow at "+width+"px "+JSON.stringify(layout));
      }
      if (!layout.canvasWidth || layout.canvasWidth>width+2) {
        throw new Error("Chapter "+chapter.n+": 3D canvas layout invalid at "+width+"px "+JSON.stringify(layout));
      }
    }

    report.push({
      chapter:chapter.n,
      formulaEntries:chapter.expected,
      finiteResults:chapter.expected,
      controlInputsExercised:chapterControls,
      sceneRebuildsVerified:true,
      visibleCanvas:true,
      mobileWidths:[768,390,360]
    });
    await page.close();
  }

  if (total!==568) throw new Error("Expected 568 total formula entries; tested "+total);
  if (errors.length) throw new Error("Browser runtime errors: "+errors.join(" | "));
  console.log(JSON.stringify({
    status:"passed",
    totalFormulaEntries:total,
    chapters:report,
    runtimeErrors:errors.length
  },null,2));
} finally {
  await browser.close();
}
