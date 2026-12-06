// Renders the margin structure to AXIOM-Margin-Structure.pdf (dark) and
// AXIOM-Margin-Structure-Light.pdf (paper): A4, scale 0.7, backgrounds on, page
// size and margins from the page's own CSS.
//
// Two passes per theme: the first counts the sheets, the second sets --pages to
// that count, so the body reaches the last sheet's foot and the stone lands in
// its bottom-left corner, as on the invoice and price list.
//
//   node business-proposal/margin-structure-pdf.cjs
const path = require('path');
const { chromium } = require('playwright');

const HERE = __dirname;
const SRC = 'file://' + path.join(HERE, 'axiom-margin-structure.html');
const OPTS = { format: 'A4', printBackground: true, scale: 0.7, preferCSSPageSize: true };
const pageCount = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length;

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [hash, out] of [['', 'AXIOM-Margin-Structure.pdf'], ['#light', 'AXIOM-Margin-Structure-Light.pdf']]) {
      const page = await browser.newPage();
      await page.goto(SRC + hash, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const n = pageCount(await page.pdf(OPTS));
      await page.evaluate((k) => document.documentElement.style.setProperty('--pages', k), n);
      const buf = await page.pdf({ ...OPTS, path: path.join(HERE, out) });
      if (pageCount(buf) !== n) throw new Error(`${out}: ${pageCount(buf)} sheets, expected ${n}`);
      console.log(`${out}: ${n} sheets`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
