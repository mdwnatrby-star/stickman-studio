import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const gradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uAspect: { value: 720 / 1280 },
    uNear: { value: .08 },
    uFar: { value: 40.0 },
    uFocus: { value: 3.0 },
    uFocusGuard: { value: .20 },
    uUseFocusMask: { value: 0.0 },
    uWarmth: { value: .30 },
    uCool: { value: .32 },
    uVignette: { value: .10 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform float uAspect;
    uniform float uNear;
    uniform float uFar;
    uniform float uFocus;
    uniform float uFocusGuard;
    uniform float uUseFocusMask;
    uniform float uWarmth;
    uniform float uCool;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec3 source = texture2D(tDiffuse, vUv).rgb;
      float luminance = dot(source, vec3(0.2126, 0.7152, 0.0722));
      float shadows = 1.0 - smoothstep(0.08, 0.48, luminance);
      float highlights = smoothstep(0.38, 0.92, luminance);
      float focusGrade = 1.0;
      if (uUseFocusMask > 0.5) {
        float depth = unpackRGBAToDepth(texture2D(tDepth, vUv));
        float distanceFromCamera = -perspectiveDepthToViewZ(depth, uNear, uFar);
        focusGrade = smoothstep(uFocusGuard, uFocusGuard + 0.42, abs(distanceFromCamera - uFocus));
      }
      vec3 color = source;
      color *= mix(vec3(1.0), vec3(0.84, 1.015, 1.06), shadows * uCool * focusGrade);
      color *= mix(vec3(1.0), vec3(1.06, 1.02, 0.94), highlights * uWarmth * focusGrade);
      float hueLuminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color *= luminance / max(hueLuminance, 0.0001);
      vec3 contrast = (color - vec3(0.08)) * 1.08 + vec3(0.08);
      color = mix(color, contrast, focusGrade);
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float vignette = smoothstep(0.22, 0.59, length(p)) * uVignette;
      color *= 1.0 - vignette;
      color *= 1.28;
      gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    }
  `
};

const dofShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uFocus: { value: 3.0 },
    uAperture: { value: .06 },
    uMaxBlur: { value: .006 },
    uFocusTolerance: { value: .9 },
    uAspect: { value: 720 / 1280 },
    uNear: { value: .08 },
    uFar: { value: 40.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform float uFocus;
    uniform float uAperture;
    uniform float uMaxBlur;
    uniform float uFocusTolerance;
    uniform float uAspect;
    uniform float uNear;
    uniform float uFar;
    varying vec2 vUv;

    float viewDistance(vec2 uv) {
      float depth = unpackRGBAToDepth(texture2D(tDepth, uv));
      return -perspectiveDepthToViewZ(depth, uNear, uFar);
    }

    float circleOfConfusion(float distanceFromCamera) {
      float defocus = max(abs(distanceFromCamera - uFocus) - uFocusTolerance, 0.0);
      return clamp(defocus / max(uFocus, 0.001) * uAperture, 0.0, uMaxBlur);
    }

    vec4 depthAwareTap(vec2 uv, float centerDistance, float centerCoc) {
      vec2 sampleUv = clamp(uv, vec2(0.0), vec2(1.0));
      float sampleDistance = viewDistance(sampleUv);
      float sampleCoc = circleOfConfusion(sampleDistance);
      if (sampleDistance < centerDistance - 0.02 && sampleCoc < centerCoc * 0.75) {
        return vec4(0.0);
      }
      return vec4(texture2D(tDiffuse, sampleUv).rgb, 1.0);
    }

    void main() {
      float centerDistance = viewDistance(vUv);
      float centerCoc = circleOfConfusion(centerDistance);
      vec4 sharp = texture2D(tDiffuse, vUv);
      if (centerCoc <= 0.000001) {
        gl_FragColor = sharp;
        return;
      }
      vec2 radius = vec2(centerCoc / max(uAspect, 0.001), centerCoc);
      // Four cardinal offsets plus the center retain the subtle DOF softness at lower shader cost.
      vec2 d0 = vec2(radius.x, 0.0);
      vec2 d2 = vec2(0.0, radius.y);
      vec4 sum = sharp;
      float weight = 1.0;
      vec4 tap;
      tap = depthAwareTap(vUv + d0, centerDistance, centerCoc); sum += tap; weight += tap.a;
      tap = depthAwareTap(vUv + d2, centerDistance, centerCoc); sum += tap; weight += tap.a;
      tap = depthAwareTap(vUv - d0, centerDistance, centerCoc); sum += tap; weight += tap.a;
      tap = depthAwareTap(vUv - d2, centerDistance, centerCoc); sum += tap; weight += tap.a;
      gl_FragColor = vec4(sum.rgb / max(weight, 1.0), 1.0);
    }
  `
};

