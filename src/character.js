import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const faceDepth = (x, y, lift = .008) => .32 * Math.sqrt(Math.max(.03, 1 - (x / .34) ** 2 - (y / .31) ** 2)) + lift;
const TAU = Math.PI * 2;

export const poses = Object.freeze({
  idle: { shoulders: [[-.08, -.05], [.08, .05]], elbows: [.14, .12], hips: [[-.06, -.04], [.06, .04]], knees: [.08, .08], lean: 0, twist: 0, head: [0, 0, 0], weight: 0 },
  point: { shoulders: [[-.08, .04], [-2.05, .32]], elbows: [.13, .10], hips: [[-.08, -.12], [.09, .05]], knees: [.05, .16], lean: -.03, twist: .08, head: [.04, -.03, 0], weight: .78 },
  thinking: { shoulders: [[-.06, -.12], [-2.60, -.12]], elbows: [.16, -2.75], hips: [[-.06, -.05], [.06, .04]], knees: [.08, .08], lean: .035, twist: -.08, head: [-.04, .1, -.025], weight: -.08 },
  shrug: { shoulders: [[-1.85, -.10], [-1.85, .10]], elbows: [.90, .90], hips: [[-.07, -.08], [.07, .08]], knees: [.07, .07], lean: -.02, twist: 0, head: [0, 0, .035], weight: 0 },
  'walk-contact': { shoulders: [[-.48, -.08], [.55, .08]], elbows: [.32, .26], hips: [[-.32, -.05], [.30, .05]], knees: [.20, .55], lean: -.08, twist: .04, head: [0, 0, 0], weight: .18 },
  'leaning-forward-curious': { shoulders: [[-.10, -.05], [.08, .05]], elbows: [.20, .20], hips: [[-.10, -.04], [.10, .04]], knees: [.10, .10], lean: -.22, twist: 0, head: [-.08, .02, 0], weight: 0 }
});

export const expressions = Object.freeze({
  neutral: { smile: .02, open: 0, brow: 0, tilt: 0, furrow: 0, eye: 1, cheek: .16 },
  happy: { smile: .96, open: .035, brow: .15, tilt: 0, furrow: 0, eye: .94, cheek: .3 },
  surprised: { smile: 0, open: .82, brow: 1, tilt: 0, furrow: 0, eye: 1.25, cheek: .08 },
  worried: { smile: -.70, open: .025, brow: .58, tilt: .62, furrow: .04, eye: 1.08, cheek: .12 },
  thinking: { smile: -.04, open: 0, brow: .06, browAsym: [.54, -.48], mouthShift: .035, eye: .96, cheek: .12 },
  sly: { smile: .78, open: 0, brow: .06, browAsym: [-.28, .22], smirk: .72, eye: .56, cheek: .16 }
});

function makeMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .42, clearcoatRoughness: .23, sheen: .22, sheenColor: new THREE.Color(0x6684a5), vertexColors: true });
}

function gradientLathe(points, radial = 64) {
  const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), radial);
  const pos = geometry.attributes.position;
  const colors = [];
  const warm = new THREE.Color(0xffc7a7), cool = new THREE.Color(0x8790d1);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const f = smooth(.5 + y * .28 + z * .8);
    const c = cool.clone().lerp(warm, f);
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function weldGeometry(geometry) {
  const source = geometry.attributes.position;
  const sourceColor = geometry.attributes.color;
  const lookup = new Map(), positions = [], colors = [], indices = [];
  const remap = new Uint32Array(source.count);
  for (let i = 0; i < source.count; i++) {
    const x = source.getX(i), y = source.getY(i), z = source.getZ(i);
    const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    let index = lookup.get(key);
    if (index === undefined) {
      index = positions.length / 3;
      lookup.set(key, index);
      positions.push(x, y, z);
      colors.push(sourceColor.getX(i), sourceColor.getY(i), sourceColor.getZ(i));
    }
    remap[i] = index;
  }
  const sourceIndices = geometry.index?.array ?? Array.from({ length: source.count }, (_, i) => i);
  for (const index of sourceIndices) indices.push(remap[index]);
  const welded = new THREE.BufferGeometry();
  welded.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  welded.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  welded.setIndex(indices);
  welded.computeVertexNormals();
  geometry.dispose();
  return welded;
}

