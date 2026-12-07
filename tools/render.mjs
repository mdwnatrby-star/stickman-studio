import http from 'node:http';
import { spawn } from 'node:child_process';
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
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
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

  const fps = Number(process.env.FPS || 15), dur = Number(process.env.DUR || 4.5);
  const audio = process.env.AUDIO, outFile = process.env.OUT || path.join(out, 'kitchen.mp4');
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-'];
  if (audio) args.push('-i', audio);
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(fps));
  if (audio) args.push('-c:a', 'aac', '-b:a', '160k');
  args.push(outFile);
  const ff = spawn(process.env.FFMPEG || 'ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => ff.on('close', r));
  const n = Math.round(fps * dur); const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.renderKitchen(t), Math.min(i / fps, 5));
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 15 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end(); await done;
  console.log(`wrote ${outFile} ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (browserErrors.length) throw new Error(browserErrors.join('\n'));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
