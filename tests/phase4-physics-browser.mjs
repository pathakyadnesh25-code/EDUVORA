import { chromium } from "playwright";

const chapters = [
  { number: 16, name: "Electrostatic Potential and Capacitance" },
  { number: 17, name: "Current Electricity" },
  { number: 18, name: "Moving Charges and Magnetism" },
  { number: 19, name: "Magnetism and Matter" },
  { number: 20, name: "Electromagnetic Induction" }
];
const referenceValues = {
  16: [35950.20717,0.1078506215,10000,10000,62267585360,0.02,0.0001770837563,0.0003541675125,0.00005563250277,10,2.4,400,0.02,0.5,0.0004427093906,2,10000,0.00008854187813,0.0001,2],
  17: [2,0.001248301815,2000000,20,0.034,58823529.41,11.2,24,400,30,6.666666667,10,18,0,-8,0,0.8333333333,-0.1666666667,-3.333333333,0.000005],
  18: [3,1.5,3e-15,1e21,6.283185307e-21,1.2e-8,1.2e-6,7.539822369e-5,0.003769911184,3.769911184e-6,6,12,-3.673940397e-16,1000,2.4e-5,2000,0.003334444815,11990,6.123233996e-18,4.5e-15],
  19: [0.2,3.2e-6,1.6e-6,0.7071067812,-0.7071067812,397787.3577,200,0.5,1.2,0.0003769911184,0.3535533906,0.3535533906,0.75,0.3535533906,0.2,3.2e-6,1.6e-6,0.0003333333333,0.0005,8],
  20: [0.08660254038,-2,-2,1,0.5,2.4,-2,5,-1,1,99471.83943,5,-1,0.1,1.517089341,0.7357588823,84.14709848,100,5.403023059,5]
};
async function chooseFormula(select, index) {
  await select.evaluate((el, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, index);
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader"] });
const errors = [];
const report = [];
try {
  for (const chapter of chapters) {
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", e => errors.push(`chapter ${chapter.number}: ${e.message}`));
    page.on("console", m => { if (m.type() === "error" && !/favicon|supabase/i.test(m.text())) errors.push(`chapter ${chapter.number}: ${m.text()}`); });
    const url = `http://127.0.0.1:4173/chapter.html?chapterNumber=${chapter.number}&chapterName=${encodeURIComponent(chapter.name)}&subjectName=Physics&physicsTest=1`;
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.locator('[data-learning-tab="formulas"]').evaluate(el => el.click());
    await page.waitForSelector("[data-phase4-lab] canvas", { timeout: 45000 });
    await page.waitForFunction(() => window.__EDUVORA_PHASE4_TEST__?.formulas?.length === 20, { timeout: 30000 });
    const calculated = await page.evaluate(() => {
      const api = window.__EDUVORA_PHASE4_TEST__;
      return api.formulas.map(item => api.calculate(item.index)[0]);
    });
    const expected = referenceValues[chapter.number];
    for (let i = 0; i < expected.length; i++) {
      const tolerance = Math.abs(expected[i]) < 1e-12 ? 1e-20 : Math.abs(expected[i]) * 1e-6;
      if (!Number.isFinite(calculated[i]) || Math.abs(calculated[i] - expected[i]) > tolerance) {
        throw new Error(`Chapter ${chapter.number}, formula ${i + 1}: reference mismatch; expected ${expected[i]}, received ${calculated[i]}`);
      }
    }
    const select = page.locator("[data-p4-select]");
    const options = await select.locator("option").count();
    if (options !== 20) throw new Error(`Chapter ${chapter.number}: expected 20 formulas, found ${options}`);
    const canvas = page.locator("[data-p4-view] canvas");
    await page.waitForFunction(() => {
      const c = document.querySelector("[data-p4-view] canvas");
      return c && c.width > 0 && c.height > 0 && c.getBoundingClientRect().width > 0;
    }, { timeout: 30000 });
    for (let i = 0; i < options; i++) {
      await chooseFormula(select, i);
      const equation = (await page.locator("[data-p4-equation]").textContent())?.trim();
      const result = (await page.locator("[data-p4-result]").textContent())?.trim();
      const sliderCount = await page.locator("[data-p4-inputs] input[type=range]").count();
      if (!equation || !result || result === "—" || !sliderCount) {
        throw new Error(`Chapter ${chapter.number}, formula ${i + 1}: missing equation/result/controls`);
      }
      const values = await page.locator("[data-p4-inputs] input[type=range]").evaluateAll(nodes => nodes.map(n => ({ min: Number(n.min), max: Number(n.max), value: Number(n.value) })));
      if (values.some(v => !Number.isFinite(v.min) || !Number.isFinite(v.max) || !Number.isFinite(v.value) || v.max <= v.min)) {
        throw new Error(`Chapter ${chapter.number}, formula ${i + 1}: invalid slider bounds`);
      }
      const firstInput = page.locator("[data-p4-inputs] input[type=range]").first();
      const beforeValue = result;
      const firstMin = Number(await firstInput.getAttribute("min"));
      const firstMax = Number(await firstInput.getAttribute("max"));
      const firstCurrent = Number(await firstInput.inputValue());
      const changedTo = Math.abs(firstCurrent-firstMax) > Math.abs(firstCurrent-firstMin) ? firstMax : firstMin;
      await firstInput.evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, changedTo);
      const afterValue = (await page.locator("[data-p4-result]").textContent())?.trim();
      if (afterValue === beforeValue) throw new Error(`Chapter ${chapter.number}, formula ${i + 1}: changing its first independent input did not change the calculated result`);
    }
    await chooseFormula(select, 0);
    await page.locator("[data-p4-play]").click();
    const before = await canvas.evaluate(c => c.toDataURL());
    const first = page.locator("[data-p4-inputs] input[type=range]").first();
    const min = Number(await first.getAttribute("min"));
    const max = Number(await first.getAttribute("max"));
    await first.evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, max);
    await page.waitForTimeout(150);
    const after = await canvas.evaluate(c => c.toDataURL());
    if (before === after) throw new Error(`Chapter ${chapter.number}: 3D canvas did not redraw after input change`);
    for (const width of [768, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(150);
      const layout = await page.locator("[data-phase4-lab]").evaluate(el => ({
        width: el.clientWidth, scrollWidth: el.scrollWidth,
        canvasWidth: el.querySelector("canvas")?.getBoundingClientRect().width || 0
      }));
      if (layout.scrollWidth > layout.width + 2) throw new Error(`Chapter ${chapter.number}: horizontal overflow at ${width}px: ${JSON.stringify(layout)}`);
      if (!layout.canvasWidth || layout.canvasWidth > width + 2) throw new Error(`Chapter ${chapter.number}: invalid 3D canvas width at ${width}px`);
    }
    report.push({ chapter: chapter.number, formulas: options, desktopCanvas: true, responsiveWidths: [768, 390, 360], runtimeErrors: 0 });
    await page.close();
  }
  if (errors.length) throw new Error("Browser runtime errors: " + errors.join(" | "));
  console.log(JSON.stringify({ status: "passed", chapters: report }, null, 2));
} finally {
  await browser.close();
}
