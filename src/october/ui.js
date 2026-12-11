// Typography, HUD, captions and screen-space effects.
// All Arabic strings are shaped by Chrome's HarfBuzz when drawn to canvas.

export const FONT_TITLE = 'NotoKufi';
export const FONT_BODY = 'Cairo';

export const PAL = {
  ink: '#f6f1e6',
  inkDim: 'rgba(246,241,230,.62)',
  gold: '#f2c46a',
  goldSoft: 'rgba(242,196,106,.55)',
  red: '#e8503f',
  redSoft: 'rgba(232,80,63,.55)',
  green: '#3fbf8a',
  greenSoft: 'rgba(63,191,138,.5)',
  blue: '#57c9f0',
  blueSoft: 'rgba(87,201,240,.5)',
  panel: 'rgba(8,14,24,.72)',
  panelSoft: 'rgba(8,14,24,.45)'
};

export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOutCubic = v => 1 - Math.pow(1 - clamp01(v), 3);
export const easeInOutCubic = v => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
export const easeOutBack = v => { const c = 1.70158; const t = clamp01(v); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const easeOutExpo = v => (v >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(v)));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** progress of [start,end] at time t, eased */
export const prog = (t, start, end, ease = easeOutCubic) => ease(clamp01((t - start) / (end - start)));

