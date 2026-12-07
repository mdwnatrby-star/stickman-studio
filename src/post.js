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
    uAspect: { value: 720 / 1280 },
    uWarmth: { value: .30 },
    uCool: { value: .32 },
    uVignette: { value: .19 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uAspect;
    uniform float uWarmth;
    uniform float uCool;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
      float shadows = 1.0 - smoothstep(0.08, 0.48, luminance);
      float highlights = smoothstep(0.38, 0.92, luminance);
      color *= mix(vec3(1.0), vec3(0.84, 1.015, 1.06), shadows * uCool);
      color *= mix(vec3(1.0), vec3(1.06, 1.02, 0.94), highlights * uWarmth);
      color = (color - vec3(0.18)) * 1.08 + vec3(0.18);
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float vignette = smoothstep(0.22, 0.59, length(p)) * uVignette;
      color *= 1.0 - vignette;
      gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    }
  `
};

const dofShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uFocus: { value: 3.0 },
    uAperture: { value: .08 },
    uMaxBlur: { value: .018 },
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
    uniform float uAspect;
    uniform float uNear;
    uniform float uFar;
    varying vec2 vUv;
    void main() {
      float depth = unpackRGBAToDepth(texture2D(tDepth, vUv));
      float viewZ = perspectiveDepthToViewZ(depth, uNear, uFar);
      float coc = clamp(abs(-viewZ - uFocus) / max(uFocus, 0.001) * uAperture, 0.0, uMaxBlur);
      vec2 delta = vec2(coc / max(uAspect, 0.001), coc);
      vec4 color = texture2D(tDiffuse, vUv) * 0.40;
      color += texture2D(tDiffuse, vUv + vec2(delta.x, 0.0)) * 0.15;
      color += texture2D(tDiffuse, vUv - vec2(delta.x, 0.0)) * 0.15;
      color += texture2D(tDiffuse, vUv + vec2(0.0, delta.y)) * 0.15;
      color += texture2D(tDiffuse, vUv - vec2(0.0, delta.y)) * 0.15;
      gl_FragColor = vec4(color.rgb, 1.0);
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
    this.depthTarget = new THREE.WebGLRenderTarget(360, 640, {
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
    this.material.uniforms.uAperture.value = options.aperture ?? .08;
    this.material.uniforms.uMaxBlur.value = options.maxBlur ?? .018;
    this.fsQuad = new FullScreenQuad(this.material);
    this._clearColor = new THREE.Color();
    this._viewPoint = new THREE.Vector3();
    this.setFocus(options.focus ?? new THREE.Vector3(0, 2.2, .3));
  }

  setFocus(worldPoint) {
    if (!worldPoint?.isVector3) throw new TypeError('setFocus expects a THREE.Vector3 world point');
    this.camera.updateMatrixWorld(true);
    this._viewPoint.copy(worldPoint).applyMatrix4(this.camera.matrixWorldInverse);
    this.material.uniforms.uFocus.value = Math.max(this.camera.near, -this._viewPoint.z);
  }

  setSize(width, height) {
    this.depthTarget.setSize(Math.max(1, Math.round(width * .5)), Math.max(1, Math.round(height * .5)));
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
    bloomPass = new UnrealBloomPass(new THREE.Vector2(360, 640), opts.bloomStrength ?? .42, .48, opts.bloomThreshold ?? .90);
    const setBloomSize = bloomPass.setSize.bind(bloomPass);
    bloomPass.setSize = (width, height) => setBloomSize(Math.max(1, Math.round(width * .5)), Math.max(1, Math.round(height * .5)));
    passes.push(bloomPass);
    effects.push(bloomPass);
  }
  if (opts.grade !== false) {
    gradePass = new ShaderPass(gradeShader);
    gradePass.uniforms.uWarmth.value = opts.warmth ?? .16;
    gradePass.uniforms.uCool.value = opts.cool ?? .18;
    gradePass.uniforms.uVignette.value = opts.vignette ?? .13;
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
      if (gradePass) gradePass.uniforms.uAspect.value = size.x / Math.max(size.y, 1);
      composer.render(0);
    },
    setFocus(worldPoint) {
      if (!worldPoint?.isVector3) throw new TypeError('setFocus expects a THREE.Vector3 world point');
      updateFocus(worldPoint);
    },
    dispose() {
      composer.dispose();
      for (const pass of effects) pass.dispose();
    }
  };
}