class FastDofPass extends Pass {
  constructor(scene, camera, options = {}) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = true;
    this.depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    this.depthMaterial.blending = THREE.NoBlending;
    this.depthMaterial.toneMapped = false;
    // Quarter-resolution depth keeps the lightweight blur pass from paying full-scene cost at output resolution.
    this.depthTarget = new THREE.WebGLRenderTarget(180, 320, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false
    });
    this.material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(dofShader.uniforms),
      vertexShader: dofShader.vertexShader,
      fragmentShader: dofShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.material.uniforms.tDepth.value = this.depthTarget.texture;
    this.material.uniforms.uAperture.value = options.aperture ?? .06;
    this.material.uniforms.uMaxBlur.value = options.maxBlur ?? .006;
    this.material.uniforms.uFocusTolerance.value = options.focusTolerance ?? .9;
    this.fsQuad = new FullScreenQuad(this.material);
    this._clearColor = new THREE.Color();
    this._viewPoint = new THREE.Vector3();
    this.setFocus(options.focus ?? new THREE.Vector3(0, 2.2, .3));
  }

  setFocus(worldPoint) {
    if (!worldPoint?.isVector3) throw new TypeError('setFocus expects a THREE.Vector3 world point');
    this.camera.updateMatrixWorld(true);
    this._viewPoint.copy(worldPoint).applyMatrix4(this.camera.matrixWorldInverse);
    this.focusDistance = Math.max(this.camera.near, -this._viewPoint.z);
    this.material.uniforms.uFocus.value = this.focusDistance;
  }

  setSize(width, height) {
    this.depthTarget.setSize(Math.max(1, Math.round(width * .25)), Math.max(1, Math.round(height * .25)));
    this.material.uniforms.uAspect.value = width / Math.max(height, 1);
  }

  render(renderer, writeBuffer, readBuffer) {
    const oldTarget = renderer.getRenderTarget();
    const oldAutoClear = renderer.autoClear;
    const oldClearAlpha = renderer.getClearAlpha();
    const oldOverride = this.scene.overrideMaterial;
    renderer.getClearColor(this._clearColor);
    this.scene.overrideMaterial = this.depthMaterial;
    renderer.autoClear = false;
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(this.depthTarget);
    renderer.clear(true, true, true);
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = oldOverride;
    renderer.setClearColor(this._clearColor, oldClearAlpha);
    renderer.autoClear = oldAutoClear;
    this.material.uniforms.tDiffuse.value = readBuffer.texture;
    this.material.uniforms.uNear.value = this.camera.near;
    this.material.uniforms.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.fsQuad.render(renderer);
    renderer.setRenderTarget(oldTarget);
  }

  dispose() {
    this.depthTarget.dispose();
    this.depthMaterial.dispose();
    this.material.dispose();
    this.fsQuad.dispose();
  }
}

