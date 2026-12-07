# Character 001 — Adult stickman redesign brief

**Status:** approved design target; no character implementation is authorized until this document is committed on the active branch.

## Rejection and goal

The existing shared rig reads as a chibi doll: a head larger than its shoulder span, short limbs, exposed glossy body forms, spherical joints, and mitten-like hands. It is rejected as the project character. This design replaces that silhouette rather than decorating or relabeling it.

Build one recognizable, adult-proportioned, fully clothed modern-3D stickman. “Stickman” describes the simple readable anatomy and graphic silhouette—not exposed plastic cylinders. Clothing forms the visible body. There is one adult figure, no imported character model, and no accessory-based workaround for the rejected shape.

## Locked proportion sheet

Model height is **2.00 world units** from shoe sole to hair crown. Keep the rig slim, elongated, and readable in front, three-quarter, and profile views.

| Landmark / segment | World-space target | Acceptance relation |
| --- | ---: | --- |
| Total height | 2.00 | ground to crown, ±0.03 |
| Head, crown to chin | 0.255 | 12.75% of height; total-height/head-height = 7.84 |
| Head maximum width | 0.205 | 51% of the 0.40 shoulder span; never wider than shoulders |
| Shoulder span | 0.400 | 20% of total height |
| Waist span | 0.245 | visibly tapered shirt silhouette |
| Hip span | 0.285 | 71% of shoulder span |
| Neck, between collar and jaw | 0.050 | narrow transition; collar overlaps neck and leaves only a short skin reveal |
| Shirt shoulder-to-hem length | 0.645 | shoulders y=1.48, hem y=0.835; shirt tail overlaps waistband |
| Pelvis / trouser rise | 0.118 | waistband top y≈0.887 to crotch y≈0.77; shirt hem covers its upper edge and leaves a narrow exposed band |
| Upper leg, hip to knee | 0.435 | long thigh; knee center y≈0.455 in neutral stance |
| Lower leg, knee to ankle | 0.465 | ankle center y≈0.020; knee retains a small natural bend |
| Shoe sole to crown remainder | 0.130 | fitted shoe, with outsole at y=0; not oversized slippers |
| Upper arm, shoulder to elbow | 0.395 | elbow is a real bend at the sleeve, not a detached ball |
| Forearm, elbow to wrist | 0.365 | wrist rests near y=0.72 at mid-thigh; taper toward a visible cuff and hand |
| Palm length | 0.105 | narrow palm, no mitten silhouette |
| Finger length | 0.065–0.085 | four separated fingers plus a thumb; readable gaps at 360 px |

**Neutral landmarks:** shoulder centers at ±0.200, y=1.48; hip centers at ±0.142, y=0.89; knees y≈0.455; ankles y≈0.020. Keep limbs long and near-straight at rest, with slight natural elbow/knee softness. Joint pivots remain inside continuous sleeve/trouser shapes; no exposed polished spheres at shoulders, elbows, wrists, hips, knees, or ankles.

Dimensions are measured from generated geometry bounds and rig pivot positions—not inferred from object names. If a fit needs a small correction, preserve the ratios and document the measured value in tests/report.

## Clothing is the body silhouette

The visible body is a tailored, fitted outfit that follows the slim rig:

- **Shirt:** a matte, deep-ink teal overshirt, close to the torso without a superhero taper. Include a shaped collar, short button placket, shoulder seams, long sleeves, narrow cuffs, and a hem that overlaps the trouser waistband. Add restrained low-amplitude fold shading at underarms, elbows, waist, and hem; do not add floating hatch strokes or scratch-like fold lines across sleeves or back. The torso, upper arms, and forearms must not show the underlying skin material through the fabric at any approved pose.
- **Trousers:** fitted charcoal/slate trousers with a continuous waistband, fly seam, tapered legs, and distinct fabric folds at the hip, crotch, knees, and ankles. Use sewn-looking seams and subdued, non-metallic fabric shading. Both legs must remain clothed through a full walk, kneel, and reach.
- **Shoes:** low-profile, shaped leather/work shoes in muted warm brown with a distinct outsole, heel, toe box, and instep. Keep their length proportionate to the body; they must not read as rounded clown shoes.
- **Fabric response:** use rough, mostly diffuse materials with fine restrained weave/roughness variation, broad soft folds, and contact shading. Avoid clearcoat, mirror gloss, exposed chrome, or plastic-looking skin-colored cylinders as garment substitutes. Fold geometry must be integrated into garment surfaces, not floating decorative strips.

