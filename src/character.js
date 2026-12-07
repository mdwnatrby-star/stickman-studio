import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const faceDepth = (x, y, lift = .008) => .32 * Math.sqrt(Math.max(.03, 1 - (x / .34) ** 2 - (y / .31) ** 2)) + lift;
const TAU = Math.PI * 2;

export const poses = Object.freeze({
  idle: { shoulders: [[-.08, -.05], [.08, .05]], elbows: [.14, .12], hips: [[-.06, -.04], [.06, .04]], knees: [.08, .08], lean: 0, twist: 0, head: [0, 0, 0], weight: 0 },
  point: { shoulders: [[-.08, .04], [-2.05, .24]], elbows: [.13, .10], hips: [[-.08, -.12], [.09, .05]], knees: [.05, .16], lean: -.03, twist: .08, head: [.04, -.03, 0], weight: .78 },
  thinking: { shoulders: [[-.06, -.12], [-2.69, .58]], elbows: [.16, -2.78], hips: [[-.06, -.05], [.06, .04]], knees: [.08, .08], lean: .035, twist: -.08, head: [-.04, .1, -.025], weight: -.08 },
  shrug: { shoulders: [[-1.85, -.10], [-1.85, .10]], elbows: [.90, .90], hips: [[-.07, -.08], [.07, .08]], knees: [.07, .07], lean: -.02, twist: 0, head: [0, 0, .035], weight: 0 },
  'walk-contact': { shoulders: [[-.48, -.08], [.55, .08]], elbows: [.32, .26], hips: [[-.32, -.05], [.30, .05]], knees: [.20, .55], lean: -.08, twist: .04, head: [0, 0, 0], weight: .18 },
  'leaning-forward-curious': { shoulders: [[-.10, -.05], [.08, .05]], elbows: [.20, .20], hips: [[-.10, -.04], [.10, .04]], knees: [.10, .10], lean: -.22, twist: 0, head: [-.08, .02, 0], weight: 0 }
});

