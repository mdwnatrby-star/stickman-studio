// Map engine: Web-Mercator projection, culled drawing of the Natural Earth
// slices, the hand-fitted Suez Canal spine, and geometry helpers used by the
// scene choreography (zones, fronts, offsets).

export const CANAL = [
  // north (Port Said) → south (Suez), fitted to Natural Earth's Suez Canal line
  [32.3139, 31.2727], [32.3088, 31.2677], [32.3027, 31.2565], [32.3035, 31.2442],
  [32.3070, 31.1500], [32.3100, 31.0600], [32.3135, 30.9600], [32.3178, 30.8128],
  [32.3416, 30.7447], [32.3443, 30.7206], [32.3341, 30.6450], [32.3035, 30.5930],
  [32.2966, 30.5664], [32.3228, 30.5406], [32.3364, 30.5052], [32.3599, 30.4236],
  // Great Bitter Lake centre line (SE bend)
  [32.3975, 30.3379], [32.4307, 30.2903], [32.4594, 30.2735], [32.5069, 30.2664],
  [32.5380, 30.2426], [32.5547, 30.2093], [32.5608, 30.1815],
  [32.5710, 30.0900], [32.5777, 30.0114]
];

// Bar-Lev strongpoints (~20), generated along the east bank at load.
export const DEVERSOIR = [32.3600, 30.4240];
export const CHINESE_FARM = [32.4000, 30.4500];

export const CITIES = [
  { name: 'بورسعيد', lon: 32.3019, lat: 31.2621, rank: 1, side: 'w' },
  { name: 'بورفؤاد', lon: 32.3600, lat: 31.3050, rank: 3, side: 'e' },
  { name: 'القنطرة شرق', lon: 32.3183, lat: 30.8556, rank: 3, side: 'e' },
  { name: 'الإسماعيلية', lon: 32.2716, lat: 30.5965, rank: 2, side: 'w' },
  { name: 'السويس', lon: 32.5498, lat: 29.9668, rank: 1, side: 'w' },
  { name: 'القاهرة', lon: 31.2357, lat: 30.0444, rank: 1, side: 'w' },
  { name: 'الإسكندرية', lon: 29.9187, lat: 31.2001, rank: 2, side: 'w' },
  { name: 'غزة', lon: 34.4750, lat: 31.5000, rank: 3, side: 'e' },
  { name: 'تل أبيب', lon: 34.7818, lat: 32.0853, rank: 3, side: 'e' },
  { name: 'دمشق', lon: 36.2765, lat: 33.5133, rank: 3, side: 'e' },
  { name: 'عمّان', lon: 35.9106, lat: 31.9539, rank: 3, side: 'e' },
  { name: 'بيروت', lon: 35.5018, lat: 33.8935, rank: 4, side: 'e' },
  { name: 'بغداد', lon: 44.3661, lat: 33.3152, rank: 4, side: 'e' },
  { name: 'الرياض', lon: 46.6753, lat: 24.7136, rank: 4, side: 'e' },
  { name: 'أنقرة', lon: 32.8597, lat: 39.9334, rank: 4, side: 'e' },
  { name: 'نيقوسيا', lon: 33.3823, lat: 35.1856, rank: 4, side: 'e' }
];

export const WATER_LABELS = [
  { name: 'البحر المتوسط', lon: 30.6, lat: 31.75, size: 1 },
  { name: 'خليج السويس', lon: 32.85, lat: 29.55, size: 1 },
  { name: 'سيناء', lon: 33.6, lat: 29.6, size: 1.35 },
  { name: 'الصحراء الغربية', lon: 27.6, lat: 28.6, size: 1.1 },
  { name: 'الساحل الغربي', lon: 33.9, lat: 31.9, size: 1 },
  { name: 'الأردن', lon: 36.6, lat: 31.2, size: 0.95 }
];

// Web-Mercator in "degree-equivalent" units: 1 unit == 1 degree of longitude
// at the equator, so px/degree zoom applies to both axes (times 1/cos(lat)).
const M = 180 / Math.PI;
const mercRaw = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const merc = lat => mercRaw(lat) * M;
const unmerc = y => (2 * Math.atan(Math.exp(y / M)) - Math.PI / 2) * (180 / Math.PI);

export class MapView {
  constructor(data) {
    this.data = data;
    this.cam = { lon: 31.5, lat: 30.4, zoom: 60 };
    this.W = 1920; this.H = 1080;
    for (const key of ['land', 'borders', 'lakes', 'rivers']) {
      for (const f of data[key]) {
        const pts = f.pts || f;
        let minLon = 1e9, maxLon = -1e9, minLat = 1e9, maxLat = -1e9;
        for (const [x, y] of pts) {
          if (x < minLon) minLon = x; if (x > maxLon) maxLon = x;
          if (y < minLat) minLat = y; if (y > maxLat) maxLat = y;
        }
        f._bbox = [minLon, minLat, maxLon, maxLat];
      }
    }
    // canal spine arc-length table (in mercator space)
    this.canalM = CANAL.map(([lon, lat]) => [lon, merc(lat)]);
    this.canalLen = [0];
    for (let i = 1; i < this.canalM.length; i++) {
      const d = Math.hypot(this.canalM[i][0] - this.canalM[i - 1][0], this.canalM[i][1] - this.canalM[i - 1][1]);
      this.canalLen.push(this.canalLen[i - 1] + d);
    }
    this.totalLen = this.canalLen.at(-1);
    this.strongpoints = this.buildStrongpoints(20);
  }

