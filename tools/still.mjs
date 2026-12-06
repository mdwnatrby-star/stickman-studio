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
  for (const name of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
    const width = name === 'G' ? 2160 : 720;
    await page.setViewport({ width, height: 1280, deviceScaleFactor: 1 });
    await page.evaluate(name => window.renderShot(name), name);
    await page.screenshot({ path: path.join(out, `${name}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    console.log(`Rendered ${name}.png`);
    if (name === 'G') await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  }
  await page.evaluate(() => window.renderShot('A'));
  const renderMs = await page.evaluate(() => {
    window.measureFrames(2);
    return window.measureFrames(8);
  });
  const screenshotTimes = [];
  const combinedTimes = [];
  for (let i = 0; i < 3; i++) {
    const frameStart = performance.now();
    await page.evaluate(t => window.renderTimedFrame(t), 8 + i / 24);
    const screenshotStart = performance.now();
    await page.screenshot({ type: 'png', fullPage: false, captureBeyondViewport: false });
    const done = performance.now();
    screenshotTimes.push(done - screenshotStart);
    combinedTimes.push(done - frameStart);
  }
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const screenshotMs = mean(screenshotTimes);
  const combinedMs = mean(combinedTimes);
  fs.writeFileSync(path.join(out, 'timing.txt'),
    `Headless Chrome / SwiftShader, 720x1280, deviceScaleFactor=1, renderer pixel ratio=1\n` +
    `Renderer: antialias on, one scene pass, PCF soft shadows, 1024x1024 shadow map\n` +
    `WebGL render + gl.finish: ${renderMs.toFixed(2)} ms/frame (8 frames)\n` +
    `PNG screenshot: ${screenshotMs.toFixed(2)} ms/frame (3 viewport captures)\n` +
    `Render + gl.finish + PNG screenshot: ${combinedMs.toFixed(2)} ms/frame (3 captures)\n`);
  console.log(`WebGL + gl.finish: ${renderMs.toFixed(2)} ms/frame; screenshot: ${screenshotMs.toFixed(2)} ms/frame`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
