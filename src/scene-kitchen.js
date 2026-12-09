import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createCharacter, poses, expressions } from './character.js';
import { createPost } from './post.js';

const clamp01 = value => Math.max(0, Math.min(1, value));
const smoothstep = (a, b, value) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function seeded(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function box(parent, name, size, position, material, radius = 0, castShadow = true, receiveShadow = true) {
  const geometry = radius
    ? new RoundedBoxGeometry(size[0], size[1], size[2], 3, radius)
    : new THREE.BoxGeometry(size[0], size[1], size[2]);
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.position.set(...position);
  object.castShadow = castShadow;
  object.receiveShadow = receiveShadow;
  parent.add(object);
  return object;
}

function cylinder(parent, name, radiusTop, radiusBottom, height, position, material, radialSegments = 20) {
  const object = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
  object.name = name;
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function makeWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const random = seeded(7219);
  const plankH = 96;
  ctx.fillStyle = '#171b1c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 ? -140 : 0;
    const colors = ['#342c27', '#3b302a', '#302a27', '#42342b', '#392e29'];
    for (let x = offset, col = 0; x < canvas.width; x += 220, col++) {
      const width = 216;
      ctx.fillStyle = colors[Math.floor(random() * colors.length)];
      ctx.fillRect(x + 1, row * plankH + 1, width - 2, plankH - 2);
      ctx.strokeStyle = 'rgba(7,10,12,.72)'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, row * plankH + 2, width - 4, plankH - 4);
      for (let grain = 0; grain < 8; grain++) {
        const gy = row * plankH + 10 + random() * (plankH - 20);
        ctx.beginPath(); ctx.moveTo(x + 8, gy);
        ctx.bezierCurveTo(x + width * .28, gy + (random() - .5) * 7, x + width * .7, gy + (random() - .5) * 8, x + width - 8, gy + (random() - .5) * 5);
        ctx.strokeStyle = `rgba(${random() > .5 ? '180,140,98' : '13,14,14'},${.07 + random() * .11})`;
        ctx.lineWidth = .7 + random() * 1.5; ctx.stroke();
      }
      ctx.fillStyle = 'rgba(190,157,120,.30)';
      ctx.fillRect(x + 8, row * plankH + 4, width - 16, 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function makeTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const random = seeded(119);
  ctx.fillStyle = '#10191a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tileW = 64, tileH = 48;
  const colors = ['#273738', '#2b3b3b', '#30403e', '#253536', '#34403d'];
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * tileW + (row % 2 ? -tileW / 2 : 0);
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    ctx.fillRect(x + 2, row * tileH + 2, tileW - 4, tileH - 4);
    ctx.fillStyle = 'rgba(215,226,206,.08)';
    ctx.fillRect(x + 5, row * tileH + 4, tileW - 10, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function addLine(parent, start, end, radius, material, name = 'trim') {
  const a = V(...start), b = V(...end), delta = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 8), material);
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeFridge(scene, mats) {
  const group = new THREE.Group();
  group.name = 'Open refrigerator';
  group.position.set(-1.02, 0, -2.44);
  scene.add(group);

  // Frame the opening with enamel panels instead of a solid box, so the cavity remains visible when the door swings out.
  box(group, 'rounded enamel refrigerator back', [.96, 2.38, .12], [0, 1.19, -.43], mats.fridge, .04);
  for (const x of [-.43, .43]) box(group, 'rounded enamel refrigerator side', [.10, 2.36, .94], [x, 1.19, .02], mats.fridge, .035);
  for (const y of [.055, 2.325]) box(group, 'enamel refrigerator top and base', [.84, .11, .94], [0, y, .02], mats.fridge, .025);
  box(group, 'refrigerator dark inner cavity back', [.78, 2.16, .075], [0, 1.18, -.405], mats.fridgeInterior, .018, false);
  box(group, 'refrigerator luminous back liner', [.68, 2.05, .035], [0, 1.18, -.355], mats.fridgeLiner, .014, false);
  for (const x of [-.465, .465]) box(group, 'front enamel door jamb', [.055, 2.24, .055], [x, 1.19, .475], mats.fridge, .018);
  for (const y of [.075, 2.305]) box(group, 'front enamel opening sill', [.90, .055, .055], [0, y, .475], mats.fridge, .016);
  for (const y of [.48, 1.02, 1.55, 2.00]) {
    box(group, 'glass refrigerator shelf', [.70, .027, .53], [0, y, -.18], mats.glass, .008, false);
    box(group, 'shelf front trim', [.70, .026, .025], [0, y - .006, .085], mats.chrome, .009, false);
  }
  // A few softly colored containers make the interior read as an actual refrigerator.
  for (const [x, y, z, color] of [[-.20, .74, -.24, mats.jarGreen], [.12, 1.29, -.27, mats.jarCream], [-.14, 1.82, -.30, mats.jarAmber]]) {
    cylinder(group, 'food jar', .075, .083, .24, [x, y, z], color, 18);
    cylinder(group, 'jar lid', .078, .078, .025, [x, y + .132, z], mats.chrome, 18);
  }
  // Interior vertical light strips, set back from the opening.
  for (const x of [-.34, .34]) box(group, 'refrigerator LED strip', [.018, 1.95, .022], [x, 1.20, -.07], mats.fridgeLED, .008, false, false);

  const hinge = new THREE.Group();
  hinge.name = 'animated refrigerator hinge';
  hinge.position.set(-.47, 0, .51);
  group.add(hinge);
  box(hinge, 'rounded refrigerator door', [.91, 2.24, .115], [.455, 1.19, 0], mats.fridgeDoor, .045);
  // Mirror the door fittings with the hinge so the slab swings away from the right-side camera.
  box(hinge, 'door inner liner', [.81, 2.10, .026], [.455, 1.19, -.071], mats.fridgeLiner, .02, false);
  for (const y of [.52, 1.02, 1.53]) {
    box(hinge, 'clear door shelf', [.72, .13, .19], [.455, y, -.17], mats.glass, .025, false);
    box(hinge, 'door shelf rail', [.73, .045, .035], [.455, y - .035, -.075], mats.chrome, .014, false);
  }
  const handle = new THREE.Mesh(new RoundedBoxGeometry(.052, .57, .075, 3, .024), mats.handle);
  handle.name = 'vertical refrigerator handle';
  handle.position.set(.085, 1.2, .075);
  handle.castShadow = true; hinge.add(handle);
  // Magnets and notes are mirrored onto the outward face of the door.
  for (const [x, y, color] of [[.68, 1.79, 0xe7ad63], [.28, .76, 0x72aeb0], [.67, .88, 0xb46d61]]) {
    const magnet = new THREE.Mesh(new THREE.SphereGeometry(.058, 16, 12), new THREE.MeshStandardMaterial({ color, metalness: .35, roughness: .27, emissive: color, emissiveIntensity: .08 }));
    magnet.name = 'small refrigerator magnet'; magnet.position.set(x, y, .071); magnet.castShadow = false; hinge.add(magnet);
  }
  const noteA = box(hinge, 'cream paper note', [.26, .32, .012], [.62, 1.40, .068], mats.paper, .009, false, false);
  const noteB = box(hinge, 'blue paper note', [.22, .25, .012], [.32, 1.83, .067], mats.noteBlue, .008, false, false);
  // Ink strokes are simple cylinders placed on the note faces.
  for (let i = 0; i < 4; i++) {
    box(hinge, 'note handwriting', [.16 - i * .012, .008, .004], [.62, 1.48 - i * .045, .078], mats.ink, .002, false, false);
  }
  box(hinge, 'second note handwriting', [.13, .008, .004], [.32, 1.84, .077], mats.ink, .002, false, false);
  return { group, hinge, noteA, noteB };
}

function makeWindow(scene, mats) {
  const windowGroup = new THREE.Group();
  windowGroup.name = 'moonlit kitchen window';
  windowGroup.position.set(1.30, 2.30, -3.43);
  scene.add(windowGroup);
  box(windowGroup, 'night window glass', [1.62, 1.00, .035], [0, 0, 0], mats.windowGlass, .012, false, false);
  for (const x of [-.84, .84]) box(windowGroup, 'window vertical casing', [.10, 1.16, .12], [x, 0, .035], mats.windowTrim, .025);
  for (const y of [-.55, .55]) box(windowGroup, 'window horizontal casing', [1.78, .10, .12], [0, y, .035], mats.windowTrim, .025);
  box(windowGroup, 'window center mullion', [.045, 1.00, .06], [0, 0, .045], mats.windowTrim, .012, false);
  box(windowGroup, 'window cross rail', [1.62, .04, .06], [0, -.05, .045], mats.windowTrim, .01, false);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 16), mats.moon);
  moon.name = 'pale moon'; moon.position.set(.47, .22, .04); windowGroup.add(moon);
  const random = seeded(88);
  for (let i = 0; i < 14; i++) {
    const star = new THREE.Mesh(new THREE.SphereGeometry(.006, 6, 4), mats.star);
    star.position.set(-.68 + random() * 1.36, -.40 + random() * .85, .035);
    windowGroup.add(star);
  }
  return windowGroup;
}

function makeCounter(scene, mats) {
  const counter = new THREE.Group();
  counter.name = 'counter, cupboards, and props';
  scene.add(counter);
  box(counter, 'continuous lower cupboard carcass', [3.65, .91, .78], [1.60, .49, -2.77], mats.cabinet, .035);
  for (let i = 0; i < 4; i++) {
    const x = .25 + i * .89;
    box(counter, 'recessed cabinet door', [.78, .72, .045], [x, .49, -2.365], mats.cabinetDoor, .025);
    box(counter, 'cabinet inset panel', [.66, .59, .016], [x, .49, -2.337], mats.cabinetInset, .018, false);
    const handle = new THREE.Mesh(new RoundedBoxGeometry(.035, .27, .045, 2, .016), mats.handle);
    handle.name = 'cabinet pull'; handle.position.set(x + .28, .51, -2.29); handle.castShadow = false; counter.add(handle);
  }
  box(counter, 'polished dark stone counter', [3.95, .13, .94], [1.60, 1.01, -2.67], mats.countertop, .04);
  box(counter, 'counter front bevel', [3.93, .035, .94], [1.60, .94, -2.67], mats.counterEdge, .016);
  const tileMat = mats.tileMaterial;
  const backsplash = new THREE.Mesh(new THREE.PlaneGeometry(3.9, .92), tileMat);
  backsplash.name = 'small glazed backsplash tiles'; backsplash.position.set(1.6, 1.60, -3.465); counter.add(backsplash);
  box(counter, 'backsplash upper trim', [3.96, .045, .055], [1.60, 2.08, -3.42], mats.cabinetInset, .015);

  // Ceramic fruit bowl and restrained, low-poly fruit.
  const bowlGeometry = new THREE.LatheGeometry([
    new THREE.Vector2(.06, 0), new THREE.Vector2(.16, .015), new THREE.Vector2(.24, .06),
    new THREE.Vector2(.29, .16), new THREE.Vector2(.28, .19), new THREE.Vector2(.255, .18)
  ], 40);
  const bowl = new THREE.Mesh(bowlGeometry, mats.ceramic);
  bowl.name = 'fruit bowl'; bowl.position.set(.34, 1.09, -2.27); bowl.castShadow = true; counter.add(bowl);
  for (const [x, z, color] of [[.28, -2.25, mats.appleRed], [.43, -2.30, mats.appleGreen], [.17, -2.31, mats.lemon]]) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(.095, 18, 14), color);
    fruit.name = 'fruit'; fruit.position.set(x, 1.27, z); fruit.scale.y = .86; fruit.castShadow = false; counter.add(fruit);
  }
  // Mug with a curved handle.
  cylinder(counter, 'stoneware mug', .11, .12, .20, [1.12, 1.20, -2.27], mats.mug, 24);
  cylinder(counter, 'mug coffee', .096, .096, .008, [1.12, 1.304, -2.27], mats.coffee, 24);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(.075, .018, 10, 24), mats.mug);
  mugHandle.name = 'mug handle'; mugHandle.position.set(1.25, 1.21, -2.27); mugHandle.rotation.y = Math.PI / 2; counter.add(mugHandle);
  // Cutting board and small toaster.
  box(counter, 'wooden cutting board', [.73, .055, .43], [2.02, 1.115, -2.43], mats.board, .045);
  box(counter, 'cutting board grip', [.18, .05, .20], [2.48, 1.115, -2.43], mats.board, .045);
  box(counter, 'rounded two-slot toaster', [.47, .34, .32], [2.89, 1.245, -2.47], mats.toaster, .07);
  for (const x of [2.78, 2.98]) box(counter, 'toaster slot', [.11, .012, .13], [x, 1.419, -2.46], mats.slot, .01, false, false);
  cylinder(counter, 'toaster dial', .036, .036, .025, [3.135, 1.25, -2.47], mats.handle, 12).rotation.z = Math.PI / 2;
  // Small potted herb.
  cylinder(counter, 'terracotta herb pot', .12, .16, .22, [3.35, 1.19, -2.45], mats.pot, 24);
  cylinder(counter, 'pot rim', .165, .165, .035, [3.35, 1.30, -2.45], mats.potRim, 24);
  for (const [x, y, z, rz] of [[3.28, 1.51, -2.45, -.5], [3.41, 1.57, -2.43, .55], [3.35, 1.67, -2.46, .12]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.10, 12, 8), mats.leaf);
    leaf.name = 'herb leaf'; leaf.position.set(x, y, z); leaf.scale.set(.55, 1.25, .38); leaf.rotation.z = rz; counter.add(leaf);
  }
  return counter;
}