Allowed exposed skin is limited to the face, ears if present, and anatomically shaped hands. A narrow neck transition may show only between the collar and jaw. There must be no uncovered torso, shoulder caps, upper/lower arms, hips, thighs, knees, calves, or ankles in front/three-quarter/side proof poses.

## Hair

Use a deliberate **short side-part with a swept-back top and close tapered sides**. The silhouette must break the circular bare-scalp outline in front, three-quarter, and profile views. Build a fitted hair cap plus a few overlapping sculpted locks with a dark espresso/graphite palette and soft strand highlights. Hair must not become a helmet, a single spike, or a separate floating accessory; the hairline should frame the forehead and not cover the eyes or brows.

## Phone-size face

At 720×1280, the face must remain legible when the image is displayed at 360 px wide:

- Keep the eyes separate with a readable iris/pupil and a small, deliberate catchlight; do not use giant saucer eyes.
- Give both brows a clean silhouette and enough spacing from the eyelids to read neutral, concerned, and surprised expressions.
- Build a shaped nose bridge/tip with restrained relief so the profile is not a flat mask.
- Keep the mouth a clear, flexible shape with closed, open, and asymmetric speech states; lip-sync must remain visible at half-width.
- Use facial feature placement and material contrast rather than glow or oversized proportions for readability.

Acceptance is judged on front and close-up frames at 360 px display width as well as the 720×1280 source.

## Palette and silhouette

- Shirt: deep ink teal `#17343A`, with restrained lighter teal stitch/fold accents.
- Trousers: charcoal slate `#30373A`.
- Hair and brows: espresso graphite `#302722`.
- Shoes: muted umber `#604334`, dark outsole.
- Skin: warm neutral, matte, confined to the allowed exposed areas.

The outer silhouette should read immediately as an adult in a shirt, trousers, and shoes: narrow head beneath a clear side-part; shoulder line wider than head; tapered shirt waist; long separated legs; articulated hands. At a glance in a flat filled silhouette, the figure must not resemble a round-headed doll, a ball-jointed mannequin, or a bare plastic rig.

## Camera, lighting, and existing post chain

Preserve the existing Three.js scene integration and `src/post.js` post chain. Use neutral/warm key plus soft fill that reveals cloth shape without turning the fabric glossy. Do not rely on dramatic darkness, bloom, DOF, or color grading to disguise weak proportions or garment gaps. Verify recognizability with the post chain enabled and with a flat silhouette mask.

## Proof and executable acceptance

Before porting either scene, produce four inspected 720×1280 proofs of the same approved character:

1. full-body front;
2. full-body three-quarter;
3. full-body side;
4. face close-up, also reviewed at 360 px display width.

The test suite must measure landmark ratios from geometry/rig data; assert shoulder width > head width, head-height/total-height, long leg and arm lengths, joint centers, fitted shoe bounds, and consistent garment coverage. It must enumerate actual garment meshes and materials, verify the clothing covers every specified body region, and fail if skin-material torso/limb surfaces are exposed. Include automated render metrics at the approved poses: every measured frame ≤700 ms on the user's box and blown pixels ≤12%. Numeric gates are necessary only; the author must also inspect all four proof frames for the adult clothed silhouette, fabric fit, hair profile, and phone-size face before calling the character complete.

### Reproduce locally

From the repository root, install the declared dependencies with `npm install`, then run `npm run test:character`. Install Chromium/Chrome on the target machine and run `npm run proof:character`; if it is not at `/usr/bin/google-chrome`, set `CHROME_PATH` to its executable path. This renders `front.png`, `three-quarter.png`, `side.png`, and `face-close-up.png` into `proofs/character-001/`, and writes a JSON/text report recording the host and measured values. Review the four PNGs at full resolution and the face frame at 360 px display width. The browser render measurements are machine-specific: only a run performed on the owner's box can establish the requested performance and blown-pixel gates.

## Port order

1. Commit this brief by itself before character implementation.
2. Rebuild `src/character.js` to this brief; extend `test/character.html`, automated tests, and a still/proof runner.
3. Render and inspect the four proofs; tune proportions and materials until the character passes both geometry assertions and visual review.
4. Only after the character is accepted, port `scene-kitchen.js` and its blueprint to this character, then port the `The Tube Said My Name` blueprint/scene. Re-measure each story's own render, lighting, and composition gates with the existing post chain.
