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
    window.kitchenSheet.width = 1800; window.kitchenSheet.height = 640;
    window.kitchenSheetContext = window.kitchenSheet.getContext('2d');
  });

  const captureTimes = [0, 1.0, 1.25, 1.5, 2, 2.2, 2.4, 3.2, 3.5, 4, 5];
  const timingTimes = new Set([0, 2, 3.2, 4, 5]);
  const sheetTimes = [0, 2, 3.5, 4, 5];
  const timings = [];
  const timingWarnings = [];
  const frameMetrics = [];
  const reachSamples = [];
  const failures = [];
  for (const time of captureTimes) {
    await page.evaluate(t => window.renderKitchen(t), time); // warm shader programs and targets for this pose
    if (timingTimes.has(time)) {
      const elapsed = await page.evaluate(t => window.renderKitchen(t), time);
      timings.push({ time, elapsed });
      if (elapsed > 700) {
        const warning = `WARNING t=${time.toFixed(1)}s render ${elapsed.toFixed(2)} ms exceeds the 700 ms/frame reference budget`;
        timingWarnings.push(warning);
        console.warn(warning);
      }
    }
    const metrics = await page.evaluate(() => window.readKitchenMetrics());
    frameMetrics.push({ time, ...metrics });
    console.log(`Kitchen t=${time.toFixed(2)}s: mean luma ${metrics.meanLuma.toFixed(2)}/255; blown pixels (>245 luma) ${metrics.blownPercent.toFixed(2)}%`);
    if (time >= 1 && time <= 2.4) {
      const reach = await page.evaluate(() => {
        const hand = window.kitchen.character.hands[1];
        const world = hand.getWorldPosition(new hand.position.constructor());
        const projected = world.clone().project(window.kitchen.camera);
        return { world: [world.x, world.y, world.z], screen: [projected.x * .5 + .5, .5 - projected.y * .5] };
      });
      console.log(`Reach hand t=${time.toFixed(2)}s: world ${reach.world.map(v => v.toFixed(2)).join(', ')}; screen ${reach.screen.map(v => v.toFixed(2)).join(', ')}`);
      if ([1.5, 2.2, 2.4].includes(time)) {
        reachSamples.push({ time, ...reach });
        const [x, y, z] = reach.world;
        if (x < -1.48 || x > -.58 || y < 1.58 || y > 2.25 || z < -2.65 || z > -1.92) {
          failures.push(`t=${time.toFixed(1)}s reach hand ${reach.world.map(v => v.toFixed(2)).join(', ')} is outside the lit fridge-opening target`);
        }
      }
    }
    if (metrics.blownPercent > 12) failures.push(`t=${time.toFixed(1)}s blown pixels ${metrics.blownPercent.toFixed(2)}% exceeds 12%`);
    if (time === 0 && metrics.meanLuma < 20) failures.push(`t=0 mean luma ${metrics.meanLuma.toFixed(2)} is below 20/255`);
    if (time >= 3 && metrics.meanLuma < 20) failures.push(`Shot B t=${time.toFixed(1)}s mean luma ${metrics.meanLuma.toFixed(2)} is below 20/255`);
    if (time === 4) {
      console.log(`Kitchen t=4.0s: central 40% mean luma ${metrics.centralMeanLuma.toFixed(2)}/255`);
      if (metrics.centralMeanLuma < 50) failures.push(`t=4 central 40% mean luma ${metrics.centralMeanLuma.toFixed(2)} is below the 50/255 target`);
    }
    await page.screenshot({ path: path.join(out, `kitchen-${time}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    const sheetSlot = sheetTimes.indexOf(time);
    if (sheetSlot !== -1) await page.evaluate(slot => window.kitchenSheetContext.drawImage(document.querySelector('#stage'), slot * 360, 0, 360, 640), sheetSlot);
  }
  if (browserErrors.length) throw new Error(`Browser reported errors:\n${browserErrors.join('\n')}`);

  const sheetDataUrl = await page.evaluate(() => window.kitchenSheet.toDataURL('image/png'));
  fs.writeFileSync(path.join(out, 'kitchen-sheet.png'), Buffer.from(sheetDataUrl.split(',')[1], 'base64'));
  const report = [
    'Headless Chrome / SwiftShader; 720x1280; antialias on.',
    'Timed samples: t=0, 2, 3.2, 4, 5 s. Reach stills: t=1.0, 1.25, 1.5, 2.2, 2.4 s; Shot B stills include t=3.2 and t=3.5. The five-column sheet remains t=0, 2, 3.5, 4, 5 s.',
    'One unmeasured warmup render per capture time; reported post timings include composer.render and one-pixel gl.readPixels synchronization (not gl.finish).',
    ...timings.map(({ time, elapsed }) => `t=${time.toFixed(1)}s: ${elapsed.toFixed(2)} ms/frame`),
    ...timingWarnings,
    ...reachSamples.map(({ time, world, screen }) => `reach t=${time.toFixed(1)}s: hand world ${world.map(v => v.toFixed(2)).join(', ')}; screen ${screen.map(v => v.toFixed(2)).join(', ')}`),
    ...frameMetrics.map(({ time, meanLuma, blownPercent, centralMeanLuma }) => `t=${time.toFixed(1)}s: mean luma ${meanLuma.toFixed(2)}/255; blown pixels (>245 luma) ${blownPercent.toFixed(2)}%${time === 4 ? `; central 40% mean luma ${centralMeanLuma.toFixed(2)}/255` : ''}`),
    'Frame-zero readability target: mean luma >28/255; hard failure below 20/255.',
    'Shot B mean-luma floor: 20/255; t=4 central-40% target: 50/255 (hard failure below target); blown-pixel hard ceiling: 12% per still.',
    'Full post chain budget: <=700 ms/frame.'
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(out, 'timing-kitchen.txt'), report);
  console.log(report);
  if (failures.length) throw new Error(`Kitchen image acceptance checks failed:\n- ${failures.join('\n- ')}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
