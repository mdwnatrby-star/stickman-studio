// Scene choreography for the October 1973 film. Each scene receives an env:
// { t, lt, dur, map, timeline, segments:{id:{start,end}}, at(id,off), p(id,off,dur),
//   pScene(f0,f1,ease) } and draws its own overlays on top of the base map.

import { CANAL, DEVERSOIR, CHINESE_FARM, CITIES, WATER_LABELS } from './map.js';
import {
  PAL, drawKpi, drawCallout, drawStamp, drawTitle, drawFlagRule,
  clamp01, easeOutCubic, easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog,
  setFont, textRTL, roundRect
} from './ui.js';

// Sinai east of the canal — the territory occupied in June 1967 (approximated).
export const SINAI = [
  [32.31, 31.27], [32.75, 31.27], [33.20, 31.24], [33.70, 31.20], [34.25, 31.27],
  [34.35, 31.05], [34.55, 30.70], [34.72, 30.35], [34.90, 29.95], [34.92, 29.55],
  [34.75, 29.35], [34.60, 29.00], [34.40, 28.60], [34.25, 27.73],
  [33.90, 27.95], [33.50, 28.30], [33.15, 28.65], [32.90, 29.05], [32.72, 29.50],
  [32.60, 29.90], [32.58, 30.01], [32.56, 30.18], [32.52, 30.27], [32.44, 30.29],
  [32.38, 30.35], [32.36, 30.43], [32.34, 30.60], [32.32, 30.80], [32.31, 31.00],
  [32.31, 31.24]
];

// ------------------------------------------------------------------- icons
function arrowHead(ctx, x, y, ang, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.72, size * 0.62);
  ctx.lineTo(-size * 0.4, 0);
  ctx.lineTo(-size * 0.72, -size * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawArrowPath(ctx, pts, p, color, width = 6, headSize = 22) {
  if (p <= 0) return;
  const e = easeOutCubic(p);
  const segLens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segLens.push(d); total += d;
  }
  const target = total * e;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  let acc = 0, hx = pts[0][0], hy = pts[0][1], ang = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = segLens[i - 1];
    if (acc + d <= target) {
      ctx.lineTo(pts[i][0], pts[i][1]);
      ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      hx = pts[i][0]; hy = pts[i][1];
      acc += d;
    } else {
      const r = (target - acc) / (d || 1);
      hx = lerp(pts[i - 1][0], pts[i][0], r);
      hy = lerp(pts[i - 1][1], pts[i][1], r);
      ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      ctx.lineTo(hx, hy);
      break;
    }
  }
  ctx.stroke();
  if (e > 0.04) arrowHead(ctx, hx, hy, ang, headSize, color);
  ctx.restore();
}

