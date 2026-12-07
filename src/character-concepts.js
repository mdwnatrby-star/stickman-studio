import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const palette = {
  pip: { skin: 0xf4c9a9, clothing: 0xe77f58, accent: 0x4d7b7a, hair: 0x694637, cheek: 0xe98978 },
  moss: { skin: 0xf1d79a, clothing: 0x77977a, accent: 0xe69779, hair: 0x4e6553, cheek: 0xe69383 },
  skip: { skin: 0xf3c2a4, clothing: 0x9582bc, accent: 0xe7b953, hair: 0x4b3c54, cheek: 0xe9907d }
};

function material(color, roughness = .82) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}
function ellipsoid(parent, name, color, position, scale, rotation = 0) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), material(color));
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.z = rotation;
  mesh.castShadow = false; mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}
function softLimb(parent, name, color, points, radii) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => V(...point)), false, 'centripetal');
  const longitudinal = 36, radial = 16, frames = curve.computeFrenetFrames(longitudinal, false);
  const positions = [], indices = [];
  const radiusAt = t => {
    const scaled = t * (radii.length - 1), index = Math.min(radii.length - 2, Math.floor(scaled));
    const u = scaled - index, eased = u * u * (3 - 2 * u);
    return THREE.MathUtils.lerp(radii[index], radii[index + 1], eased);
  };
  for (let row = 0; row <= longitudinal; row++) {
    const t = row / longitudinal, center = curve.getPointAt(t), radius = radiusAt(t);
    for (let side = 0; side <= radial; side++) {
      const angle = side / radial * Math.PI * 2;
      const offset = frames.normals[row].clone().multiplyScalar(Math.cos(angle) * radius)
        .addScaledVector(frames.binormals[row], Math.sin(angle) * radius);
      positions.push(center.x + offset.x, center.y + offset.y, center.z + offset.z);
      if (row < longitudinal && side < radial) {
        const a = row * (radial + 1) + side, b = a + radial + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material(color)); mesh.name = name; mesh.castShadow = false; mesh.receiveShadow = false; parent.add(mesh); return mesh;
}
function eye(head, name, x, y, z, diameter, irisColor, roll = 0) {
  const group = new THREE.Group(); group.name = `${name} eye`; group.position.set(x, y, z); group.rotation.z = roll; head.add(group);
  const white = ellipsoid(group, `${name} soft eye white`, 0xfff1dc, [0, 0, 0], [diameter * .50, diameter * .58, .014]);
  ellipsoid(group, `${name} iris`, irisColor, [.003, -.004, .014], [diameter * .255, diameter * .31, .009]);
  ellipsoid(group, `${name} pupil`, 0x302a2a, [.004, -.004, .021], [diameter * .13, diameter * .20, .005]);
  ellipsoid(group, `${name} catchlight`, 0xffffff, [-diameter * .08, diameter * .16, .026], [diameter * .065, diameter * .075, .003]);
  return { group, white };
}
function softNeckBridge(head, name, color, headHeight, neckRadius, bodyX, bodyTopY) {
  const startY=-headHeight*.58, angle=head.rotation.z;
  const dx=bodyX-head.position.x, dy=bodyTopY-head.position.y;
  const baseX=Math.cos(angle)*dx+Math.sin(angle)*dy;
  const baseY=-Math.sin(angle)*dx+Math.cos(angle)*dy;
  const bridge=softLimb(head,`${name} tapered continuous head-to-body transition`,color,
    [[0,startY,0],[baseX*.42,startY+(baseY-startY)*.38,.002],[baseX*.78,startY+(baseY-startY)*.76,0],[baseX,baseY,0]],
    [neckRadius*.92,neckRadius,neckRadius*1.08,neckRadius*1.28]);
  return bridge;
}
function face(head, id, cfg) {
  const eyeDia = cfg.eye;
  const eyeY = -cfg.headH * .08;
  const irisColor = cfg.iris;
  const left = eye(head, `${id} left`, -.075, eyeY - .004, cfg.faceZ, eyeDia, irisColor, .06);
  const right = eye(head, `${id} right`, .064, eyeY + .014, cfg.faceZ, eyeDia * .97, irisColor, -.035);
  ellipsoid(head, `${id} left cheek`, cfg.cheek, [-.112, -.082, cfg.faceZ * .88], [.026, .014, .006], -.16);
  ellipsoid(head, `${id} right cheek`, cfg.cheek, [.116, -.066, cfg.faceZ * .88], [.024, .013, .006], .12);
  const browMat = material(cfg.hair, .92);
  const eyebrow = points => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x,y,z]) => V(x,y,z))), 12, .005, 7, false), browMat);
  const browL = eyebrow([[-.112,.035,cfg.faceZ],[-.080,.050,cfg.faceZ+.005],[-.045,.042,cfg.faceZ]]); browL.name = `${id} curious lifted brow`; head.add(browL);
  const browR = eyebrow([[.035,.046,cfg.faceZ],[.068,.052,cfg.faceZ+.005],[.103,.036,cfg.faceZ]]); browR.name = `${id} relaxed brow`; head.add(browR);
  const mouthCurve = new THREE.CatmullRomCurve3([V(-.030,-.105,cfg.faceZ+.008), V(-.008,-.116,cfg.faceZ+.012), V(.018,-.112,cfg.faceZ+.012), V(.040,-.096,cfg.faceZ+.006)]);
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 14, .0045, 7, false), material(0x74443d));
  mouth.name = `${id} asymmetrical warm smile`; head.add(mouth);
  return { eyes: [left, right], mouth };
}
function addArm(parent, id, skinColor, shoulder, elbow, wrist, radii, sleeveColor, cuffColor) {
  const path = [[shoulder[0]*.42,shoulder[1]-.035,shoulder[2]],shoulder,elbow,wrist];
  const curve = new THREE.CatmullRomCurve3(path.map(point => V(...point)), false, 'centripetal');
  softLimb(parent, `${id} continuously covered soft sleeve`, sleeveColor, path,
    [radii[0]*.86,radii[0]*1.08,radii[1]*1.08,radii[2]*1.08]);
  const cuffT=.91, cuffPoint=curve.getPointAt(cuffT), cuffDirection=curve.getTangentAt(cuffT).normalize();
  const cuff=new THREE.Mesh(new THREE.TorusGeometry(radii[2]*1.14,.005,8,24),material(cuffColor));
  cuff.name=`${id} soft contrasting wrist cuff`; cuff.position.copy(cuffPoint);
  cuff.quaternion.setFromUnitVectors(V(0,0,1),cuffDirection); parent.add(cuff);

  ellipsoid(parent, `${id} soft palm`, skinColor, wrist, [.050,.054,.036], .08);
  for(let finger=0;finger<3;finger++) {
    const spread=(finger-1)*.025, length=[.047,.053,.044][finger];
    ellipsoid(parent,`${id} separated rounded finger ${finger+1}`,skinColor,
      [wrist[0]+spread,wrist[1]-.030-length*.48,wrist[2]+.020], [.009,.026,.012], (finger-1)*.10);
  }
  ellipsoid(parent,`${id} rounded soft thumb`,skinColor,
    [wrist[0]+.043,wrist[1]-.025,wrist[2]+.020],[.016,.027,.013],-.42);
}
function addLeg(parent, id, color, hip, knee, ankle, shoeColor, shoeScale = [.09,.075,.15]) {
  softLimb(parent,`${id} continuous curved leg`,color,[hip,knee,ankle],[.061,.052,.036]);
  ellipsoid(parent, `${id} rounded shoe`, shoeColor, [ankle[0] + .02, Math.max(.08, ankle[1] - .045), ankle[2] + .035], shoeScale, id.includes('left') ? -.12 : .06);
}
function tuft(head, name, color, blobs) {
  for (const [index, [x,y,sx,sy,rz]] of blobs.entries()) ellipsoid(head, `${name} soft hair curl ${index + 1}`, color, [x,y,.015], [sx,sy,.055], rz);
}

