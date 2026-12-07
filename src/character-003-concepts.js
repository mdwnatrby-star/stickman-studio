import { getCharacter003Pose } from './character-003-motion-poses.js';

const designs = {
  dot: {
    title: 'DOT · THE CURIOUS COMMA',
    palette: { outline: '#392d2a', skin: '#f4c9a7', shirt: '#e87957', accent: '#efbd54', hair: '#684638', cheek: '#e9947e' },
    // One closed, hand-drawn outside contour: head, neck bridge, arms, mitten nubs, body, and legs.
    silhouette: 'M151 42 C132 34 115 51 111 77 C105 111 115 143 138 162 C145 169 154 174 164 178 L158 191 C142 190 130 195 119 204 C105 212 98 228 90 244 C82 260 68 271 61 280 C54 287 43 286 39 279 C35 272 39 264 46 262 C54 260 60 265 60 271 C60 277 56 280 51 281 C66 282 83 273 98 267 C94 294 101 319 115 337 L103 397 C98 434 97 468 92 500 C89 513 78 519 68 526 C58 533 63 543 78 545 L123 545 C139 544 144 535 136 526 C130 519 124 514 123 501 L145 411 C150 389 156 374 164 368 C175 378 181 395 185 418 L203 502 C202 515 193 522 187 531 C182 540 190 546 205 547 L247 546 C262 545 267 537 260 529 C254 521 243 516 240 502 L228 397 L230 338 C244 325 250 306 249 282 C266 265 279 244 293 226 C303 214 309 201 317 189 C322 182 332 181 339 186 C348 193 346 204 338 210 C328 216 317 209 319 199 C320 194 324 190 329 188 C317 198 308 216 299 226 C286 224 272 228 259 228 L249 204 C242 195 231 191 219 190 L214 174 C237 158 250 129 248 96 C247 63 226 40 196 36 C180 33 163 35 151 42 Z',
    skinRegions: 'M151 42 C132 34 115 51 111 77 C105 111 115 143 138 162 C145 169 154 174 164 178 L158 191 C177 199 202 199 215 188 L214 174 C237 158 250 129 248 96 C247 63 226 40 196 36 C180 33 163 35 151 42 Z',
    hair: 'M116 78 C116 50 132 34 155 38 C174 28 203 34 221 48 C206 47 196 47 185 51 C174 55 166 61 157 70 C147 81 136 89 121 94 C118 89 116 84 116 78 Z',
    face: { eyes: [[151,104,6.7],[196,101,6.3]], brows: ['M138 91 Q151 80 164 87','M183 85 Q196 77 207 84'], mouth: 'M158 132 Q170 141 183 131 Q189 125 194 122', cheek: [[137,120],[210,117]] }
  },
  nori: {
    title: 'NORI · THE SOFT HILL',
    palette: { outline: '#344239', skin: '#f1d99f', shirt: '#78977a', accent: '#e69a7e', hair: '#4d6653', cheek: '#e89582' },
    silhouette: 'M148 49 C129 38 111 53 107 81 C102 112 114 140 137 157 L141 171 C123 175 108 182 99 196 C86 216 86 240 78 257 C71 273 58 281 48 282 C40 283 34 277 36 270 C38 264 45 262 52 264 C47 255 36 255 29 263 C21 273 27 286 39 292 C52 299 70 293 83 283 C89 276 94 270 99 260 C94 292 99 324 112 344 C105 378 99 431 94 492 C91 508 83 520 71 527 C59 535 63 545 79 547 L119 547 C137 545 141 537 133 527 C126 519 121 510 123 494 L143 399 C148 382 155 371 166 371 C177 373 185 386 189 403 L211 495 C214 510 209 519 201 527 C192 536 197 545 214 547 L253 545 C268 543 270 534 260 527 C248 519 242 508 240 491 L232 344 C245 327 250 297 247 272 C263 270 278 263 290 253 C306 239 314 222 319 207 C322 198 331 195 337 199 C344 204 341 213 334 217 C346 221 354 213 353 203 C352 191 340 185 327 187 C312 188 302 200 294 215 C283 231 266 237 248 240 C245 220 239 202 227 189 C216 178 202 173 184 170 L188 157 C215 142 231 116 228 87 C225 57 205 38 179 37 C166 36 156 41 148 49 Z',
    skinRegions: 'M148 49 C129 38 111 53 107 81 C102 112 114 140 137 157 L141 171 C155 179 171 179 184 170 L188 157 C215 142 231 116 228 87 C225 57 205 38 179 37 C166 36 156 41 148 49 Z',
    hair: 'M112 92 C111 65 128 40 151 43 C165 27 190 31 207 43 C202 58 187 63 174 70 C159 80 145 91 133 108 C123 107 116 101 112 92 Z',
    face: { eyes: [[151,105,4.8],[187,105,4.7]], brows: ['M139 94 Q151 90 160 94','M179 93 Q188 89 197 94'], mouth: 'M157 132 Q169 137 181 130 Q185 128 188 126', cheek: [[138,119],[199,119]] }
  },
  zip: {
    title: 'ZIP · THE BRIGHT ZIGZAG',
    palette: { outline: '#3d3040', skin: '#f2c4a8', shirt: '#9882bc', accent: '#edbd4f', hair: '#4e3e53', cheek: '#e99480' },
    silhouette: 'M143 47 C126 42 111 59 108 86 C104 115 115 142 139 157 L143 171 C128 176 116 187 108 204 C101 220 102 242 93 256 C83 271 68 281 58 287 C51 291 43 287 41 280 C39 272 46 266 54 267 C49 258 37 259 31 268 C24 280 33 293 46 296 C61 298 75 287 88 276 C95 269 101 263 107 254 C100 289 104 323 120 341 C110 375 105 430 99 493 C97 508 86 519 75 527 C64 535 69 545 84 547 L125 547 C140 545 145 537 137 528 C131 520 126 510 128 494 L146 404 C150 385 158 367 169 358 C183 360 191 376 194 397 L215 494 C218 511 214 520 207 528 C198 538 204 546 221 547 L260 544 C274 542 275 534 264 527 C252 520 247 509 245 492 L229 379 C224 344 217 300 214 258 C229 252 241 242 247 227 C255 208 254 185 266 168 C276 154 292 140 304 125 C314 113 319 98 325 84 C329 76 338 75 343 81 C348 87 344 96 337 100 C348 104 356 97 356 87 C355 75 343 68 331 69 C316 70 308 84 300 98 C289 115 275 124 260 131 C246 138 233 153 227 174 C222 192 224 209 213 221 C207 228 197 230 188 229 C184 215 179 199 171 186 L181 171 C207 157 222 132 220 101 C219 69 199 45 172 41 C161 40 151 42 143 47 Z',
    skinRegions: 'M143 47 C126 42 111 59 108 86 C104 115 115 142 139 157 L143 171 C155 181 170 184 181 171 C207 157 222 132 220 101 C219 69 199 45 172 41 C161 40 151 42 143 47 Z',
    hair: 'M111 79 C113 54 132 39 151 43 C164 30 190 34 207 48 C213 56 215 69 211 77 C187 69 167 67 150 76 C137 82 125 93 111 101 Z',
    face: { eyes: [[146,103,5.3],[184,96,5.0]], brows: ['M135 91 Q147 80 158 85','M174 82 Q185 75 196 81'], mouth: 'M154 131 Q167 139 179 131 Q186 126 189 121', cheek: [[133,117],[198,111]] }
  }
};

