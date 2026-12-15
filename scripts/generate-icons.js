// Renders the app icon / splash PNGs into assets/. Needs Playwright with Chromium installed:
//   node scripts/generate-icons.js
/* global __dirname */
const { chromium } = require('playwright');
const cherry = require('./icon-cherry.svg.js');
const defs = `<defs><radialGradient id="cg" cx="0.32" cy="0.32" r="0.75"><stop offset="0" stop-color="#FF8A90"/><stop offset="0.55" stop-color="#E8323C"/><stop offset="1" stop-color="#A3121C"/></radialGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6EC6FF"/><stop offset="1" stop-color="#BDEBFF"/></linearGradient></defs>`;
const bg = (s) => `<rect width="${s}" height="${s}" fill="url(#sky)"/>
  <path d="M 0 ${s * 0.8} Q ${s * 0.25} ${s * 0.72} ${s * 0.5} ${s * 0.8} T ${s} ${s * 0.78} L ${s} ${s} L 0 ${s} Z" fill="#5CB85C" stroke="#3E8E41" stroke-width="${s * 0.012}"/>
  <circle cx="${s * 0.82}" cy="${s * 0.18}" r="${s * 0.08}" fill="#FFE066"/>`;
const files = {
  'icon.png': { s: 1024, svg: (s) => `${defs}${bg(s)}<g transform="translate(${s * 0.47},${s * 0.56})">${cherry(s * 0.28)}</g>` },
  'android-icon-foreground.png': { s: 1024, svg: (s) => `${defs}<g transform="translate(${s * 0.48},${s * 0.56})">${cherry(s * 0.2)}</g>` },
  'android-icon-background.png': { s: 1024, svg: (s) => `${defs}${bg(s)}` },
  'android-icon-monochrome.png': { s: 1024, svg: (s) => `${defs}<g transform="translate(${s * 0.48},${s * 0.56})">${cherry(s * 0.2, true)}</g>` },
  'splash-icon.png': { s: 1024, svg: (s) => `${defs}<g transform="translate(${s * 0.47},${s * 0.58})">${cherry(s * 0.3)}</g>` },
  'favicon.png': { s: 48, svg: (s) => `${defs}${bg(s)}<g transform="translate(${s * 0.47},${s * 0.58})">${cherry(s * 0.28)}</g>` },
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, { s, svg }] of Object.entries(files)) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(
      `<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${svg(s)}</svg></body></html>`,
    );
    await p.screenshot({ path: require('path').join(__dirname, '..', 'assets') + '/' + name, omitBackground: true });
  }
  await b.close();
})();
