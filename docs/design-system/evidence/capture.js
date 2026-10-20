/* Screenshot helper: node capture.js <outDir> <url1|name1> [url2|name2 ...]
   Uses the Panel repo's installed @playwright/test chromium. */
const { chromium } = require("/home/user/YARA_PANEL/node_modules/@playwright/test");
const fs = require("fs");

(async () => {
  const [outDir, ...targets] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ["--no-sandbox"] });

  async function shot(url, name, opts = {}) {
    const ctx = await browser.newContext({
      viewport: opts.viewport || { width: 1440, height: 900 },
      colorScheme: opts.colorScheme || "light",
      reducedMotion: "reduce",
      locale: "fa-IR",
    });
    if (opts.storage) {
      await ctx.addInitScript((entries) => {
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
      }, opts.storage);
    }
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => page.waitForTimeout(2000));
      await page.waitForTimeout(opts.wait || 1200);
      await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: !!opts.fullPage });
      console.log(`OK  ${name}  (console errors: ${errors.length})`);
      errors.slice(0, 3).forEach((e) => console.log("    err:", e));
    } catch (e) {
      console.log(`FAIL ${name}: ${String(e).slice(0, 200)}`);
    }
    await ctx.close();
  }

  for (const t of targets) {
    const [url, name, mode] = t.split("|");
    const opts = {};
    if (mode === "mobile") opts.viewport = { width: 390, height: 844 };
    if (mode === "tablet") opts.viewport = { width: 834, height: 1112 };
    if (mode === "dark") { opts.colorScheme = "dark"; opts.storage = { "yara-panel-theme-mode": "dark" }; }
    if (mode === "dark-mobile") { opts.colorScheme = "dark"; opts.viewport = { width: 390, height: 844 }; opts.storage = { "yara-panel-theme-mode": "dark" }; }
    if (mode === "full") opts.fullPage = true;
    await shot(url, name, opts);
  }
  await browser.close();
})();
