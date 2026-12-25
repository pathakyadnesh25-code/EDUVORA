import { chromium } from "playwright";

const base = process.env.EDUVORA_TEST_URL || "http://127.0.0.1:4173/chapter.html?chapterNumber=7&chapterName=Gravitation";
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));
page.on("console", message => { if (message.type() === "error") pageErrors.push("console: " + message.text()); });

try {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator('[data-learning-tab="videos"]').evaluate(el => el.click());
  try { await page.waitForSelector(".grav-advanced", { timeout: 30000 }); } catch (error) { throw new Error("Advanced lab did not initialise. Browser errors: " + pageErrors.join(" | ") + " | " + error.message); }
  await page.waitForSelector(".grav-advanced-canvas canvas", { timeout: 30000 });
  await page.waitForFunction(() => {
    const a = document.querySelector(".grav-advanced-canvas canvas");
    const b = document.querySelector(".ev3d-grav-canvas");
    return a && b && a.width > 0 && b.width > 0;
  }, { timeout: 30000 });

  const legacy = page.locator("[data-grav-topic]");
  const legacyTopics = await legacy.locator("option").evaluateAll(nodes => nodes.map(n => n.value));
  for (const topic of legacyTopics) {
    await legacy.selectOption(topic);
    const before = await page.locator("[data-grav-result]").textContent();
    const slider = page.locator("[data-grav-sliders] input[type=range]").first();
    if (await slider.count()) {
      const min = Number(await slider.getAttribute("min"));
      const max = Number(await slider.getAttribute("max"));
      const next = max;
      await slider.evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, next);
    }
    const result = await page.locator("[data-grav-result]").textContent();
    if (!result?.trim()) throw new Error("Legacy experiment did not produce a live result: " + topic);
    if (before === result) throw new Error("Legacy result did not react to a changed value: " + topic);
  }

  const advanced = page.locator("[data-ga-topic]");
  const advancedTopics = await advanced.locator("option").evaluateAll(nodes => nodes.map(n => n.value));
  if (advancedTopics.length !== 6) throw new Error("Expected six advanced experiments; found " + advancedTopics.length);
  for (const topic of advancedTopics) {
    await advanced.selectOption(topic);
    const before = await page.locator("[data-ga-result]").textContent();
    const graphBefore = topic === "graphs" ? await page.locator("[data-ga-graph]").evaluate(el => el.toDataURL()) : null;
    const slider = page.locator("[data-ga-sliders] input[type=range]").first();
    if (await slider.count()) {
      const min = Number(await slider.getAttribute("min"));
      const max = Number(await slider.getAttribute("max"));
      const next = max;
      await slider.evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, next);
    }
    const formula = await page.locator("[data-ga-formula]").textContent();
    const result = await page.locator("[data-ga-result]").textContent();
    if (!formula?.trim() || !result?.trim()) throw new Error("Advanced experiment missing formula/result: " + topic);
    if (before === result) throw new Error("Advanced result did not react to a changed value: " + topic);
    if (topic === "graphs") {
      const graph = page.locator("[data-ga-graph]");
      if (await graph.evaluate(el => el.width <= 0)) throw new Error("Live graph canvas has no drawing surface.");
      const graphAfter = await graph.evaluate(el => el.toDataURL());
      if (graphBefore === graphAfter) throw new Error("Field/potential graph did not redraw after changing source mass.");
    }
  }

  await page.locator("[data-ga-notes]").evaluate(el => el.click());
  if (await page.locator('[data-learning-tab="notes"]').getAttribute("aria-selected") !== "true") throw new Error("Related-notes shortcut did not open the Notes tab.");
  await page.locator('[data-learning-tab="videos"]').evaluate(el => el.click());
  await page.locator("[data-ga-formulas]").evaluate(el => el.click());
  if (await page.locator('[data-learning-tab="formulas"]').getAttribute("aria-selected") !== "true") throw new Error("Related-formula shortcut did not open the Formulas tab.");
  await page.locator('[data-learning-tab="videos"]').evaluate(el => el.click());

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  const mobile = await page.locator(".grav-advanced").evaluate(el => ({ client: el.clientWidth, scroll: el.scrollWidth, canvas: el.querySelector("canvas")?.getBoundingClientRect().width }));
  if (mobile.scroll > mobile.client + 2) throw new Error("Advanced Gravitation lab overflows horizontally on mobile: " + JSON.stringify(mobile));
  if (!mobile.canvas || mobile.canvas <= 0) throw new Error("Advanced 3D canvas is not visible at mobile width.");
  const legacyMobile = await page.locator(".ev3d-viewport").evaluate(el => ({ client: el.clientWidth, canvas: el.querySelector("canvas")?.getBoundingClientRect().width }));
  if (!legacyMobile.canvas || legacyMobile.canvas > legacyMobile.client + 2) throw new Error("Original Gravitation canvas is not responsive on mobile: " + JSON.stringify(legacyMobile));
  if (pageErrors.length) throw new Error("Browser runtime errors: " + pageErrors.join(" | "));
  console.log(JSON.stringify({ status: "passed", legacyExperiments: legacyTopics, advancedExperiments: advancedTopics, mobile }, null, 2));
} finally {
  await browser.close();
}