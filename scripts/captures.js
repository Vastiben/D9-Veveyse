#!/usr/bin/env node
// Captures d'écran du match center AFF-FFV via Chromium (Playwright).
// Usage : node scripts/captures.js [degre-1|degre-2|all] [dossier-sortie]
// L'URL de chaque groupe est lue dans data/<groupe>.json (champ lien_source).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const groupes = process.argv[2] && process.argv[2] !== "all"
  ? [process.argv[2]] : ["degre-2", "degre-1"];
const sortie = path.resolve(process.argv[3] || "captures");
fs.mkdirSync(sortie, { recursive: true });

(async () => {
  const browser = await chromium.launch(); // /opt/pw-browsers/chromium si version Playwright différente
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, locale: "fr-CH",
  });
  for (const g of groupes) {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", `${g}.json`), "utf8"));
    const url = (data.meta || data.competition || data).lien_source
      || JSON.stringify(data).match(/"lien_source":\s*"([^"]+)"/)[1];
    const page = await ctx.newPage();
    console.log(`[${g}] ${url}`);
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    // bandeau cookies éventuel
    for (const t of ["Accepter", "Tout accepter", "Accept all", "OK"]) {
      const b = page.getByRole("button", { name: t }).first();
      if (await b.count()) { await b.click().catch(() => {}); break; }
    }
    await page.waitForTimeout(1500);
    const base = path.join(sortie, g);
    await page.screenshot({ path: `${base}-page.png`, fullPage: true });
    console.log(`  -> ${base}-page.png (page entière)`);
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
