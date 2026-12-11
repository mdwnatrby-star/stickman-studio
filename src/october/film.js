// Film orchestrator: camera choreography, base map, scene dispatch, transitions
// and the global caption/HUD/effect stack.

import MapView from './map.js';
import sceneRenderers from './scenes.js';
import { CITIES, WATER_LABELS, CANAL } from './map.js';
import {
  drawCaptions, drawHUD, drawGrain, drawVignette, drawSweep, drawFlash,
  clamp01, easeInOutCubic, easeOutCubic, lerp, setFont, textRTL, FONT_TITLE
} from './ui.js';

// --------------------------------------------------------------- cameras
const ease = easeInOutCubic;
function zoomLerp(a, b, t) { return Math.exp(lerp(Math.log(a), Math.log(b), t)); }

function cameraAt(scene, t, timeline) {
  const kfs = cameraKeys(scene, timeline);
  const local = t - scene.start;
  const dur = scene.end - scene.start;
  let a = kfs[0], b = kfs[0];
  for (let i = 0; i < kfs.length; i++) {
    if (local >= kfs[i].at) { a = kfs[i]; b = kfs[i + 1] || kfs[i]; }
  }
  if (b === a) return { lon: a.lon, lat: a.lat, zoom: a.zoom };
  const p = clamp01((local - a.at) / Math.max(0.001, b.at - a.at));
  const e = (a.ease || ease)(p);
  return {
    lon: lerp(a.lon, b.lon, e),
    lat: lerp(a.lat, b.lat, e),
    zoom: zoomLerp(a.zoom, b.zoom, e),
    _p: p
  };
}

const SEG = (timeline, scene, id) => {
  const s = timeline.segments.find(x => x.id === id);
  return s ? s.start - scene.start : scene.end - scene.start;
};

function cameraKeys(scene, timeline) {
  switch (scene.id) {
    case 'hook': return [
      { at: 0, lon: 33.6, lat: 29.9, zoom: 26 },
      { at: 3.0, lon: 32.35, lat: 30.72, zoom: 430 },
      { at: scene.end - scene.start, lon: 32.37, lat: 30.6, zoom: 475 }
    ];
    case 'context': return [
      { at: 0, lon: 32.34, lat: 31.02, zoom: 365 },
      { at: (scene.end - scene.start) * 0.55, lon: 32.38, lat: 30.78, zoom: 335 },
      { at: scene.end - scene.start, lon: 32.42, lat: 30.46, zoom: 335 }
    ];
    case 'prep': return [
      { at: 0, lon: 31.95, lat: 30.85, zoom: 148 },
      { at: scene.end - scene.start, lon: 32.2, lat: 30.6, zoom: 196 }
    ];
    case 'crossing': return [
      { at: 0, lon: 32.33, lat: 30.88, zoom: 520 },
      { at: SEG(timeline, scene, 's12'), lon: 32.4, lat: 30.46, zoom: 425 },
      { at: SEG(timeline, scene, 's12') + 2.4, lon: 35.7, lat: 31.7, zoom: 34 }
    ];
    case 'stalemate': return [
      { at: 0, lon: 32.45, lat: 30.55, zoom: 345 },
      { at: scene.end - scene.start, lon: 32.5, lat: 30.34, zoom: 312 }
    ];
    case 'counter': return [
      { at: 0, lon: 32.38, lat: 30.46, zoom: 880 },
      { at: SEG(timeline, scene, 's16'), lon: 32.4, lat: 30.4, zoom: 740 },
      { at: scene.end - scene.start, lon: 32.46, lat: 30.17, zoom: 500 }
    ];
    case 'ceasefire': return [
      { at: 0, lon: 32.36, lat: 30.6, zoom: 305 },
      { at: scene.end - scene.start, lon: 32.38, lat: 30.44, zoom: 288 }
    ];
    case 'aftermath': return [
      { at: 0, lon: 31.7, lat: 30.3, zoom: 82 },
      { at: SEG(timeline, scene, 's19') - 1.2, lon: 31.7, lat: 30.3, zoom: 82 },
      { at: SEG(timeline, scene, 's19') + 2.6, lon: 31.5, lat: 35.0, zoom: 19 },
      { at: SEG(timeline, scene, 's20') - 1.0, lon: 31.5, lat: 35.0, zoom: 19 },
      { at: SEG(timeline, scene, 's20') + 1.6, lon: 32.38, lat: 30.6, zoom: 300 },
      { at: scene.end - scene.start, lon: 32.4, lat: 30.5, zoom: 315 }
    ];
    case 'meaning': return [
      { at: 0, lon: 34.6, lat: 30.8, zoom: 27 },
      { at: scene.end - scene.start, lon: 36.2, lat: 31.0, zoom: 21.5 }
    ];
    default: return [{ at: 0, lon: 32, lat: 30.5, zoom: 100 }];
  }
}

