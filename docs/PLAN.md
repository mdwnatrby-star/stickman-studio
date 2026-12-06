# Feasibility plan (free stack)

## Rendering approach
three.js scene rendered in headless Chrome (puppeteer-core, software GL via SwiftShader). No GPU, no paid service.
Measured: 720x1280 frame with soft shadows, 2048 shadow map and MSAA takes about 0.22 s. A 75 s video at 24 fps is about 1800 frames, roughly 7 minutes of render. Fine for one video per day.

## Look: 3D-style stickman
- Capsule limbs plus sphere joints, glossy clearcoat material, spherical head with simple 3D eyes and mouth.
- Key light plus pink rim light plus hemisphere fill, soft shadows on a reflective floor, fog for depth.
- Real perspective camera: dolly, orbit, push-in per scene. Floating props for parallax.
- Colors and materials chosen per story, not from a shared theme.

## No templates
A story is a script of scenes. Each scene is its own small JS module (staging, props, camera path, lighting), written for that story. Shared code is only the figure rig (skeleton, poses, IK-lite), the render loop and the gates. No fixed layouts.

## Known limits (honest)
- Software GL is slow for bloom, depth of field and heavy post effects. Cheap fakes only (fog, vignette) unless measured.
- Faces are simple (two eyes and a mouth). Expressions need blend shapes on the head, a planned task.
- Poses are hand-set for now. Walk cycles and gestures need a small rig with animation curves (Arena task).

## Arena task queue (one file or feature each, we review every diff)
1. rig.js: skeleton with named joints and pose interpolation (acceptance: render 3 poses, joints stay connected).
2. render.mjs: deterministic frame loop to mp4 with audio mux (acceptance: 5 s test clip, frame count matches).
3. face.js: eye blink, brows, mouth shapes driven by audio envelope.
4. camera.js: dolly, orbit, push-in with easing.
5. gates: script and render quality checks ported as generic utilities only if needed.
