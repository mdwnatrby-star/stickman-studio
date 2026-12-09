import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = value => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };

// World-unit adult proportions: 2.00 units from outsole to hair crown.
export const CHARACTER_DESIGN = Object.freeze({
  totalHeight: 2.00,
  headHeight: .255,
  headWidth: .205,
  shoulderWidth: .400,
  waistWidth: .245,
  hipWidth: .285,
  shoulderY: 1.48,
  shirtHemY: .835,
  hipY: .905,
  kneeY: .455,
  ankleY: .020,
  upperArmLength: .395,
  forearmLength: .365,
  upperLegLength: .435,
  lowerLegLength: .465,
  palmLength: .105,
  fingerLength: .078
});

export const poses = Object.freeze({
  idle: { shoulders: [[-.06, -.11], [.06, .11]], elbows: [.10, -.08], hips: [[-.025, -.015], [.025, .015]], knees: [.16, .16], lean: 0, twist: 0, head: [0, 0, 0], weight: 0 },
  point: { shoulders: [[-.08, .04], [-1.62, .22]], elbows: [.12, .12], hips: [[-.08, -.08], [.08, .05]], knees: [.08, .19], lean: -.02, twist: .06, head: [.02, -.025, 0], weight: .45 },
  thinking: { shoulders: [[-.06, -.12], [-2.45, .45]], elbows: [.16, -2.35], hips: [[-.025, -.015], [.025, .015]], knees: [.16, .16], lean: .025, twist: -.06, head: [-.025, .08, -.02], weight: -.04 },
  shrug: { shoulders: [[-1.35, -.12], [-1.35, .12]], elbows: [.65, .65], hips: [[-.03, -.04], [.03, .04]], knees: [.12, .12], lean: -.015, twist: 0, head: [0, 0, .025], weight: 0 },
  'walk-contact': { shoulders: [[-.34, -.08], [.38, .08]], elbows: [.25, .20], hips: [[-.27, -.05], [.27, .05]], knees: [.24, .48], lean: -.06, twist: .04, head: [0, 0, 0], weight: .18 },
  'leaning-forward-curious': { shoulders: [[-.10, -.05], [.08, .05]], elbows: [.20, .20], hips: [[-.08, -.04], [.08, .04]], knees: [.12, .12], lean: -.18, twist: 0, head: [-.06, .02, 0], weight: 0 }
});

export const expressions = Object.freeze({
  neutral: { smile: .02, open: 0, mouthWidth: .48, brow: 0, tilt: 0, furrow: 0, eye: 1, cheek: .08 },
  happy: { smile: .72, open: .34, mouthWidth: .50, brow: .06, tilt: 0, furrow: 0, eye: .92, cheek: .14 },
  surprised: { smile: 0, open: .58, mouthWidth: .40, brow: .8, tilt: 0, furrow: 0, eye: 1.08, cheek: .04 },
  worried: { smile: -.45, open: .02, mouthWidth: .47, brow: .42, tilt: .36, furrow: .08, eye: 1.02, cheek: .06 },
  thinking: { smile: -.04, open: 0, mouthWidth: .45, brow: .04, browAsym: [.34, -.28], mouthShift: .02, eye: .96, cheek: .05 },
  sly: { smile: .48, open: 0, mouthWidth: .45, brow: .08, browAsym: [-.16, .14], mouthShift: .018, eye: .76, cheek: .08 }
});

function fabricTexture() {
  const width = 32, height = 32, data = new Uint8Array(width * height * 4);
  let state = 0x34ac12;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    const weave = ((x % 4 === 0) !== (y % 4 === 0)) ? 13 : -9;
    const value = clamp(142 + weave + (state >>> 28) - 7, 0, 255);
    const offset = (y * width + x) * 4;
    data[offset] = data[offset + 1] = data[offset + 2] = value;
    data[offset + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  texture.repeat.set(5, 5);
  return texture;
}

const weave = fabricTexture();
function cloth(name, color, bumpScale = .004) {
  const material = new THREE.MeshStandardMaterial({
    name, color, roughness: .88, metalness: 0, bumpMap: weave, bumpScale,
    side: THREE.DoubleSide
  });
  return material;
}
function skinMaterial(color = 0xc88f70) {
  return new THREE.MeshStandardMaterial({ name: 'exposed-skin-only', color, roughness: .68, metalness: 0 });
}
function standard(color, name, roughness = .72) {
  return new THREE.MeshStandardMaterial({ name, color, roughness, metalness: 0 });
}
function makeMesh(geometry, material, parent, name, labels = {}) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.userData = { ...object.userData, ...labels };
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function sphere(parent, name, material, scale, position, labels = {}) {
  const object = makeMesh(new THREE.SphereGeometry(1, 28, 20), material, parent, name, labels);
  object.scale.set(...scale);
  object.position.set(...position);
  return object;
}
function segment(object, start, end) {
  const direction = end.clone().sub(start);
  object.position.copy(start).addScaledVector(direction, .5);
  object.quaternion.setFromUnitVectors(V(0, 1, 0), direction.clone().normalize());
  object.scale.y = direction.length();
}
function makeSegment(parent, name, geometry, material, garment, part) {
  return makeMesh(geometry, material, parent, name, { garment, garmentPart: part, covers: part });
}
function shapeTriangle(parent, name, material, points, labels = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) shape.lineTo(point[0], point[1]);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  const mesh = makeMesh(geometry, material, parent, name, labels);
  mesh.position.z = points[0][2] ?? .12;
  return mesh;
}
function limbDirection(baseX, baseZ, bend, baseY = 0) {
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(baseX, baseY, baseZ, 'XYZ'));
  return V(0, -Math.cos(bend), Math.sin(bend)).applyQuaternion(rotation).normalize();
}

