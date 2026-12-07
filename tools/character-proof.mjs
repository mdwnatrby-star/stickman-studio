import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

if (process.argv.includes('--concepts')) {
  await import('./character-concepts-proof.mjs');
} else {
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'proofs', 'character-001');
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
const server = http.createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end('Bad request'); return; }
  const file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(root + path.sep) && file !== root) { response.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { response.writeHead(404).end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(data);
  });
});

let browser;
const errors = [];
const failures = [];
const names = ['front', 'three-quarter', 'side', 'face-close-up'];
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  page.on('console', message => { if (message.type() === 'error') { errors.push(message.text()); console.error('Browser:', message.text()); } });
  page.on('pageerror', error => { errors.push(error.message); console.error('Page error:', error.message); });
  await page.goto(`http://127.0.0.1:${server.address().port}/test/character.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.ready === true', { timeout: 30_000 });

  const build = await page.evaluate(() => window.inspectCharacterBuild());
  const geometry = build.measured;
  const geometryChecks = {
    totalHeightWithinBrief: Math.abs(geometry.totalHeight - 2.0) <= .03,
    headNarrowerThanShoulders: geometry.headWidth < geometry.shoulderSpan * .60,
    correctHeadHeight: Math.abs(geometry.headHeight - .255) <= .003,
    fittedWaist: geometry.waistWidth > .22 && geometry.waistWidth < .27,
    shortNeckReveal: geometry.visibleNeckGap <= .06,
    wristsAtMidThigh: geometry.wristY >= .68 && geometry.wristY <= .76,
    shirtTailOverlapsWaistband: geometry.shirtWaistbandOverlap >= .05,
    curvedTrouserFly: build.garments.some(mesh => mesh.name === 'curved trouser fly seam' && mesh.geometryType === 'TubeGeometry'),
    shirtMaterialCoverage: build.garments.filter(mesh => mesh.garment === 'shirt').length >= 14,
    trouserMaterialCoverage: build.garments.filter(mesh => mesh.garment === 'trousers').length >= 9,
    shoesPresent: build.garments.filter(mesh => mesh.garment === 'shoes').length >= 12,
    deliberateHair: build.garments.filter(mesh => mesh.garment === 'hair').length >= 7,
    noSkinMeshesOutsideAllowedAreas: build.skinMeshes.every(mesh => ['face', 'face-detail', 'ear', 'neck', 'hand'].includes(mesh.allowedSkin))
  };
  for (const [check, pass] of Object.entries(geometryChecks)) if (!pass) failures.push(`geometry: ${check}`);
  const fabricParts = new Set(['torso', 'upper-sleeve', 'forearm-sleeve', 'waistband', 'seat', 'thigh', 'calf']);
  const visibleFabric = build.garments.filter(mesh => fabricParts.has(mesh.part));
  if (visibleFabric.some(mesh => mesh.roughness < .65 || mesh.metalness !== 0)) failures.push('clothing material is too glossy or metallic');
  if (visibleFabric.some(mesh => !mesh.bump)) failures.push('a visible fabric garment is missing its fine fabric relief texture');

  const metrics = {};
  for (const name of names) {
    const values = [];
    for (let warmup = 0; warmup < 2; warmup++) await page.evaluate(view => window.measureCharacterProof(view), name);
    for (let sample = 0; sample < 5; sample++) values.push(await page.evaluate(view => window.measureCharacterProof(view), name));
    const maxMs = Math.max(...values.map(value => value.elapsedMs));
    const meanMs = values.reduce((sum, value) => sum + value.elapsedMs, 0) / values.length;
    const worstBlown = Math.max(...values.map(value => value.blownPercent));
    const worstLuma = Math.min(...values.map(value => value.meanLuma));
    metrics[name] = { samples: values, meanMs, maxMs, worstBlownPercent: worstBlown, minimumMeanLuma: worstLuma };
    console.log(`${name}: max ${maxMs.toFixed(2)} ms/frame, mean ${meanMs.toFixed(2)} ms/frame; worst blown ${worstBlown.toFixed(3)}%; minimum mean luma ${worstLuma.toFixed(2)}/255`);
    if (maxMs > 700) failures.push(`${name}: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
    if (worstBlown > 12) failures.push(`${name}: ${worstBlown.toFixed(3)}% blown pixels exceeds 12%`);
    await page.evaluate(view => window.measureCharacterProof(view), name);
    await page.screenshot({ path: path.join(out, `${name}.png`), type: 'png', fullPage: false, captureBeyondViewport: false });
    console.log(`Rendered proofs/character-001/${name}.png`);
  }
  if (errors.length) failures.push(`browser errors: ${errors.join(' | ')}`);
  const report = {
    design: 'docs/character/001-design-brief.md',
    environment: { hostname: os.hostname(), platform: os.platform(), arch: os.arch(), release: os.release(), node: process.version },
    renderer: 'Headless Chromium / SwiftShader, 720x1280, antialias on, existing post chain enabled',
    geometry: build.measured,
    geometryChecks,
    clothingCounts: Object.fromEntries(['shirt', 'trousers', 'shoes', 'hair'].map(kind => [kind, build.garments.filter(mesh => mesh.garment === kind).length])),
    allowedSkinMeshCount: build.skinMeshes.length,
    skinMeshes: build.skinMeshes,
    gates: { maxFrameMs: 700, maxBlownPixelPercent: 12 },
    proofFrames: metrics,
    failures
  };
  fs.writeFileSync(path.join(out, 'proof-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(path.join(out, 'proof-report.txt'), [
    'Character 001 geometry/render proof report',
    `Environment: ${os.hostname()} (${os.platform()} ${os.arch()}, Node ${process.version})`,
    'Renderer: Headless Chromium / SwiftShader; 720x1280; existing post chain enabled',
    `Geometry: height=${geometry.totalHeight.toFixed(4)}m; head=${geometry.headWidth.toFixed(4)}m wide × ${geometry.headHeight.toFixed(4)}m high; shoulder span=${geometry.shoulderSpan.toFixed(4)}m; shirt waist=${geometry.waistWidth.toFixed(4)}m`,
    `Round 1 measurements: neck reveal=${geometry.visibleNeckGap.toFixed(4)}m; arms=${geometry.upperArmLength.toFixed(3)}m + ${geometry.forearmLength.toFixed(3)}m; wrist y=${geometry.wristY.toFixed(3)}m; shirt length=${geometry.shirtShoulderToHemLength.toFixed(3)}m; hem/waistband overlap=${geometry.shirtWaistbandOverlap.toFixed(4)}m; hip span=${geometry.hipWidth.toFixed(4)}m`,
    `Garments: shirt=${geometryChecks.shirtMaterialCoverage ? 'present' : 'FAIL'}; trousers=${geometryChecks.trouserMaterialCoverage ? 'present' : 'FAIL'}; shoes=${geometryChecks.shoesPresent ? 'present' : 'FAIL'}; hair=${geometryChecks.deliberateHair ? 'present' : 'FAIL'}`,
    ...Object.entries(metrics).map(([name, value]) => `${name}: max=${value.maxMs.toFixed(2)}ms mean=${value.meanMs.toFixed(2)}ms blown=${value.worstBlownPercent.toFixed(3)}% minimum-luma=${value.minimumMeanLuma.toFixed(2)}/255`),
    `Gate result: ${failures.length ? 'FAIL' : 'PASS'}`,
    ...failures.map(failure => `- ${failure}`)
  ].join('\n') + '\n');
  if (failures.length) throw new Error(`Character 001 proof gates failed:\n- ${failures.join('\n- ')}`);
  console.log(`Character 001 numeric/geometry gates passed. Inspect the four separate proof frames in ${out} before approving the design.`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
}