// ------------------------------------------------------------- palettes
function paletteFor(sceneId, t) {
  const night = sceneId === 'counter';
  return {
    fill: night ? '#211d15' : '#2b2519',
    edge: night ? 'rgba(214,168,92,.6)' : 'rgba(224,178,92,.85)',
    edgeGlow: night ? 'rgba(214,168,92,.10)' : 'rgba(224,178,92,.16)',
    enemyFill: night ? '#191a20' : '#20222a',
    highlight: 'EGY',
    highlightFill: night ? 'rgba(226,178,86,.12)' : 'rgba(226,178,86,.16)',
    highlightEdge: 'rgba(244,205,120,.85)',
    top: night ? '#050c17' : '#0a1826',
    mid: night ? '#081524' : '#0d2337',
    bot: night ? '#050b14' : '#08131f',
    gridAlpha: night ? 0.03 : 0.05
  };
}

const LABEL_CONFIG = {
  hook: { rank: 1, alpha: 1, emphasis: ['بورسعيد', 'السويس'] },
  context: { rank: 2, alpha: 1, emphasis: ['بورسعيد', 'الإسماعيلية', 'السويس'] },
  prep: { rank: 2, alpha: 1, emphasis: ['الإسماعيلية', 'بورسعيد', 'السويس'] },
  crossing: { rank: 2, alpha: 1, emphasis: ['بورسعيد', 'الإسماعيلية', 'السويس'] },
  stalemate: { rank: 2, alpha: 1, emphasis: ['الإسماعيلية', 'السويس'] },
  counter: { rank: 2, alpha: 1, emphasis: ['السويس', 'الإسماعيلية'] },
  ceasefire: { rank: 2, alpha: 1, emphasis: ['بورسعيد', 'السويس'] },
  aftermath: { rank: 3, alpha: 1, emphasis: ['السويس', 'الإسكندرية'] },
  meaning: { rank: 4, alpha: 1, emphasis: [] }
};

