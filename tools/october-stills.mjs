// QA: render a contact sheet of key frames from the October 1973 film.
// Usage: node tools/october-stills.mjs [t1,t2,...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { ensureChromium, launchArgs } from './chrome-env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
fs.mkdirSync(out, { recursive: true });
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.geojson': 'application/geo+json',
  '.ttf': 'font/ttf', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav'
};
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  const file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

const timesArg = process.argv[2];
const browserErrors = [];
let browser;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const { chromium, executablePath } = await ensureChromium();
  browser = await puppeteer.launch({
    executablePath,
    headless: chromium.headless,
    args: launchArgs(chromium),
    defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 }
  });
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error') { browserErrors.push(m.text()); console.error('Browser:', m.text()); } });
  page.on('pageerror', e => { browserErrors.push(e.message); console.error('Page error:', e.message); });
  await page.goto(`http://127.0.0.1:${port}/test/october.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.ready === true', { timeout: 60000 });
  const bootError = await page.evaluate(() => window.__bootError || null);
  if (bootError) throw new Error(`boot: ${bootError}`);

  const duration = await page.evaluate(() => window.timeline.duration);
  const sceneList = await page.evaluate(() => window.timeline.scenes.map(s => ({ id: s.id, start: +s.start.toFixed(2), end: +s.end.toFixed(2) })));
  console.log(`duration ${duration.toFixed(1)}s`);
  console.table(sceneList);

  const scenes = sceneList;
  let times = [];
  if (timesArg) times = timesArg.split(',').map(Number);
  else {
    for (const s of scenes) {
      times.push(s.start + Math.min(1.4, (s.end - s.start) * 0.25));
      times.push(s.start + (s.end - s.start) * 0.72);
    }
    times = [...new Set(times.map(t => +t.toFixed(2)))].sort((a, b) => a - b);
  }

  const cols = 3;
  const cellW = 640, cellH = 360;
  const rows = Math.ceil(times.length / cols);
  const sheet = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 640 * 4; c.height = 360 * 6;
    window.__sheet = c; window.__sctx = c.getContext('2d');
    return true;
  });

  const failures = [];
  const report = [];
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    await page.evaluate(tt => window.renderOctober(tt), t);
    const metrics = await page.evaluate(() => window.readMetrics());
    const line = `t=${t.toFixed(2)}s luma ${metrics.meanLuma.toFixed(1)} central ${metrics.centralMeanLuma.toFixed(1)} blown ${metrics.blownPercent.toFixed(2)}%`;
    console.log(line);
    report.push(line);
    if (metrics.meanLuma < 14) failures.push(`t=${t} mean luma ${metrics.meanLuma.toFixed(1)} < 14`);
    if (metrics.blownPercent > 14) failures.push(`t=${t} blown ${metrics.blownPercent.toFixed(1)}% > 14`);
    const file = path.join(out, `oct-${String(i).padStart(2, '0')}-${t.toFixed(1)}.png`);
    await page.screenshot({ path: file, type: 'png' });
    if (!timesArg) {
      await page.evaluate(({ i, cellW, cellH, cols }) => {
        const sctx = window.__sctx;
        sctx.drawImage(document.querySelector('#stage'), 0, 0, 1920, 1080,
          (i % cols) * cellW, Math.floor(i / cols) * cellH, cellW, cellH);
      }, { i, cellW, cellH, cols });
    }
  }

  if (!timesArg) {
    const dataUrl = await page.evaluate(() => window.__sheet.toDataURL('image/png'));
    fs.writeFileSync(path.join(out, 'october-sheet.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log('wrote out/october-sheet.png');
  }
  fs.writeFileSync(path.join(out, 'october-stills.txt'), report.join('\n') + '\n');
  if (browserErrors.length) throw new Error(`browser errors:\n${browserErrors.join('\n')}`);
  if (failures.length) throw new Error(`QA failures:\n- ${failures.join('\n- ')}`);
  console.log('STILLS OK');
} finally {
  if (browser) await browser.close();
  await new Promise(r => server.close(r));
}
