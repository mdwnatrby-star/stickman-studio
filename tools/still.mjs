import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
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
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  page.on('console', message => { if (message.type() === 'error') console.error('Browser:', message.text()); });
  page.on('pageerror', error => console.error('Page error:', error.message));
  await page.goto(`http://127.0.0.1:${port}/test/character.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.ready === true', { timeout: 30000 });

  for (const name of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
    const width = name === 'G' ? 2160 : 720;
    await page.setViewport({ width, height: 1280, deviceScaleFactor: 1 });
    await page.evaluate(name => window.renderShot(name), name);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 90, fullPage: false, captureBeyondViewport: false });
    console.log(`Rendered ${name}.jpg`);
    if (name === 'G') await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  }

  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  await page.evaluate(() => window.renderOneFrame(0));
  const renderReadbackMs = await page.evaluate(() => {
    window.measureReadbackFrames(2);
    return window.measureReadbackFrames(12);
  });
  const jpegTimes = [], pngTimes = [], sequenceTimes = [];
  for (let i = 0; i < 4; i++) {
    const jpegStart = performance.now();
    await page.screenshot({ type: 'jpeg', quality: 90, fullPage: false, captureBeyondViewport: false });
    jpegTimes.push(performance.now() - jpegStart);
    const pngStart = performance.now();
    await page.screenshot({ type: 'png', fullPage: false, captureBeyondViewport: false });
    pngTimes.push(performance.now() - pngStart);
    const sequenceStart = performance.now();
    await page.evaluate(t => window.renderOneFrame(t), 8 + i / 24);
    await page.screenshot({ type: 'jpeg', quality: 90, fullPage: false, captureBeyondViewport: false });
    sequenceTimes.push(performance.now() - sequenceStart);
  }
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const jpegMs = mean(jpegTimes), pngMs = mean(pngTimes), sequenceMs = mean(sequenceTimes);
  const report =
    `Headless Chrome / SwiftShader; 720x1280 CSS pixels; deviceScaleFactor=1; renderer pixel ratio=1\n` +
    `Renderer antialias: off; one scene render per evaluated frame; PCF soft shadows; 1024x1024 shadow map\n` +
    `Render + one-pixel gl.readPixels: ${renderReadbackMs.toFixed(2)} ms/frame (12 measured frames, after 2 warmups)\n` +
    `JPEG quality-90 page screenshot: ${jpegMs.toFixed(2)} ms/capture (4 captures)\n` +
    `PNG page screenshot: ${pngMs.toFixed(2)} ms/capture (4 captures)\n` +
    `One render + JPEG quality-90 screenshot: ${sequenceMs.toFixed(2)} ms/frame (4 captures; target <=500 ms/frame)\n`;
  fs.writeFileSync(path.join(out, 'timing.txt'), report);
  console.log(report);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
