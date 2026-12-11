// Full-film renderer: deterministic frame loop → PNG → libx264 via image2pipe.
//   node tools/october-render.mjs            # whole film → out/october-1973.mp4
//   START=71 COUNT=120 OUT=out/smoke.mp4 ... # segment smoke test
// Audio is muxed separately (tools/mux-final.mjs) so visuals can be re-cut cheaply.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { ensureChromium, launchArgs } from './chrome-env.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

const FPS = +(process.env.FPS || 24);
const START = +(process.env.START || 0);
const COUNT = +(process.env.COUNT || 0);
const OUT = process.env.OUT || 'out/october-1973.mp4';
const CRF = process.env.CRF || '16';

const { chromium, executablePath } = await ensureChromium();

// static server for the test page (same pattern as october-stills.mjs)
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
await new Promise(res => server.listen(0, '127.0.0.1', res));
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath,
  args: launchArgs(chromium),
  headless: true,
  protocolTimeout: 300000
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

const pageErrors = [];
page.on('pageerror', e => pageErrors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') pageErrors.push(m.text()); });

await page.goto(`http://127.0.0.1:${port}/test/october.html`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction('window.ready === true || window.__bootError', { timeout: 60000, polling: 100 });
const bootError = await page.evaluate(() => window.__bootError || null);
if (bootError) { console.error('BOOT ERROR:', bootError); await browser.close(); process.exit(1); }

const duration = await page.evaluate(() => window.timeline.duration);
const totalFrames = Math.ceil(duration * FPS);
const from = Math.round(START * FPS);
const count = COUNT > 0 ? Math.min(COUNT, totalFrames - from) : totalFrames - from;
console.log(`RENDER: duration ${duration.toFixed(1)}s → ${totalFrames} frames @${FPS}fps; rendering [${from}, ${from + count})`);

const outAbs = path.join(root, OUT);
fs.mkdirSync(path.dirname(outAbs), { recursive: true });
const ff = spawn(ffmpegPath, [
  '-y', '-hide_banner', '-loglevel', 'error', '-stats',
  '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF,
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  outAbs
], { stdio: ['pipe', 'inherit', 'pipe'] });

let ffErr = '';
ff.stderr.on('data', d => { ffErr += d; });

const t0 = Date.now();
let written = 0;
try {
  for (let i = 0; i < count; i++) {
    const frame = from + i;
    const t = frame / FPS;
    await page.evaluate(time => window.renderOctober(time), t);
    // JPEG: PNG's deflate is ~6x slower on grainy 1080p frames (500ms vs 90ms)
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
    written++;
    if (i % 120 === 0 || i === count - 1) {
      const el = (Date.now() - t0) / 1000;
      const fps = (i + 1) / el;
      const eta = (count - i - 1) / Math.max(fps, 0.01);
      console.log(`  frame ${i + 1}/${count}  t=${t.toFixed(1)}s  ${fps.toFixed(1)} fps  eta ${(eta / 60).toFixed(1)}min`);
    }
  }
} catch (e) {
  console.error('RENDER FAILED:', e);
  ff.stdin.destroy();
  await browser.close();
  process.exit(1);
}

ff.stdin.end();
const code = await new Promise(res => ff.on('exit', res));
await browser.close();

if (pageErrors.length) {
  console.error('PAGE ERRORS:', pageErrors.slice(0, 5));
  process.exit(1);
}
server.close();
if (code !== 0) { console.error('FFMPEG EXIT', code, ffErr.slice(-800)); process.exit(1); }

const size = fs.statSync(outAbs).size;
const el = (Date.now() - t0) / 1000;
console.log(`RENDER OK: ${OUT}  ${written} frames  ${(size / 1048576).toFixed(1)} MB  in ${(el / 60).toFixed(1)}min (${(written / el).toFixed(1)} fps)`);
