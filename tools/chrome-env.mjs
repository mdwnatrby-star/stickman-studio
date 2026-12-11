// Launch helpers for headless Chromium in this sandbox: the binary ships
// inside @sparticuz/chromium, and its NSS libs must be inflated + exported.
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);

export async function ensureChromium() {
  const mod = require('@sparticuz/chromium');
  const chromium = mod.default ?? mod;
  // inflate the bundled shared libraries once (libnss3 etc.)
  if (!fs.existsSync('/tmp/al2023/lib')) {
    const lambdafsMod = require('@sparticuz/chromium/build/lambdafs.js');
    const lambdafs = lambdafsMod.default ?? lambdafsMod;
    await lambdafs.inflate(require.resolve('@sparticuz/chromium/bin/al2023.tar.br'));
  }
  const libPath = '/tmp/al2023/lib';
  const current = process.env.LD_LIBRARY_PATH || '';
  if (!current.split(':').includes(libPath)) {
    process.env.LD_LIBRARY_PATH = current ? `${libPath}:${current}` : libPath;
  }
  process.env.FONTCONFIG_PATH ??= '/tmp/fonts';
  const executablePath = await chromium.executablePath();
  return { chromium, executablePath };
}

export function launchArgs(_chromium) {
  // Deliberately NOT sparticuz's default args: its GPU/SwiftShader flags make
  // canvas2D rasterize through software GL (~700ms/frame vs ~33ms without).
  return ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none',
    '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio',
    '--force-color-profile=srgb', '--disable-lcd-text'];
}
