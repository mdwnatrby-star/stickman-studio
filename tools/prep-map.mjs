// Slice the downloaded Natural Earth 10m data to the Middle East / Mediterranean
// region, simplify it for realtime canvas drawing, and write assets/map/me.json.
// Sources: nvkelso/natural-earth-vector (public domain, Natural Earth).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BBOX = { minLon: -12, maxLon: 75, minLat: 18, maxLat: 56 };
// Canal area keeps full detail so close-ups stay smooth; far regions coarsen.
const NEAR = { minLon: 27, maxLon: 38, minLat: 26, maxLat: 34 };
const TOL_NEAR = 0.0012;   // ~130 m
const TOL_FAR = 0.0045;    // ~500 m

const read = name => JSON.parse(fs.readFileSync(path.join(root, 'scratch', name), 'utf8'));

function inBox([lon, lat], box = BBOX) {
  return lon >= box.minLon && lon <= box.maxLon && lat >= box.minLat && lat <= box.maxLat;
}
function ringInBox(ring, box = BBOX) {
  return ring.some(p => inBox(p, box));
}

// iterative Douglas–Peucker
function simplify(points, tol) {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  const seg = (a, b, p) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy || 1e-18;
    let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a[0] + t * dx, py = a[1] + t * dy;
    return Math.hypot(p[0] - px, p[1] - py);
  };
  while (stack.length) {
    const [s, e] = stack.pop();
    let maxD = -1, idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = seg(points[s], points[e], points[i]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  const out = [];
  for (let i = 0; i < points.length; i++) if (keep[i]) out.push(points[i]);
  return out;
}

const round = ([lon, lat]) => [Math.round(lon * 1e4) / 1e4, Math.round(lat * 1e4) / 1e4];

function ringNearCanal(ring) {
  return ring.some(([lon, lat]) => lon >= NEAR.minLon && lon <= NEAR.maxLon && lat >= NEAR.minLat && lat <= NEAR.maxLat);
}

function simplifyAdaptive(points) {
  return simplify(points, ringNearCanal(points) ? TOL_NEAR : TOL_FAR).map(round);
}

function polygonsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}
function linesOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  if (geometry.type === 'Polygon') return [geometry.coordinates[0]];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.map(p => p[0]);
  return [];
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0] * ring[i][1]) - (ring[i][0] * ring[j][1]);
  }
  return Math.abs(a / 2);
}

// ---- countries (land) ----
const countries = read('ne_10m_countries.geojson');
const land = [];
for (const f of countries.features) {
  const admin = f.properties.ADMIN || f.properties.admin || '';
  const iso = f.properties.ISO_A3 || f.properties.iso_a3 || '';
  for (const poly of polygonsOf(f.geometry)) {
    const outer = poly[0];
    if (!outer || !ringInBox(outer)) continue;
    const simplified = simplifyAdaptive(outer);
    if (simplified.length < 4) continue;
    // drop specks: bbox smaller than ~1.2 km
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const [x, y] of simplified) {
      minx = Math.min(minx, x); maxx = Math.max(maxx, x);
      miny = Math.min(miny, y); maxy = Math.max(maxy, y);
    }
    if ((maxx - minx) < 0.012 && (maxy - miny) < 0.012) continue;
    land.push({ id: iso || admin, name: admin, pts: simplified });
  }
}

// ---- borders ----
const bordersSrc = read('ne_10m_boundaries.geojson');
const borders = [];
for (const f of bordersSrc.features) {
  for (const line of linesOf(f.geometry)) {
    if (!line || !ringInBox(line)) continue;
    const s = simplifyAdaptive(line);
    if (s.length >= 2) borders.push(s);
  }
}

// ---- lakes ----
const lakesSrc = read('ne_10m_lakes.geojson');
const lakes = [];
for (const f of lakesSrc.features) {
  for (const poly of polygonsOf(f.geometry)) {
    const outer = poly[0];
    if (!outer || !ringInBox(outer)) continue;
    const s = simplifyAdaptive(outer);
    if (s.length >= 4) lakes.push({ name: f.properties.name || '', pts: s });
  }
}

// ---- rivers + the canal (kept exact-ish) ----
const riversSrc = read('ne_10m_rivers.geojson');
const RIVER_KEEP = new Set(['Nile', 'Rosetta Branch', 'Damietta Branch', 'Suez Canal', 'Ismailiya Canal', 'Tigris', 'Euphrates', 'Lake Centerline']);
const rivers = [];
const canal = [];
for (const f of riversSrc.features) {
  const name = f.properties.name || '';
  const isCanal = name === 'Suez Canal';
  const keep = isCanal || (RIVER_KEEP.has(name) && (f.properties.scalerank ?? 9) <= 6);
  if (!keep) continue;
  for (const line of linesOf(f.geometry)) {
    if (!line || !ringInBox(line)) continue;
    const s = simplify(line, isCanal ? 0.0004 : TOL_NEAR).map(round);
    if (s.length < 2) continue;
    (isCanal ? canal : rivers).push({ name, pts: s });
  }
}

const out = { bbox: BBOX, land, borders, lakes, rivers, canal };
fs.mkdirSync(path.join(root, 'assets', 'map'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets', 'map', 'me.json'), JSON.stringify(out));

const count = arr => arr.reduce((n, f) => n + (f.pts ? f.pts.length : f.length), 0);
console.log(`land polys ${land.length} (${count(land)} pts), borders ${borders.length} (${count(borders)}), lakes ${lakes.length} (${count(lakes)}), rivers ${rivers.length} (${count(rivers)}), canal segs ${canal.length} (${count(canal)})`);
console.log(`size ${(fs.statSync(path.join(root, 'assets', 'map', 'me.json')).size / 1024).toFixed(0)} KB`);