function makeStool(scene, mats) {
  const stool = new THREE.Group(); stool.name = 'small kitchen stool'; stool.position.set(1.45, 0, .26); scene.add(stool);
  box(stool, 'stool seat', [.72, .12, .62], [0, .58, 0], mats.stool, .065);
  for (const x of [-.27, .27]) for (const z of [-.22, .22]) {
    box(stool, 'stool leg', [.075, .54, .075], [x, .29, z], mats.stoolLeg, .018);
  }
  box(stool, 'stool footrest', [.54, .045, .48], [0, .24, 0], mats.stoolLeg, .015);
  return stool;
}

function makePendant(scene, mats) {
  const group = new THREE.Group(); group.name = 'unlit pendant lamp'; group.position.set(.9, 3.02, -.25); scene.add(group);
  cylinder(group, 'pendant cord', .009, .009, .50, [0, .25, 0], mats.black, 8);
  const shade = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(.045, .10), new THREE.Vector2(.10, .02), new THREE.Vector2(.22, -.10),
    new THREE.Vector2(.30, -.19), new THREE.Vector2(.29, -.22), new THREE.Vector2(.22, -.20)
  ], 24), mats.pendant);
  shade.name = 'switched-off pendant shade'; shade.position.y = -.04; shade.castShadow = true; group.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), mats.bulbOff);
  bulb.name = 'unlit bulb'; bulb.position.set(0, -.18, 0); group.add(bulb);
  return group;
}