const pathFor = (value) => new Path2D(value);

function faceMarks(ctx, face, palette, looking = false, expressive = false) {
  ctx.save();
  ctx.fillStyle = palette.cheek;
  for (const [x, y] of face.cheek) {
    ctx.beginPath(); ctx.ellipse(x, y, 7.5, 3.2, -.12, 0, Math.PI * 2); ctx.fill();
  }
  for (const brow of face.brows) {
    ctx.beginPath(); ctx.strokeStyle = palette.outline; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.stroke(pathFor(brow));
  }
  for (const [x, y, r] of face.eyes) {
    ctx.fillStyle = '#fff8e9'; ctx.beginPath(); ctx.ellipse(x, y, r * (expressive ? .88 : .82), r * 1.22, -.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.outline; ctx.beginPath(); ctx.ellipse(x + (looking ? 2.0 : .8), y + (looking ? -.2 : .8), r * (expressive ? .58 : .43), r * (expressive ? .78 : .68), -.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x + (looking ? .4 : -1), y - 1.1, expressive ? 1.35 : 1.2, expressive ? 1.6 : 1.5, -.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.strokeStyle = palette.outline; ctx.lineWidth = 2.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(pathFor(face.mouth));
  ctx.restore();
}

function paintCharacter(ctx, design, silhouette = false, poseDrawing = null, outputScale = 1.42) {
  const p = design.palette;
  const contour = pathFor(poseDrawing?.silhouette || design.silhouette);
  ctx.save();
  ctx.fillStyle = silhouette ? '#080808' : p.shirt;
  ctx.fill(contour);
  if (!silhouette) {
    // Clothing is the single continuous body fill; only face/hair and flat printed accents sit inside it.
    ctx.save(); ctx.clip(contour);
    ctx.fillStyle = p.skin;
    ctx.fill(pathFor(poseDrawing?.skinRegions || design.skinRegions));
    if (design === designs.dot) {
      const sit = poseDrawing?.name === 'sit';
      ctx.fillStyle = '#bd5945';
      ctx.fillRect(0, sit ? 319 : 337, 390, 240);
      // A crisp curved hem makes the shirt and trousers read as separate garments without splitting the contour.
      ctx.beginPath(); ctx.strokeStyle = '#a94e3d'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.moveTo(111, sit ? 319 : 337); ctx.quadraticCurveTo(166, sit ? 330 : 347, 226, sit ? 319 : 337); ctx.stroke();
    }
    ctx.fillStyle = p.accent;
    if (design === designs.nori) ctx.fill(pathFor('M121 292 Q139 284 150 292 Q145 303 127 304 Z'));
    if (design === designs.zip) ctx.fill(pathFor('M139 251 Q149 246 157 252 L154 275 Q145 279 137 269 Z'));
    ctx.fillStyle = p.hair; ctx.fill(pathFor(design.hair));
    faceMarks(ctx, design.face, p, design === designs.dot && poseDrawing?.name === 'point', design === designs.dot);
    if (design === designs.dot) {
      ctx.beginPath(); ctx.strokeStyle = '#ad5945'; ctx.lineWidth = 2.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.moveTo(158, 190); ctx.quadraticCurveTo(174, 201, 189, 191); ctx.stroke();
    }
    if (design === designs.nori) {
      ctx.fillStyle = 'rgba(242,217,159,.9)'; ctx.fill(pathFor('M151 174 Q169 181 190 174 L193 181 Q171 190 149 181 Z'));
    }
    if (design === designs.zip) {
      ctx.strokeStyle = p.accent; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.stroke(pathFor('M230 202 Q238 198 243 190'));
      ctx.beginPath(); ctx.stroke(pathFor('M249 183 Q256 181 260 175'));
    }
    if (design === designs.dot && poseDrawing?.name !== 'point') {
      const handCreases = poseDrawing?.name === 'sit'
        ? ['M132 273 Q135 269 139 272', 'M236 272 Q239 268 243 271']
        : poseDrawing?.name === 'walk' || poseDrawing?.name === 'walk-cycle'
          ? ['M39 273 Q43 269 47 272', 'M300 246 Q304 242 308 245']
          : ['M43 272 Q47 268 52 271', 'M332 197 Q336 193 340 196'];
      ctx.beginPath(); ctx.strokeStyle = 'rgba(57,45,42,.62)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (const crease of handCreases) ctx.stroke(pathFor(crease));
    }
    ctx.restore();
    // One and only one stroke traces the complete, connected character outline.
    ctx.strokeStyle = p.outline; ctx.lineWidth = 5.2 * 1.42 / outputScale; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(contour);
  }
  ctx.restore();
}

export function renderCharacter003(canvas, id, view = 'front', silhouette = false, pose = 'front') {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const design = designs[id];
  if (!design) throw new Error(`Unknown Character 003 direction: ${id}`);
  const poseDrawing = pose === 'front' ? null : getCharacter003Pose(id, pose);
  const { width, height } = canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#f0e5d5'; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(55,47,42,.74)'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.font = '650 17px system-ui, sans-serif'; ctx.letterSpacing = '2.3px';
  const cycleLabel = /^walk-cycle-(\d)$/.exec(pose);
  const poseTag = pose === 'front' ? '' : cycleLabel ? ' · WALK CYCLE' : ` · ${pose.toUpperCase()}`;
  ctx.fillText(`CHARACTER 003 · ${design.title}${poseTag}${silhouette ? ' · SILHOUETTE' : ''}`, width / 2, 30, width - 32);
  ctx.save();
  let outputScale = 1.42;
  if (view === 'face') {
    // Reframe the exact same authored drawing; no face-specific model or replacement pieces.
    const zoom = 3.65;
    ctx.translate(width / 2 - 180 * zoom, 460 - 90 * zoom);
    ctx.scale(zoom, zoom);
  } else {
    const scale = pose === 'sit' ? 1.50 : 1.42;
    outputScale = scale;
    ctx.translate(width / 2 - 180 * scale, pose === 'sit' ? 300 : 247);
    ctx.scale(scale, scale);
  }
  ctx.translate(0, poseDrawing?.bob || 0);
  if (poseDrawing?.mirror) { ctx.translate(180, 0); ctx.scale(-1, 1); ctx.translate(-180, 0); }
  if (poseDrawing?.name === 'point') ctx.transform(1, 0, -.025, 1, 0, 0);
  paintCharacter(ctx, design, silhouette, poseDrawing, outputScale);
  ctx.restore();
  return { width, height, title: design.title, pose };
}

export const character003Directions = Object.keys(designs);