// ------------------------------------------------------------------ noise
let grainTile = null;
export function getGrainTile() {
  if (grainTile) return grainTile;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  let seed = 987654321;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + rnd() * 145;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

export function drawGrain(ctx, t, amount = 1) {
  const tile = getGrainTile();
  const seed = Math.floor(t * 24);
  const ox = -((seed * 73) % 256);
  const oy = -((seed * 151) % 256);
  ctx.save();
  ctx.globalAlpha = 0.42 * amount; // less entropy → far smaller encodes; still filmic
  for (let y = oy; y < 1080; y += 256) for (let x = ox; x < 1920; x += 256) ctx.drawImage(tile, x, y);
  ctx.restore();
}

export function drawVignette(ctx, strength = 0.55) {
  const g = ctx.createRadialGradient(960, 520, 340, 960, 540, 1180);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.62, `rgba(2,5,10,${0.18 * strength})`);
  g.addColorStop(1, `rgba(1,3,7,${0.82 * strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1920, 1080);
}

/** diagonal light sweep used on hard cuts */
export function drawSweep(ctx, p, alpha = 1) {
  if (p <= 0 || p >= 1) return;
  const x = lerp(-500, 2400, p);
  ctx.save();
  ctx.globalAlpha = Math.sin(p * Math.PI) * 0.75 * alpha;
  const g = ctx.createLinearGradient(x - 420, 0, x + 420, 1080);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, 'rgba(235,245,255,.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.restore();
}

export function drawFlash(ctx, p, alpha = 1) {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.sin(p * Math.PI) * 0.5 * alpha;
  ctx.fillStyle = '#eaf3ff';
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.restore();
}

// ------------------------------------------------------------------ text
export function setFont(ctx, weight, size, family = FONT_BODY) {
  ctx.font = `${weight} ${size}px "${family}", sans-serif`;
}

const RLM = '\u200F';  // right-to-left mark: forces Arabic base direction for mixed runs
export function textRTL(ctx, raw, x, y, opts = {}) {
  const text = RLM + raw;
  const { align = 'center', baseline = 'middle', fill = PAL.ink, alpha = 1, shadow = true } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.shadowColor = 'rgba(0,0,0,.75)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
export { roundRect };

// -------------------------------------------------------------- word captions
/**
 * Word-by-word captions: each token of the active segment pops in right-to-left
 * exactly as it is spoken. `segment.words` come from the timeline builder.
 */
export function drawCaptions(ctx, timeline, t, opts = {}) {
  const seg = timeline.segments.find(s => t >= s.start - 0.05 && t <= s.end + 0.45);
  if (!seg) return;
  const y = opts.y ?? 940;
  let size = opts.size ?? 52;
  const weights = seg.words.map(w => Math.max(1, w.t.length));
  // measure at the base size first, shrink if the line would overflow
  const measure = s => {
    setFont(ctx, 700, s);
    return seg.words.map(w => ctx.measureText(w.t).width);
  };
  let widths = measure(size);
  const gap = 18;
  let total = widths.reduce((a, b) => a + b, 0) + gap * (seg.words.length - 1);
  if (total > 1720) {
    size = Math.max(34, Math.floor(size * 1720 / total));
    widths = measure(size);
    total = widths.reduce((a, b) => a + b, 0) + gap * (seg.words.length - 1);
  }

  // scrim behind the line
  const fadeIn = clamp01((t - seg.start) / 0.18);
  const fadeOut = 1 - clamp01((t - (seg.end - 0.12)) / 0.4);
  const lineAlpha = Math.min(fadeIn, fadeOut);
  if (lineAlpha <= 0) return;

  ctx.save();
  ctx.globalAlpha = 0.42 * lineAlpha;
  const scrimW = total + 70;
  const g = ctx.createLinearGradient(960 - scrimW / 2, 0, 960 + scrimW / 2, 0);
  g.addColorStop(0, 'rgba(5,9,16,0)');
  g.addColorStop(0.18, 'rgba(5,9,16,.9)');
  g.addColorStop(0.82, 'rgba(5,9,16,.9)');
  g.addColorStop(1, 'rgba(5,9,16,0)');
  ctx.fillStyle = g;
  ctx.fillRect(960 - scrimW / 2, y - size * 0.86, scrimW, size * 1.72);
  ctx.restore();

  // RTL layout: first word on the right
  let x = 960 + total / 2;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < seg.words.length; i++) {
    const w = seg.words[i];
    x -= widths[i];
    if (t >= w.start) {
      const age = t - w.start;
      const pop = age < 0.22 ? lerp(1.16, 1, easeOutBack(age / 0.22)) : 1;
      const isCurrent = t < w.end;
      const wordAlpha = clamp01(age / 0.1) * lineAlpha;
      const past = t >= w.end;
      ctx.save();
      ctx.globalAlpha = (past ? 0.72 : 1) * wordAlpha;
      const cx = x + widths[i] / 2;
      ctx.translate(cx, y);
      if (pop !== 1) ctx.scale(pop, pop);
      setFont(ctx, past ? 600 : 700, size);
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,.85)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = isCurrent ? '#ffffff' : 'rgba(226,233,242,.9)';
      if (isCurrent) {
        ctx.shadowColor = 'rgba(242,196,106,.55)';
        ctx.shadowBlur = 22;
      }
      ctx.fillText(w.t, 0, 0);
      if (isCurrent) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = PAL.gold;
        ctx.globalAlpha = wordAlpha * 0.9;
        ctx.fillRect(-widths[i] / 2, size * 0.52, widths[i], 3);
      }
      ctx.restore();
    }
    x -= gap;
  }
  ctx.restore();
}

// -------------------------------------------------------------------- HUD
export function drawHUD(ctx, timeline, t) {
  const scene = timeline.scenes.find(s => t >= s.start && t < s.end) || timeline.scenes.at(-1);
  const local = t - scene.start;
  const inA = clamp01(local / 0.5);
  const outA = 1 - clamp01((t - (scene.end - 0.45)) / 0.45);
  const a = Math.min(inA, outA);
  if (a <= 0) return;

  ctx.save();
  ctx.globalAlpha = a;

  // chapter chip — top right (RTL)
  setFont(ctx, 700, 26);
  const chipText = `${scene.chapter} — ${scene.title}`;
  const w = ctx.measureText(chipText).width + 56;
  roundRect(ctx, 1920 - 44 - w, 40, w, 54, 14);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,196,106,.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  textRTL(ctx, chipText, 1920 - 44 - w / 2, 68, { fill: PAL.gold, shadow: false, alpha: a });

  // date stamp — top left
  const date = sceneDate(scene.id);
  setFont(ctx, 900, 30, FONT_TITLE);
  const dw = ctx.measureText(date).width + 44;
  roundRect(ctx, 44, 40, dw, 54, 14);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,170,210,.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  textRTL(ctx, date, 44 + dw / 2, 68, { fill: '#cfe3f5', shadow: false, alpha: a });

  // progress bar — bottom
  const total = timeline.duration;
  const bx = 64, bw = 1920 - 128, by = 1042;
  ctx.globalAlpha = a * 0.9;
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(ctx, bx, by, bw, 5, 3); ctx.fill();
  const p = clamp01(t / total);
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  g.addColorStop(0, '#f2c46a');
  g.addColorStop(1, '#e8503f');
  ctx.fillStyle = g;
  roundRect(ctx, bx, by, Math.max(6, bw * p), 5, 3); ctx.fill();
  for (const s of timeline.scenes) {
    const sx = bx + bw * (s.start / total);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(sx, by - 5, 1.5, 15);
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(bx + bw * p, by + 2.5, 6, 0, Math.PI * 2);
  ctx.fill();

  // corner brackets
  ctx.strokeStyle = 'rgba(242,196,106,.55)';
  ctx.lineWidth = 2.5;
  const L = 26, m = 26;
  const bracket = (x, y, sx, sy) => {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y);
    ctx.stroke();
  };
  ctx.globalAlpha = a * 0.8;
  bracket(m, m, 1, 1);
  bracket(1920 - m, m, -1, 1);
  bracket(m, 1080 - m, 1, -1);
  bracket(1920 - m, 1080 - m, -1, -1);

  ctx.restore();
}

function sceneDate(id) {
  return ({
    hook: '6 أكتوبر 1973 · 14:00',
    context: '1967 ← 1973',
    prep: 'يناير 1973',
    crossing: '6 أكتوبر 1973',
    stalemate: '8 ← 14 أكتوبر',
    counter: '15 ← 22 أكتوبر',
    ceasefire: '22 ← 25 أكتوبر',
    aftermath: '1973 ← 1982',
    meaning: 'أكتوبر 1973'
  })[id] || '';
}

// ------------------------------------------------------------------ pieces
export function drawKpi(ctx, x, y, value, label, p, opts = {}) {
  if (p <= 0) return;
  const e = easeOutBack(p);
  const a = clamp01(p * 2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(lerp(0.86, 1, e), lerp(0.86, 1, e));
  setFont(ctx, 900, opts.valueSize || 58, FONT_TITLE);
  const vw = ctx.measureText(value).width;
  setFont(ctx, 600, opts.labelSize || 27);
  const lw = ctx.measureText(label).width;
  const w = Math.max(vw, lw) + 64;
  const h = 138;
  roundRect(ctx, -w / 2, -h / 2, w, h, 18);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = opts.accent || 'rgba(242,196,106,.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = opts.accent || PAL.gold;
  ctx.fillRect(-w / 2, -h / 2, w, 5);
  setFont(ctx, 900, opts.valueSize || 58, FONT_TITLE);
  textRTL(ctx, value, 0, -14, { fill: '#fff', shadow: false, alpha: a });
  setFont(ctx, 600, opts.labelSize || 27);
  textRTL(ctx, label, 0, 42, { fill: 'rgba(226,233,242,.85)', shadow: false, alpha: a });
  ctx.restore();
}

/** anchored callout: dot on the map + elbow line + label */
export function drawCallout(ctx, ax, ay, text, p, opts = {}) {
  if (p <= 0) return;
  const e = easeOutCubic(p);
  const dir = opts.dir || 1;          // 1 = label to the right, -1 = left
  const dx = (opts.dx ?? 90) * dir;
  const dy = opts.dy ?? -70;
  const a = clamp01(p * 2.2);
  ctx.save();
  ctx.globalAlpha = a;
  // anchor dot + ping
  ctx.fillStyle = opts.dot || PAL.gold;
  ctx.beginPath(); ctx.arc(ax, ay, 6, 0, Math.PI * 2); ctx.fill();
  const ping = ((opts.time ?? 0) % 1.6) / 1.6;
  ctx.strokeStyle = opts.dot || PAL.gold;
  ctx.globalAlpha = a * (1 - ping);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax, ay, 6 + ping * 26, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = a;
  const lx = ax + dx, ly = ay + dy;
  ctx.strokeStyle = opts.line || 'rgba(242,196,106,.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + dx * 0.45, ay + dy * 0.9);
  ctx.lineTo(ax + dx * 0.92, ly);
  ctx.stroke();
  setFont(ctx, 700, opts.size || 30);
  const w = ctx.measureText(text).width + 36;
  const bx = dir > 0 ? lx : lx - w;
  const slide = (1 - e) * 18 * dir;
  roundRect(ctx, bx + slide, ly - 24, w, 48, 12);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = opts.border || 'rgba(242,196,106,.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  textRTL(ctx, text, bx + slide + w / 2, ly + 1, { fill: '#fff', shadow: false, alpha: a });
  ctx.restore();
}

export function drawStamp(ctx, text, p, opts = {}) {
  if (p <= 0) return;
  const e = easeOutBack(clamp01(p * 1.6));
  const a = clamp01(p * 3) * (opts.fade ? 1 - clamp01((p - 0.75) / 0.25) : 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(opts.x ?? 960, opts.y ?? 540);
  ctx.rotate((opts.rot ?? -0.08) + (1 - e) * 0.5);
  ctx.scale(lerp(1.7, 1, e), lerp(1.7, 1, e));
  setFont(ctx, 900, opts.size || 74, FONT_TITLE);
  const w = ctx.measureText(text).width + 70;
  const h = (opts.size || 74) + 56;
  roundRect(ctx, -w / 2, -h / 2, w, h, 16);
  ctx.strokeStyle = opts.color || '#e8503f';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.globalAlpha = a * 0.16;
  ctx.fillStyle = opts.color || '#e8503f';
  ctx.fill();
  ctx.globalAlpha = a;
  textRTL(ctx, text, 0, 4, { fill: opts.color || '#ff7b6a', shadow: false, alpha: a, baseline: 'middle' });
  ctx.restore();
}

/** big reveal title used by hook + outro */
export function drawTitle(ctx, p, opts = {}) {
  if (p <= 0) return;
  const title = opts.title || 'حرب أكتوبر 1973';
  const sub = opts.sub || 'من وجهة النظر المصرية';
  const y = opts.y ?? 470;
  const size = opts.size ?? 132;
  const a = clamp01(p * 1.6);
  ctx.save();
  // main title: per-word rise with mask
  setFont(ctx, 900, size, FONT_TITLE);
  const words = title.split(' ');
  const widths = words.map(w => ctx.measureText(w).width);
  const gap = 26;
  const total = widths.reduce((s, w) => s + w, 0) + gap * (words.length - 1);
  let x = 960 + total / 2;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < words.length; i++) {
    x -= widths[i];
    const wp = clamp01((p - i * 0.11) / 0.55);
    const e = easeOutExpo(wp);
    ctx.save();
    ctx.globalAlpha = a * e;
    ctx.beginPath();
    ctx.rect(x - 8, y - size * 0.74, widths[i] + 16, size * 1.48);
    ctx.clip();
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,.8)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fff';
    ctx.fillText(words[i], x, y + (1 - e) * size * 0.9);
    ctx.restore();
    x -= gap;
  }
  // gold rule + subtitle
  const ruleP = clamp01((p - 0.35) / 0.5);
  if (ruleP > 0) {
    const rw = 640 * easeOutCubic(ruleP);
    ctx.globalAlpha = a * ruleP;
    const g = ctx.createLinearGradient(960 - rw / 2, 0, 960 + rw / 2, 0);
    g.addColorStop(0, 'rgba(242,196,106,0)');
    g.addColorStop(0.5, PAL.gold);
    g.addColorStop(1, 'rgba(242,196,106,0)');
    ctx.fillStyle = g;
    ctx.fillRect(960 - rw / 2, y + size * 0.78, rw, 4);
    setFont(ctx, 600, opts.subSize ?? 46);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,.8)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(246,241,230,.94)';
    ctx.globalAlpha = a * clamp01((p - 0.5) / 0.4);
    ctx.fillText(sub, 960, y + size * 0.78 + 62);
  }
  ctx.restore();
}

/** flag-colour rule (red / white / black / gold) */
export function drawFlagRule(ctx, x, y, w, p) {
  if (p <= 0) return;
  const e = easeOutCubic(p);
  const seg = w * e;
  const cols = ['#e8503f', '#f6f1e6', '#14161c', '#f2c46a'];
  ctx.save();
  ctx.globalAlpha = clamp01(p * 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    const sx = x + (w / 4) * i;
    if (sx < x + seg) ctx.fillRect(sx, y, Math.min(w / 4, x + seg - sx), 8);
  }
  ctx.restore();
}

export default {
  drawCaptions, drawHUD, drawKpi, drawCallout, drawStamp, drawTitle,
  drawGrain, drawVignette, drawSweep, drawFlash, drawFlagRule,
  PAL, FONT_TITLE, FONT_BODY, clamp01, easeOutCubic, easeInOutCubic, easeOutBack,
  easeOutExpo, lerp, smoothstep, prog, setFont, textRTL, roundRect
};
