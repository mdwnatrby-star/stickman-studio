import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const proofDir = path.join(root, 'proofs', 'character-003');
const clipDir = path.join(proofDir, 'clips');
fs.mkdirSync(path.join(proofDir, 'poses'), { recursive: true });
fs.mkdirSync(clipDir, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  const file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`)) { res.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

let browser;
const records = [];
const errors = [];
const shots = [
  { key: 'front', view: 'front', pose: 'front', file: path.join(proofDir, 'dot-front.png') },
  { key: 'face-close-up', view: 'face', pose: 'front', file: path.join(proofDir, 'dot-face-close-up.png') },
  ...['walk', 'point', 'sit'].map(pose => ({ key: pose, view: 'front', pose, file: path.join(proofDir, 'poses', `dot-${pose}.png`) })),
  ...Array.from({ length: 6 }, (_, i) => ({ key: `walk-cycle-${i}`, view: 'front', pose: `walk-cycle-${i}`, file: path.join(clipDir, `dot-walk-frame-${String(i + 1).padStart(2, '0')}.png`) }))
];
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/test/character-003.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.character003Ready === true', { timeout: 30000 });
  for (const shot of shots) {
    const start = Date.now();
    await page.evaluate(({ view, pose }) => window.renderCharacter003('dot', view, false, pose), shot);
    const renderMs = Date.now() - start;
    const metrics = await page.evaluate(() => window.readCharacter003Metrics());
    await page.screenshot({ path: shot.file, type: 'png', fullPage: false });
    records.push({ name: shot.key, path: path.relative(root, shot.file), renderMs, ...metrics });
  }
  const failures = [];
  for (const record of records) {
    if (record.width !== 720 || record.height !== 1280) failures.push(`${record.name}: wrong dimensions`);
    if (record.renderMs > 700) failures.push(`${record.name}: ${record.renderMs}ms exceeds 700ms`);
    if (record.blownPercent > 12) failures.push(`${record.name}: blown pixels ${record.blownPercent.toFixed(3)}% exceeds 12%`);
  }
  if (errors.length) failures.push(...errors.map(error => `browser error: ${error}`));
  const report = {
    task: 'Character 003 / Dot refinement and six fully drawn walk-cycle silhouettes',
    renderer: 'Canvas 2D; every pose is a single closed outer Path2D with shirt-filled tapered sleeves and integrated rounded mittens; POINT has one rounded extended finger nub',
    frameSize: '720x1280',
    clip: { frames: 6, fps: 6, loopCount: 2, codec: 'H.264', path: 'proofs/character-003/clips/dot-walk.mp4' },
    frames: records,
    gates: { maxFrameMs: 700, maxBlownPercent: 12 },
    failures,
    environment: { hostname: os.hostname(), platform: os.platform(), arch: os.arch(), node: process.version }
  };
  fs.writeFileSync(path.join(proofDir, 'dot-refinement-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(path.join(proofDir, 'dot-refinement-report.txt'), [
    'Character 003 — refined Dot (local proof measurements)',
    'Drawings: full-body front, face close-up, WALK, POINT, SIT, and six full-contour walk-cycle drawings. Arms are shirt-filled tapered forms ending in integrated rounded mittens; POINT uses one rounded pointing finger nub.',
    'Every figure remains one closed outer contour; no joints, detached hand circles, or rig-part interpolation. Measurements are local to this sandbox.',
    'Frames: 720x1280. Clip target: 6 fps, two loops, H.264 MP4.',
    `Environment: ${os.hostname()} (${os.platform()} ${os.arch()}, Node ${process.version})`,
    ...records.map(({ name, renderMs, blownPercent }) => `${name}: ${renderMs}ms; blown=${blownPercent.toFixed(3)}%`),
    `Gate result: ${failures.length ? 'FAIL' : 'PASS'}`,
    ...failures.map(failure => `- ${failure}`)
  ].join('\n') + '\n');
  if (failures.length) throw new Error(`Dot refinement gates failed:\n- ${failures.join('\n- ')}`);
  console.log(`Dot refinement proof passed. ${records.length} drawings: ${path.relative(root, proofDir)}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