function drawExplosion(ctx, x, y, p, opts = {}) {
  if (p <= 0 || p >= 1) return;
  const size = opts.size || 46;
  const color = opts.color || '#ffb35a';
  const e = easeOutCubic(p);
  const a = Math.sin(Math.min(1, p) * Math.PI);
  ctx.save();
  ctx.globalAlpha = a;
  // flash core
  const core = ctx.createRadialGradient(x, y, 0, x, y, size * 0.5 * (0.4 + e));
  core.addColorStop(0, 'rgba(255,255,240,.95)');
  core.addColorStop(0.35, color);
  core.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.55 * (0.5 + e), 0, Math.PI * 2);
  ctx.fill();
  // shock ring
  ctx.globalAlpha = a * 0.9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5 * (1 - p * 0.6);
  ctx.beginPath();
  ctx.arc(x, y, size * (0.25 + e), 0, Math.PI * 2);
  ctx.stroke();
  if (opts.ring2) {
    ctx.globalAlpha = a * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, size * (0.6 + e * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
  // sparks
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + (opts.seed || 0);
    const r = size * (0.5 + e * 1.1);
    const sx = x + Math.cos(ang) * r, sy = y + Math.sin(ang) * r * 0.75;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.4 * (1 - p), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWaterBurst(ctx, x, y, p) {
  if (p <= 0 || p >= 1) return;
  const e = easeOutCubic(p);
  const a = Math.sin(clamp01(p) * Math.PI);
  ctx.save();
  ctx.globalAlpha = a * 0.95;
  const g = ctx.createLinearGradient(x, y, x, y - 90 * e);
  g.addColorStop(0, 'rgba(120,225,255,.9)');
  g.addColorStop(1, 'rgba(120,225,255,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 7 * (1 - p * 0.5);
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 7, y);
    ctx.quadraticCurveTo(x + i * 12, y - 55 * e, x + i * 17 * e, y - (60 + Math.abs(i) * 12) * e);
    ctx.stroke();
  }
  ctx.globalAlpha = a * 0.5;
  ctx.fillStyle = '#9fe8ff';
  ctx.beginPath();
  ctx.ellipse(x, y, 26 * e, 9 * e, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBoat(ctx, x, y, ang, s, color = '#e8e2d2') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, 7);
  ctx.lineTo(-10, -7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,36,.9)';
  ctx.fillRect(-4, -3, 8, 6);
  ctx.restore();
}

function drawTank(ctx, x, y, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  roundRect(ctx, -13, -8, 26, 16, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,14,20,.55)';
  ctx.fillRect(-13, -8, 26, 3.5);
  ctx.fillRect(-13, 4.5, 26, 3.5);
  roundRect(ctx, -5, -5, 12, 10, 3);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(19, 0);
  ctx.stroke();
  ctx.restore();
}

function drawPlane(ctx, x, y, ang, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-4, 2);
  ctx.lineTo(-14, 2);
  ctx.lineTo(-14, -2);
  ctx.lineTo(-4, -2);
  ctx.lineTo(-8, -9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, x, y, ang, s, color = '#dfe7ee') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(20, 10);
  ctx.lineTo(-24, 10);
  ctx.lineTo(-28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb4c4';
  ctx.fillRect(-6, -12, 14, 12);
  ctx.fillRect(10, -7, 6, 7);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(-2, -17, 5, 5);
  ctx.restore();
}

function drawFlag(ctx, x, y, p, s = 1) {
  if (p <= 0) return;
  const e = easeOutBack(p);
  const h = 46 * e * s;
  ctx.save();
  ctx.globalAlpha = clamp01(p * 2);
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  const wave = Math.sin(p * 22) * 2;
  const fw = 26 * s, fh = 16 * s;
  const bands = ['#e8503f', '#f6f1e6', '#14161c'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(x, y - h + i * (fh / 3));
    ctx.quadraticCurveTo(x + fw / 2, y - h + i * (fh / 3) + wave, x + fw, y - h + i * (fh / 3));
    ctx.lineTo(x + fw, y - h + (i + 1) * (fh / 3));
    ctx.quadraticCurveTo(x + fw / 2, y - h + (i + 1) * (fh / 3) + wave, x, y - h + (i + 1) * (fh / 3));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(x + fw / 2, y - h + fh / 2, 3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --------------------------------------------------------------- utilities
function polyPath(ctx, map, pts, close = true) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = map.project(pts[i][0], pts[i][1]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  if (close) ctx.closePath();
}

function fillZone(ctx, map, pts, fill, stroke, lw = 2) {
  polyPath(ctx, map, pts);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function canalStrip(map, d, from = 0, to = 1) {
  const east = map.eastOffset(d, from, to);
  const mid = [];
  const steps = east.length;
  for (let i = 0; i < steps; i++) mid.push(map.canalPoint(from + (to - from) * (i / (steps - 1))));
  return [...mid, ...east.slice().reverse()];
}

function ghostYear(ctx, text, p, x = 960, y = 640) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.1 * clamp01(p);
  setFont(ctx, 900, 340, 'NotoKufi');
  textRTL(ctx, text, x, y, { fill: '#f6f1e6', shadow: false, alpha: 0.1 * clamp01(p) });
  ctx.restore();
}

// ==================================================================== scenes
export const sceneRenderers = {

  hook(ctx, env) {
    const { map, lt, dur } = env;
    // canal draws itself in the first second
    const draw = clamp01(lt / 1.1);
    // shockwaves at the moment the ground shakes (s01 +0.15)
    const shake = env.at('s01', 0.15);
    if (shake != null) {
      const sp = clamp01((env.t - shake) / 1.6);
      if (sp > 0 && sp < 1) {
        for (const f of [0.34, 0.5, 0.62]) {
          const [lon, lat] = map.canalPoint(f);
          const [x, y] = map.project(lon, lat);
          const e = easeOutCubic(sp);
          ctx.save();
          ctx.globalAlpha = (1 - sp) * 0.85;
          ctx.strokeStyle = '#ffd89a';
          ctx.lineWidth = 5 * (1 - sp) + 1;
          ctx.beginPath();
          ctx.arc(x, y, 40 + e * 620, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = (1 - sp) * 0.4;
          ctx.beginPath();
          ctx.arc(x, y, 20 + e * 380, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    // partial canal draw during intro
    if (draw < 1) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      const pts = [];
      const n = Math.max(2, Math.round(CANAL.length * draw));
      for (let i = 0; i < n; i++) pts.push(CANAL[i]);
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = map.project(pts[i][0], pts[i][1]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = Math.max(3, map.cam.zoom * 0.014);
      ctx.strokeStyle = '#bfeaff';
      ctx.shadowColor = 'rgba(90,210,255,.8)';
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.restore();
    }
    // title (p from titleHit event)
    const th = env.eventT('titleHit') ?? 0.35;
    drawTitle(ctx, clamp01((env.t - th) / 3.2), { y: 430, size: 128 });
    // whoosh streak during the zoom
    const wz = env.at('s02', 0) ?? 99;
    const wp = clamp01((env.t - wz) / 0.8);
    if (wp > 0 && wp < 1) {
      ctx.save();
      ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.5;
      const g = ctx.createRadialGradient(960, 540, 100, 960, 540, 900 * easeOutCubic(wp));
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.8, 'rgba(180,225,255,.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }
  },

  context(ctx, env) {
    const { map, lt } = env;
    // closed-canal stamp
    const pStamp = env.p('s03', 3.6, 1.2);
    if (pStamp > 0) {
      drawStamp(ctx, 'الملاحة مغلقة · 1967', pStamp, { x: 690, y: 360, rot: -0.1, size: 54, color: '#57c9f0' });
    }
    // Bar-Lev line draws along the east bank during s03
    const pLine = env.p('s03', 6.4, 3.4, easeInOutCubic);
    if (pLine > 0) {
      const d = 0.014;
      const steps = 140;
      const n = Math.max(2, Math.round(steps * pLine));
      ctx.save();
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -env.t * 18;
      ctx.strokeStyle = 'rgba(232,80,63,.95)';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(232,80,63,.7)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const f = (i / (steps - 1)) * 0.985 + 0.008;
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [x, y] = map.project(lon + nx * d, lat + ny * d);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      // strongpoints pop as the line passes
      map.strongpoints.forEach((sp, i) => {
        const fp = clamp01((pLine - (i / map.strongpoints.length) * 0.95) * 6);
        if (fp <= 0) return;
        const [x, y] = map.project(sp[0], sp[1]);
        const s = easeOutBack(fp);
        ctx.save();
        ctx.globalAlpha = clamp01(fp * 2);
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#e8503f';
        ctx.fillRect(-5 * s, -5 * s, 10 * s, 10 * s);
        ctx.strokeStyle = 'rgba(255,220,200,.9)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5 * s, -5 * s, 10 * s, 10 * s);
        ctx.restore();
      });
      if (pLine > 0.85) {
        const mid = map.canalPoint(0.45);
        const [tx, ty] = map.canalTangent(0.45);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [ax, ay] = map.project(mid[0] + nx * 0.014, mid[1] + ny * 0.014);
        drawCallout(ctx, ax, ay, 'خط بارليف', clamp01((pLine - 0.85) / 0.15), { dir: 1, dx: 120, dy: -90, time: env.t, dot: '#e8503f', line: 'rgba(232,80,63,.85)', border: 'rgba(232,80,63,.6)' });
      }
    }
    // KPI chips during s04
    drawKpi(ctx, 420, 760, '22 م', 'ارتفاع الساتر الترابي', env.kp('s04', 0.5, 0.8), { accent: '#e8503f' });
    drawKpi(ctx, 960, 760, '170 كم', 'طول خط بارليف', env.kp('s04', 3.2, 0.8), { accent: '#e8503f' });
    drawKpi(ctx, 1500, 760, '500 مليون $', 'تكلفة التحصين', env.kp('s04', 6.2, 0.8), { accent: '#e8503f' });
    // attrition puffs + big years ghost during s05
    const p05 = env.p('s05', 0.2, 6);
    ghostYear(ctx, '1967', 1 - p05, 700, 560);
    ghostYear(ctx, '1973', p05, 1230, 560);
    const puffs = [[0.2], [0.45], [0.7], [0.9]];
    puffs.forEach((f, i) => {
      const sp = env.at('s05', 0.6 + i * 1.15);
      if (sp == null) return;
      const pp = clamp01((env.t - sp) / 0.9);
      if (pp <= 0 || pp >= 1) return;
      const [lon, lat] = map.canalPoint(f[0]);
      const [tx, ty] = map.canalTangent(f[0]);
      let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
      const [x, y] = map.project(lon + nx * 0.014, lat + ny * 0.014);
      drawExplosion(ctx, x, y, pp, { size: 34, color: '#ff9b52', ring2: true });
    });
    drawKpi(ctx, 960, 770, '6 سنوات', 'من الجمود إلى القرار', env.kp('s05', 1.6, 0.9), { accent: '#f2c46a' });
  },

  prep(ctx, env) {
    const { map } = env;
    // Soviet arms arriving: arrows from the north-east / sea
    const pArms = env.p('s06', 1.2, 2.6, easeInOutCubic);
    if (pArms > 0) {
      const target = map.project(32.15, 30.72);
      const path = pts => pts.map(([lon, lat]) => map.project(lon, lat));
      drawArrowPath(ctx, path([[38.5, 33.6], [35.6, 32.4], [33.4, 31.4], [32.2, 30.85]]), pArms, 'rgba(120,220,255,.9)', 6, 20);
      drawArrowPath(ctx, path([[37.8, 28.4], [35.2, 29.4], [33.4, 30.2], [32.3, 30.62]]), clamp01((pArms - 0.18) / 0.82), 'rgba(120,220,255,.75)', 5, 18);
      if (pArms > 0.35) {
        const [x, y] = path([[35.6, 32.4]])[0];
        drawPlane(ctx, x, y, -2.5, 1.15, '#9fdcf5');
        const [sx, sy] = path([[35.2, 29.4]])[0];
        drawShip(ctx, sx, sy, -0.7, 1, '#cfe0ec');
        drawCallout(ctx, x, y, 'تسليح جديد', clamp01((pArms - 0.35) / 0.3), { dir: 1, dx: 70, dy: -66, time: env.t, dot: '#57c9f0', line: 'rgba(87,201,240,.8)', border: 'rgba(87,201,240,.5)' });
      }
    }
    // staging markers on the west bank
    const pStage = env.p('s06', 4.4, 1.2);
    if (pStage > 0) {
      for (const f of [0.18, 0.3, 0.44, 0.58, 0.72, 0.86]) {
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx > 0) { nx = -nx; ny = -ny; } // west side
        const [x, y] = map.project(lon + nx * 0.03, lat + ny * 0.03);
        ctx.save();
        ctx.globalAlpha = clamp01(pStage * 1.6) * 0.95;
        ctx.fillStyle = '#f2c46a';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(242,196,106,.6)';
        ctx.lineWidth = 2;
        const ping = ((env.t * 0.8 + f * 3) % 1.6) / 1.6;
        ctx.globalAlpha = clamp01(pStage * 1.6) * (1 - ping) * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, 7 + ping * 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (pStage > 0.6) {
        const [ax, ay] = map.project(32.12, 30.66);
        drawCallout(ctx, ax, ay, 'تعبئة غرب القناة', clamp01((pStage - 0.6) / 0.4), { dir: -1, dx: -110, dy: -70, time: env.t });
      }
    }
    // plan card
    drawKpi(ctx, 620, 520, 'بدر', 'خطة سرّية · يناير 1973', env.kp('s07', 0.2, 0.9), { accent: '#f2c46a', valueSize: 76 });
    // date card + clock at 14:00
    const pDate = env.p('s07', 3.0, 0.9);
    if (pDate > 0) {
      drawKpi(ctx, 1330, 520, '6 أكتوبر', 'كيبور · رمضان', pDate, { accent: '#e8503f', valueSize: 56 });
      const pClock = env.p('s07', 5.4, 1.4, easeOutCubic);
      if (pClock > 0) {
        const cx = 1330, cy = 730, r = 74;
        ctx.save();
        ctx.globalAlpha = clamp01(pClock * 2);
        ctx.strokeStyle = 'rgba(246,241,230,.9)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.fillStyle = 'rgba(246,241,230,.8)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9), i % 3 === 0 ? 4 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
        // hands sweep to 14:00 (2 o'clock)
        const e = easeOutCubic(pClock);
        const minA = lerp(-Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (0), e);          // minute → 0 (12)
        const hourA = lerp(-Math.PI / 2, -Math.PI / 2 + (2 / 12) * Math.PI * 2, e);     // hour → 2
        ctx.strokeStyle = '#f2c46a';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hourA) * r * 0.5, cy + Math.sin(hourA) * r * 0.5); ctx.stroke();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        const minuteAngle = lerp(-Math.PI / 2, -Math.PI / 2 - Math.PI / 2, e);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minuteAngle) * r * 0.74, cy + Math.sin(minuteMinute(minuteAngle)) * r * 0.74); ctx.stroke();
        ctx.fillStyle = '#f2c46a';
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
        setFont(ctx, 700, 26);
        textRTL(ctx, '14:00', cx, cy + r + 34, { fill: PAL.gold, shadow: false, alpha: clamp01(pClock * 2) });
        ctx.restore();
      }
    }
  },

  crossing(ctx, env) {
    const { map, lt } = env;
    const s08 = env.segments.s08, s09 = env.segments.s09, s10 = env.segments.s10,
      s11 = env.segments.s11, s12 = env.segments.s12;

    // zone east of the canal grows with the crossing
    const zoneP = clamp01(env.t < s09.start ? (env.t - s08.start) / (s09.start - s08.start) * 0.35
      : 0.35 + ((env.t - s09.start) / Math.max(0.1, (s11.end - s09.start))) * 0.65);
    const d = lerp(0.012, 0.115, easeOutCubic(clamp01(zoneP)));
    if (env.t >= s08.start) {
      const zone = canalStrip(map, d);
      fillZone(ctx, map, zone, 'rgba(63,191,138,.20)', 'rgba(63,191,138,.85)', 2.5);
      // sand-barrier line (Bar-Lev) breaking: dashed segments fade out
      const breakP = clamp01((env.t - s09.start) / (s11.end - s09.start));
      ctx.save();
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -env.t * 10;
      ctx.strokeStyle = `rgba(232,80,63,${0.85 * (1 - breakP * 0.75)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      const steps = 120;
      const upto = Math.round(steps * (1 - breakP * 0.55)); // erases from the middle outwards
      for (let i = 0; i < steps; i++) {
        const f = (i / (steps - 1)) * 0.985 + 0.008;
        const gap = Math.abs(f - 0.45) < breakP * 0.42;      // breach zone widens
        if (gap) continue;
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [x, y] = map.project(lon + nx * 0.014, lat + ny * 0.014);
        if (ctx.currentPoint === undefined) { ctx.moveTo(x, y); ctx.currentPoint = 1; }
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      delete ctx.currentPoint;
    }

    // barrage flashes along the east bank (s08 + 0.15 s)
    const barr = env.at('s08', 0.15);
    if (barr != null && env.t >= s08.start) {
      for (let i = 0; i < 16; i++) {
        const f = 0.03 + (i / 15) * 0.94;
        const delay = (i * 0.11 + (i % 3) * 0.07);
        const pp = (env.t - barr - delay) / 0.85;
        if (pp <= 0 || pp >= 1) continue;
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [x, y] = map.project(lon + nx * 0.016, lat + ny * 0.016);
        drawExplosion(ctx, x, y, pp, { size: 40, color: '#ffab4d', ring2: i % 2 === 0 });
      }
      // muzzle glow line on the west bank
      const gp = clamp01((env.t - barr) / 0.5) * (1 - clamp01((env.t - barr - 3.4) / 1.2));
      if (gp > 0) {
        ctx.save();
        ctx.globalAlpha = gp * 0.75;
        ctx.strokeStyle = '#ffd89a';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#ffb35a';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const f = i / 60;
          const [lon, lat] = map.canalPoint(f);
          const [tx, ty] = map.canalTangent(f);
          let nx = -ty, ny = tx; if (nx > 0) { nx = -nx; ny = -ny; }
          const [x, y] = map.project(lon + nx * 0.02, lat + ny * 0.02);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // assault boats crossing
    if (env.t >= s08.start + 0.8 && env.t < s11.end + 2) {
      const boats = [
        { f: 0.14, t0: 0.9, dur: 3.4 }, { f: 0.27, t0: 1.6, dur: 3.2 },
        { f: 0.4, t0: 1.1, dur: 3.6 }, { f: 0.53, t0: 2.2, dur: 3.1 },
        { f: 0.66, t0: 1.8, dur: 3.5 }, { f: 0.8, t0: 2.6, dur: 3.3 },
        { f: 0.9, t0: 3.0, dur: 3.4 }
      ];
      for (const b of boats) {
        const p = (env.t - s08.start - b.t0) / b.dur;
        if (p <= 0 || p > 1.3) continue;
        const pp = clamp01(p);
        const [lon0, lat0] = map.canalPoint(b.f);
        const [tx, ty] = map.canalTangent(b.f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const off = lerp(-0.03, 0.05, easeInOutCubic(pp));
        const [x, y] = map.project(lon0 + nx * off, lat0 + ny * off);
        const ang = Math.atan2(ny, nx);
        ctx.save();
        ctx.globalAlpha = clamp01((1.3 - p) * 2) * clamp01(p * 6);
        // wake
        ctx.strokeStyle = 'rgba(190,235,255,.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        const [wx, wy] = map.project(lon0 + nx * lerp(-0.03, off, 0.82), lat0 + ny * lerp(-0.03, off, 0.82));
        const [sx, sy] = map.project(lon0 + nx * -0.03, lat0 + ny * -0.03);
        ctx.moveTo(sx, sy); ctx.lineTo(wx, wy);
        ctx.stroke();
        ctx.setLineDash([]);
        drawBoat(ctx, x, y, ang, 1.1, '#f3ede0');
        ctx.restore();
      }
    }

    // water-jet breaches in the sand barrier
    const wB = env.at('s09', 1.2);
    if (wB != null) {
      for (let i = 0; i < 9; i++) {
        const f = 0.08 + (i / 8) * 0.84;
        const pp = (env.t - wB - i * 0.32) / 1.1;
        if (pp <= 0 || pp >= 1) continue;
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [x, y] = map.project(lon + nx * 0.014, lat + ny * 0.014);
        drawWaterBurst(ctx, x, y, pp);
      }
    }

    // engineer bridges
    const bCl = env.at('s10', 4.6);
    if (bCl != null) {
      for (const [i, f] of [0.3, 0.5, 0.7].entries()) {
        const p = clamp01((env.t - bCl - i * 0.5) / 0.9);
        if (p <= 0) continue;
        const e = easeOutBack(p);
        const [lon, lat] = map.canalPoint(f);
        const [tx, ty] = map.canalTangent(f);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const c = map.project(lon, lat);
        const w = map.project(lon + nx * 0.03, lat + ny * 0.03);
        const w2 = map.project(lon - nx * 0.03, lat - ny * 0.03);
        ctx.save();
        ctx.globalAlpha = clamp01(p * 2);
        ctx.strokeStyle = '#f2c46a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lerp(w2[0], c[0], 1 - e), lerp(w2[1], c[1], 1 - e));
        ctx.lineTo(lerp(w[0], c[0], 1 - e), lerp(w[1], c[1], 1 - e));
        ctx.stroke();
        ctx.strokeStyle = 'rgba(20,26,36,.8)';
        ctx.lineWidth = 2;
        for (const k of [-0.5, 0, 0.5]) {
          const px = c[0] + (w[0] - w2[0]) * k * e, py = c[1] + (w[1] - w2[1]) * k * e;
          ctx.beginPath();
          ctx.moveTo(px - 8, py - 8); ctx.lineTo(px + 8, py + 8);
          ctx.moveTo(px + 8, py - 8); ctx.lineTo(px - 8, py + 8);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // flags on the strongpoints (s11)
    const fR = env.at('s11', 0.3);
    if (fR != null) {
      map.strongpoints.forEach((sp, i) => {
        const p = clamp01((env.t - fR - i * 0.09) / 0.7);
        if (p <= 0) return;
        const [x, y] = map.project(sp[0], sp[1]);
        drawFlag(ctx, x, y, p, 0.9);
      });
      if (env.t > fR + 1.4) {
        const [lon, lat] = map.canalPoint(0.4);
        const [tx, ty] = map.canalTangent(0.4);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const [ax, ay] = map.project(lon + nx * 0.03, lat + ny * 0.03);
        drawCallout(ctx, ax, ay, 'سقط خط بارليف', clamp01((env.t - fR - 1.4) / 0.6), { dir: -1, dx: -130, dy: -80, time: env.t, dot: '#3fbf8a', line: 'rgba(63,191,138,.85)', border: 'rgba(63,191,138,.6)' });
      }
    }

    // KPIs
    drawKpi(ctx, 420, 780, '+30 ألف', 'جندي في الساعات الأولى', env.kp('s10', 0.4, 0.8), { accent: '#3fbf8a' });
    drawKpi(ctx, 960, 780, '+80', 'ثغرة في الساتر الرملي', env.kp('s09', 5.4, 0.8), { accent: '#57c9f0' });
    drawKpi(ctx, 1500, 780, 'أقل من 6 ساعات', 'حتى تحطم الخط', env.kp('s11', 1.0, 0.8), { accent: '#f2c46a' });

    // pull back to the region — the Golan flares in the north
    const g = env.at('s12', 0.2);
    if (g != null) {
      const p = clamp01((env.t - g) / 2.2);
      if (p > 0) {
        const gp = [35.75, 33.05];
        const [x, y] = map.project(gp[0], gp[1]);
        const sp = ((env.t - g) % 1.1) / 1.1;
        drawExplosion(ctx, x, y, sp, { size: 60, color: '#ff7b5a', ring2: true });
        drawCallout(ctx, x, y, 'الجولان', clamp01((env.t - g - 0.5) / 0.6), { dir: 1, dx: 90, dy: -70, time: env.t, dot: '#ff7b5a', line: 'rgba(255,123,90,.85)', border: 'rgba(255,123,90,.6)' });
        // northern front line flash
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(env.t * 7) * 0.3;
        ctx.strokeStyle = '#ff7b5a';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const lon = 35.35 + (i / 24) * 0.75;
          const lat = 32.72 + Math.sin(i * 0.8) * 0.06 + (i / 24) * 0.5;
          const [x2, y2] = map.project(lon, lat);
          if (i === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
        }
        ctx.stroke();
        ctx.restore();
        const [sx, sy] = map.project(36.28, 33.51);
        drawCallout(ctx, sx, sy, 'دمشق', clamp01((env.t - g - 0.8) / 0.6), { dir: 1, dx: 70, dy: -60, time: env.t, dot: '#ff7b5a' });
      }
    }
  },

  stalemate(ctx, env) {
    const { map } = env;
    // held zone
    const zone = canalStrip(map, 0.115);
    fillZone(ctx, map, zone, 'rgba(63,191,138,.16)', 'rgba(63,191,138,.8)', 2.5);

    // counter-attack arrows repelled (s13)
    const waves = [
      { at: 0.4, f: 0.35 }, { at: 2.2, f: 0.55 }, { at: 5.0, f: 0.42 }, { at: 7.0, f: 0.66 }
    ];
    for (const w of waves) {
      const sp = env.at('s13', w.at);
      if (sp == null) continue;
      const p = (env.t - sp) / 1.5;
      if (p <= 0 || p > 1.6) continue;
      const pp = clamp01(p);
      const [lon, lat] = map.canalPoint(w.f);
      const [tx, ty] = map.canalTangent(w.f);
      let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
      const from = map.project(lon + nx * 0.30, lat + ny * 0.30);
      const to = map.project(lon + nx * 0.12, lat + ny * 0.12);
      const path = [
        from,
        map.project(lon + nx * 0.24 + tx * 0.03, lat + ny * 0.24 + ty * 0.03),
        map.project(lon + nx * 0.17, lat + ny * 0.17),
        to
      ];
      drawArrowPath(ctx, path, easeOutCubic(pp), 'rgba(232,80,63,.95)', 7, 24);
      if (p > 0.62 && p < 1.3) {
        // bounce sparks at the zone edge
        const bp = (p - 0.62) / 0.5;
        drawExplosion(ctx, to[0], to[1], bp, { size: 40, color: '#ff7b5a' });
        ctx.save();
        ctx.globalAlpha = 1 - bp;
        ctx.strokeStyle = '#3fbf8a';
        ctx.lineWidth = 5;
        const back = easeOutCubic(bp);
        ctx.beginPath();
        ctx.moveTo(to[0], to[1]);
        ctx.lineTo(lerp(to[0], from[0], back * 0.5), lerp(to[1], from[1], back * 0.5));
        ctx.stroke();
        ctx.restore();
      }
    }
    drawKpi(ctx, 1500, 300, 'صُدَّ', 'كل هجوم مضاد · 8 ← 11 أكتوبر', env.kp('s13', 8.2, 0.8), { accent: '#3fbf8a' });

    // 14 October: the two armoured masses collide
    const cT = env.at('s14', 0.6);
    if (cT != null) {
      const p = clamp01((env.t - cT) / 2.6);
      if (p > 0) {
        const [lon, lat] = map.canalPoint(0.5);
        const [tx, ty] = map.canalTangent(0.5);
        let nx = -ty, ny = tx; if (nx < 0) { nx = -nx; ny = -ny; }
        const center = map.project(lon + nx * 0.16, lat + ny * 0.16);
        const e = easeOutCubic(Math.min(1, p * 1.25));
        // Egyptian tanks from the west, Israeli from the east
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * 46;
          const ex = lerp(center[0] - 320, center[0] - 34, e) + tx * off;
          const ey = lerp(center[1] - 90, center[1], e) + ty * off * 0.6;
          drawTank(ctx, ex, ey, Math.atan2(ty, tx), '#f2c46a');
          const ix = lerp(center[0] + 320, center[0] + 34, e) + tx * off;
          const iy = lerp(center[1] + 90, center[1], e) + ty * off * 0.6;
          drawTank(ctx, ix, iy, Math.atan2(-ty, -tx), '#e8503f');
        }
        if (p > 0.62) {
          const cp = clamp01((p - 0.62) / 0.6);
          drawExplosion(ctx, center[0], center[1], cp, { size: 110, color: '#ffc46a', ring2: true });
          drawExplosion(ctx, center[0] - 90, center[1] - 40, clamp01((p - 0.7) / 0.5), { size: 70, color: '#ff9b52' });
          drawExplosion(ctx, center[0] + 80, center[1] + 46, clamp01((p - 0.78) / 0.5), { size: 74, color: '#ff9b52' });
        }
      }
    }
    drawKpi(ctx, 560, 760, '1,700', 'مدرعة في معركة واحدة', env.kp('s14', 4.4, 0.9), { accent: '#f2c46a' });
    drawKpi(ctx, 1160, 760, '14 أكتوبر', 'أكبر معركة منذ 1945', env.kp('s14', 6.0, 0.9), { accent: '#e8503f', valueSize: 50 });
  },

  counter(ctx, env) {
    const { map } = env;
    // night falls
    const night = clamp01(env.p('s15', 0, 1.6));
    if (night > 0) {
      ctx.save();
      ctx.globalAlpha = night * 0.5;
      ctx.fillStyle = '#04091a';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.globalAlpha = night * 0.8;
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 90; i++) {
        const x = rnd() * 1920, y = rnd() * 620;
        ctx.fillStyle = `rgba(220,235,255,${0.25 + rnd() * 0.5})`;
        ctx.fillRect(x, y, 1.6, 1.6);
      }
      ctx.restore();
    }
    // held Egyptian zone (still there)
    fillZone(ctx, map, canalStrip(map, 0.115), 'rgba(63,191,138,.14)', 'rgba(63,191,138,.7)', 2);

    const s15 = env.segments.s15, s16 = env.segments.s16;

    // Israeli crossing arrow at Deversoir (west-bound)
    const crossP = env.p('s15', 1.0, 2.4, easeInOutCubic);
    if (crossP > 0) {
      const [fx, fy] = map.project(DEVERSOIR[0], DEVERSOIR[1]);
      const path = [
        map.project(32.56, 30.47),
        map.project(32.45, 30.45),
        map.project(32.36, 30.435),
        map.project(32.24, 30.43),
        map.project(32.14, 30.45)
      ];
      drawArrowPath(ctx, path, crossP, 'rgba(120,190,255,.95)', 7, 24);
      if (crossP > 0.5) {
        drawCallout(ctx, fx, fy, 'الدفرسوار', clamp01((crossP - 0.5) / 0.4), { dir: 1, dx: 110, dy: -76, time: env.t, dot: '#78beff', line: 'rgba(120,190,255,.85)', border: 'rgba(120,190,255,.55)' });
      }
    }
    // Chinese Farm battles
    const cf = env.at('s15', 4.4);
    if (cf != null) {
      const [cx, cy] = map.project(CHINESE_FARM[0], CHINESE_FARM[1]);
      const sp = ((env.t - cf) % 1.0) / 1.0;
      if (env.t - cf < 6) {
        drawExplosion(ctx, cx, cy, sp, { size: 64, color: '#ff9b52', ring2: true });
        drawExplosion(ctx, cx + 60, cy + 40, (sp + 0.4) % 1, { size: 48, color: '#ffb35a' });
        drawCallout(ctx, cx, cy, 'الصحراء الصينية', clamp01((env.t - cf - 0.4) / 0.6), { dir: 1, dx: 120, dy: -84, time: env.t, dot: '#ff9b52', line: 'rgba(255,155,82,.85)', border: 'rgba(255,155,82,.55)' });
      }
    }

    // west-bank corridor sweeps south (s16)
    const corr = env.p('s16', 0.6, 3.2, easeInOutCubic);
    if (corr > 0) {
      const from = 0.615;                                  // Deversoir fraction
      const to = lerp(from, 1, corr);
      const strip = [];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const f = from + (to - from) * (i / steps);
        strip.push(map.canalPoint(f));
      }
      const west = map.westOffset(0.14 * corr, from, to);
      const poly = [...strip, ...west.slice().reverse()];
      fillZone(ctx, map, poly, 'rgba(232,80,63,.22)', 'rgba(232,80,63,.9)', 2.5);
      // sweeping arrow along the corridor
      if (corr < 1) {
        const headF = lerp(from, to, 0.96);
        const [hx, hy] = map.project(...map.canalPoint(headF));
        const [wx, wy] = map.project(...map.canalPoint(lerp(from, headF, 0.86)));
        drawArrowPath(ctx, [[wx, wy], [hx, hy]], 1, 'rgba(255,140,120,.95)', 6, 20);
      }
    }

    // Third Army pocket
    const pocket = env.p('s16', 5.4, 1.4);
    if (pocket > 0) {
      const cx = 32.63, cy = 30.14, rx = 0.11, ry = 0.21;
      ctx.save();
      ctx.globalAlpha = clamp01(pocket * 1.6);
      ctx.translate(...map.project(cx, cy));
      ctx.scale(rx * map.cam.zoom, ry * map.cam.zoom * 1.15);
      ctx.setLineDash([0.12, 0.07]);
      ctx.lineDashOffset = -env.t * 0.05;
      ctx.strokeStyle = '#ff5f4c';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(232,80,63,.2)';
      ctx.fill();
      ctx.restore();
      const [lx, ly] = map.project(cx, cy);
      drawCallout(ctx, lx, ly, 'الجيش الثالث — مطوّق', clamp01((pocket - 0.3) / 0.7), { dir: 1, dx: 140, dy: -96, time: env.t, dot: '#ff5f4c', line: 'rgba(255,95,76,.9)', border: 'rgba(255,95,76,.6)', size: 28 });
      // supply cut marker
      const [sx, sy] = map.project(32.42, 30.34);
      const xp = ((env.t * 1.4) % 1) / 1;
      ctx.save();
      ctx.globalAlpha = clamp01(pocket * 1.6) * (1 - xp);
      ctx.strokeStyle = '#ff5f4c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, 16 + xp * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawKpi(ctx, 560, 780, '15 أكتوبر', 'عبور الدفرسوار', env.kp('s15', 7.4, 0.8), { accent: '#78beff', valueSize: 50 });
    drawKpi(ctx, 1360, 780, '22 أكتوبر', 'ضواحي السويس', env.kp('s16', 7.2, 0.8), { accent: '#ff5f4c', valueSize: 50 });
  },

  ceasefire(ctx, env) {
    const { map } = env;
    fillZone(ctx, map, canalStrip(map, 0.115), 'rgba(63,191,138,.13)', 'rgba(63,191,138,.65)', 2);
    // west corridor frozen (red)
    const from = 0.615;
    const strip = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) strip.push(map.canalPoint(from + (1 - from) * (i / steps)));
    const west = map.westOffset(0.14, from, 1);
    fillZone(ctx, map, [...strip, ...west.slice().reverse()], 'rgba(232,80,63,.2)', 'rgba(232,80,63,.85)', 2);

    // UN blue ceasefire lines sweep along the canal
    const p = env.p('s17', 0.3, 1.6, easeOutCubic);
    if (p > 0) {
      ctx.save();
      ctx.globalAlpha = clamp01(p * 1.5);
      ctx.strokeStyle = '#57c9f0';
      ctx.lineWidth = 6;
      ctx.shadowColor = 'rgba(87,201,240,.9)';
      ctx.shadowBlur = 18;
      ctx.setLineDash([30, 14]);
      ctx.lineDashOffset = -env.t * 40;
      for (const side of [0.05, -0.05]) {
        ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const f = i / 70;
          const [lon, lat] = map.canalPoint(f);
          const [tx, ty] = map.canalTangent(f);
          let nx = -ty, ny = tx; if (side < 0) { nx = -nx; ny = -ny; }
          const [x, y] = map.project(lon + nx * Math.abs(side), lat + ny * Math.abs(side));
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    drawKpi(ctx, 760, 470, '338', 'قرار مجلس الأمن · 22 أكتوبر', env.kp('s17', 1.4, 0.9), { accent: '#57c9f0', valueSize: 72 });
    drawStamp(ctx, 'وقف إطلاق نار', env.p('s17', 4.6, 1.4), { x: 1240, y: 700, rot: -0.1, size: 62, color: '#57c9f0', fade: true });
    drawKpi(ctx, 1500, 300, '25 أكتوبر', 'انتهت المعارك فعلياً', env.kp('s17', 7.4, 0.8), { accent: '#f2c46a', valueSize: 52 });
  },

  aftermath(ctx, env) {
    const { map } = env;
    const s18 = env.segments.s18, s19 = env.segments.s19, s20 = env.segments.s20;

    // Sinai occupancy tint that recedes to Egyptian gold at 1982
    const p18 = env.p('s18', 0, s18.end - s18.start, t => t);
    const occupied = clamp01(p18 * 1.4);
    const freed = clamp01((p18 - 0.72) / 0.28);
    if (occupied > 0) {
      const red = 0.30 * occupied * (1 - freed);
      const gold = 0.30 * occupied * freed;
      if (red > 0.005) fillZone(ctx, map, SINAI, `rgba(232,80,63,${red})`, `rgba(232,80,63,${0.75 * occupied * (1 - freed)})`, 2.5);
      if (gold > 0.005) fillZone(ctx, map, SINAI, `rgba(242,196,106,${gold})`, `rgba(242,196,106,${0.9 * freed})`, 2.5);
    }
    // peace timeline strip
    const nodes = [
      { year: '1973', label: 'جنيف', p: 0.16 },
      { year: '1974 · 75', label: 'فصل القوات', p: 0.4 },
      { year: '1978', label: 'كامب ديفيد', p: 0.64 },
      { year: '1982', label: 'عودة سيناء', p: 0.9 }
    ];
    const stripP = clamp01((env.t - s18.start) / (s18.end - s18.start));
    if (stripP > 0.02) {
      const x0 = 320, x1 = 1600, y = 820;
      ctx.save();
      ctx.globalAlpha = clamp01(stripP * 6);
      ctx.strokeStyle = 'rgba(246,241,230,.28)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      const e = easeOutCubic(stripP);
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#f2c46a');
      g.addColorStop(1, '#3fbf8a');
      ctx.strokeStyle = g;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, e), y); ctx.stroke();
      for (const n of nodes) {
        const nx = lerp(x0, x1, n.p);
        const on = stripP >= n.p - 0.02;
        ctx.globalAlpha = clamp01(stripP * 6) * (on ? 1 : 0.4);
        ctx.fillStyle = on ? '#f2c46a' : 'rgba(246,241,230,.5)';
        ctx.beginPath(); ctx.arc(nx, y, on ? 10 : 7, 0, Math.PI * 2); ctx.fill();
        if (on) {
          ctx.strokeStyle = 'rgba(242,196,106,.6)';
          ctx.lineWidth = 2;
          const ping = ((env.t * 0.9 + n.p * 4) % 1.5) / 1.5;
          ctx.globalAlpha = (1 - ping) * 0.8;
          ctx.beginPath(); ctx.arc(nx, y, 10 + ping * 26, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = clamp01(stripP * 6);
        }
        setFont(ctx, 900, 30, 'NotoKufi');
        textRTL(ctx, n.year, nx, y - 44, { fill: on ? '#fff' : 'rgba(246,241,230,.6)', shadow: false, alpha: 1 });
        setFont(ctx, 600, 25);
        textRTL(ctx, n.label, nx, y + 42, { fill: on ? PAL.gold : 'rgba(246,241,230,.55)', shadow: false, alpha: 1 });
      }
      ctx.restore();
    }

    // oil shock: Gulf → Europe arrows + ×4 chart
    const p19 = env.p('s19', 0.3, 2.4, easeInOutCubic);
    if (p19 > 0) {
      const path = pts => pts.map(([lon, lat]) => map.project(lon, lat));
      drawArrowPath(ctx, path([[49, 27.5], [44, 29.5], [38, 31.5], [33, 34.5], [27, 38.5], [21, 43], [16, 47]]), p19, 'rgba(242,196,106,.95)', 7, 24);
      drawArrowPath(ctx, path([[47.5, 25.5], [43, 27.8], [38.5, 30.4], [34.5, 33.4], [29, 37.2], [23.5, 41.5], [18.5, 45.5]]), clamp01((p19 - 0.15) / 0.85), 'rgba(242,196,106,.6)', 5, 20);
      const pChart = env.p('s19', 3.4, 1.0);
      if (pChart > 0) {
        const bx = 470, by = 700, bw = 420, bh = 240;
        ctx.save();
        ctx.globalAlpha = clamp01(pChart * 2);
        roundRect(ctx, bx - 30, by - 70, bw + 60, bh + 130, 18);
        ctx.fillStyle = 'rgba(8,14,24,.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(242,196,106,.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
        setFont(ctx, 700, 30);
        textRTL(ctx, 'سعر برميل النفط', bx + bw / 2, by - 34, { fill: PAL.ink, shadow: false });
        const bars = [
          { label: 'قبل', v: 0.25, color: 'rgba(120,150,180,.8)', txt: '3 $' },
          { label: 'بعد', v: 1, color: '#e8503f', txt: '12 $' }
        ];
        bars.forEach((b, i) => {
          const w = 110;
          const x = bx + 60 + i * 200;
          const e = easeOutCubic(clamp01((pChart - i * 0.2) * 1.6));
          const h = bh * b.v * e;
          ctx.fillStyle = b.color;
          ctx.fillRect(x, by + bh - h, w, h);
          setFont(ctx, 900, 34, 'NotoKufi');
          textRTL(ctx, b.txt, x + w / 2, by + bh - h - 26, { fill: '#fff', shadow: false });
          setFont(ctx, 600, 26);
          textRTL(ctx, b.label, x + w / 2, by + bh + 30, { fill: 'rgba(246,241,230,.8)', shadow: false });
        });
        if (pChart > 0.7) {
          setFont(ctx, 900, 72, 'NotoKufi');
          textRTL(ctx, '×4', bx + bw - 30, by + 40, { fill: PAL.gold, shadow: false, alpha: clamp01((pChart - 0.7) * 4) });
        }
        ctx.restore();
      }
      const [gx, gy] = map.project(47, 26.5);
      drawCallout(ctx, gx, gy, 'إضراب النفط', clamp01((p19 - 0.5) / 0.4), { dir: -1, dx: -120, dy: -60, time: env.t, dot: '#f2c46a' });
    }

    // canal reopens: convoy sails and the date card lands
    const p20 = env.p('s20', 0.2, 6.5, t => t);
    if (p20 > 0 && p20 < 1.2) {
      const f = lerp(0.03, 0.5, easeInOutCubic(clamp01(p20)));
      const [lon, lat] = map.canalPoint(f);
      const [tx, ty] = map.canalTangent(f);
      const ang = Math.atan2(ty, tx);
      const [x, y] = map.project(lon, lat);
      ctx.save();
      ctx.globalAlpha = clamp01(p20 * 8);
      // wake
      ctx.strokeStyle = 'rgba(190,235,255,.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      const [wx, wy] = map.project(...map.canalPoint(Math.max(0, f - 0.06)));
      ctx.moveTo(wx, wy); ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawShip(ctx, x, y, ang + Math.PI / 2, 1.35, '#eef3f7');
      ctx.restore();
      if (p20 > 0.25) {
        const [ax, ay] = map.project(lon, lat);
        drawCallout(ctx, ax, ay, '5 يونيو 1975', clamp01((p20 - 0.25) / 0.3), { dir: 1, dx: 130, dy: -90, time: env.t, dot: '#57c9f0', line: 'rgba(87,201,240,.85)', border: 'rgba(87,201,240,.55)' });
      }
    }
    drawKpi(ctx, 1470, 430, '8 سنوات', 'إغلاق ثم إعادة فتح', env.kp('s20', 1.6, 0.9), { accent: '#57c9f0' });
  },

  meaning(ctx, env) {
    const { map, lt, dur } = env;
    // warm sweep across the region
    const sw = clamp01(lt / 2.4);
    const g = ctx.createLinearGradient(0, 1080, 1920, 0);
    g.addColorStop(Math.max(0, sw - 0.35), 'rgba(242,196,106,0)');
    g.addColorStop(Math.min(1, sw), 'rgba(242,196,106,.16)');
    g.addColorStop(1, 'rgba(242,196,106,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);

    const s21 = env.segments.s21, s22 = env.segments.s22;
    const p21 = env.p('s21', 0.3, 1.2);
    if (p21 > 0) {
      drawKpi(ctx, 960, 330, 'أكتوبر 1973', 'لم تغيّر الخريطة فقط', p21, { accent: '#f2c46a', valueSize: 64 });
    }
    // reprise title + flag rule + end card
    const pTitle = env.p('s22', 0.8, 2.0);
    if (pTitle > 0) {
      drawTitle(ctx, pTitle, { y: 560, size: 104, sub: 'لحظة تغيّرت فيها مصر', subSize: 40 });
      drawFlagRule(ctx, 960 - 340, 700, 680, env.p('s22', 2.2, 1.2));
      const pCr = env.p('s22', 2.8, 1.0);
      if (pCr > 0) {
        setFont(ctx, 500, 24);
        textRTL(ctx, 'خرائط: Natural Earth (ملكية عامة) · حقائق موثّقة من مصادر مفتوحة', 960, 760, { fill: 'rgba(246,241,230,.55)', shadow: false, alpha: clamp01(pCr) });
      }
    }
    // fade to black
    const fade = clamp01((lt - (dur - 1.6)) / 1.6);
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#02040a';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }
  }
};

// helper used by the clock (kept out of the main path)
function sin(x) { return Math.sin(x); }
function minuteMinute(a) { return a; }

export default sceneRenderers;
