import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHARACTER_DESIGN, createCharacter, expressions, poses } from '../src/character.js';

const bounds = object => new THREE.Box3().setFromObject(object);
const meshesIn = (root, predicate = () => true) => {
  const result = [];
  root.traverse(object => { if (object.isMesh && predicate(object)) result.push(object); });
  return result;
};

test('adult proportions are measured from the actual head, shirt, limb, and shoe geometry', () => {
  const character = createCharacter({ seed: 41 });
  character.root.updateMatrixWorld(true);
  const measured = character.root.userData.measuredProportions;
  const face = character.parts.exposedSkin.find(object => object.userData.allowedSkin === 'face');
  const headBounds = bounds(face);
  assert.ok(Math.abs(headBounds.getSize(new THREE.Vector3()).y - .255) < .002);
  assert.ok(Math.abs(headBounds.getSize(new THREE.Vector3()).x - .205) < .002);
  assert.ok(Math.abs(measured.visibleNeckGap - .05) <= .01, `collar-to-jaw gap ${measured.visibleNeckGap.toFixed(3)}m`);
  assert.ok(Math.abs(measured.totalHeight - 2) < .03, `body height ${measured.totalHeight.toFixed(3)}m`);
  assert.ok(measured.headWidth < measured.shoulderSpan * .60, 'head must stay distinctly narrower than shoulders');
  assert.ok(Math.abs(measured.shoulderSpan - .40) < .002);
  assert.ok(measured.waistWidth < measured.shirtShoulderWidth * .75, 'shirt must visibly taper to a narrow waist');
  assert.ok(Math.abs(measured.waistWidth - .245) < .02);
  assert.ok(Math.abs(measured.hipWidth - .285) < .02);
  assert.ok(Math.abs(measured.upperArmLength - .395) < .01);
  assert.ok(Math.abs(measured.forearmLength - .365) < .01);
  assert.ok(Math.abs(measured.wristY - .72) < .04, `neutral wrist should rest at mid-thigh (${measured.wristY.toFixed(3)}m)`);
  assert.ok(Math.abs(measured.shirtShoulderToHemLength - .645) < .01, 'shirt tail should reach below the waistband top');
  assert.ok(Math.abs(measured.upperLegLength - .435) < .01);
  assert.ok(Math.abs(measured.lowerLegLength - .465) < .01);
  assert.ok(measured.shoeBounds[1] < .14, 'shoe height must remain low profile');
  assert.ok(measured.shoeBounds[2] < .30, 'shoe length must stay proportionate to the adult figure');
  assert.equal(CHARACTER_DESIGN.totalHeight, 2);
});

test('shirt, trousers, and shoes are fitted opaque garments with fabric response and body coverage', () => {
  const character = createCharacter({ seed: 8 });
  const { shirt, trousers, shoes, hair } = character.parts.garments;
  assert.ok(shirt.length >= 14, `expected a torso, two sleeves, cuffs, collar, placket and hem; got ${shirt.length}`);
  assert.ok(trousers.length >= 9, `expected a fitted waistband, seat, two legs, hems, and fly; got ${trousers.length}`);
  assert.ok(shoes.length >= 12, `expected two shaped shoes, outsoles and laces; got ${shoes.length}`);
  assert.ok(hair.length >= 7, `expected a fitted hair cap and sculpted locks; got ${hair.length}`);
  assert.equal(meshesIn(character.root, object => /hatch|scratch|woven fold|shirt elbow fold|trouser knee fold/i.test(object.name)).length, 0, 'decorative sleeve/back strokes should not return');

  const shirtBody = shirt.find(object => object.name === 'tailored shirt torso');
  const pantsSeat = trousers.find(object => object.name === 'shaped trouser seat');
  const waistband = trousers.find(object => object.name === 'continuous trouser waistband');
  const trouserFly = trousers.find(object => object.name === 'curved trouser fly seam');
  const shirtHem = shirt.find(object => object.name === 'continuous fitted shirt hem binding');
  const shoeUpper = shoes.find(object => object.name === 'fitted leather shoe upper');
  const shirtBounds = bounds(shirtBody), waistbandBounds = bounds(waistband), seatBounds = bounds(pantsSeat);
  assert.ok(bounds(waistband).getSize(new THREE.Vector3()).y < .08, 'waistband should be a fitted narrow band, not a shorts-like pelvis block');
  assert.ok(seatBounds.max.y <= shirtBounds.min.y + .003, 'trouser seat must tuck below the shirt hem without intersecting its lower edge');
  assert.ok(Math.min(shirtBounds.max.y, waistbandBounds.max.y) - Math.max(shirtBounds.min.y, waistbandBounds.min.y) > .05, 'shirt tail must visibly overlap the waistband');
  assert.ok(waistbandBounds.min.y < shirtBounds.min.y, 'waistband should continue below the shirt tail');
  assert.equal(trouserFly.geometry.type, 'TubeGeometry', 'fly should be a curved seam, not a rectangular front flap');
  assert.equal(shirtHem.geometry.type, 'CylinderGeometry', 'hem should be a continuous fabric binding, not a floating stroke');
  for (const garment of [shirtBody, pantsSeat, shoeUpper]) {
    assert.ok(garment?.isMesh && garment.geometry.attributes.position.count > 50);
    assert.ok(garment.material.isMeshStandardMaterial);
    assert.ok(garment.material.roughness >= .65, `${garment.name} must read as fabric/leather rather than plastic`);
    assert.equal(garment.material.metalness, 0);
  }
  assert.ok(shirtBody.material.bumpMap, 'shirt must carry fine fabric texture response');
  assert.ok(pantsSeat.material.bumpMap, 'trousers must carry fine fabric texture response');

  for (const [pose, expression] of [['idle', 'neutral'], ['point', 'happy'], ['thinking', 'thinking'], ['shrug', 'worried'], ['walk-contact', 'neutral']]) {
    character.evaluate(1.25, { pose, expression, reach: pose === 'point' });
    character.root.updateMatrixWorld(true);
    for (const garment of [...shirt, ...trousers, ...shoes]) assert.ok(garment.visible, `${garment.name} disappeared in ${pose}`);
  }
  const allSkinMeshes = meshesIn(character.root, object => object.material?.name === 'exposed-skin-only');
  assert.ok(allSkinMeshes.length > 20, 'face and individually modeled hands should remain exposed');
  const allowed = new Set(['face', 'face-detail', 'ear', 'neck', 'hand']);
  for (const mesh of allSkinMeshes) {
    assert.ok(allowed.has(mesh.userData.allowedSkin), `skin material leaked onto ${mesh.name}`);
  }
  assert.equal(meshesIn(character.root, object => object.material?.name === 'exposed-skin-only' && !object.userData.allowedSkin).length, 0);
  assert.ok(!meshesIn(character.root).some(object => /bare torso|bare arm|bare leg|shoulder ball|elbow ball|knee ball/i.test(object.name)));
});