function buildPip(group) {
  const p = palette.pip;
  const torso=ellipsoid(group, 'Pip short round pullover', p.clothing, [0,1.08,0], [.182,.29,.112], -.04);
  const head = new THREE.Group(); head.name = 'Pip round pebble head'; head.position.set(-.008,1.704,0); head.rotation.z = .105; group.add(head);
  ellipsoid(head,'Pip round soft face',p.skin,[0,0,0],[.210,.216,.145]);
  softNeckBridge(head,'Pip',p.skin,.216,.095,0,1.18);
  ellipsoid(head,'Pip integrated soft hair cap',p.hair,[0,.182,.014],[.157,.055,.090],-.06);
  tuft(head, 'Pip', p.hair, [[.075,.184,.074,.040,-.35],[.13,.165,.050,.032,.2],[-.015,.198,.043,.025,.25]]);
  face(head,'Pip',{eye:.052,headH:.432,faceZ:.128,iris:0x537e7b,cheek:p.cheek,hair:p.hair});
  addArm(group,'Pip left',p.skin,[-.17,1.19,0],[-.265,1.01,.004],[-.295,.88,.014],[.047,.039,.029],p.clothing,p.accent);
  addArm(group,'Pip waving right',p.skin,[.17,1.19,0],[.29,1.37,0],[.38,1.49,.018],[.047,.039,.029],p.clothing,p.accent);
  ellipsoid(group,'Pip small sweater pocket',p.accent,[-.070,.955,.106],[.045,.045,.009],-.18);
  addLeg(group,'Pip left',p.clothing,[-.095,.87,0],[-.142,.41,.004],[-.135,.14,.015],p.accent,[.085,.080,.145]);
  addLeg(group,'Pip right',p.clothing,[.095,.87,0],[.135,.47,0],[.17,.14,.018],p.accent,[.09,.080,.15]);
  return { group, head, detailParts:[head,torso] };
}
function buildMoss(group) {
  const p = palette.moss;
  const torsoProfile = [[0,-.34],[.12,-.34],[.18,-.29],[.215,-.17],[.222,-.03],[.208,.12],[.17,.25],[.105,.36],[0,.37]].map(([r,y])=>new THREE.Vector2(r,y));
  const torsoCurve = new THREE.SplineCurve(torsoProfile);
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoCurve.getPoints(48),48),material(p.clothing));
  torso.name='Moss soft pear-shaped tunic'; torso.position.set(0,1.02,0); torso.scale.z=.61; torso.rotation.z=-.06; group.add(torso);
  const head = new THREE.Group(); head.name='Moss round head'; head.position.set(.008,1.71,0); head.rotation.z=-.12; group.add(head);
  ellipsoid(head,'Moss gentle round face',p.skin,[0,0,0],[.185,.192,.132]);
  softNeckBridge(head,'Moss',p.skin,.192,.09,0,1.19);
  ellipsoid(head,'Moss integrated hair root',p.hair,[-.12,.13,.012],[.062,.14,.070],-.22);
  tuft(head,'Moss',p.hair,[[-.13,.085,.048,.10,-.28],[-.16,.015,.035,.06,-.20]]);
  face(head,'Moss',{eye:.047,headH:.384,faceZ:.116,iris:0x607e68,cheek:p.cheek,hair:p.hair});
  ellipsoid(group,'Moss curved pocket patch',p.accent,[-.078,.99,.133],[.047,.036,.010],-.22);
  addArm(group,'Moss left',p.skin,[-.17,1.31,0],[-.285,1.12,0],[-.32,.98,.01],[.047,.039,.029],p.clothing,p.accent);
  addArm(group,'Moss right resting at belly',p.skin,[.17,1.31,0],[.265,1.18,.015],[.20,1.07,.09],[.047,.039,.029],p.clothing,p.accent);
  addLeg(group,'Moss left',p.clothing,[-.10,.82,0],[-.18,.39,.005],[-.23,.12,.018],p.hair,[.09,.085,.15]);
  addLeg(group,'Moss right',p.clothing,[.10,.82,0],[.13,.44,0],[.22,.12,.018],p.hair,[.09,.085,.15]);
  return { group, head, detailParts:[head,torso] };
}
function buildSkip(group) {
  const p = palette.skip;
  const torso=ellipsoid(group,'Skip short soft hoodie',p.clothing,[-.018,1.02,0],[.166,.36,.106],.17);
  ellipsoid(group,'Skip small offset hoodie patch',p.accent,[-.083,1.14,.098],[.027,.034,.012],-.24);
  const head = new THREE.Group(); head.name='Skip round tilted head'; head.position.set(.036,1.70,0); head.rotation.z=.14; group.add(head);
  ellipsoid(head,'Skip warm round face',p.skin,[0,0,0],[.175,.18,.13]);
  softNeckBridge(head,'Skip',p.skin,.18,.085,-.018,1.17);
  ellipsoid(head,'Skip integrated hair root',p.hair,[-.01,.155,.010],[.13,.085,.075],.10);
  tuft(head,'Skip',p.hair,[[-.09,.15,.065,.038,-.22],[-.025,.186,.050,.03,.15],[.035,.17,.042,.026,.28]]);
  face(head,'Skip',{eye:.044,headH:.36,faceZ:.115,iris:0x657caa,cheek:p.cheek,hair:p.hair});
  addArm(group,'Skip left resting',p.skin,[-.16,1.18,0],[-.25,1.05,.01],[-.19,.96,.10],[.046,.038,.028],p.clothing,p.accent);
  addArm(group,'Skip raised right',p.skin,[.14,1.20,0],[.30,1.40,0],[.35,1.61,.012],[.046,.038,.028],p.clothing,p.accent);
  addLeg(group,'Skip left planted',p.clothing,[-.08,.86,0],[-.13,.43,.005],[-.18,.12,.018],p.clothing,[.095,.090,.16]);
  addLeg(group,'Skip right bent',p.clothing,[.09,.86,0],[.20,.51,.01],[.23,.20,.018],p.clothing,[.095,.090,.16]);
  return { group, head, detailParts:[head,torso] };
}

