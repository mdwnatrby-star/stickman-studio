import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
fs.mkdirSync(out, { recursive: true });
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png'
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

let browser;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  const browserErrors = [];
  page.on('console', message => {
    if (message.type() === 'error') { browserErrors.push(message.text()); console.error('Browser:', message.text()); }
  });
  page.on('pageerror', error => { browserErrors.push(error.message); console.error('Page error:', error.message); });
  await page.goto(`http://127.0.0.1:${port}/test/kitchen.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.ready === true', { timeout: 30000 });
  await page.evaluate(() => {
    window.kitchenSheet = document.createElement('canvas');
    window.kitchenSheet.width = 1080; window.kitchenSheet.height = 640;
    window.kitchenSheetContext = window.kitchenSheet.getContext('2d');
  });

  const times = [0, 2, 4];
  const timings = [];
  for (let index = 0; index < times.length; index++) {
    const time = times[index];
    await page.evaluate(t => window.renderKitchen(t), time); // warm shader programs and targets for this pose
    const elapsed = await page.evaluate(t => window.renderKitchen(t), time);
    timings.push({ time, elapsed });
    console.log(`Kitchen t=${time.toFixed(1)}s, post render + one-pixel gl.readPixels: ${elapsed.toFixed(2)} ms`);
    await page.screenshot({ path: path.join(out, `kitchen-${time}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    await page.evaluate(slot => window.kitchenSheetContext.drawImage(document.querySelector('#stage'), slot * 360, 0, 360, 640), index);
  }
  if (browserErrors.length) throw new Error(`Browser reported errors:\n${browserErrors.join('\n')}`);

  const sheetDataUrl = await page.evaluate(() => window.kitchenSheet.toDataURL('image/png'));
  fs.writeFileSync(path.join(out, 'kitchen-sheet.png'), Buffer.from(sheetDataUrl.split(',')[1], 'base64'));
  const report = [
    'Headless Chrome / SwiftShader; 720x1280; antialias on.',
    'One unmeasured warmup render per time point; reported post timings include composer.render and one-pixel gl.readPixels synchronization (not gl.finish).',
    ...timings.map(({ time, elapsed }) => `t=${time.toFixed(1)}s: ${elapsed.toFixed(2)} ms/frame`),
    'Full post chain budget: <=700 ms/frame.'
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(out, 'timing-kitchen.txt'), report);
  console.log(report);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
