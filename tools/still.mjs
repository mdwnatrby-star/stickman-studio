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
  await page.goto(`http://127.0.0.1:${port}/test/character.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.ready === true', { timeout: 30000 });

  const shotNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (const name of shotNames) {
    const width = name === 'G' ? 2160 : 720;
    await page.setViewport({ width, height: 1280, deviceScaleFactor: 1 });
    await page.evaluate(name => window.renderShot(name), name);
    await page.screenshot({ path: path.join(out, `${name}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    console.log(`Rendered ${name}.png`);
  }

  for (const name of shotNames) {
    await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
    if (name === 'G') {
      const dataUrl = await page.evaluate(() => window.renderPostTriptych());
      fs.writeFileSync(path.join(out, 'post-G.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
    } else {
      await page.evaluate(name => window.renderPostShot(name), name);
      await page.screenshot({ path: path.join(out, `post-${name}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    }
    console.log(`Rendered post-${name}.png`);
  }
  for (const name of shotNames) {
    const raw = fs.readFileSync(path.join(out, `${name}.png`));
    const processed = fs.readFileSync(path.join(out, `post-${name}.png`));
    if (raw.equals(processed)) throw new Error(`Post-processing did not change ${name}.png`);
  }

  const compare = async name => {
    await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
    await page.evaluate(name => window.renderShot(name), name);
    await page.evaluate(() => { window.beginPostCompare(); window.beginPixelCompare(); });
    await page.evaluate(name => window.renderPostShot(name), name);
    const dataUrl = await page.evaluate(() => window.finishPostCompare());
    fs.writeFileSync(path.join(out, `post-compare-${name}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
    const faceBox = name === 'F' ? await page.evaluate(() => window.facePixelBounds()) : null;
    const metrics = await page.evaluate(box => window.finishPixelCompare(box), faceBox);
    const ratio = (post, raw) => raw ? post / raw : 0;
    const faceSharpness = metrics.faceSharpness;
    const faceSharpnessRatio = faceSharpness ? faceSharpness.post / Math.max(faceSharpness.raw, 1e-6) : null;
    console.log(`${name} raw/post: MAD ${metrics.meanAbsoluteDifference.toFixed(3)} / 255; mean luma ${metrics.rawMeanLuma.toFixed(2)} -> ${metrics.postMeanLuma.toFixed(2)} / 255; sky band ${metrics.rawSkyMeanLuma.toFixed(2)} -> ${metrics.postSkyMeanLuma.toFixed(2)} (${(ratio(metrics.postSkyMeanLuma, metrics.rawSkyMeanLuma) * 100).toFixed(1)}%); floor band ${metrics.rawFloorMeanLuma.toFixed(2)} -> ${metrics.postFloorMeanLuma.toFixed(2)} (${(ratio(metrics.postFloorMeanLuma, metrics.rawFloorMeanLuma) * 100).toFixed(1)}%); brightest 1% ${metrics.brightestOnePercentRawLuma.toFixed(2)} -> ${metrics.brightestOnePercentPostLuma.toFixed(2)} / 255${faceSharpness ? `; face sharpness raw ${faceSharpness.raw.toFixed(3)} -> post ${faceSharpness.post.toFixed(3)} (${(faceSharpnessRatio * 100).toFixed(1)}%)` : ''}`);
    if (metrics.meanAbsoluteDifference <= .25) throw new Error(`Post effect is not measurably visible in ${name} (MAD ${metrics.meanAbsoluteDifference})`);
    if (name === 'F' && faceSharpness.post < .9 * faceSharpness.raw) throw new Error(`F face sharpness must be >=90% of raw (raw ${faceSharpness.raw}; post ${faceSharpness.post})`);
    for (const [label, rawLuma, postLuma, tolerance] of [
      ['sky', metrics.rawSkyMeanLuma, metrics.postSkyMeanLuma, .35],
      ['floor', metrics.rawFloorMeanLuma, metrics.postFloorMeanLuma, .20]
    ]) {
      if (rawLuma > 2 && Math.abs(postLuma / rawLuma - 1) > tolerance) throw new Error(`${label} band luminance changed by more than ${Math.round(tolerance * 100)}%`);
    }
  };
  await compare('A');
  await compare('F');
  if (browserErrors.length) throw new Error(`Browser reported errors:\n${browserErrors.join('\n')}`);

  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  await page.evaluate(() => window.renderShot('F'));
  const postMeasurements = {};
  for (const effect of ['baseline', 'bloom', 'dof', 'grade', 'full']) {
    postMeasurements[effect] = await page.evaluate(name => window.measurePostCase(name, 12), effect);
  }
  const postReport =
    `Headless Chrome / SwiftShader; 720x1280; antialias on; 2 warmups + 12 measured frames per case\n` +
    `Each frame calls renderer.render (baseline) or composer.render (post cases), then one-pixel gl.readPixels synchronization.\n` +
    `Baseline scene render: ${postMeasurements.baseline.toFixed(2)} ms/frame\n` +
    `Bloom only: ${postMeasurements.bloom.toFixed(2)} ms/frame\n` +
    `DOF only (half-resolution depth + symmetric 9-sample kernel): ${postMeasurements.dof.toFixed(2)} ms/frame\n` +
    `Color grade/vignette only: ${postMeasurements.grade.toFixed(2)} ms/frame\n` +
    `Full post chain: ${postMeasurements.full.toFixed(2)} ms/frame (budget <=700 ms/frame: ${postMeasurements.full <= 700 ? 'PASS' : 'FAIL'})\n` +
    `Bloom and DOF depth are rendered at half resolution.\n`;
  fs.writeFileSync(path.join(out, 'timing-post.txt'), postReport);
  console.log(postReport);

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
    `Renderer antialias: on; one scene render per evaluated frame; PCF soft shadows; 1024x1024 shadow map\n` +
    `Render + one-pixel gl.readPixels: ${renderReadbackMs.toFixed(2)} ms/frame (12 measured frames, after 2 warmups)\n` +
    `JPEG quality-90 page screenshot: ${jpegMs.toFixed(2)} ms/capture (4 captures)\n` +
    `PNG page screenshot: ${pngMs.toFixed(2)} ms/capture (4 captures)\n` +
    `One render + JPEG quality-90 screenshot: ${sequenceMs.toFixed(2)} ms/frame (4 captures; target <=350 ms/frame)\n`;
  fs.writeFileSync(path.join(out, 'timing.txt'), report);
  console.log(report);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