function gradientSphere(geometry) {
  const p = geometry.attributes.position;
  const colors = [];
  const warm = new THREE.Color(0xffc7a7), cool = new THREE.Color(0x8790d1);
  for (let i = 0; i < p.count; i++) {
    const c = cool.clone().lerp(warm, smooth(.5 + p.getY(i) * .42 + p.getZ(i) * .72));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function mesh(geometry, material, parent, cast = true) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function sphereGeometry(rx, ry, rz, w = 40, h = 32) {
  const g = new THREE.SphereGeometry(1, w, h);
  g.scale(rx, ry, rz);
  return g;
}

function tube(points, radius, material, parent, tubular = 32, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => Array.isArray(p) ? V(...p) : p));
  return mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, false), material, parent, false);
}

function updateTube(old, points, radius, material, parent, tubular = 24, radial = 8) {
  if (old) { parent.remove(old); old.geometry.dispose(); }
  return tube(points, radius, material, parent, tubular, radial);
}

function segment(meshObj, a, b, width = 1) {
  const d = b.clone().sub(a);
  meshObj.position.copy(a).addScaledVector(d, .5);
  meshObj.scale.set(1, d.length(), width);
  meshObj.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
}

function limbGeometry(r0, r1) {
  return gradientLathe([[0, -.5], [r0 * .70, -.48], [r0, -.38], [r0 * 1.04, -.14], [r1 * 1.06, .18], [r1, .40], [r1 * .72, .49], [0, .5]], 56);
}

function fingerGeometry() {
  return gradientLathe([[0, -.5], [.009, -.495], [.014, -.47], [.016, -.38], [.015, .30], [.012, .44], [.007, .49], [0, .5]], 48);
}

function seeded(seed) {
  let x = (seed >>> 0) || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
}