function solveArmTarget(target, shoulder, initial) {
  const endpoint = values => shoulder.clone()
    .addScaledVector(limbDirection(values[0], values[1], 0, values[2]), CHARACTER_DESIGN.upperArmLength)
    .addScaledVector(limbDirection(values[0], values[1], values[3], values[2]), CHARACTER_DESIGN.forearmLength);
  const solveLinear = (matrix, vector) => {
    const size = vector.length;
    const augmented = matrix.map((row, index) => [...row, vector[index]]);
    for (let column = 0; column < size; column++) {
      let pivot = column;
      for (let row = column + 1; row < size; row++) if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) pivot = row;
      if (Math.abs(augmented[pivot][column]) < 1e-10) return null;
      [augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]];
      const scale = augmented[column][column];
      for (let j = column; j <= size; j++) augmented[column][j] /= scale;
      for (let row = 0; row < size; row++) if (row !== column) {
        const factor = augmented[row][column];
        for (let j = column; j <= size; j++) augmented[row][j] -= factor * augmented[column][j];
      }
    }
    return augmented.map(row => row[size]);
  };
  const original = [...initial.slice(0, 2), initial[2] ?? 0, initial[3] ?? 0];
  const starts = [original, [0, 0, 0, 0], [.7, .8, .4, 1.2], [-.7, .8, -.4, -1.2], [.7, -.8, .4, -1.2], [-.7, -.8, -.4, 1.2], [1.4, .4, .8, -1.8], [-1.4, .4, -.8, 1.8]];
  let best = original.slice(), bestError = endpoint(best).distanceToSquared(target);
  for (const start of starts) {
    const angles = start.slice();
    for (let iteration = 0; iteration < 28; iteration++) {
      const current = endpoint(angles);
      const residual = target.clone().sub(current);
      if (residual.length() < .004) break;
      const epsilon = 1e-4;
      const jacobian = angles.map((_, axis) => {
        const perturbed = angles.slice(); perturbed[axis] += epsilon;
        return endpoint(perturbed).sub(current).multiplyScalar(1 / epsilon);
      });
      const normal = angles.map((_, i) => angles.map((__, j) => jacobian[i].dot(jacobian[j]) + (i === j ? .00002 : 0)));
      const step = solveLinear(normal, jacobian.map(vector => vector.dot(residual)));
      if (!step) break;
      const before = residual.lengthSq();
      let accepted = false;
      for (const damping of [1, .5, .25, .125, .0625]) {
        const candidate = angles.map((value, index) => clamp(value + step[index] * damping, -2.9, 2.9));
        if (endpoint(candidate).distanceToSquared(target) < before) {
          for (let index = 0; index < angles.length; index++) angles[index] = candidate[index];
          accepted = true; break;
        }
      }
      if (!accepted) break;
    }
    const error = endpoint(angles).distanceToSquared(target);
    if (error < bestError) { best = angles; bestError = error; }
    if (bestError < .000016) break;
  }
  return best;
}

function clonePose(pose) {
  return {
    shoulders: pose.shoulders.map(pair => pair.slice()),
    elbows: pose.elbows.slice(),
    hips: pose.hips.map(pair => pair.slice()),
    knees: pose.knees.slice(),
    head: pose.head.slice(),
    lean: pose.lean ?? 0, twist: pose.twist ?? 0, weight: pose.weight ?? 0
  };
}
function resolvePose(pose) { return typeof pose === 'string' ? (poses[pose] ?? poses.idle) : (pose ?? poses.idle); }
function resolveExpression(expression) { return typeof expression === 'string' ? (expressions[expression] ?? expressions.neutral) : (expression ?? expressions.neutral); }
function blendPoses(a, b, amount) {
  const result = clonePose(a);
  for (const key of ['shoulders', 'hips']) result[key] = a[key].map((pair, i) => pair.map((value, j) => THREE.MathUtils.lerp(value, b[key][i][j], amount)));
  for (const key of ['elbows', 'knees', 'head']) result[key] = a[key].map((value, i) => THREE.MathUtils.lerp(value, b[key][i], amount));
  for (const key of ['lean', 'twist', 'weight']) result[key] = THREE.MathUtils.lerp(a[key] ?? 0, b[key] ?? 0, amount);
  return result;
}