export const expressions = Object.freeze({
  neutral: { smile: .02, open: 0, mouthWidth: .55, brow: 0, tilt: 0, furrow: 0, eye: 1, cheek: .16 },
  happy: { smile: 1, open: .56, mouthWidth: .55, brow: .15, tilt: 0, furrow: 0, eye: .94, cheek: .3 },
  surprised: { smile: 0, open: .9, brow: 1, tilt: 0, furrow: 0, eye: 1.25, cheek: .08 },
  worried: { smile: -.75, open: .025, mouthWidth: .55, brow: .58, tilt: .62, furrow: .04, eye: 1.08, cheek: .12 },
  thinking: { smile: -.04, open: 0, mouthWidth: .55, brow: .06, browAsym: [.54, -.48], mouthShift: .035, eye: .96, cheek: .12 },
  sly: { smile: .78, open: 0, mouthWidth: .55, brow: .06, browAsym: [-.28, .22], mouthShift: .028, eye: .56, cheek: .16 }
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

function sweptTubeGeometry(curve, radius, tubular, radial, taper = 0) {
  const frames = curve.computeFrenetFrames(tubular, false);
  const positions = [], indices = [];
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    const center = curve.getPointAt(t);
    const r = radius * (1 - taper * Math.pow(Math.abs(2 * t - 1), 2));
    for (let j = 0; j < radial; j++) {
      const angle = j / radial * TAU;
      const point = center.clone()
        .addScaledVector(frames.normals[i], Math.cos(angle) * r)
        .addScaledVector(frames.binormals[i], Math.sin(angle) * r);
      positions.push(point.x, point.y, point.z);
    }
  }
  for (let i = 0; i < tubular; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + (j + 1) % radial;
    const c = (i + 1) * radial + j, d = (i + 1) * radial + (j + 1) % radial;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function roundedTube(points, radius, material, parent, tubular = 32, radial = 8, taper = .35) {
  const curve = new THREE.CatmullRomCurve3(points);
  const group = new THREE.Group();
  mesh(sweptTubeGeometry(curve, radius, tubular, radial, taper), material, group, false);
  const capRadius = radius * (1 - taper);
  for (const t of [0, 1]) {
    const cap = mesh(new THREE.SphereGeometry(capRadius, 10, 8), material, group, false);
    cap.position.copy(curve.getPointAt(t));
  }
  parent.add(group);
  return group;
}

function updateRoundedTube(old, points, radius, material, parent, tubular = 32, radial = 8, taper = .35) {
  if (old) {
    parent.remove(old);
    old.traverse(child => { if (child.isMesh) child.geometry.dispose(); });
  }
  return roundedTube(points, radius, material, parent, tubular, radial, taper);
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
  // Lower radial resolution keeps the hidden pointing-index variant inside the same hand triangle budget.
  return gradientLathe([[0, -.5], [.009, -.495], [.014, -.47], [.016, -.38], [.015, .30], [.012, .44], [.007, .49], [0, .5]], 16);
}

function palmGeometry() {
  return gradientSphere(sphereGeometry(.046, .052, .029, 18, 12));
}

function tongueCavityGeometry(smile, open, baseY, mouthWidth, shift) {
  const positions = [], indices = [];
  const halfWidth = mouthWidth * .5, extent = .27;
  const curveDepth = .12 * mouthWidth, openDepth = open * (.28 / .6) * mouthWidth;
  const samples = 20;
  for (let i = 0; i <= samples; i++) {
    const t = -extent + 2 * extent * i / samples;
    const x = t * halfWidth;
    const lowerY = baseY + smile * curveDepth * t * t - openDepth * (1 - t * t) + .001;
    const cap = Math.sqrt(Math.max(0, 1 - (t / extent) ** 2));
    const upperY = lowerY + .022 * cap;
    positions.push(x, upperY, faceDepth(x + shift, upperY, .01));
    positions.push(x, lowerY, faceDepth(x + shift, lowerY, .01));
  }
  for (let i = 0; i < samples; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function shadeMouthGeometry(geometry) {
  const position = geometry.attributes.position;
  const upper = new THREE.Color(0x421526), lower = new THREE.Color(0x762a42);
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const mix = clamp((1 - position.getY(i)) * .5, 0, 1);
    const color = upper.clone().lerp(lower, mix);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function mouthFillGeometry(smile, open, baseY, mouthWidth, shift) {
  const positions = [], colors = [], indices = [];
  const halfWidth = mouthWidth * .5;
  const curveDepth = .12 * mouthWidth;
  const openDepth = open * (.28 / .6) * mouthWidth;
  const upper = new THREE.Color(0x421526), lower = new THREE.Color(0x762a42);
  for (let i = 0; i < 40; i++) {
    const t = -1 + 2 * i / 39;
    const x = t * halfWidth;
    const faceX = x + shift;
    const upperY = baseY + smile * curveDepth * (t * t);
    const lowerY = upperY - openDepth * (1 - t * t);
    positions.push(x, upperY, faceDepth(faceX, upperY, .004));
    positions.push(x, lowerY, faceDepth(faceX, lowerY, .004));
    colors.push(upper.r, upper.g, upper.b, lower.r, lower.g, lower.b);
  }
  for (let i = 0; i < 39; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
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
  const mouthMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x1b0309, emissiveIntensity: .18, roughness: .38, clearcoat: .28 });
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0x421526, roughness: .38, clearcoat: .28 });
  const tongueMat = new THREE.MeshPhysicalMaterial({ color: 0xf17c91, roughness: .28, clearcoat: .35, sheen: .4 });

  const torsoGeometry = weldGeometry(gradientLathe([[0, -.39], [.077, -.39], [.121, -.34], [.124, -.24], [.094, -.04], [.091, .13], [.113, .30], [.118, .36], [.083, .41], [0, .41]], 72));
  const torso = mesh(torsoGeometry, skin, rig);
  torso.position.y = 1.43;
  const pelvis = mesh(gradientSphere(sphereGeometry(.135, .125, .12, 48, 32)), skin, rig);
  pelvis.position.set(0, 1.14, 0);
  const neck = mesh(gradientLathe([[0, -.11], [.10, -.11], [.112, -.07], [.112, .025], [.103, .075], [.073, .11], [0, .11]], 56), skin, rig);
  neck.position.set(0, 1.88, 0);
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.20, 0);
  rig.add(headPivot);
  const head = mesh(gradientSphere(sphereGeometry(.34, .31, .32, 64, 48)), skin, headPivot);

  const collar = mesh(new THREE.TorusGeometry(.085, .03, 12, 48), accentMat, rig);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.81, 0);
  const hemBand = mesh(new THREE.TorusGeometry(.062, .036, 12, 64), accentMat, rig);
  hemBand.rotation.x = Math.PI / 2;
  hemBand.position.set(0, 1.56, 0);

  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfffbf6, roughness: .19, clearcoat: .5 });
  const eyes = [];
  const brows = [];
  const browKeys = [null, null];
  const blushes = [];
  const browMat = new THREE.MeshPhysicalMaterial({ color: 0x2a1f24, roughness: .42, clearcoat: .12 });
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
    const lidColor = new THREE.Color(body).multiplyScalar(.88);
    const lidMat = new THREE.MeshPhysicalMaterial({ color: lidColor, roughness: .48, clearcoat: .08 });
    const lidXY = [[-.086, .015], [-.068, .05], [-.043, .073], [0, .084], [.043, .073], [.068, .05], [.086, .015]];
    const lidPoints = lidXY.map(([x, y]) => {
      const z = .034 * Math.sqrt(Math.max(.02, 1 - (x / .09) ** 2 - (y / .093) ** 2)) + .002;
      return V(x, y, z);
    });
    tube(lidPoints, .0065, lidMat, eyeRoot, 32, 6);
    const cheekMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .18, depthWrite: false });
    const cheek = mesh(sphereGeometry(.075, .027, .008, 16, 12), cheekMat, headPivot, false);
    cheek.position.set(side * .22, -.105, faceDepth(side * .22, -.105, .012));
    const initialBrow = [[side * .06, .16], [side * .11, .195], [side * .17, .20], [side * .22, .17], [side * .26, .16]];
    const brow = roundedTube(initialBrow.map(([x, y]) => V(x, y, faceDepth(x, y, .014))), .019, browMat, headPivot, 32, 8, .35);
    eyes.push({ eyeRoot, sclera, iris, glintA, glintB, side });
    brows.push(brow);
    blushes.push(cheek);
  }
  const mouth = mesh(new THREE.BufferGeometry(), mouthMat, headPivot, false);
  mouth.visible = false;
  const ovalMouthGeometry = shadeMouthGeometry(new THREE.SphereGeometry(1, 32, 24));
  const tongue = mesh(new THREE.BufferGeometry(), tongueMat, headPivot, false);
  tongue.visible = false;
  let smileTube;
  let smileTubeKey = null;
  let mouthFillKey = null;
  let tongueGeometryKey = null;
  const nose = mesh(gradientSphere(sphereGeometry(.019, .024, .026, 16, 12)), skin, headPivot, false);
  nose.position.set(0, -.015, .313);

  const makeJoint = (r, position, parent = rig) => {
    const j = mesh(gradientSphere(new THREE.SphereGeometry(r, 32, 24)), skin, parent);
    j.position.copy(position);
    return j;
  };
  makeJoint(.066, V(-.13, 1.82, 0));
  makeJoint(.066, V(.13, 1.82, 0));
  const elbows = [makeJoint(.046, V()), makeJoint(.046, V())];
  const wrists = [makeJoint(.034, V()), makeJoint(.034, V())];
  const hips = [makeJoint(.080, V(-.065, 1.14, 0)), makeJoint(.080, V(.065, 1.14, 0))];
  const knees = [makeJoint(.054, V()), makeJoint(.054, V())];
  const ankles = [makeJoint(.037, V()), makeJoint(.037, V())];
  const armUpper = [], armLower = [], legUpper = [], legLower = [], hands = [], shoes = [], soles = [];
  const armGeo = limbGeometry(.049, .036);
  const foreGeo = limbGeometry(.036, .027);
  const thighGeo = limbGeometry(.066, .045);
  const shinGeo = limbGeometry(.045, .031);
  const fingerSegmentGeo = gradientSphere(new THREE.CapsuleGeometry(.0085, .024, 2, 6));
  const thumbGeo = gradientSphere(new THREE.CapsuleGeometry(.011, .024, 2, 6));
  for (let i = 0; i < 2; i++) {
    armUpper.push(mesh(armGeo, skin, rig));
    armLower.push(mesh(foreGeo, skin, rig));
    legUpper.push(mesh(thighGeo, skin, rig));
    legLower.push(mesh(shinGeo, skin, rig));
    const hand = new THREE.Group(); rig.add(hand);
    hand.scale.setScalar(1.4);
    const palmPiece = palmGeometry();
    palmPiece.translate(0, .012, .004);
    const fingerXs = [-.036, -.012, .012, .036];
    const fingerSplay = [.20, .06, -.06, -.20];
    const fingerCurl = [-.82, -.62, .62, .82];
    const fingerPieces = [];
    for (let fingerIndex = 0; fingerIndex < 4; fingerIndex++) {
      const digit = new THREE.Group();
      digit.position.set(fingerXs[fingerIndex], .048, .014);
      digit.rotation.z = fingerSplay[fingerIndex];
      digit.updateMatrix();
      const proximal = fingerSegmentGeo.clone();
      proximal.applyMatrix4(digit.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, .016, 0)));
      fingerPieces.push(proximal);
      const distal = fingerSegmentGeo.clone();
      const distalTransform = digit.matrix.clone()
        .multiply(new THREE.Matrix4().makeTranslation(-Math.sign(fingerXs[fingerIndex]) * .004, .039, .004))
        .multiply(new THREE.Matrix4().makeRotationZ(fingerCurl[fingerIndex]));
      distal.applyMatrix4(distalTransform);
      fingerPieces.push(distal);
    }
    fingerPieces.push(palmPiece);
    const thumbPiece = thumbGeo.clone();
    const thumbRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, i === 0 ? -.82 : .82));
    thumbPiece.applyMatrix4(new THREE.Matrix4().compose(
      V(i === 0 ? .047 : -.047, .006, .020),
      thumbRotation,
      V(1, 1, 1)
    ));
    fingerPieces.push(thumbPiece);
    const skinDigitsGeo = BufferGeometryUtils.mergeGeometries(fingerPieces, false);
    for (const piece of fingerPieces) piece.dispose();
    const skinDigits = mesh(skinDigitsGeo, skin, hand, false);
    skinDigits.receiveShadow = false;
    const pointer = mesh(fingerGeometry(), skin, hand);
    pointer.scale.set(1, .17, 1);
    pointer.position.set(.018, .14, .014);
    pointer.visible = false;
    const tip = mesh(gradientSphere(new THREE.SphereGeometry(.009, 10, 8)), skin, hand);
    tip.position.set(.018, .225, .014);
    tip.visible = false;
    const knuckle = mesh(gradientSphere(sphereGeometry(.020, .024, .020, 16, 12)), skin, hand);
    knuckle.position.set(.018, .052, .018);
    knuckle.visible = false;
    let handTriangles = 0;
    hand.traverse(object => {
      if (object.isMesh) handTriangles += object.geometry.index ? object.geometry.index.count / 3 : object.geometry.attributes.position.count / 3;
    });
    hand.userData.triangleCount = handTriangles;
    if (handTriangles > 2500) throw new Error(`Hand geometry uses ${handTriangles} triangles; budget is 2500`);
    hands.push(hand);
    hands[i].userData.pointer = pointer;
    hands[i].userData.tip = tip;
    hands[i].userData.knuckle = knuckle;
    const shoe = new THREE.Group(); rig.add(shoe);
    const upper = mesh(gradientSphere(sphereGeometry(.125, .075, .18, 22, 14)), skin, shoe);
    upper.position.set(0, .042, .055);
    const sole = mesh(new THREE.SphereGeometry(1, 22, 14), soleMat, shoe);
    sole.scale.set(.128, .026, .185);
    sole.position.set(0, -.005, .056);
    shoes.push(shoe); soles.push(sole);
  }
  const shadowPixels = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const radius = Math.hypot((x + .5 - 32) / 32, (y + .5 - 32) / 32);
    const alpha = Math.round(110 * Math.pow(Math.max(0, 1 - radius), 2.2));
    const offset = (y * 64 + x) * 4;
    shadowPixels[offset] = 10; shadowPixels[offset + 1] = 14; shadowPixels[offset + 2] = 39; shadowPixels[offset + 3] = alpha;
  }
  const shadowTexture = new THREE.DataTexture(shadowPixels, 64, 64, THREE.RGBAFormat);
  shadowTexture.minFilter = THREE.LinearFilter; shadowTexture.magFilter = THREE.LinearFilter; shadowTexture.needsUpdate = true;
  const contactGroup = new THREE.Group(); root.add(contactGroup);
  const contactBlobs = [];
  for (let i = 0; i < 2; i++) {
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x252e62, map: shadowTexture, transparent: true, opacity: .58, depthWrite: false, toneMapped: false });
    const blob = mesh(new THREE.CircleGeometry(1, 32), shadowMat, contactGroup, false);
    blob.rotation.x = -Math.PI / 2;
    blob.scale.set(.19, .28, 1);
    blob.position.y = -.006;
    contactBlobs.push(blob);
  }
  // Limb endpoints are recalculated from joint angles, so every pose stays connected.
  const upperLength = .50, foreLength = .46, thighLength = .55, shinLength = .52;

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
  function limbDirection(baseX, baseZ, bend) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(baseX, 0, baseZ, 'XYZ'));
    const localDirection = V(0, -Math.cos(bend), Math.sin(bend));
    return localDirection.applyQuaternion(q).normalize();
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

    const shoulderPts = [V(-.13, 1.82, 0), V(.13, 1.82, 0)];
    const armLag = .012 * Math.sin(time * 1.35) + .018 * Math.exp(-4 * Math.max(time, 0)) * Math.sin(7 * time);
    for (let i = 0; i < 2; i++) {
      const s = shoulderPts[i];
      const shoulderX = p.shoulders[i][0] + armLag * (i === 0 ? -1 : 1);
      const upperDir = limbDirection(shoulderX, p.shoulders[i][1], 0);
      const elbow = s.clone().addScaledVector(upperDir, upperLength);
      const foreDir = limbDirection(shoulderX, p.shoulders[i][1], p.elbows[i]);
      const wrist = elbow.clone().addScaledVector(foreDir, foreLength);
      elbows[i].position.copy(elbow); wrists[i].position.copy(wrist);
      placeSegment(armUpper[i], s, elbow); placeSegment(armLower[i], elbow, wrist);
      hands[i].position.copy(wrist);
      if (state.pose === 'thinking' && i === 1) hands[i].position.add(V(0, .08, .04));
      hands[i].quaternion.setFromUnitVectors(V(0, 1, 0), foreDir);
      const pointing = state.pose === 'point' && i === 1;
      const reaching = state.reach === true && i === 1;
      hands[i].userData.pointer.visible = pointing || reaching;
      hands[i].userData.pointer.scale.set(1, reaching ? .08 : .17, 1);
      hands[i].userData.tip.visible = pointing || reaching;
      hands[i].userData.tip.position.y = reaching ? .13 : .225;
      hands[i].userData.knuckle.visible = pointing || reaching;

      const hip = V(i === 0 ? -.065 : .065, 1.14, 0);
      hips[i].position.copy(hip);
      const thighDir = limbDirection(p.hips[i][0], p.hips[i][1], 0);
      const knee = hip.clone().addScaledVector(thighDir, thighLength);
      const shinDir = limbDirection(p.hips[i][0], p.hips[i][1], p.knees[i]);
      const ankle = knee.clone().addScaledVector(shinDir, shinLength);
      knees[i].position.copy(knee); ankles[i].position.copy(ankle);
      placeSegment(legUpper[i], hip, knee); placeSegment(legLower[i], knee, ankle);
      shoes[i].position.copy(ankle); shoes[i].position.y = Math.max(.020, shoes[i].position.y - .054);
      shoes[i].rotation.y = i === 0 ? .04 : -.04;
      soles[i].position.y = -.005;
      const footWorld = shoes[i].getWorldPosition(V());
      const footLocal = root.worldToLocal(footWorld);
      contactBlobs[i].position.set(footLocal.x, -.006, footLocal.z);
    }
    // Head has a small analytic spring lag, with an eight-percent overshoot term.
    const spring = Math.exp(-5.5 * Math.max(time, 0)) * Math.cos(8 * time);
    headPivot.rotation.set(p.head[0] - p.lean * .08 * (1 + spring), p.head[1] + Math.sin(time * .67) * .016, p.head[2] + p.lean * .025);

    const expr = resolveExpression(state.expression);
    let blink = 0;
    const activeBlinkTimes = state.blinkTimes ?? blinkTimes;
    for (const b of activeBlinkTimes) {
      const distance = Math.abs(time - b);
      if (state.blinkTimes) {
        const closedHalfWidth = 1 / 15;
        const fadeEnd = .14;
        const amount = distance <= closedHalfWidth + 1e-6
          ? 1
          : distance < fadeEnd ? (fadeEnd - distance) / (fadeEnd - closedHalfWidth) : 0;
        blink = Math.max(blink, amount);
      } else {
        blink = Math.max(blink, Math.max(0, 1 - distance / .105));
      }
    }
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
    for (let i = 0; i < brows.length; i++) {
      const side = i === 0 ? -1 : 1;
      const lift = (expr.brow ?? 0) + (expr.browAsym?.[i] ?? 0);
      const tilt = expr.tilt ?? 0, furrow = expr.furrow ?? 0;
      const innerY = .16 + lift * .07 + Math.abs(tilt) * .05 - furrow * .025;
      const outerY = .16 + lift * .07 - Math.abs(tilt) * .065;
      const browXY = [[side * .06, innerY], [side * .11, innerY + .035], [side * .17, (innerY + outerY) * .5 + .025], [side * .22, outerY + .01], [side * .26, outerY]];
      const browKey = `${innerY}:${outerY}:${lift}`;
      if (browKey !== browKeys[i]) {
        const points = browXY.map(([x, y]) => V(x, y, faceDepth(x, y, .014)));
        brows[i] = updateRoundedTube(brows[i], points, .019 + Math.max(0, lift) * .002, browMat, headPivot, 32, 8, .35);
        browKeys[i] = browKey;
      }
      const cheekLift = Math.max(0, ((expr.smile ?? 0) - .5) * .22);
      blushes[i].scale.set(1 + cheekLift, 1 + cheekLift, 1);
      blushes[i].material.opacity = expr.cheek ?? .16;
    }
    const smile = clamp(expr.smile ?? 0, -1, 1), open = clamp(expr.open ?? 0, 0, 1);
    const mouthShift = expr.mouthShift ?? 0;
    const headRadius = .34;
    const eyeCenterDistance = Math.abs(eyes[1].eyeRoot.position.x - eyes[0].eyeRoot.position.x);
    const mouthWidth = 1.1 * eyeCenterDistance;
    const halfWidth = mouthWidth * .5;
    const eyeCenterY = .025, chinY = -.31;
    const baseY = expr.mouthBaseY ?? eyeCenterY + (chinY - eyeCenterY) * .55;
    const curveDepth = .12 * mouthWidth;
    const curvePoints = [];
    for (let i = 0; i < 40; i++) {
      const t = -1 + 2 * i / 39;
      const x = t * halfWidth;
      const y = baseY + smile * curveDepth * (t * t);
      curvePoints.push(V(x, y, faceDepth(x + mouthShift, y, .014)));
    }
    const smileTubeNextKey = `${smile}:${mouthWidth}:${baseY}:${mouthShift}`;
    if (smileTubeNextKey !== smileTubeKey) {
      smileTube = updateTube(smileTube, curvePoints, .012 * headRadius, lipMat, headPivot, 40, 8);
      smileTube.position.x = mouthShift;
      smileTubeKey = smileTubeNextKey;
    }
    smileTube.visible = open <= .1 || smile > .5;
    const mouthKey = `${smile}:${open}:${mouthWidth}:${baseY}:${mouthShift}`;
    if (open > .1) {
      const isHappyOpen = smile > .5;
      if (mouthKey !== mouthFillKey) {
        if (mouth.geometry !== ovalMouthGeometry) mouth.geometry.dispose();
        mouth.geometry = isHappyOpen
          ? mouthFillGeometry(smile, open, baseY, mouthWidth, mouthShift)
          : ovalMouthGeometry;
        mouthFillKey = mouthKey;
      }
      const ovalRadius = mouthWidth * .175;
      const ovalY = baseY;
      mouth.position.set(mouthShift, ovalY, isHappyOpen ? 0 : faceDepth(mouthShift, ovalY, .008));
      mouth.scale.set(isHappyOpen ? 1 : ovalRadius, isHappyOpen ? 1 : ovalRadius, .012);
      mouth.visible = true;
    } else {
      mouth.visible = false;
    }
    const openSmile = open > .1 && smile > .5;
    if (openSmile) {
      if (mouthKey !== tongueGeometryKey) {
        tongue.geometry.dispose();
        tongue.geometry = tongueCavityGeometry(smile, open, baseY, mouthWidth, mouthShift);
        tongueGeometryKey = mouthKey;
      }
      tongue.position.x = mouthShift;
      tongue.visible = mouth.visible;
    } else {
      tongue.visible = false;
    }
    return { root, pose: p, expression: expr };
  }

  evaluate(0, { pose: 'idle', expression: 'neutral' });
  return { root, evaluate, poses, expressions, hands };
}