test('hair silhouette and phone-size facial features are actual fitted geometry', () => {
  const character = createCharacter({ seed: 12 });
  const faceFeatures = meshesIn(character.root, object => object.userData.facialFeature);
  const eyes = faceFeatures.filter(object => object.userData.facialFeature === 'eye');
  const brows = faceFeatures.filter(object => object.userData.facialFeature === 'brow');
  const mouth = faceFeatures.filter(object => object.userData.facialFeature === 'mouth');
  const hairMeshes = meshesIn(character.root, object => object.userData.garment === 'hair');
  assert.equal(eyes.length, 2);
  assert.equal(brows.length, 2);
  assert.equal(mouth.length, 1);
  assert.ok(hairMeshes.length >= 7);
  assert.ok(hairMeshes.some(object => object.name.includes('side-part')));
  assert.ok(hairMeshes.some(object => object.name.includes('strand')));
  const eyeDiameter = bounds(eyes[0]).getSize(new THREE.Vector3()).x;
  const halfWidthPixelsPerWorld = 640 / CHARACTER_DESIGN.totalHeight;
  assert.ok(eyeDiameter * halfWidthPixelsPerWorld >= 10, 'each eye must retain at least 10 px of diameter at 360 px-wide full-body scale');
  const left = bounds(eyes[0]).getCenter(new THREE.Vector3());
  const right = bounds(eyes[1]).getCenter(new THREE.Vector3());
  assert.ok(left.distanceTo(right) > eyeDiameter, 'eyes must remain clearly separated at phone size');
  for (const [expressionName, expression] of Object.entries(expressions)) {
    assert.ok(Number.isFinite(expression.open ?? 0), `${expressionName} mouth opening`);
  }
});

test('all articulated clothing and face transforms stay finite across story action poses', () => {
  const character = createCharacter({ seed: 37 });
  const times = [0, .4, 1.1, 2.2, 4.8, 6.1, 8.4, 10.2, 12.5, 16.3, 19.6];
  for (const [index, pose] of Object.keys(poses).entries()) {
    character.evaluate(times[index % times.length], { pose, expression: Object.keys(expressions)[index % Object.keys(expressions).length], reach: index % 2 === 0 });
    character.root.updateMatrixWorld(true);
    for (const object of [character.root, ...character.hands, ...character.elbows, ...character.wrists, ...character.knees, ...character.ankles]) {
      assert.ok(object.position.toArray().every(Number.isFinite), `${object.name} position for ${pose}`);
      assert.ok(object.quaternion.toArray().every(Number.isFinite), `${object.name} rotation for ${pose}`);
    }
  }
});

test('world-space two-bone reach stays accurate on a rotated, translated root', () => {
  const character = createCharacter({ seed: 37 });
  character.root.position.set(-.65, 0, .70);
  character.root.rotation.y = .42;
  const target = new THREE.Vector3(.02, 1.45, .415);
  character.evaluate(2, { armTarget: target, armSide: 1, reach: true });
  character.root.updateMatrixWorld(true);
  const hand = character.hands[1].getWorldPosition(new THREE.Vector3());
  assert.ok(hand.distanceTo(target) < .02, `hand missed the world target by ${hand.distanceTo(target).toFixed(3)}m`);
});