export function createCharacter({ body = 0xc88f70, accent = 0x78a69d, seed = 1 } = {}) {
  const root = new THREE.Group();
  root.name = 'AdultStickman';
  root.userData.design = 'adult-stickman-001';
  root.userData.proportions = { ...CHARACTER_DESIGN };
  const rig = new THREE.Group(); rig.name = 'clothed articulated rig'; root.add(rig);
  const materials = {
    skin: skinMaterial(body),
    shirt: cloth('shirt-fabric-ink-teal', 0x17343a),
    shirtStitch: standard(0x47716f, 'shirt-seam-thread', .9),
    collar: cloth('shirt-collar-fabric', 0x285058),
    trousers: cloth('trouser-fabric-charcoal', 0x30373a),
    trouserSeam: standard(0x59605e, 'trouser-seam-thread', .92),
    hair: standard(0x302722, 'espresso-graphite-hair', .78),
    hairHighlight: standard(0x49382e, 'hair-strand-highlight', .80),
    shoe: standard(0x604334, 'muted-umber-leather', .66),
    shoePanel: standard(0x795743, 'shoe-panel-leather', .68),
    sole: standard(0x262524, 'dark-rubber-outsole', .92),
    eyeWhite: standard(0xf0e6d5, 'eye-ivory', .34),
    iris: standard(0x436a6c, 'iris-deep-teal', .30),
    pupil: standard(0x151d21, 'pupil-charcoal', .28),
    brow: standard(0x302722, 'espresso-brow', .78),
    mouth: standard(0x47232a, 'mouth-shadow', .68),
    lip: standard(0x874f50, 'muted-lip', .66),
    button: standard(0xc4a16a, 'matte-antique-shirt-buttons', .58)
  };
  const parts = { garments: { shirt: [], trousers: [], shoes: [], hair: [] }, exposedSkin: [], joints: [], eyes: [], brows: [], fingers: [] };
  const garmentMesh = (geometry, material, parent, name, garment, part) => {
    const object = makeMesh(geometry, material, parent, name, { garment, garmentPart: part, covers: part, fabric: garment !== 'shoes' });
    parts.garments[garment].push(object);
    return object;
  };

  // One fitted shirt torso, with a tapered waist and an overlap at the waistband.
  const shirtProfile = [
    [0, -.350], [.132, -.350], [.132, -.332], [.132, -.285], [.122, -.16], [.125, -.11], [.128, -.06],
    [.148, .105], [.170, .205], [.192, .268], [.187, .289], [.145, .300], [.105, .300], [0, .300]
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const shirtTorsoGeometry = new THREE.LatheGeometry(shirtProfile, 256);
  shirtTorsoGeometry.scale(1, 1, .76);
  shirtTorsoGeometry.computeVertexNormals();
  // The torso suppresses weave relief on its own material copy. Mutating the shared shirt
  // material here used to switch bump off for every other shirt part (sleeves, cuffs, hem).
  const shirtTorsoMaterial = materials.shirt.clone();
  shirtTorsoMaterial.name = 'shirt-fabric-ink-teal-torso';
  shirtTorsoMaterial.bumpScale = 0;
  const shirtTorso = garmentMesh(shirtTorsoGeometry, shirtTorsoMaterial, rig, 'tailored shirt torso', 'shirt', 'torso');
  shirtTorso.position.y = 1.185; shirtTorso.castShadow = false; shirtTorso.receiveShadow = false;
  // Raised collar, shirt placket, and a continuous fitted hem binding finish the shirt.
  const hem = garmentMesh(new THREE.CylinderGeometry(.134, .134, .030, 256, 1), materials.shirt, rig, 'continuous fitted shirt hem binding', 'shirt', 'hem');
  hem.scale.z = .76; hem.position.y = .850; hem.castShadow = false; hem.receiveShadow = false;
  const collarProfile = [[.095, -.070], [.079, -.047], [.064, -.018], [.059, .008], [.059, .070], [.058, .050]]
    .map(([radius, y]) => new THREE.Vector2(radius, y));
  const collarStand = garmentMesh(new THREE.LatheGeometry(collarProfile, 40), materials.shirt, rig, 'raised narrow shirt neckline collar', 'shirt', 'collar');
  collarStand.position.set(0, 1.555, 0); collarStand.scale.z = .82;
  const collarRing = garmentMesh(new THREE.TorusGeometry(.060, .003, 6, 40), materials.shirtStitch, rig, 'fine fitted neckline seam', 'shirt', 'collar');
  collarRing.rotation.x = Math.PI / 2; collarRing.position.set(0, 1.625, 0); collarRing.scale.y = .82;
  const placket = garmentMesh(new THREE.BoxGeometry(.012, .16, .007), materials.shirtStitch, rig, 'stitched shirt placket', 'shirt', 'placket');
  placket.position.set(0, 1.355, .123);
  for (const y of [1.405, 1.355, 1.305]) {
    const button = garmentMesh(new THREE.SphereGeometry(.008, 10, 8), materials.button, rig, 'small shirt button', 'shirt', 'button');
    button.position.set(0, y, .131); button.scale.z = .42;
  }
  // Fitted waistband and shaped seat; the shirt hem overlaps them so no skin body is exposed.
  const trouserWaist = garmentMesh(new THREE.CylinderGeometry(.110, .115, .078, 256, 1), materials.trousers, rig, 'continuous trouser waistband', 'trousers', 'waistband');
  trouserWaist.scale.z = .72; trouserWaist.position.set(0, .8485, 0); trouserWaist.castShadow = false; trouserWaist.receiveShadow = false;
  const seatGeometry = new THREE.LatheGeometry([[.085, -.025], [.085, -.018], [.090, -.006], [.100, .012], [.115, .040], [0, .040]].map(([radius, y]) => new THREE.Vector2(radius, y)), 48);
  seatGeometry.scale(1, 1, .78);
  const seat = garmentMesh(seatGeometry, materials.trousers.clone(), rig, 'shaped trouser seat', 'trousers', 'seat');
  seat.material.color.multiplyScalar(.72);
  seat.position.set(0, .795, -.004); seat.castShadow = false; seat.receiveShadow = false;
  const flyCurve = new THREE.CatmullRomCurve3([V(0, .833, .090), V(0, .817, .084), V(0, .800, .077), V(0, .783, .070)]);
  const fly = garmentMesh(new THREE.TubeGeometry(flyCurve, 16, .0015, 5, false), materials.trouserSeam, rig, 'curved trouser fly seam', 'trousers', 'seam');
  fly.castShadow = false;

  // Small exposed neck transitions from collar to jaw; no bare torso/limb skin meshes are created.
  const neck = makeMesh(new THREE.CylinderGeometry(.038, .046, .18, 24), materials.skin, rig, 'short tapered exposed neck above the shirt neckline', { exposedSkin: true, allowedSkin: 'neck' });
  neck.position.set(0, 1.65, 0); neck.scale.z = .82; parts.exposedSkin.push(neck);

  // Compact adult head; skin is restricted to face and ears. The swept side-part breaks the bald circle in profile.
  const headPivot = new THREE.Group(); headPivot.name = 'small adult head pivot'; headPivot.position.set(0, 1.80, 0); rig.add(headPivot);
  const head = sphere(headPivot, 'matte face and head', materials.skin, [.1025, .1275, .095], [0, 0, 0], { exposedSkin: true, allowedSkin: 'face' });
  parts.exposedSkin.push(head);
  for (const side of [-1, 1]) {
    const ear = sphere(headPivot, side < 0 ? 'left ear' : 'right ear', materials.skin, [.011, .022, .015], [side * .089, -.005, 0], { exposedSkin: true, allowedSkin: 'ear' });
    parts.exposedSkin.push(ear);
  }
  const hairCapGeometry = new THREE.BufferGeometry();
  const hairPositions = [], hairUvs = [], hairIndices = [];
  const hairAzimuths = 64, hairRings = 20;
  for (let ring = 0; ring <= hairRings; ring++) for (let step = 0; step <= hairAzimuths; step++) {
    const phi = step / hairAzimuths * TAU;
    const theta = ring / hairRings * (Math.PI * .38 + .18 * Math.sin(phi + .40));
    hairPositions.push(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
    hairUvs.push(step / hairAzimuths, ring / hairRings);
  }
  for (let ring = 0; ring < hairRings; ring++) for (let step = 0; step < hairAzimuths; step++) {
    const a = ring * (hairAzimuths + 1) + step, b = a + hairAzimuths + 1;
    hairIndices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  hairCapGeometry.setAttribute('position', new THREE.Float32BufferAttribute(hairPositions, 3));
  hairCapGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(hairUvs, 2));
  hairCapGeometry.setIndex(hairIndices); hairCapGeometry.computeVertexNormals();
  const hairCap = garmentMesh(hairCapGeometry, materials.hair, headPivot, 'fitted swept side-part hair cap', 'hair', 'cap');
  hairCap.scale.set(.108, .120, .101); hairCap.position.set(0, .050, -.004);
  for (const [index, spec] of [[2, [-.085, .090, .007, .013, .030, .021, -.35]], [3, [.085, .090, .007, .013, .029, .021, .30]]]) {
    const [x, y, z, sx, sy, sz, rz] = spec;
    const lock = sphere(headPivot, `sculpted side-part hair lock ${index + 1}`, materials.hairHighlight, [sx, sy, sz], [x, y, z], { garment: 'hair', garmentPart: 'lock' });
    lock.rotation.z = rz; parts.garments.hair.push(lock);
  }
  // Low-contrast sculpted strands, flush to the swept top.
  for (let strand = 0; strand < 3; strand++) {
    const x = -.050 + strand * .036;
    const curve = new THREE.CatmullRomCurve3([V(x, .142, .047), V(x + .015, .154, .041), V(x + .034, .147, .023)]);
    const line = garmentMesh(new THREE.TubeGeometry(curve, 12, .0015, 5, false), materials.hairHighlight, headPivot, `hair strand ridge ${strand + 1}`, 'hair', 'strand');
    line.castShadow = false;
  }
  const partCurve = new THREE.CatmullRomCurve3([V(.015, .093, .091), V(.005, .125, .078), V(-.006, .160, .048), V(-.012, .145, -.055)]);
  const partLine = garmentMesh(new THREE.TubeGeometry(partCurve, 22, .0024, 6, false), materials.hairHighlight, headPivot, 'defined swept side-part groove', 'hair', 'part-line');
  partLine.castShadow = false;

  // Readable compact face, sized to survive a 360 px-wide phone display.
  const eyeRoots = [];
  const browObjects = [];
  const eyeWhiteMeshes = [];
  const irisMeshes = [];
  for (const side of [-1, 1]) {
    const eyeRoot = new THREE.Group(); eyeRoot.name = side < 0 ? 'left eye assembly' : 'right eye assembly';
    eyeRoot.position.set(side * .050, .006, .077); headPivot.add(eyeRoot); eyeRoots.push(eyeRoot);
    const white = sphere(eyeRoot, 'ivory eye white', materials.eyeWhite, [.020, .026, .013], [0, 0, .005], { facialFeature: 'eye' });
    const iris = sphere(eyeRoot, 'teal iris', materials.iris, [.011, .014, .007], [0, -.002, .016], { facialFeature: 'iris' });
    const pupil = sphere(eyeRoot, 'charcoal pupil', materials.pupil, [.0055, .008, .004], [0, -.002, .023], { facialFeature: 'pupil' });
    const glint = sphere(eyeRoot, 'small eye catchlight', materials.eyeWhite, [.0025, .0035, .0015], [-.003, .006, .028], { facialFeature: 'catchlight' });
    eyeWhiteMeshes.push(white); irisMeshes.push(iris, pupil, glint); parts.eyes.push(white, iris, pupil, glint);
    const browPoints = [V(side * .078, .052, .055), V(side * .048, .064, .073), V(side * .018, .057, .090)];
    const brow = makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(browPoints), 12, .0041, 7, false), materials.brow, headPivot, side < 0 ? 'left expressive brow' : 'right expressive brow', { facialFeature: 'brow' });
    browObjects.push(brow); parts.brows.push(brow);
  }
  const nose = sphere(headPivot, 'subtle shaped nose tip', materials.skin, [.010, .016, .012], [0, -.014, .094], { exposedSkin: true, allowedSkin: 'face-detail' });
  parts.exposedSkin.push(nose);
  const mouthGroup = new THREE.Group(); mouthGroup.name = 'expressive mouth assembly'; mouthGroup.position.set(0, -.060, .080); headPivot.add(mouthGroup);
  const mouthCavity = sphere(mouthGroup, 'mouth opening', materials.mouth, [.024, .003, .004], [0, 0, 0], { facialFeature: 'mouth' });
  const upperLip = makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.024, .002, .003), V(0, .005, .005), V(.024, .002, .003)]), 12, .0023, 5, false), materials.lip, mouthGroup, 'defined upper lip', { facialFeature: 'lip' });
  const lowerLip = makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.022, -.003, .003), V(0, -.006, .005), V(.022, -.003, .003)]), 12, .0018, 5, false), materials.lip, mouthGroup, 'defined lower lip', { facialFeature: 'lip' });

  // Articulated sleeves, trousers, palms, five fingers, and correctly sized shoes.
  const shoulderPoints = [V(-.20, CHARACTER_DESIGN.shoulderY, 0), V(.20, CHARACTER_DESIGN.shoulderY, 0)];
  const elbows = [], wrists = [], hands = [], armUpper = [], armLower = [], legUpper = [], legLower = [], knees = [], ankles = [], shoes = [];
  // Rounded elbow and knee caps close the flat cylinder ends so no disc or gap shows through at
  // extreme poses. The shoulder needs none: the upper sleeve starts inside the torso, so its
  // cylinder end is buried and the shoulder silhouette stays the torso's own shoulder line.
  const elbowCaps = [], kneeCaps = [];
  const sleeveRoots = [V(-.140, CHARACTER_DESIGN.shoulderY - .040, 0), V(.140, CHARACTER_DESIGN.shoulderY - .040, 0)];
  parts.landmarks = {
    shoulders: shoulderPoints,
    hips: [V(-.1425, CHARACTER_DESIGN.hipY, 0), V(.1425, CHARACTER_DESIGN.hipY, 0)],
    elbows, wrists, knees, ankles, head: headPivot, shirtTorso
  };
  for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
    const side = sideIndex === 0 ? -1 : 1;
    const elbow = new THREE.Group(); elbow.name = side < 0 ? 'left elbow pivot inside sleeve' : 'right elbow pivot inside sleeve'; rig.add(elbow); elbows.push(elbow);
    const wrist = new THREE.Group(); wrist.name = side < 0 ? 'left wrist pivot' : 'right wrist pivot'; rig.add(wrist); wrists.push(wrist);
    const upperSleeve = makeSegment(rig, side < 0 ? 'left tailored upper sleeve' : 'right tailored upper sleeve', new THREE.CylinderGeometry(.052, .041, 1, 24, 1), materials.shirt, 'shirt', 'upper-sleeve');
    const lowerSleeve = makeSegment(rig, side < 0 ? 'left fitted forearm sleeve' : 'right fitted forearm sleeve', new THREE.CylinderGeometry(.041, .030, 1, 24, 1), materials.shirt, 'shirt', 'forearm-sleeve');
    armUpper.push(upperSleeve); armLower.push(lowerSleeve);
    parts.garments.shirt.push(upperSleeve, lowerSleeve);
    const elbowCap = garmentMesh(new THREE.SphereGeometry(1, 24, 18), materials.shirt, rig, side < 0 ? 'rounded left elbow joint cap' : 'rounded right elbow joint cap', 'shirt', 'elbow-cap');
    elbowCap.scale.set(.0425, .0425, .0425); elbowCaps.push(elbowCap);
    const cuff = garmentMesh(new THREE.CylinderGeometry(.035, .034, .045, 24), materials.collar, rig, side < 0 ? 'left narrow shirt cuff' : 'right narrow shirt cuff', 'shirt', 'cuff');
    cuff.userData.side = sideIndex;

    const hand = new THREE.Group(); hand.name = side < 0 ? 'left articulated hand' : 'right articulated hand'; hand.userData.exposedSkin = true; hand.userData.allowedSkin = 'hand'; rig.add(hand); hands.push(hand);
    const palm = sphere(hand, 'shaped narrow palm', materials.skin, [.030, .043, .019], [0, .055, 0], { exposedSkin: true, allowedSkin: 'hand' });
    parts.exposedSkin.push(palm);
    const digitSpecs = [
      { name: 'little', x: -.030, length: .065, radius: .0068 },
      { name: 'ring', x: -.011, length: .077, radius: .0072 },
      { name: 'middle', x: .010, length: .084, radius: .0076 },
      { name: 'index', x: .030, length: .079, radius: .0072 }
    ];
    const digits = [];
    for (const spec of digitSpecs) {
      const digit = new THREE.Group(); digit.name = `${spec.name} finger`; digit.position.set(spec.x, .087, 0); hand.add(digit);
      const length = spec.length;
      const proximal = makeMesh(new THREE.CylinderGeometry(spec.radius * .78, spec.radius, .044, 10, 1), materials.skin, digit, `${spec.name} proximal phalanx`, { exposedSkin: true, allowedSkin: 'hand' });
      proximal.position.set(0, .022, .003); parts.exposedSkin.push(proximal);
      const joint = sphere(digit, `${spec.name} finger joint`, materials.skin, [spec.radius * .78, spec.radius * .82, spec.radius * .72], [0, .045, .004], { exposedSkin: true, allowedSkin: 'hand' }); parts.exposedSkin.push(joint);
      const distal = makeMesh(new THREE.CylinderGeometry(spec.radius * .48, spec.radius * .76, Math.max(.025, length - .044), 10, 1), materials.skin, digit, `${spec.name} distal phalanx`, { exposedSkin: true, allowedSkin: 'hand' });
      distal.position.set(0, .044 + Math.max(.025, length - .044) / 2, .003); parts.exposedSkin.push(distal);
      const fingertip = sphere(digit, `${spec.name} fingertip`, materials.skin, [spec.radius * .55, spec.radius * .66, spec.radius * .60], [0, length, .003], { exposedSkin: true, allowedSkin: 'hand' }); parts.exposedSkin.push(fingertip);
      digits.push(digit); parts.fingers.push(digit);
    }
    const thumb = new THREE.Group(); thumb.name = 'opposed thumb'; thumb.position.set(sideIndex === 0 ? -.032 : .032, .040, .004); thumb.rotation.z = sideIndex === 0 ? -.70 : .70; hand.add(thumb);
    const thumbBase = makeMesh(new THREE.CylinderGeometry(.008, .010, .046, 10, 1), materials.skin, thumb, 'thumb base', { exposedSkin: true, allowedSkin: 'hand' }); thumbBase.position.y = .023; parts.exposedSkin.push(thumbBase);
    const thumbTip = sphere(thumb, 'thumb tip', materials.skin, [.008, .012, .007], [0, .050, .002], { exposedSkin: true, allowedSkin: 'hand' }); parts.exposedSkin.push(thumbTip);
    hand.userData.digits = digits;
    hand.userData.pointer = digits[3];
    hand.userData.tip = digits[3];
    hand.userData.knuckle = digits[3];

    const hip = V(side * .1425, CHARACTER_DESIGN.hipY, 0);
    const knee = new THREE.Group(); knee.name = side < 0 ? 'left knee pivot beneath trouser folds' : 'right knee pivot beneath trouser folds'; rig.add(knee); knees.push(knee);
    const ankle = new THREE.Group(); ankle.name = side < 0 ? 'left ankle pivot' : 'right ankle pivot'; rig.add(ankle); ankles.push(ankle);
    const upperTrouser = makeSegment(rig, side < 0 ? 'left tailored trouser thigh' : 'right tailored trouser thigh', new THREE.CylinderGeometry(.067, .052, 1, 24, 1), materials.trousers, 'trousers', 'thigh');
    const lowerTrouser = makeSegment(rig, side < 0 ? 'left tapered trouser calf' : 'right tapered trouser calf', new THREE.CylinderGeometry(.049, .032, 1, 24, 1), materials.trousers, 'trousers', 'calf');
    legUpper.push(upperTrouser); legLower.push(lowerTrouser);
    parts.garments.trousers.push(upperTrouser, lowerTrouser);
    const kneeCap = garmentMesh(new THREE.SphereGeometry(1, 24, 18), materials.trousers, rig, side < 0 ? 'rounded left knee joint cap' : 'rounded right knee joint cap', 'trousers', 'knee-cap');
    kneeCap.scale.set(.0535, .0535, .0535); kneeCaps.push(kneeCap);
    const hemCuff = garmentMesh(new THREE.CylinderGeometry(.036, .035, .035, 24), materials.trouserSeam, rig, side < 0 ? 'left trouser hem' : 'right trouser hem', 'trousers', 'hem');
    hemCuff.userData.side = sideIndex;

    const shoe = new THREE.Group(); shoe.name = side < 0 ? 'left fitted leather shoe' : 'right fitted leather shoe'; rig.add(shoe); shoes.push(shoe);
    const outsole = garmentMesh(new THREE.SphereGeometry(1, 28, 18), materials.sole, shoe, 'shaped dark outsole', 'shoes', 'outsole');
    outsole.scale.set(.068, .016, .137); outsole.position.set(0, -.062, .040);
    const upper = garmentMesh(new THREE.SphereGeometry(1, 32, 22), materials.shoe, shoe, 'fitted leather shoe upper', 'shoes', 'upper');
    upper.scale.set(.065, .052, .131); upper.position.set(0, -.020, .041);
    const toe = garmentMesh(new THREE.SphereGeometry(1, 24, 16), materials.shoe, shoe, 'rounded but low-profile toe box', 'shoes', 'toe');
    toe.scale.set(.061, .041, .078); toe.position.set(0, .002, .098);
    const tongue = garmentMesh(new THREE.BoxGeometry(.045, .036, .012), materials.shoePanel, shoe, 'shoe tongue', 'shoes', 'tongue');
    tongue.position.set(0, .023, .040);
    for (let lace = 0; lace < 3; lace++) {
      const laceMesh = garmentMesh(new THREE.BoxGeometry(.036, .0023, .003), materials.trouserSeam, shoe, `subtle shoe lace ${lace + 1}`, 'shoes', 'lace');
      laceMesh.position.set(0, .036 - lace * .008, .048 + lace * .011);
    }
  }

  // Lowest point of a shoe measured in its own space, so the sole can be planted on the floor plane.
  root.updateMatrixWorld(true);
  const shoeSoleOffset = Math.min(...shoes.map(shoe => new THREE.Box3().setFromObject(shoe).min.y));

  // Correct a cuff/hem and join intersections with per-frame clothing coverage, no exposed ball joints.
  const cuffMeshes = [...parts.garments.shirt].filter(object => object.userData.garmentPart === 'cuff');
  const trouserHemMeshes = [...parts.garments.trousers].filter(object => object.userData.garmentPart === 'hem');
  function evaluate(time = 0, state = {}) {
    const t = Number.isFinite(time) ? Math.max(0, time) : 0;
    const poseA = resolvePose(state.pose), poseB = state.poseB ? resolvePose(state.poseB) : poseA;
    const blend = state.poseB ? smooth(state.blend ?? .5) : 0;
    const pose = state.poseB ? blendPoses(poseA, poseB, blend) : clonePose(poseA);
    const expression = { ...expressions.neutral, ...resolveExpression(state.expression) };
    const breath = Math.sin(t * Math.PI * .5);
    rig.position.set(pose.weight * .014 + Math.sin(t * .8) * .003, 0, 0);
    rig.rotation.set(-pose.lean + Math.sin(t * .7) * .003, pose.twist + Math.sin(t * .55) * .008, Math.sin(t * .7) * .003);
    rig.scale.set(1 + .002 * breath, 1 + .003 * breath, 1 + .002 * breath);

    // Analytic, continuous elbow/knee endpoints. Pivots remain inside their garments.
    const armLag = .004 * Math.sin(t * 1.35) + .008 * Math.exp(-4 * t) * Math.sin(7 * t);
    if (state.armTarget?.isVector3 && [0, 1].includes(state.armSide ?? 1)) {
      root.updateMatrixWorld(true);
      const side = state.armSide ?? 1;
      const targetInRig = rig.worldToLocal(state.armTarget.clone());
      const solved = solveArmTarget(targetInRig, shoulderPoints[side], [...pose.shoulders[side], pose.elbows[side]]);
      pose.shoulders[side] = solved.slice(0, 3);
      pose.elbows[side] = solved[3];
    }
    for (let index = 0; index < 2; index++) {
      const side = index === 0 ? -1 : 1;
      const shoulder = shoulderPoints[index].clone();
      const xAngle = pose.shoulders[index][0] + armLag * side;
      const zAngle = pose.shoulders[index][1];
      const yAngle = pose.shoulders[index][2] ?? 0;
      const upperDirection = limbDirection(xAngle, zAngle, 0, yAngle);
      const elbowPoint = shoulder.clone().addScaledVector(upperDirection, CHARACTER_DESIGN.upperArmLength);
      const foreDirection = limbDirection(xAngle, zAngle, pose.elbows[index], yAngle);
      const wristPoint = elbowPoint.clone().addScaledVector(foreDirection, CHARACTER_DESIGN.forearmLength);
      elbows[index].position.copy(elbowPoint);
      elbowCaps[index].position.copy(elbowPoint);
      wrists[index].position.copy(wristPoint);
      hands[index].position.copy(wristPoint);
      hands[index].quaternion.setFromUnitVectors(V(0, 1, 0), foreDirection);
      const reaching = state.reach === true && index === 1;
      const digits = hands[index].userData.digits;
      digits[0].rotation.x = reaching ? -.72 : -.08;
      digits[1].rotation.x = reaching ? -.86 : -.06;
      digits[2].rotation.x = reaching ? -.78 : -.04;
      digits[3].rotation.x = reaching ? 0 : -.05;
      digits[3].scale.y = reaching ? 1.14 : 1;
      const cuff = cuffMeshes.find(object => object.userData.side === index);
      cuff.position.copy(wristPoint).addScaledVector(foreDirection, -.028);
      cuff.quaternion.setFromUnitVectors(V(0, 1, 0), foreDirection);
      cuff.scale.set(1, 1, 1);
      cuff.rotation.set(cuff.rotation.x, cuff.rotation.y, cuff.rotation.z);
      // The upper sleeve runs from a point inside the torso to the elbow, so its top end is buried
      // and the shoulder silhouette stays the torso's own shoulder line: no ball, no flat disc.
      segment(armUpper[index], sleeveRoots[index], elbowPoint);
      segment(armLower[index], elbowPoint, wristPoint);

      const hip = V(side * .1425, CHARACTER_DESIGN.hipY, 0);
      const thighDirection = limbDirection(pose.hips[index][0], pose.hips[index][1], 0);
      const kneePoint = hip.clone().addScaledVector(thighDirection, CHARACTER_DESIGN.upperLegLength);
      // A knee hinges backwards: a positive knee angle swings the shin behind the thigh (-z).
      const shinDirection = limbDirection(pose.hips[index][0], pose.hips[index][1], -pose.knees[index]);
      const anklePoint = kneePoint.clone().addScaledVector(shinDirection, CHARACTER_DESIGN.lowerLegLength);
      knees[index].position.copy(kneePoint);
      kneeCaps[index].position.copy(kneePoint);
      ankles[index].position.copy(anklePoint);
      segment(legUpper[index], hip, kneePoint);
      segment(legLower[index], kneePoint, anklePoint);
      const shoe = shoes[index];
      // Ground contact: the outsole is held level with the floor (the rig's lean and twist are
      // cancelled out of the shoe), planted on y=0 while the ankle sits at standing height, and it
      // travels with the ankle once the foot lifts.
      const ride = smooth((anklePoint.y - .030) / .030);
      shoe.quaternion.setFromEuler(rig.rotation).invert().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), side * .035));
      shoe.position.copy(anklePoint);
      // Solve the shoe's local height so the levelled outsole lands exactly on the target height.
      const rigRotation = new THREE.Matrix4().makeRotationFromEuler(rig.rotation).elements;
      const soleTarget = ride * (anklePoint.y + .078 + shoeSoleOffset);
      const slope = rigRotation[5] * rig.scale.y;
      shoe.position.y = (soleTarget - shoeSoleOffset - rig.position.y - rigRotation[1] * shoe.position.x * rig.scale.x - rigRotation[9] * shoe.position.z * rig.scale.z) / slope;
      const hem = trouserHemMeshes.find(object => object.userData.side === index);
      hem.position.copy(anklePoint).addScaledVector(shinDirection, -.045);
      hem.quaternion.setFromUnitVectors(V(0, 1, 0), shinDirection);
    }

    headPivot.rotation.set(pose.head[0] - pose.lean * .04, pose.head[1] + Math.sin(t * .67) * .008, pose.head[2] + expression.tilt * .1);
    for (let index = 0; index < eyeRoots.length; index++) {
      const side = index === 0 ? -1 : 1;
      const blink = (state.blinkTimes ?? []).some(value => Math.abs(value - t) < .045);
      eyeWhiteMeshes[index].scale.y = .030 * (blink ? .10 : clamp(expression.eye ?? 1, .68, 1.1));
      const iris = irisMeshes[index * 3];
      if (state.lookAt?.isVector3) {
        root.updateMatrixWorld(true);
        const localLook = rig.worldToLocal(state.lookAt.clone());
        const direction = localLook.sub(headPivot.position);
        eyeRoots[index].position.x = side * .047 + clamp(direction.x * .012, -.009, .009);
        eyeRoots[index].position.y = .006 + clamp(direction.y * .008, -.006, .006);
        iris.position.x = clamp(direction.x * .010, -.006, .006);
      } else {
        eyeRoots[index].position.x = side * .047;
        eyeRoots[index].position.y = .006 + Math.sin(t * 1.7 + index) * .002;
        iris.position.x = Math.sin(t * 1.7 + index) * .002;
      }
    }
    for (let index = 0; index < browObjects.length; index++) {
      const asymmetry = expression.browAsym?.[index] ?? expression.brow ?? 0;
      browObjects[index].position.y = (index === 0 ? -1 : 1) * Math.abs(asymmetry) * .002;
      browObjects[index].rotation.z = (index === 0 ? -1 : 1) * asymmetry * .13;
    }
    const open = Math.max(expression.open ?? 0, state.mouthOpen ?? 0);
    const mouthWidth = clamp(expression.mouthWidth ?? .48, .36, .56);
    mouthGroup.scale.set(mouthWidth / .48, 1, 1);
    mouthCavity.scale.set(.024, .003 + open * .018, .004);
    upperLip.visible = open < .20;
    lowerLip.visible = open < .20;
    mouthGroup.position.x = (expression.mouthShift ?? 0) * .1;
    mouthGroup.rotation.z = clamp(expression.smile ?? 0, -1, 1) * -.15;

    root.updateMatrixWorld(true);
    return { root, rig, head: headPivot, hands, elbows, wrists, knees, ankles, parts, pose, expression };
  }

  evaluate(0, { pose: 'idle', expression: 'neutral' });
  root.updateMatrixWorld(true);
  const fullBounds = new THREE.Box3().setFromObject(root);
  const headBounds = new THREE.Box3().setFromObject(head);
  const torsoBounds = new THREE.Box3().setFromObject(shirtTorso);
  const waistbandBounds = new THREE.Box3().setFromObject(trouserWaist);
  const torsoLocal = shirtTorso.geometry.attributes.position;
  const torsoWidthAt = worldY => {
    const localY = worldY - shirtTorso.position.y;
    let minX = Infinity, maxX = -Infinity;
    for (let index = 0; index < torsoLocal.count; index++) if (Math.abs(torsoLocal.getY(index) - localY) < .012) {
      minX = Math.min(minX, torsoLocal.getX(index)); maxX = Math.max(maxX, torsoLocal.getX(index));
    }
    return Number.isFinite(minX) ? (maxX - minX) * shirtTorso.scale.x : 0;
  };
  root.userData.measuredProportions = {
    totalHeight: fullBounds.max.y - Math.min(0, fullBounds.min.y),
    headHeight: headBounds.max.y - headBounds.min.y,
    headWidth: headBounds.max.x - headBounds.min.x,
    visibleNeckGap: headBounds.min.y - collarRing.position.y,
    shoulderSpan: shoulderPoints[1].x - shoulderPoints[0].x,
    wristY: wrists[0].position.y,
    shirtHemY: torsoBounds.min.y,
    shirtShoulderToHemLength: CHARACTER_DESIGN.shoulderY - torsoBounds.min.y,
    shirtWaistbandOverlap: Math.min(torsoBounds.max.y, waistbandBounds.max.y) - Math.max(torsoBounds.min.y, waistbandBounds.min.y),
    shirtShoulderWidth: torsoWidthAt(1.45),
    waistWidth: torsoWidthAt(1.075),
    hipWidth: Math.max(...legUpper.map(object => object.getWorldPosition(V()).x)) - Math.min(...legUpper.map(object => object.getWorldPosition(V()).x))
  };
  root.userData.measuredProportions.headToHeight = root.userData.measuredProportions.headHeight / root.userData.measuredProportions.totalHeight;
  root.userData.measuredProportions.headToShoulder = root.userData.measuredProportions.headWidth / root.userData.measuredProportions.shoulderSpan;
  // The sleeve mesh starts inside the torso, so the anatomical arm length is the shoulder-to-elbow
  // pivot span; the mesh length is reported separately.
  root.userData.measuredProportions.upperArmLength = shoulderPoints[0].distanceTo(elbows[0].position);
  root.userData.measuredProportions.upperSleeveMeshLength = armUpper[0].scale.y;
  root.userData.measuredProportions.forearmLength = armLower[0].scale.y;
  root.userData.measuredProportions.upperLegLength = legUpper[0].scale.y;
  root.userData.measuredProportions.lowerLegLength = legLower[0].scale.y;
  root.userData.measuredProportions.shoeBounds = new THREE.Box3().setFromObject(shoes[0]).getSize(V()).toArray();
  root.userData.measuredProportions.shirtBounds = torsoBounds.getSize(V()).toArray();
  return { root, rig, evaluate, poses, expressions, hands, elbows, wrists, knees, ankles, shoes, parts, headPivot, materials };
}