export function createKitchenScene(renderer, options = {}) {
  if (!renderer?.isWebGLRenderer) throw new TypeError('createKitchenScene expects a THREE.WebGLRenderer');
  const seed = options.seed ?? 241;
  const random = seeded(seed);
  const scene = new THREE.Scene();
  scene.name = 'Late-night refrigerator kitchen';
  scene.background = new THREE.Color(0x071114);
  scene.fog = new THREE.FogExp2(0x071416, .027);

  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: 0x344341, roughness: .95 }),
    wallPanel: new THREE.MeshStandardMaterial({ color: 0x253634, roughness: .9 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x596057, roughness: .7 }),
    baseboard: new THREE.MeshStandardMaterial({ color: 0x202a28, roughness: .8 }),
    floor: new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: .88, metalness: 0 }),
    backsplash: new THREE.MeshStandardMaterial({ map: makeTileTexture(), color: 0x82908a, roughness: .43, metalness: .05 }),
    cabinet: new THREE.MeshStandardMaterial({ color: 0x29312e, roughness: .74 }),
    cabinetDoor: new THREE.MeshStandardMaterial({ color: 0x3a403b, roughness: .7 }),
    cabinetInset: new THREE.MeshStandardMaterial({ color: 0x252f2c, roughness: .72 }),
    countertop: new THREE.MeshStandardMaterial({ color: 0x262d2f, roughness: .34, metalness: .12 }),
    counterEdge: new THREE.MeshStandardMaterial({ color: 0x565248, roughness: .42, metalness: .08 }),
    fridge: new THREE.MeshStandardMaterial({ color: 0x8c9ba0, metalness: .46, roughness: .29 }),
    fridgeDoor: new THREE.MeshStandardMaterial({ color: 0x87979d, metalness: .52, roughness: .26 }),
    fridgeInterior: new THREE.MeshStandardMaterial({ color: 0x15282d, metalness: .05, roughness: .6 }),
    fridgeLiner: new THREE.MeshStandardMaterial({ color: 0x7795a0, emissive: 0x4c91ad, emissiveIntensity: .18, roughness: .45 }),
    fridgeLED: new THREE.MeshBasicMaterial({ color: 0x9fd8ee, toneMapped: true }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xa6c3c5, roughness: .17, metalness: .06, transparent: true, opacity: .48, depthWrite: false }),
    chrome: new THREE.MeshStandardMaterial({ color: 0x829091, metalness: .72, roughness: .23 }),
    handle: new THREE.MeshStandardMaterial({ color: 0xafa78d, metalness: .65, roughness: .26 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe2d2ab, roughness: .9 }),
    noteBlue: new THREE.MeshStandardMaterial({ color: 0x9bb5b2, roughness: .9 }),
    ink: new THREE.MeshBasicMaterial({ color: 0x47534f }),
    windowGlass: new THREE.MeshStandardMaterial({ color: 0x081b31, emissive: 0x14283b, emissiveIntensity: .34, roughness: .28 }),
    windowTrim: new THREE.MeshStandardMaterial({ color: 0x353a34, roughness: .68 }),
    moon: new THREE.MeshStandardMaterial({ color: 0xd8dfd5, emissive: 0xaebbb0, emissiveIntensity: .8, roughness: .8 }),
    star: new THREE.MeshBasicMaterial({ color: 0x6f8d99 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: 0x7d9b9a, roughness: .28, clearcoat: .28 }),
    appleRed: new THREE.MeshStandardMaterial({ color: 0x9e4935, roughness: .3 }),
    appleGreen: new THREE.MeshStandardMaterial({ color: 0x73834b, roughness: .32 }),
    lemon: new THREE.MeshStandardMaterial({ color: 0xc69d4c, roughness: .45 }),
    mug: new THREE.MeshStandardMaterial({ color: 0xa7846f, roughness: .31 }),
    coffee: new THREE.MeshStandardMaterial({ color: 0x251714, roughness: .25 }),
    board: new THREE.MeshStandardMaterial({ color: 0x77583d, roughness: .8 }),
    toaster: new THREE.MeshStandardMaterial({ color: 0x747a76, metalness: .5, roughness: .29 }),
    slot: new THREE.MeshBasicMaterial({ color: 0x111718 }),
    pot: new THREE.MeshStandardMaterial({ color: 0x754d3d, roughness: .82 }),
    potRim: new THREE.MeshStandardMaterial({ color: 0x95604a, roughness: .72 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x536d50, roughness: .82 }),
    stool: new THREE.MeshStandardMaterial({ color: 0x55493c, roughness: .66 }),
    stoolLeg: new THREE.MeshStandardMaterial({ color: 0x343632, metalness: .08, roughness: .72 }),
    black: new THREE.MeshStandardMaterial({ color: 0x111515, roughness: .8 }),
    pendant: new THREE.MeshStandardMaterial({ color: 0x373934, metalness: .28, roughness: .54 }),
    bulbOff: new THREE.MeshBasicMaterial({ color: 0x252a28 })
  };
  mats.jarGreen = new THREE.MeshStandardMaterial({ color: 0x536e63, roughness: .3, metalness: .05 });
  mats.jarCream = new THREE.MeshStandardMaterial({ color: 0xb2a482, roughness: .34 });
  mats.jarAmber = new THREE.MeshStandardMaterial({ color: 0x856348, roughness: .32 });
  mats.tileMaterial = mats.backsplash;

  // Room shell: physical painted wall, tile backsplash, trim, and a textured plank floor.
  box(scene, 'painted rear kitchen wall', [7.2, 3.35, .16], [0, 1.60, -3.58], mats.wall, .01, false);
  box(scene, 'left return wall', [.16, 3.35, 7.1], [-3.60, 1.60, 0], mats.wallPanel, .01, false);
  box(scene, 'right return wall', [.16, 3.35, 7.1], [3.60, 1.60, 0], mats.wallPanel, .01, false);
  box(scene, 'dark painted kitchen ceiling', [7.2, .12, 10.2], [0, 3.34, .30], mats.wallPanel, .015, false);
  box(scene, 'back wall baseboard', [7.05, .14, .11], [0, .07, -3.46], mats.baseboard, .02);
  box(scene, 'left wall baseboard', [.11, .14, 6.9], [-3.49, .07, 0], mats.baseboard, .02);
  for (const x of [-3.3, -2.6, -1.9, -1.2, -.5, .2, .9, 1.6, 2.3, 3.0, 3.4]) {
    box(scene, 'subtle wall stile', [.018, 3.08, .018], [x, 1.61, -3.485], mats.wallPanel, .006, false);
  }
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.15, 8.4), mats.floor);
  floorMesh.name = 'dark oak plank floor'; floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(0, -.018, .10); floorMesh.receiveShadow = true; scene.add(floorMesh);

  // A low, visibly tiled backsplash and the domestic fixtures.
  makeWindow(scene, mats);
  const fridge = makeFridge(scene, mats);
  makeCounter(scene, mats);
  makeStool(scene, mats);
  makePendant(scene, mats);

  // Subtle wall-mounted hooks and a tea towel help sell the lived-in room.
  for (let i = 0; i < 3; i++) {
    cylinder(scene, 'small wall hook', .018, .018, .11, [.38 + i * .17, 1.91, -3.40], mats.handle, 8).rotation.x = Math.PI / 2;
  }
  box(scene, 'hanging linen tea towel', [.27, .44, .025], [.70, 1.66, -3.36], mats.noteBlue, .018, false);
  for (let i = 0; i < 3; i++) box(scene, 'tea towel stripe', [.26, .018, .009], [.70, 1.73 - i * .075, -3.34], mats.cabinetInset, .004, false, false);

  // The fridge's real spotlight is the only strong source; it aims through the face toward the requested chest target.
  const source = V(-1.15, 2.15, -2.16);
  const fridgeLight = new THREE.SpotLight(0xdff1ff, 55, 7.5, .78, .92, 2);
  fridgeLight.name = 'strong cool refrigerator spotlight';
  fridgeLight.position.copy(source); fridgeLight.castShadow = true;
  fridgeLight.shadow.mapSize.set(128, 128); fridgeLight.shadow.camera.near = .08; fridgeLight.shadow.camera.far = 8;
  fridgeLight.shadow.bias = -.00018; fridgeLight.shadow.normalBias = .025; fridgeLight.shadow.radius = 5;
  const lightTarget = new THREE.Object3D(); lightTarget.name = 'fridge spotlight target'; lightTarget.position.set(-.30, 1.62, -1.3); scene.add(lightTarget); fridgeLight.target = lightTarget; scene.add(fridgeLight);
  const fridgeFill = new THREE.PointLight(0xb9e5ff, 1.0, 3.1, 2);
  fridgeFill.name = 'refrigerator interior spill'; fridgeFill.position.set(-1.02, 1.48, -1.76); scene.add(fridgeFill);
  const faceFill = new THREE.PointLight(0xcfe9ff, 5, 2.6, 2);
  faceFill.name = 'cool refrigerator rim on character'; faceFill.position.set(-.85, 1.65, -1.6); faceFill.castShadow = false; scene.add(faceFill);
  const warmKicker = new THREE.PointLight(0xffb48a, 1.6, 4, 2);
  warmKicker.name = 'warm room-side cheek and shoulder kicker'; warmKicker.position.set(1.1, 1.9, -.2); warmKicker.castShadow = false; scene.add(warmKicker);
  const cameraSideFill = new THREE.PointLight(0x9fc5d4, 5, 4.5, 2);
  cameraSideFill.name = 'soft cool face fill from camera side'; cameraSideFill.position.set(.40, 2.50, .50); cameraSideFill.castShadow = false; scene.add(cameraSideFill);
  const moonFill = new THREE.PointLight(0x9d876d, 3.5, 6, 2);
  moonFill.name = 'dim warm window moon fill'; moonFill.position.set(1.28, 2.38, -3.12); scene.add(moonFill);
  const ambient = new THREE.HemisphereLight(0x68818a, 0x101b1b, .6); ambient.name = 'deep teal ambient'; scene.add(ambient);
  const windowAmbient = new THREE.HemisphereLight(0x91a6a8, 0x21302d, .55); windowAmbient.name = 'soft window ambient return'; scene.add(windowAmbient);
  const bounce = new THREE.PointLight(0x456a70, 1.3, 5, 2); bounce.position.set(2.8, 1.9, -2.4); scene.add(bounce);
  const roomBounce = new THREE.PointLight(0x728b8e, 2.5, 9, 2);
  roomBounce.name = 'soft room readability bounce'; roomBounce.position.set(1.7, 2.55, 1.55); scene.add(roomBounce);

  const character = createCharacter({ body: 0xf6dcc6, seed: options.characterSeed ?? 17 });
  character.root.position.set(-.30, 0, -1.45);
  character.root.rotation.y = -.75;
  scene.add(character.root);
  const bodyFacingCorrection = 1.35;
  const characterForward = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), character.root.rotation.y + bodyFacingCorrection).normalize();
  const cameraSide = V(2.6, 0, 1.6).sub(V(character.root.position.x, 0, character.root.position.z)).setY(0).normalize();
  const facingDot = characterForward.dot(cameraSide);
  if (facingDot <= .5) throw new Error(`Character must face the camera side (forward dot ${facingDot.toFixed(3)})`);
  // createCharacter returns the rig and the head pivot directly; the old position.y === 2.20
  // search never matched (the pivot sits at y = 1.80) and threw before the scene could build.
  const rig = character.rig;
  const headPivot = character.headPivot;
  if (!headPivot) throw new Error('Could not locate the character head pivot for tracked focus');

  const camera = new THREE.PerspectiveCamera(43, 720 / 1280, .08, 40);
  camera.position.set(2.6, 1.75, 1.6);
  const post = createPost(renderer, scene, camera, {
    bloomStrength: options.bloomStrength ?? .28,
    bloomThreshold: options.bloomThreshold ?? .985,
    aperture: options.aperture ?? .04,
    maxBlur: options.maxBlur ?? .0045,
    focusTolerance: options.focusTolerance ?? .16,
    vignette: options.vignette ?? .16,
    warmth: .10,
    cool: .18
  });
  const faceFocus = V();
  const cameraTarget = V();
  const handSeed = random() * Math.PI * 2;
  const restPose = {
    ...poses.idle,
    shoulders: poses.idle.shoulders.map(arm => arm.slice()),
    elbows: poses.idle.elbows.slice()
  };
  const leaningPose = {
    ...poses['leaning-forward-curious'],
    lean: -.04,
    head: [-.14, 0, .01],
    shoulders: [poses['leaning-forward-curious'].shoulders[0].slice(), [-.45, .10]],
    elbows: [poses['leaning-forward-curious'].elbows[0], .45]
  };
  const mixPair = (a, b, t) => a.map((value, index) => THREE.MathUtils.lerp(value, b[index], t));
  const mixPose = (a, b, t) => ({
    shoulders: a.shoulders.map((value, index) => mixPair(value, b.shoulders[index], t)),
    hips: a.hips.map((value, index) => mixPair(value, b.hips[index], t)),
    elbows: mixPair(a.elbows, b.elbows, t),
    knees: mixPair(a.knees, b.knees, t),
    head: mixPair(a.head, b.head, t),
    lean: THREE.MathUtils.lerp(a.lean, b.lean, t),
    twist: THREE.MathUtils.lerp(a.twist, b.twist, t),
    weight: THREE.MathUtils.lerp(a.weight, b.weight, t)
  });

  function evaluate(time = 0) {
    const t = Number.isFinite(time) ? Math.max(0, Math.min(5, time)) : 0;
    const doorOpen = smoothstep(.08, 1.18, t);
    fridge.hinge.rotation.y = THREE.MathUtils.lerp(-25 * Math.PI / 180, -Math.PI * .62, doorOpen);
    // Slight post-open door rebound stays deterministic when the timeline is scrubbed.
    fridge.hinge.rotation.y -= Math.sin(t * 4.2 + handSeed) * .012 * doorOpen * (1 - smoothstep(1.0, 1.65, t));
    // Lift the existing interior spill smoothly after the cut so the cavity reads without adding a light.
    fridgeFill.intensity = 1 + doorOpen + 14.0 * smoothstep(3.0, 3.4, t);
    fridgeLight.intensity = 55 + 20 * doorOpen;

    const weightPhase = 2 * Math.PI * t / 2.4;
    const weightSway = Math.sin(weightPhase);
    const reachStep = smoothstep(.82, 1.20, t);
    const reachBlend = smoothstep(.85, 1.25, t) * (1 - smoothstep(2.55, 2.95, t));
    // Take a half pace diagonally toward the fridge before the hand reaches the shelf.
    character.root.position.set(-.30 - .45 * reachStep + .025 * weightSway, 0, -1.45 - .18 * reachStep);

    const lean = smoothstep(.85, 3.1, t);
    const anticipation = smoothstep(.40, .95, t) * (1 - smoothstep(1.2, 1.8, t));
    const bodyPose = mixPose(poses.idle, leaningPose, lean);
    // Face the open fridge after the hard cut, presenting the back of the head in the OTS shot.
    bodyPose.twist += bodyFacingCorrection + .40 * reachBlend - (t >= 3 ? Math.PI : 0);
    bodyPose.knees[0] += .06 * (.5 + .5 * weightSway);
    bodyPose.knees[1] += .06 * (.5 - .5 * weightSway);
    const armBlend = doorOpen;
    bodyPose.shoulders[1] = mixPair(restPose.shoulders[1], leaningPose.shoulders[1], armBlend);
    bodyPose.elbows[1] = THREE.MathUtils.lerp(restPose.elbows[1], leaningPose.elbows[1], armBlend);
    // Sweep the camera-side elbow outward across the torso, then fold the forearm into the upper lit shelf.
    bodyPose.shoulders[1] = mixPair(bodyPose.shoulders[1], [.75, 1.05], reachBlend);
    bodyPose.elbows[1] = THREE.MathUtils.lerp(bodyPose.elbows[1], -1.75, reachBlend);
    bodyPose.head[0] -= .07 * anticipation;
    bodyPose.head[1] = .10 * smoothstep(3.0, 3.2, t);
    bodyPose.head[0] = THREE.MathUtils.lerp(bodyPose.head[0], .06, smoothstep(3.0, 3.2, t));
    bodyPose.head[2] += .035 * smoothstep(3.0, 3.5, t);

    const surprise = smoothstep(1.0, 1.8, t) * (1 - smoothstep(1.8, 2.6, t));
    const smile = smoothstep(2.8, 3.4, t);
    const expression = {
      smile: expressions.neutral.smile * (1 - surprise) * (1 - smile) + expressions.surprised.smile * surprise + expressions.happy.smile * smile,
      open: expressions.surprised.open * surprise,
      mouthWidth: expressions.happy.mouthWidth,
      brow: expressions.surprised.brow * surprise + expressions.happy.brow * smile,
      tilt: expressions.surprised.tilt * surprise + expressions.happy.tilt * smile,
      furrow: expressions.worried.furrow * (1 - surprise) * (1 - smile),
      eye: 1 + (expressions.surprised.eye - 1) * surprise + (expressions.happy.eye - 1) * smile,
      cheek: expressions.neutral.cheek * (1 - surprise) * (1 - smile) + expressions.surprised.cheek * surprise + expressions.happy.cheek * smile
    };
    const glance = smoothstep(2.95, 3.3, t);
    const lookTarget = V(THREE.MathUtils.lerp(-1.00, .55, glance), THREE.MathUtils.lerp(1.65, 1.62, glance), THREE.MathUtils.lerp(-2.25, -.25, glance));
    if (t >= 3) lookTarget.set(-1.02, 1.42, -2.32);
    character.evaluate(t, { pose: bodyPose, expression, lookAt: lookTarget, blinkTimes: [.8, 3.6], reach: reachBlend > .45 });
    rig.rotation.z += .03 * weightSway;

    const push = smoothstep(0, 4, t);
    const reachWide = smoothstep(.85, 1.25, t) * (1 - smoothstep(2.55, 2.95, t));
    const swayPhase = t * 1.25 + handSeed;
    if (t < 3) {
      // Shot A preserves the established right-side push-in through the smile-start cut.
      camera.position.set(
        THREE.MathUtils.lerp(2.6, .55, push) + Math.sin(swayPhase) * .002,
        THREE.MathUtils.lerp(1.75, 1.62, push) + Math.cos(swayPhase * .83) * .002,
        THREE.MathUtils.lerp(1.6, -.25, push)
      );
      cameraTarget.set(
        -.32 + Math.sin(swayPhase * .71) * .002,
        THREE.MathUtils.lerp(1.35, 2.20, push) + Math.cos(swayPhase) * .002,
        -1.45
      );
      // Hold a wider lens through the reach so the bent arm and lit shelf remain in the same shot.
      camera.fov = 43 + 5 * reachWide;
      camera.zoom = 1;
    } else {
      // Hard cut to a locked, tighter over-shoulder view; keep the character in the left third and the fridge beside him.
      camera.position.set(2.8, 2.4, .5);
      cameraTarget.set(-1.02, 1.35, -2.35);
      camera.fov = 50;
      camera.zoom = 1;
    }
    // The camera/door move has no temporal-AA or motion-blur history; keep refrigerator edges crisp throughout.
    post.setDofEnabled(false);
    camera.aspect = renderer.domElement.width / Math.max(renderer.domElement.height, 1);
    camera.lookAt(cameraTarget);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    character.root.updateMatrixWorld(true);
    headPivot.updateMatrixWorld(true);
    if (t < 3) faceFocus.copy(headPivot.localToWorld(V(0, 0, .285)));
    else faceFocus.set(-1.02, 1.42, -2.32);
    post.setFocus(faceFocus);
    scene.updateMatrixWorld(true);
    return { time: t, doorOpen, facingDot, focus: faceFocus.clone() };
  }
  scene.evaluate = evaluate;
  evaluate(0);

  return {
    scene, camera, character, post, fridge,
    evaluate,
    render(time = 0) {
      evaluate(time);
      post.render(time);
    },
    dispose() { post.dispose(); }
  };
}

export default createKitchenScene;
