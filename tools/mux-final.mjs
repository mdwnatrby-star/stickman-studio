// Final assembly: place each TTS segment on a voice track at its timeline
// start, then mux video + soundtrack + voice into the deliverable.
//   node tools/mux-final.mjs
// Prereqs: all assets/audio/sNN.mp3 present, out/soundtrack.wav, out/<video>.mp4
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { buildTimeline } from '../src/october/script.js';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const ffprobePath = require('@ffprobe-installer/ffprobe').path;

const VIDEO = process.env.VIDEO || 'out/october-1973.mp4';
const SOUNDTRACK = 'out/soundtrack.wav';
const VOICE = 'out/voice.wav';
const FINAL = process.env.FINAL || 'out/october-1973-final.mp4';

function run(cmd, args) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => { err += d; });
    p.on('exit', c => (c === 0 ? res() : rej(new Error(`${cmd} exit ${c}\n${err.slice(-2000)}`))));
  });
}
async function probeDuration(file) {
  const out = await new Promise((res, rej) => {
    const p = spawn(ffprobePath, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
    let s = ''; p.stdout.on('data', d => s += d);
    p.on('exit', c => (c === 0 ? res(s.trim()) : rej(new Error('ffprobe ' + file))));
  });
  return parseFloat(out);
}

// ---------------------------------------------------------- sanity checks
const { durations } = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'timeline.json'), 'utf8'));
const tl = buildTimeline(durations);
const missing = tl.segments.filter(s => !fs.existsSync(path.join(root, `assets/audio/${s.id}.mp3`)));
if (missing.length) {
  console.error(`MISSING VOICE: ${missing.map(s => s.id).join(', ')}`);
  process.exit(2);
}
for (const f of [VIDEO, SOUNDTRACK]) {
  if (!fs.existsSync(path.join(root, f))) { console.error(`MISSING: ${f}`); process.exit(2); }
}

// ------------------------------------------------------- voice track build
const inputs = [], filters = [], mixes = [];
tl.segments.forEach((s, i) => {
  inputs.push('-i', `assets/audio/${s.id}.mp3`);
  const ms = Math.max(0, Math.round(s.start * 1000));
  filters.push(`[${i}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${i}]`);
  mixes.push(`[v${i}]`);
});
filters.push(`${mixes.join('')}amix=inputs=${mixes.length}:dropout_transition=0,` +
  `loudnorm=I=-15:TP=-1.2:LRA=11,alimiter=level_in=1:level_out=0.9:limit=0.9[voice]`);

console.log('building voice track…');
await run(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs,
  '-filter_complex', filters.join(';'), '-map', '[voice]', '-c:a', 'pcm_s16le', VOICE]);
const voiceDur = await probeDuration(path.join(root, VOICE));
console.log(`  ${VOICE} ${voiceDur.toFixed(2)}s (timeline ${tl.duration.toFixed(2)}s)`);

// ------------------------------------------------------------------- mux
console.log('muxing final…');
const graph = [
  `[1:a]volume=1.0[bg]`,
  `[2:a]volume=1.0[v]`,
  `[bg][v]amix=inputs=2:duration=first:dropout_transition=0,` +
  `volume=2.0,alimiter=level_in=1:level_out=0.95:limit=0.95[a]`
].join(';');
await run(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error',
  '-i', VIDEO, '-i', SOUNDTRACK, '-i', VOICE,
  '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest',
  FINAL]);

const finalDur = await probeDuration(path.join(root, FINAL));
const size = fs.statSync(path.join(root, FINAL)).size;
console.log(`MUX OK: ${FINAL}  ${(size / 1048576).toFixed(1)} MB  ${finalDur.toFixed(2)}s`);