export function createCharacterConcepts(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xefe4d3);
  const ambient = new THREE.HemisphereLight(0xfff4de,0x88745e,2.1); scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffefdc,2.2); key.position.set(-3,5,5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xc3dce0,1.0); fill.position.set(4,2,3); scene.add(fill);
  const camera = new THREE.OrthographicCamera(-.75,.75,1.333,-1.333,.1,20);
  camera.position.set(0,1,5); camera.lookAt(0,1,0);
  const concepts = [
    { id:'pip', title:'PIP · THE ROUND PEBBLE', build:buildPip },
    { id:'moss', title:'MOSS · THE SOFT PEAR', build:buildMoss },
    { id:'skip', title:'SKIP · THE SPRINGY COMMA', build:buildSkip }
  ];
  const groups = new Map(), detailParts = new Map();
  for (const concept of concepts) {
    const group = new THREE.Group(); group.name=`concept ${concept.id}`; scene.add(group); const built=concept.build(group); groups.set(concept.id,group); detailParts.set(concept.id,built.detailParts);
  }
  const silhouettes = new THREE.MeshBasicMaterial({ color:0x171a1a });
  const getConcept = id => concepts.find(concept => concept.id===id);
  function render(id, view='front', silhouette=false) {
    const concept=getConcept(id), active=groups.get(id);
    if (!concept) throw new Error(`Unknown concept direction: ${id}`);
    for (const [key,group] of groups) group.visible=key===id;
    const visibleDetails=new Set(detailParts.get(id));
    for (const child of active.children) child.visible=view==='face' ? visibleDetails.has(child) : true;
    const activeHead=detailParts.get(id)[0];
    for (const child of activeHead.children) child.visible=true;
    scene.overrideMaterial = silhouette ? silhouettes : null;
    if (view==='face') {
      camera.left=-.40; camera.right=.40; camera.top=.49; camera.bottom=-.49;
      camera.position.set(0,1.63,4.5); camera.lookAt(0,1.63,0);
    } else {
      camera.left=-.75; camera.right=.75; camera.top=1.333; camera.bottom=-1.333;
      camera.position.set(0,1.0,5); camera.lookAt(0,1.0,0);
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
    if (renderer) renderer.render(scene,camera);
    return { id, title:concept.title, view, silhouette };
  }
  return { scene,camera,concepts:concepts.map(({id,title})=>({id,title})),render };
}
