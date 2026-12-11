// Build assets/timeline.json: probe each TTS clip's real duration with ffprobe
// (or estimate when the clips are not generated yet) and expose them to the film.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { SEGMENTS, tokenize } from '../src/october/script.js';

const require = createRequire(import.meta.url);
const ffprobe = require('@ffprobe-installer/ffprobe').path;
const { execFileSync } = require('node:child_process');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'assets', 'audio');
const outFile = path.join(root, 'assets', 'timeline.json');

function estimate(text) {
  const letters = tokenize(text).join('').replace(/[\u064B-\u0652\u0640]/g, '').length;
  return +(Math.max(1.6, letters / 7.5 + 0.5)).toFixed(2);
}

function probe(file) {
  const out = execFileSync(ffprobe, [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file
  ], { encoding: 'utf8' }).trim();
  return +out;
}

const durations = {};
let estimated = false;
for (const seg of SEGMENTS) {
  const file = path.join(audioDir, `${seg.id}.mp3`);
  if (fs.existsSync(file)) {
    durations[seg.id] = +probe(file).toFixed(3);
  } else {
    durations[seg.id] = estimate(seg.text);
    estimated = true;
  }
}
fs.mkdirSync(audioDir, { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ estimated, durations }, null, 2));
const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(`${estimated ? 'ESTIMATED' : 'PROBED'} durations: speech ${total.toFixed(1)}s → ${Object.keys(durations).length} segments`);