export function createCharacter({ body = 0xf2ede4, accent = 0xff6a5c, seed = 1 } = {}) {
  const root = new THREE.Group();
  root.name = 'StickmanCharacter';
  const rig = new THREE.Group();
  root.add(rig);
  const skin = makeMaterial(body);
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: .29, clearcoat: .52, clearcoatRoughness: .2, sheen: .24 });
  const soleMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: .38, clearcoat: .25 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x1b2130, roughness: .16, clearcoat: .85, clearcoatRoughness: .1 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mouthMat = new THREE.MeshPhysicalMaterial({ color: 0x421526, emissive: 0x5a1429, emissiveIntensity: .18, roughness: .38, clearcoat: .28 });
  const tongueMat = new THREE.MeshPhysicalMaterial({ color: 0xf17c91, roughness: .28, clearcoat: .35, sheen: .4 });

  const torsoGeometry = weldGeometry(gradientLathe([[0, -.49], [.077, -.49], [.121, -.43], [.124, -.29], [.094, -.04], [.091, .13], [.113, .35], [.118, .45], [.083, .49], [0, .49]], 72));
  const torso = mesh(torsoGeometry, skin, rig);
  torso.position.y = 1.43;
  const pelvis = mesh(gradientSphere(sphereGeometry(.14, .13, .12, 48, 32)), skin, rig);
  pelvis.position.set(0, 1.03, 0);
  const neck = mesh(gradientLathe([[0, -.10], [.064, -.10], [.067, -.03], [.058, .14], [.043, .16], [0, .16]], 56), skin, rig);
  neck.position.set(0, 1.88, 0);
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.20, 0);
  rig.add(headPivot);
  const head = mesh(gradientSphere(sphereGeometry(.34, .31, .32, 64, 48)), skin, headPivot);

  const collar = mesh(new THREE.TorusGeometry(.16, .044, 8, 48), accentMat, rig);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.91, 0);
  const hemBand = mesh(new THREE.TorusGeometry(.13, .022, 10, 64), accentMat, rig);
  hemBand.rotation.x = Math.PI / 2;
  hemBand.position.set(0, 1.055, 0);

  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfffbf6, roughness: .19, clearcoat: .5 });
  const eyes = [];
  const lids = [];
  const brows = [];
  const blushes = [];
  for (const side of [-1, 1]) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * .118, .025, .275);
    headPivot.add(eyeRoot);
    const sclera = mesh(sphereGeometry(.09, .093, .034, 32, 24), eyeWhiteMat, eyeRoot, false);
    const iris = mesh(sphereGeometry(.067, .073, .052, 32, 24), dark, eyeRoot, false);
    iris.position.set(0, -.005, .024);
    const glintA = mesh(new THREE.SphereGeometry(.016, 12, 10), white, eyeRoot, false);
    glintA.position.set(-.021, .027, .071);
    const glintB = mesh(new THREE.SphereGeometry(.008, 8, 6), white, eyeRoot, false);
    glintB.position.set(.025, -.018, .070);
    const lidMat = new THREE.MeshPhysicalMaterial({ color: body, roughness: .37, clearcoat: .25 });
    const upper = tube([[-.086, .02, .01], [-.065, .074, .025], [0, .09, .027], [.065, .072, .025], [.086, .015, .01]], .014, lidMat, eyeRoot, 20, 6);
    const lower = tube([[-.082, -.025, .006], [-.045, -.072, .02], [.015, -.084, .02], [.07, -.052, .012]], .009, lidMat, eyeRoot, 16, 6);
    const cheekMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .18, depthWrite: false });
    const cheek = mesh(sphereGeometry(.075, .027, .008, 24, 16), cheekMat, headPivot, false);
    cheek.position.set(side * .22, -.105, faceDepth(side * .22, -.105, .012));
    const browMat = new THREE.MeshPhysicalMaterial({ color: body, roughness: .39, clearcoat: .2 });
    const brow = tube([[-.09, .14, .015], [-.045, .18, .035], [.01, .185, .04], [.075, .15, .025]], .022, browMat, headPivot, 24, 8);
    eyes.push({ eyeRoot, sclera, iris, glintA, glintB, side });
    lids.push({ upper, lower, eyeRoot });
    brows.push(brow);
    blushes.push(cheek);
  }
  const mouth = mesh(new THREE.SphereGeometry(1, 32, 20), mouthMat, headPivot, false);
  mouth.position.set(0, -.145, .303);
  mouth.scale.set(.082, .013, .018);
  const tongue = mesh(new THREE.SphereGeometry(1, 16, 12), tongueMat, headPivot, false);
  tongue.position.set(0, -.18, .35);
  tongue.scale.set(.034, .009, .007);
  let smileTube;
  const nose = mesh(sphereGeometry(.019, .024, .026, 16, 12), skin, headPivot, false);
  nose.position.set(0, -.015, .313);

  const joints = [];
  const makeJoint = (r, position, parent = rig) => {
    const j = mesh(gradientSphere(new THREE.SphereGeometry(r, 32, 24)), skin, parent);
    j.position.copy(position);
    return j;
  };
  const shoulders = [makeJoint(.066, V(-.13, 1.82, 0)), makeJoint(.066, V(.13, 1.82, 0))];
  const elbows = [makeJoint(.046, V()), makeJoint(.046, V())];
  const wrists = [makeJoint(.034, V()), makeJoint(.034, V())];
  const hips = [makeJoint(.080, V(-.065, 1.02, 0)), makeJoint(.080, V(.065, 1.02, 0))];
  const knees = [makeJoint(.054, V()), makeJoint(.054, V())];
  const ankles = [makeJoint(.037, V()), makeJoint(.037, V())];
  const armUpper = [], armLower = [], legUpper = [], legLower = [], hands = [], shoes = [], soles = [];
  const armGeo = limbGeometry(.049, .036);
  const foreGeo = limbGeometry(.036, .027);
  const thighGeo = limbGeometry(.066, .045);
  const shinGeo = limbGeometry(.045, .031);
  for (let i = 0; i < 2; i++) {
    armUpper.push(mesh(armGeo, skin, rig));
    armLower.push(mesh(foreGeo, skin, rig));
    legUpper.push(mesh(thighGeo, skin, rig));
    legLower.push(mesh(shinGeo, skin, rig));
    const hand = new THREE.Group(); rig.add(hand);
    mesh(gradientSphere(sphereGeometry(.061, .055, .052, 32, 24)), skin, hand);
    const thumb = mesh(gradientSphere(sphereGeometry(.028, .045, .030, 24, 16)), skin, hand);
    thumb.position.set(-.041, .002, .026);
    const pointer = mesh(fingerGeometry(), skin, hand);
    pointer.scale.set(1, .17, 1);
    pointer.position.set(.018, .14, .014);
    pointer.visible = false;
    const knuckle = mesh(gradientSphere(sphereGeometry(.020, .024, .020, 16, 12)), skin, hand);
    knuckle.position.set(.018, .052, .018);
    knuckle.visible = false;
    hands.push(hand);
    hands[i].userData.pointer = pointer;
    hands[i].userData.knuckle = knuckle;
    const shoe = new THREE.Group(); rig.add(shoe);
    const upper = mesh(gradientSphere(sphereGeometry(.125, .075, .18, 32, 20)), skin, shoe);
    upper.position.set(0, .042, .055);
    const sole = mesh(new THREE.SphereGeometry(1, 28, 18), soleMat, shoe);
    sole.scale.set(.128, .026, .185);
    sole.position.set(0, .012, .056);
    shoes.push(shoe); soles.push(sole);
  }
  // Limb endpoints are recalculated from joint angles, so every pose stays connected.
  const upperLength = .43, foreLength = .39, thighLength = .51, shinLength = .47;
  const scratch = new THREE.Quaternion();

  function resolvePose(p) {
    if (typeof p === 'string') return poses[p] || poses.idle;
    return p || poses.idle;
  }
  function resolveExpression(e) {
    if (typeof e === 'string') return expressions[e] || expressions.neutral;
    return e || expressions.neutral;
  }
  function blendPose(a, b, f) {
    const out = {};
    for (const k of ['shoulders', 'hips']) out[k] = a[k].map((v, i) => v.map((x, j) => THREE.MathUtils.lerp(x, b[k][i][j], f)));
    for (const k of ['elbows', 'knees', 'head']) out[k] = a[k].map((x, i) => THREE.MathUtils.lerp(x, b[k][i], f));
    for (const k of ['lean', 'twist', 'weight']) out[k] = THREE.MathUtils.lerp(a[k], b[k], f);
    return out;
  }
  function limbDirection(baseX, baseZ, bend, arm) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(baseX - bend, 0, baseZ, 'XYZ'));
    return V(0, -1, 0).applyQuaternion(q).normalize();
  }
  function placeSegment(m, start, end) { segment(m, start, end); }

  const rand = seeded(seed);
  const blinkTimes = [];
  let bt = .8 + rand() * 1.7;
  while (bt < 120) { blinkTimes.push(bt); bt += 2 + rand() * 3; }

  function evaluate(t, state = {}) {
    const poseA = resolvePose(state.pose);
    const poseB = state.poseB ? resolvePose(state.poseB) : poseA;
    const f = state.poseB ? smooth(state.blend ?? .5) * (1 + .045 * Math.sin(Math.PI * clamp(state.blend ?? .5, 0, 1))) : 0;
    const p = blendPose(poseA, poseB, clamp(f, 0, 1.045));
    const time = Number.isFinite(t) ? t : 0;
    const breath = Math.sin(TAU * .25 * time);
    torso.scale.set(1 + .004 * breath, 1 + .015 * breath, 1 + .009 * breath);
    const sway = Math.sin(TAU * .25 * time + .7) * .018;
    const shift = p.weight * .11 + sway;
    rig.position.x = shift;
    rig.rotation.y = p.twist + Math.sin(time * .55) * .012;
    rig.rotation.x = -p.lean + Math.sin(time * .7) * .006;
    rig.rotation.z = Math.sin(time * .7) * .006;
    pelvis.position.x = p.weight * .025;

    const shoulderPts = [V(-.13, 1.82, 0), V(.13, 1.82, 0)];
    const armLag = .012 * Math.sin(time * 1.35) + .018 * Math.exp(-4 * Math.max(time, 0)) * Math.sin(7 * time);
    for (let i = 0; i < 2; i++) {
      const s = shoulderPts[i];
      const shoulderX = p.shoulders[i][0] + armLag * (i === 0 ? -1 : 1);
      const upperDir = limbDirection(shoulderX, p.shoulders[i][1], 0, true);
      const elbow = s.clone().addScaledVector(upperDir, upperLength);
      const foreDir = limbDirection(shoulderX, p.shoulders[i][1], p.elbows[i], true);
      const wrist = elbow.clone().addScaledVector(foreDir, foreLength);
      elbows[i].position.copy(elbow); wrists[i].position.copy(wrist);
      placeSegment(armUpper[i], s, elbow); placeSegment(armLower[i], elbow, wrist);
      hands[i].position.copy(wrist);
      if (state.pose === 'thinking' && i === 1) hands[i].position.add(V(0, .08, .04));
      hands[i].quaternion.setFromUnitVectors(V(0, 1, 0), foreDir);
      const pointing = state.pose === 'point' && i === 1;
      hands[i].userData.pointer.visible = pointing;
      hands[i].userData.knuckle.visible = pointing;

      const hip = V(i === 0 ? -.065 : .065, 1.03, 0);
      hips[i].position.copy(hip);
      const thighDir = limbDirection(p.hips[i][0], p.hips[i][1], 0, false);
      const knee = hip.clone().addScaledVector(thighDir, thighLength);
      const shinDir = limbDirection(p.hips[i][0], p.hips[i][1], p.knees[i], false);
      const ankle = knee.clone().addScaledVector(shinDir, shinLength);
      knees[i].position.copy(knee); ankles[i].position.copy(ankle);
      placeSegment(legUpper[i], hip, knee); placeSegment(legLower[i], knee, ankle);
      shoes[i].position.copy(ankle); shoes[i].position.y = Math.max(.065, shoes[i].position.y);
      shoes[i].rotation.y = i === 0 ? .04 : -.04;
      soles[i].position.y = .012;
    }
    // Head has a small analytic spring lag, with an eight-percent overshoot term.
    const spring = Math.exp(-5.5 * Math.max(time, 0)) * Math.cos(8 * time);
    headPivot.rotation.set(p.head[0] - p.lean * .08 * (1 + spring), p.head[1] + Math.sin(time * .67) * .016, p.head[2] + p.lean * .025);

    const expr = resolveExpression(state.expression);
    let blink = 0;
    for (const b of blinkTimes) blink = Math.max(blink, Math.max(0, 1 - Math.abs(time - b) / .105));
    const squint = clamp(1 - (expr.eye ?? 1), 0, .5);
    const smileSquint = Math.max(0, ((expr.smile ?? 0) - .5) * .18);
    const eyeOpen = clamp(1 - blink - squint - smileSquint, .08, 1.25);
    const look = state.lookAt instanceof THREE.Vector3 ? state.lookAt : null;
    let gazeX = Math.sin(time * 1.7 + seed) * .035;
    let gazeY = Math.sin(time * 2.3 + seed * .7) * .024;
    if (look) {
      headPivot.updateMatrixWorld(true);
      const local = headPivot.worldToLocal(look.clone());
      gazeX = clamp(local.x * .24, -.045, .045);
      gazeY = clamp((local.y - .01) * .2, -.04, .04);
    }
    for (const e of eyes) {
      e.eyeRoot.position.x = e.side * .118 + gazeX;
      e.eyeRoot.position.y = .025 + gazeY;
      e.sclera.scale.y = eyeOpen;
      e.iris.scale.y = Math.min(1, eyeOpen * .92);
      e.glintA.visible = eyeOpen > .35; e.glintB.visible = eyeOpen > .35;
    }
    for (const lid of lids) {
      lid.upper.position.y = -.03 - squint * .075 + blink * .055;
      lid.lower.position.y = blink * -.025;
      lid.upper.scale.y = 1 + blink * .35 + squint * .15;
    }
    for (let i = 0; i < brows.length; i++) {
      const side = i === 0 ? -1 : 1;
      const lift = (expr.brow ?? 0) + (expr.browAsym?.[i] ?? 0);
      const tilt = expr.tilt ?? 0, furrow = expr.furrow ?? 0;
      const innerY = .16 + lift * .07 + Math.abs(tilt) * .05 - furrow * .025;
      const outerY = .16 + lift * .07 - Math.abs(tilt) * .065;
      const browXY = [[side * .055, innerY], [side * .09, innerY + .035], [side * .145, (innerY + outerY) * .5 + .025], [side * .19, outerY + .01], [side * .225, outerY]];
      const points = browXY.map(([x, y]) => V(x, y, faceDepth(x, y, .014)));
      brows[i] = updateTube(brows[i], points, .019 + Math.max(0, lift) * .006, brows[i].material, headPivot, 24, 8);
      const cheekLift = Math.max(0, ((expr.smile ?? 0) - .5) * .22);
      blushes[i].scale.set(1 + cheekLift, 1 + cheekLift, 1);
      blushes[i].material.opacity = expr.cheek ?? .16;
    }
    const smile = clamp(expr.smile ?? 0, -1, 1), open = clamp(expr.open ?? 0, 0, 1);
    const mouthShift = expr.mouthShift ?? 0, smirk = expr.smirk ?? 0;
    mouth.scale.set(.052 + open * .015, .008 + open * .058, .018 + open * .008);
    mouth.position.set(mouthShift, -.145 - open * .008, .303);
    mouth.visible = open > .12;
    tongue.position.set(mouthShift, -.18, .35);
    tongue.visible = open > .5;
    const cornerL = -.14 + smile * .035 - smirk * .018;
    const cornerR = -.14 + smile * .035 + smirk * .018;
    const centerY = -.15 - smile * .05;
    const mouthXY = [
      [-.095 + mouthShift, cornerL],
      [-.065 + mouthShift, cornerL * .65 + centerY * .35],
      [mouthShift, centerY],
      [.065 + mouthShift, centerY * .35 + cornerR * .65],
      [.095 + mouthShift, cornerR]
    ];
    const curvePoints = mouthXY.map(([x, y]) => V(x, y, faceDepth(x, y, .01)));
    smileTube = updateTube(smileTube, curvePoints, .006, dark, headPivot, 24, 8);
    smileTube.visible = open < .18;
    return { root, pose: p, expression: expr };
  }

  evaluate(0, { pose: 'idle', expression: 'neutral' });
  return { root, evaluate, poses, expressions };
}
