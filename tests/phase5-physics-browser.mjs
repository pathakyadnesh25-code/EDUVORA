import { chromium } from "playwright";
const chapters=[
{number:21,name:"Alternating Current"},{number:22,name:"Electromagnetic Waves"},
{number:23,name:"Ray Optics and Optical Instruments"},{number:24,name:"Wave Optics"},
{number:25,name:"Dual Nature of Radiation and Matter"},{number:26,name:"Atoms"},
{number:27,name:"Nuclei"},{number:28,name:"Semiconductor Electronics"}
];
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader"]});
const errors=[],report=[];
try{
 for(const chapter of chapters){
  const page=await browser.newPage({viewport:{width:1365,height:900},deviceScaleFactor:1});
  page.on("pageerror",e=>errors.push("chapter "+chapter.number+": "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/favicon|supabase/i.test(m.text()))errors.push("chapter "+chapter.number+": "+m.text());});
  const url="http://127.0.0.1:4173/chapter.html?chapterNumber="+chapter.number+"&chapterName="+encodeURIComponent(chapter.name)+"&subjectName=Physics&physicsTest=1";
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
  await page.locator('[data-learning-tab="formulas"]').evaluate(el=>el.click());
  await page.waitForSelector("[data-phase5-lab] canvas",{timeout:45000});
  await page.waitForFunction(()=>window.__EDUVORA_PHASE5_TEST__?.formulas?.length===20,{timeout:30000});
  const audit=await page.evaluate(()=>{
   const api=window.__EDUVORA_PHASE5_TEST__,defaults=api.controlDefaults();
   return api.formulas.map(f=>{
    const keys=api.controlsFor(f.index),value=api.calculate(f.index);
    return {index:f.index,name:f.name,equation:f.equation,keys,value:Number(value[0]),unit:value[1],missingKeys:keys.filter(k=>!(k in defaults))};
   });
  });
  if(audit.length!==20)throw new Error("Chapter "+chapter.number+": expected 20 formulas, got "+audit.length);
  for(const f of audit){
   if(!Number.isFinite(f.value))throw new Error("Chapter "+chapter.number+", formula "+(f.index+1)+": non-finite result "+f.value);
   if(f.missingKeys.length)throw new Error("Chapter "+chapter.number+", formula "+(f.index+1)+": missing controls "+f.missingKeys.join(","));
   if(!f.equation||!f.name)throw new Error("Chapter "+chapter.number+", formula "+(f.index+1)+": missing label/equation");
  }
  const select=page.locator("[data-p5-select]");
  if(await select.locator("option").count()!==20)throw new Error("Chapter "+chapter.number+": formula picker does not contain 20 entries");
  for(let i=0;i<20;i++){
   await select.selectOption(String(i));
   const equation=(await page.locator("[data-p5-equation]").textContent())?.trim();
   const result=(await page.locator("[data-p5-result]").textContent())?.trim();
   const sliders=page.locator("[data-p5-controls] input[type=range]");
   const count=await sliders.count();
   const keys=await page.evaluate(i=>window.__EDUVORA_PHASE5_TEST__.controlsFor(i).length,i);
   if(!equation||!result||result==="—")throw new Error("Chapter "+chapter.number+", formula "+(i+1)+": missing equation/result");
   if(count!==keys)throw new Error("Chapter "+chapter.number+", formula "+(i+1)+": visible slider count "+count+" differs from independent variable count "+keys);
   const bounds=await sliders.evaluateAll(nodes=>nodes.map(n=>({min:Number(n.min),max:Number(n.max),value:Number(n.value)})));
   if(bounds.some(v=>!Number.isFinite(v.min)||!Number.isFinite(v.max)||!Number.isFinite(v.value)||v.max<v.min))throw new Error("Chapter "+chapter.number+", formula "+(i+1)+": invalid slider range");
  }
  await select.selectOption("0");
  const canvas=page.locator("[data-phase5-lab] canvas");
  await page.waitForFunction(()=>{const c=document.querySelector("[data-phase5-lab] canvas");return c&&c.width>0&&c.height>0&&c.getBoundingClientRect().width>0;},{timeout:30000});
  const revisionBefore=await page.evaluate(()=>window.__EDUVORA_PHASE5_TEST__.sceneRevision);
  const first=page.locator("[data-p5-controls] input[type=range]").first();
  if(await first.count()){
   const max=Number(await first.getAttribute("max"));
   await first.evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event("input",{bubbles:true}));},max);
   await page.waitForFunction(before=>window.__EDUVORA_PHASE5_TEST__?.sceneRevision>before,revisionBefore,{timeout:5000});
  }
  const canvasState=await canvas.evaluate(c=>({width:c.width,height:c.height,clientWidth:c.getBoundingClientRect().width}));
  if(!canvasState.width||!canvasState.height||!canvasState.clientWidth)throw new Error("Chapter "+chapter.number+": 3D canvas has no rendered dimensions");
  for(const width of [768,390,360]){
   await page.setViewportSize({width,height:844});await page.waitForTimeout(120);
   const layout=await page.locator("[data-phase5-lab]").evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,canvasWidth:el.querySelector("canvas")?.getBoundingClientRect().width||0}));
   if(layout.scrollWidth>layout.width+2)throw new Error("Chapter "+chapter.number+": horizontal overflow at "+width+"px "+JSON.stringify(layout));
   if(!layout.canvasWidth||layout.canvasWidth>width+2)throw new Error("Chapter "+chapter.number+": invalid canvas width at "+width+"px");
  }
  report.push({chapter:chapter.number,formulas:20,finiteCalculations:20,formulaControlMappings:"passed",desktop3D:true,mobileWidths:[768,390,360]});
  await page.close();
 }
 if(errors.length)throw new Error("Browser runtime errors: "+errors.join(" | "));
 console.log(JSON.stringify({status:"passed",chapters:report},null,2));
}finally{await browser.close();}
