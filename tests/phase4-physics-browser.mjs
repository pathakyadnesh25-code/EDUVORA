import { chromium } from "playwright";

const chapters = [
  { number: 16, name: "Electrostatic Potential and Capacitance" },
  { number: 17, name: "Current Electricity" },
  { number: 18, name: "Moving Charges and Magnetism" },
  { number: 19, name: "Magnetism and Matter" },
  { number: 20, name: "Electromagnetic Induction" }
];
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
    const select = page.locator("[data-p4-select]");
    const options = await select.locator("option").count();
    if (options !== 20) throw new Error(`Chapter ${chapter.number}: expected 20 formulas, found ${options}`);
    const canvas = page.locator("[data-p4-view] canvas");
    await page.waitForFunction(() => {
      const c = document.querySelector("[data-p4-view] canvas");
      return c && c.width > 0 && c.height > 0 && c.getBoundingClientRect().width > 0;
    }, { timeout: 30000 });
    for (let i = 0; i < options; i++) {
      await select.selectOption(String(i));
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
    await select.selectOption("0");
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