  setCamera(lon, lat, zoom) { this.cam.lon = lon; this.cam.lat = lat; this.cam.zoom = zoom; }

  viewBounds(pad = 0) {
    const { lon, lat, zoom } = this.cam;
    const dLon = (this.W / 2) / zoom * (1 + pad);
    const dY = (this.H / 2) / zoom * (1 + pad);
    const y0 = merc(lat) + dY, y1 = merc(lat) - dY;
    return [lon - dLon, unmerc(Math.min(y0, y1)), lon + dLon, unmerc(Math.max(y0, y1))];
  }

  project(lon, lat) {
    const { lon: cl, lat: ct, zoom } = this.cam;
    return [(lon - cl) * zoom + this.W / 2, (merc(ct) - merc(lat)) * zoom + this.H / 2];
  }

  /** projected pixel size of one degree of longitude at the camera latitude */
  get scale() { return this.cam.zoom; }

  visible(bbox, bounds) {
    return !(bbox[2] < bounds[0] || bbox[0] > bounds[2] || bbox[3] < bounds[1] || bbox[1] > bounds[3]);
  }

  path(ctx, pts, bounds) {
    let started = false;
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i];
      if (lon < bounds[0] - 2 || lon > bounds[2] + 2) { /* still must draw to keep shape */ }
      const [x, y] = this.project(lon, lat);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    return started;
  }

  // ---------------------------------------------------------------- base art
  drawWater(ctx, time, opts = {}) {
    const g = ctx.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, opts.top || '#081523');
    g.addColorStop(0.55, opts.mid || '#0b1f31');
    g.addColorStop(1, opts.bot || '#08131f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);
    if (opts.grid !== false) this.drawGraticule(ctx, time, opts.gridAlpha ?? 0.05);
  }

  drawGraticule(ctx, time, alpha) {
    const bounds = this.viewBounds(0.1);
    const stepChoices = [0.5, 1, 2, 5, 10, 20];
    const px = this.cam.zoom;
    let step = stepChoices.find(s => s * px > 74) || 20;
    ctx.save();
    ctx.strokeStyle = `rgba(120,170,210,${alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let lon = Math.ceil(bounds[0] / step) * step; lon <= bounds[2]; lon += step) {
      const [x] = this.project(lon, 0);
      ctx.moveTo(x, 0); ctx.lineTo(x, this.H);
    }
    for (let lat = Math.ceil(bounds[1] / step) * step; lat <= bounds[3]; lat += step) {
      const [, y] = this.project(0, lat);
      ctx.moveTo(0, y); ctx.lineTo(this.W, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawLand(ctx, palette = {}) {
    const bounds = this.viewBounds(0.15);
    const fill = palette.fill || '#241f16';
    const edge = palette.edge || 'rgba(224,178,92,.85)';
    const edgeGlow = palette.edgeGlow || 'rgba(224,178,92,.16)';
    const highlight = palette.highlight; // iso alpha3 of a country (e.g. 'EGY')
    for (const f of this.data.land) {
      if (!this.visible(f._bbox, bounds)) continue;
      ctx.beginPath();
      this.path(ctx, f.pts, bounds);
      ctx.closePath();
      if (highlight && f.id === highlight) {
        ctx.fillStyle = palette.highlightFill || 'rgba(226,178,86,.20)';
      } else {
        ctx.fillStyle = f.id === 'ISR' || f.id === 'PSE'
          ? (palette.enemyFill || '#221b1c')
          : fill;
      }
      ctx.fill();
      if (palette.strokes !== false) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = 5;
        ctx.strokeStyle = edgeGlow;
        ctx.stroke();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = edge;
        ctx.stroke();
      }
      if (highlight && f.id === highlight) {
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = palette.highlightEdge || 'rgba(244,205,120,.95)';
        ctx.stroke();
      }
    }
  }

  drawBorders(ctx, opts = {}) {
    const bounds = this.viewBounds(0.15);
    ctx.save();
    ctx.strokeStyle = opts.color || 'rgba(150,166,190,.42)';
    ctx.lineWidth = opts.width || 1.1;
    if (opts.dash) ctx.setLineDash(opts.dash);
    ctx.beginPath();
    for (const line of this.data.borders) {
      if (!this.visible(line._bbox ?? line.bbox ?? this.lineBbox(line), bounds)) continue;
      this.path(ctx, line, bounds);
    }
    ctx.stroke();
    ctx.restore();
  }

  lineBbox(line) {
    let minLon = 1e9, maxLon = -1e9, minLat = 1e9, maxLat = -1e9;
    for (const [x, y] of line) {
      if (x < minLon) minLon = x; if (x > maxLon) maxLon = x;
      if (y < minLat) minLat = y; if (y > maxLat) maxLat = y;
    }
    line.bbox = [minLon, minLat, maxLon, maxLat];
    return line.bbox;
  }

  drawLakes(ctx, opts = {}) {
    const bounds = this.viewBounds(0.15);
    ctx.fillStyle = opts.fill || '#0e2a40';
    for (const f of this.data.lakes) {
      if (!this.visible(f._bbox, bounds)) continue;
      ctx.beginPath();
      this.path(ctx, f.pts, bounds);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = opts.edge || 'rgba(120,190,225,.5)';
      ctx.stroke();
    }
    // hand-fitted lakes Natural Earth lacks at this scale
    this.ellipse(ctx, 32.322, 30.566, 0.052, 0.030, opts);       // Lake Timsah
    this.ellipse(ctx, 32.10, 31.33, 0.30, 0.16, opts, 0.35);     // Lake Manzala (approx)
  }

  ellipse(ctx, lon, lat, rx, ry, opts = {}, squash = 1) {
    const bounds = this.viewBounds(0.15);
    if (lon + rx < bounds[0] || lon - rx > bounds[2] || lat + ry < bounds[1] || lat - ry > bounds[3]) return;
    const [cx, cy] = this.project(lon, lat);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx * this.cam.zoom, ry * this.cam.zoom * squash * 1.15);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
    ctx.fillStyle = opts.fill || '#0e2a40';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = opts.edge || 'rgba(120,190,225,.5)';
    ctx.stroke();
  }

  drawRivers(ctx, opts = {}) {
    const bounds = this.viewBounds(0.15);
    ctx.save();
    ctx.strokeStyle = opts.color || '#20586f';
    ctx.lineWidth = opts.width || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const f of this.data.rivers) {
      if (!this.visible(f._bbox, bounds)) continue;
      this.path(ctx, f.pts, bounds);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------------------------ canal
  canalPoint(f) {
    const target = f * this.totalLen;
    let i = 1;
    while (i < this.canalLen.length - 1 && this.canalLen[i] < target) i++;
    const t = (target - this.canalLen[i - 1]) / (this.canalLen[i] - this.canalLen[i - 1] || 1);
    const a = this.canalM[i - 1], b = this.canalM[i];
    const lon = a[0] + (b[0] - a[0]) * t;
    const mY = a[1] + (b[1] - a[1]) * t;
    return [lon, unmerc(mY)];
  }

  canalTangent(f) {
    const a = this.canalPoint(Math.max(0, f - 0.01));
    const b = this.canalPoint(Math.min(1, f + 0.01));
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  }

  drawCanal(ctx, opts = {}) {
    const bounds = this.viewBounds(0.15);
    const pts = CANAL;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const width = opts.width ?? Math.max(2.4, this.cam.zoom * 0.012);
    // glow
    ctx.beginPath();
    this.path(ctx, pts, bounds);
    ctx.lineWidth = width * 3.2;
    ctx.strokeStyle = opts.glow || 'rgba(80,200,255,.13)';
    ctx.stroke();
    // body
    ctx.beginPath();
    this.path(ctx, pts, bounds);
    ctx.lineWidth = width;
    ctx.strokeStyle = opts.color || '#57c9f0';
    ctx.stroke();
    // flow dashes
    if (opts.flow !== false) {
      ctx.beginPath();
      this.path(ctx, pts, bounds);
      ctx.lineWidth = Math.max(1, width * 0.35);
      ctx.strokeStyle = opts.flowColor || 'rgba(230,250,255,.85)';
      ctx.setLineDash([width * 1.4, width * 3.4]);
      ctx.lineDashOffset = -(opts.time ?? 0) * 26;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  buildStrongpoints(count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const f = 0.015 + (i / (count - 1)) * 0.965;
      const [lon, lat] = this.canalPoint(f);
      const [tx, ty] = this.canalTangent(f);
      // east side of the canal (facing the direction of travel is south; east = perpendicular)
      const nx = -ty, ny = tx; // one normal
      const east = nx > 0 ? [nx, ny] : [-nx, -ny];
      pts.push([lon + east[0] * 0.016, lat + east[1] * 0.016, f]);
    }
    return pts;
  }

  /** polyline offset to the east by `d` degrees (roughly), following the canal */
  eastOffset(d, from = 0, to = 1) {
    const out = [];
    const steps = Math.max(8, Math.round(40 * (to - from)));
    for (let i = 0; i <= steps; i++) {
      const f = from + (to - from) * (i / steps);
      const [lon, lat] = this.canalPoint(f);
      const [tx, ty] = this.canalTangent(f);
      let nx = -ty, ny = tx;
      if (nx < 0) { nx = -nx; ny = -ny; }
      out.push([lon + nx * d, lat + ny * d]);
    }
    return out;
  }

  westOffset(d, from = 0, to = 1) {
    return this.eastOffset(-d, from, to);
  }

  static zoneAlongCanal(offsetPts, backPts) {
    return [...offsetPts, ...backPts.slice().reverse()];
  }
}

export default MapView;