export function createFilm(data, timeline) {
  const canvas = document.createElement('canvas');
  canvas.width = 1920; canvas.height = 1080;
  const ctx = canvas.getContext('2d', { alpha: false });
  const map = new MapView(data);
  map.W = 1920; map.H = 1080;

  function sceneAt(t) {
    return timeline.scenes.find(s => t >= s.start && t < s.end) || timeline.scenes[timeline.scenes.length - 1];
  }

  function makeEnv(scene, t) {
    const segments = {};
    for (const s of timeline.segments) if (s.scene === scene.id) segments[s.id] = s;
    return {
      t, map, timeline, segments,
      lt: t - scene.start,
      dur: scene.end - scene.start,
      at: (id, off) => (segments[id] ? segments[id].start + off : null),
      p: (id, off, dur, e = easeOutCubic) => {
        const s = segments[id];
        if (!s) return 0;
        return e(clamp01((t - (s.start + off)) / dur));
      },
      kp: (id, off, dur, hold = 4.6) => {
        const s = segments[id];
        if (!s) return 0;
        const pIn = easeOutCubic(clamp01((t - (s.start + off)) / dur));
        const fadeStart = s.start + off + dur + hold;
        return pIn * (1 - clamp01((t - fadeStart) / 0.8));
      },
      pScene: (f0, f1, e = easeOutCubic) => {
        const d = scene.end - scene.start;
        return e(clamp01((t - scene.start - d * f0) / Math.max(0.001, d * (f1 - f0))));
      },
      eventT: type => {
        const ev = timeline.events.find(e => e.type === type);
        return ev ? ev.t : null;
      }
    };
  }

  function drawLabels(scene, t, alphaMul = 1) {
    const cfg = LABEL_CONFIG[scene.id] || { rank: 3, alpha: 1, emphasis: [] };
    const zoom = map.cam.zoom;
    // water / region labels when wide enough
    if (zoom < 150) {
      for (const w of WATER_LABELS) {
        const [x, y] = map.project(w.lon, w.lat);
        if (x < -80 || x > 2000 || y < -40 || y > 1120) continue;
        if (w.name === 'خليج السويس' && zoom > 140) continue;
        setFont(ctx, 600, Math.round(34 * w.size), FONT_TITLE);
        textRTL(ctx, w.name, x, y, {
          fill: w.size > 1.2 ? 'rgba(198,214,232,.5)' : 'rgba(160,190,215,.42)',
          shadow: false, alpha: 0.9 * cfg.alpha * alphaMul
        });
      }
    }
    if (zoom > 150) {
      setFont(ctx, 700, 26, FONT_TITLE);
      const [cx, cy] = map.project(32.62, 30.95);
      if (cy > 40 && cy < 820) {
        textRTL(ctx, 'قناة السويس', cx, cy, { fill: 'rgba(120,215,250,.75)', shadow: false, alpha: cfg.alpha * alphaMul });
      }
    }
    for (const c of CITIES) {
      if (c.rank > cfg.rank) continue;
      const [x, y] = map.project(c.lon, c.lat);
      if (x < -60 || x > 1980 || y < -30 || y > 860) continue;
      const emphasis = cfg.emphasis.includes(c.name);
      const big = emphasis || c.rank === 1;
      const r = big ? 6 : 4.5;
      ctx.save();
      ctx.globalAlpha = cfg.alpha * alphaMul;
      // halo
      ctx.strokeStyle = emphasis ? 'rgba(242,196,106,.85)' : 'rgba(210,225,240,.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = emphasis ? '#f2c46a' : '#e8eef6';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      setFont(ctx, emphasis ? 700 : 600, big ? 28 : 24);
      ctx.shadowColor = 'rgba(0,0,0,.85)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = emphasis ? '#ffe6b8' : 'rgba(232,238,246,.92)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const dy = c.side === 'e' ? -16 : 34;
      ctx.fillText(c.name, x, y + dy);
      ctx.restore();
    }
  }

  function render(t) {
    t = Math.max(0, Math.min(timeline.duration - 0.0001, t));
    ctx.direction = 'rtl';   // Arabic base direction for mixed number/word runs
    const scene = sceneAt(t);
    const env = makeEnv(scene, t);
    const cam = cameraAt(scene, t, timeline);
    map.setCamera(cam.lon, cam.lat, cam.zoom);

    const pal = paletteFor(scene.id, t);
    map.drawWater(ctx, t, pal);
    map.drawLand(ctx, pal);
    map.drawBorders(ctx, {});
    map.drawLakes(ctx, {});
    map.drawRivers(ctx, {});
    map.drawCanal(ctx, { time: t });

    const renderer = sceneRenderers[scene.id];
    if (renderer) renderer(ctx, env);

    drawLabels(scene, t);

    // scene-cut transition
    const local = t - scene.start;
    if (scene.index > 0) {
      drawFlash(ctx, local / 0.32, 0.9);
      drawSweep(ctx, local / 0.75, 0.85);
    }

    drawCaptions(ctx, timeline, t);
    drawHUD(ctx, timeline, t);
    drawGrain(ctx, t, 1);
    drawVignette(ctx, scene.id === 'counter' ? 0.7 : 0.55);

    // film-in at the very start
    const fadeIn = clamp01(t / 0.55);
    if (fadeIn < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - fadeIn;
      ctx.fillStyle = '#01030a';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }
    return canvas;
  }

  return { render, map, canvas, ctx };
}

export default createFilm;
