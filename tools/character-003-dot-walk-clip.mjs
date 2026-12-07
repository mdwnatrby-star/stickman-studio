import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frames = path.join(root, 'proofs', 'character-003', 'clips', 'dot-walk-frame-%02d.png');
const output = path.join(root, 'proofs', 'character-003', 'clips', 'dot-walk.mp4');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
for (let frame = 1; frame <= 6; frame++) {
  const file = frames.replace('%02d', String(frame).padStart(2, '0'));
  if (!fs.existsSync(file)) throw new Error(`Missing drawn cycle frame: ${path.relative(root, file)}. Run proof:character:003:dot first.`);
}
const result = spawnSync(ffmpeg, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-framerate', '6', '-i', frames,
  '-vf', 'loop=loop=1:size=6:start=0', '-frames:v', '12',
  '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '6',
  '-movflags', '+faststart', output
], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`ffmpeg exited with status ${result.status}`);
console.log(`Wrote 12-frame, 2-second H.264 walk loop at ${path.relative(root, output)}`);