export function createPost(renderer, scene, camera, opts = {}) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const passes = [renderPass];
  const effects = [];
  let dofPass = null;
  let bloomPass = null;
  let gradePass = null;

  if (opts.dof !== false) {
    dofPass = new FastDofPass(scene, camera, opts);
    passes.push(dofPass);
    effects.push(dofPass);
  }
  if (opts.bloom !== false) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(360, 640), opts.bloomStrength ?? .35, .30, opts.bloomThreshold ?? .95);
    // Keep the two finest bloom scales; the broader mips add costly blur passes at this portrait output size.
    const bloomMipCount = Math.min(2, bloomPass.nMips);
    if (bloomMipCount < bloomPass.nMips) {
      for (let i = bloomMipCount; i < bloomPass.nMips; i++) {
        bloomPass.renderTargetsHorizontal[i].dispose();
        bloomPass.renderTargetsVertical[i].dispose();
        bloomPass.separableBlurMaterials[i].dispose();
      }
      bloomPass.renderTargetsHorizontal.length = bloomMipCount;
      bloomPass.renderTargetsVertical.length = bloomMipCount;
      bloomPass.separableBlurMaterials.length = bloomMipCount;
      bloomPass.nMips = bloomMipCount;
      const previousComposite = bloomPass.compositeMaterial;
      bloomPass.compositeMaterial = bloomPass.getCompositeMaterial(bloomMipCount);
      const bloomTerms = Array.from({ length: bloomMipCount }, (_, i) =>
        `lerpBloomFactor(bloomFactors[${i}]) * vec4(bloomTintColors[${i}], 1.0) * texture2D(blurTexture${i + 1}, vUv)`
      ).join(' + ');
      const compositeShader = bloomPass.compositeMaterial.fragmentShader;
      const expressionStart = compositeShader.indexOf('gl_FragColor = bloomStrength * (');
      const expressionEnd = compositeShader.indexOf(';', expressionStart);
      if (expressionStart === -1 || expressionEnd === -1) throw new Error('Could not configure reduced bloom composite shader');
      bloomPass.compositeMaterial.fragmentShader = `${compositeShader.slice(0, expressionStart)}gl_FragColor = bloomStrength * ( ${bloomTerms} );${compositeShader.slice(expressionEnd + 1)}`;
      bloomPass.compositeMaterial.needsUpdate = true;
      previousComposite.dispose();
      const factors = [1.0, 0.8, 0.6].slice(0, bloomMipCount);
      const tints = Array.from({ length: bloomMipCount }, () => new THREE.Vector3(1, 1, 1));
      for (let i = 0; i < bloomMipCount; i++) {
        bloomPass.compositeMaterial.uniforms[`blurTexture${i + 1}`].value = bloomPass.renderTargetsVertical[i].texture;
      }
      bloomPass.bloomTintColors = tints;
      bloomPass.compositeMaterial.uniforms.bloomStrength.value = opts.bloomStrength ?? .35;
      bloomPass.compositeMaterial.uniforms.bloomRadius.value = bloomPass.radius;
      bloomPass.compositeMaterial.uniforms.bloomFactors.value = factors;
      bloomPass.compositeMaterial.uniforms.bloomTintColors.value = tints;
    }
    bloomPass.materialHighPassFilter.fragmentShader = `
      uniform sampler2D tDiffuse;
      uniform vec3 defaultColor;
      uniform float defaultOpacity;
      uniform float luminosityThreshold;
      uniform float smoothWidth;
      varying vec2 vUv;
      void main() {
        vec4 source = texture2D(tDiffuse, vUv);
        float luma = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));
        float catchlight = smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, luma);
        float redDominance = max(source.r - max(source.g, source.b), 0.0) / max(source.r, 0.001);
        float redAccent = smoothstep(0.55, 0.85, source.r) * smoothstep(0.55, 0.75, redDominance);
        float alpha = max(catchlight, redAccent * 0.9);
        gl_FragColor = mix(vec4(defaultColor, defaultOpacity), source, alpha);
      }
    `;
    const setBloomSize = bloomPass.setSize.bind(bloomPass);
    bloomPass.setSize = (width, height) => setBloomSize(Math.max(1, Math.round(width * .25)), Math.max(1, Math.round(height * .25)));
    passes.push(bloomPass);
    effects.push(bloomPass);
  }
  let gradeDepthFallback = null;
  if (opts.grade !== false) {
    gradePass = new ShaderPass(gradeShader);
    gradePass.uniforms.uWarmth.value = opts.warmth ?? .16;
    gradePass.uniforms.uCool.value = opts.cool ?? .18;
    gradePass.uniforms.uVignette.value = opts.vignette ?? .10;
    gradePass.uniforms.uUseFocusMask.value = dofPass ? 1.0 : 0.0;
    if (dofPass) {
      gradePass.uniforms.tDepth.value = dofPass.depthTarget.texture;
    } else {
      gradeDepthFallback = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
      gradeDepthFallback.needsUpdate = true;
      gradePass.uniforms.tDepth.value = gradeDepthFallback;
    }
    passes.push(gradePass);
    effects.push(gradePass);
  }
  const outputPass = new OutputPass();
  passes.push(outputPass);
  effects.push(outputPass);
  for (const pass of passes) composer.addPass(pass);

  const size = new THREE.Vector2();
  const lastSize = new THREE.Vector2();
  let focusPoint = opts.focus?.isVector3 ? opts.focus.clone() : new THREE.Vector3(0, 2.2, .3);
  const updateFocus = point => {
    focusPoint.copy(point);
    dofPass?.setFocus(focusPoint);
    if (gradePass && dofPass) gradePass.uniforms.uFocus.value = dofPass.focusDistance;
  };
  updateFocus(focusPoint);

  return {
    render(_t = 0) {
      renderer.getSize(size);
      if (size.x !== lastSize.x || size.y !== lastSize.y) {
        composer.setSize(size.x, size.y);
        lastSize.copy(size);
      }
      dofPass?.setFocus(focusPoint);
      if (gradePass) {
        gradePass.uniforms.uAspect.value = size.x / Math.max(size.y, 1);
        gradePass.uniforms.uNear.value = camera.near;
        gradePass.uniforms.uFar.value = camera.far;
        if (dofPass) gradePass.uniforms.uFocus.value = dofPass.focusDistance;
      }
      composer.render(0);
    },
    setFocus(worldPoint) {
      if (!worldPoint?.isVector3) throw new TypeError('setFocus expects a THREE.Vector3 world point');
      updateFocus(worldPoint);
    },
    setDofEnabled(enabled) {
      const active = Boolean(enabled);
      if (dofPass) dofPass.enabled = active;
      if (gradePass && dofPass) gradePass.uniforms.uUseFocusMask.value = active ? 1.0 : 0.0;
    },
    dispose() {
      composer.dispose();
      for (const pass of effects) pass.dispose();
      gradeDepthFallback?.dispose();
    }
  };
}
