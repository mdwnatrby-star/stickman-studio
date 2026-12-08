# Character 004 — geometric construction specification, v3

**Deliverable:** static design sheet only. No animation, scene implementation, pose sheet, or production rig is included. Character 004 remains built from scratch using geometric parts; the rejected one-contour character construction is not used.

## Design-sheet proof files

Each proof is a standalone 720×1280 flat 2D page:

- `proofs/character-004/character-004-front.png` — front view with mirrored fanned three-finger hands, rounded-toe shoes, hair, and minimal garment seams.
- `proofs/character-004/character-004-three-quarter.png` — three-quarter view using the same part sizes and near/far overlap.
- `proofs/character-004/character-004-face-close-up.png` — front face and clipped symmetric fringe at uniform enlargement.
- `proofs/character-004/character-004-hand-foot-close-up.png` — enlarged hand and shoe component detail.

## Coordinate system and base unit

Use **U = 70 px**. Full-body design coordinates are in U with (0,0) at the midpoint between the two sole contacts, x increasing to the character’s right and y increasing upward. The page is centered at x=360 px; the sole line is y=1050 px. Geometry dimensions below describe fill dimensions; centered contours use the standard outline width defined below.

Head top y=9.80U and sole contacts y=0 give a nominal height of **9.80U (686 px)** before outline extension. Preserve the approved head, face, torso, palette, proportions, and zero-angle/reference pivot coordinates; v4 changes only the finger fan, the shoe’s single-color upper/sole treatment, and relaxed elbow/knee rest angles.

## Base primitives and body proportions

| Part | Primitive | Fixed construction |
|---|---|---|
| Head | Ellipse | Center (0, 8.45U); radii 1.25U × 1.35U. For three-quarter, keep the radii and rotate the ellipse 25° about (-0.12U, 8.45U). |
| Torso | Rounded rectangle | x=-1.275U, y=3.970U; width 2.550U, height 3.250U; corner radius 0.420U. Upright in both views. |
| Upper/lower arms | Constant-width capsule segments | Core width 0.380U; joined as continuous same-width round-cap chains at the elbow, between the exact shoulder, elbow, and wrist pivots below. |
| Upper/lower legs | Constant-width capsule segments | Core width 0.430U; joined as continuous same-width round-cap chains at the knee, between the exact hip, knee, and ankle pivots below. |
| Chest accent | Circle | Center (0,5.45U), radius 0.220U; the only amber accent. |

Pivots are capsule centerline endpoints; no joint balls or visible joint markers are added. The unchanged pivot table gives the zero-angle/reference skeleton. Rest bends rotate distal capsule groups about the fixed elbow and knee pivots; the wrist/hand and ankle/shoe/toe descendants follow rigidly, so the segment endpoint remains exactly on the shared joint without stretching. Draw the torso over the limbs at their attachment points.

## Hands — three fingers plus thumb

Replace the former plain capsule hands. Each hand is a mirrored geometric assembly: a rounded-rectangle palm, three separated finger capsules, and one splayed thumb capsule. Every finger is the same capsule primitive and the opposite hand is an exact reflection. Use no mitten blob, fused paddle, extra digits, finger joints drawn as circles, or hand-specific freeform outline.

Hand-local coordinates use the wrist pivot as (0,0), +y upward, and +x pointing outward from the body. Reflect the complete group across its wrist axis for the other hand. The existing front wrist pivots remain **left (-2.18,4.50)U and right (2.18,4.50)U**.

| Hand part | Primitive | Exact local dimensions / placement |
|---|---|---|
| Palm | Rounded rectangle | x=-0.410U, y=-0.480U; width 0.820U, height 0.480U; radius 0.160U. The top edge meets the wrist pivot. |
| Three fingers | Capsules | Each core width 0.120U. Root pivots are (-0.400,-0.400), (0,-0.400), and (0.400,-0.400)U relative to wrist. The inner, middle, and outer centerlines extend 0.420U, 0.500U, and 0.420U at outward-positive fan angles -8°, 0°, and +8° from vertical-down. The neighboring fingers differ by 8°; the center finger remains straight and longest. |
| Thumb | Capsule | Core width 0.130U; pivot (0.320,-0.180)U relative to wrist; fixed relaxed centerline endpoint (0.650,-0.480)U. This short diagonal splays outward. |

These root locations are the rotation pivots: each finger and thumb is its own one-segment group rotating from its listed root; capsule length and width never change. In hand-local coordinates, the capsule tip from root (x,y), length L, and fan angle θ is (x+L·sinθ, y-L·cosθ). For front-view world coordinates, let s=-1 for left and s=+1 for right. A local point (x,y) maps to (wristX+s·x, wristY+y), so the fan is mirrored exactly. The 0.400U spacing between adjacent finger roots leaves a 0.070U dark-outline clearance with 0.120U finger cores and 0.105U outlines; at 360 px display width this gap is about 2.45 px. The detail proof makes the separation legible at larger scale too.

## Shoes — rounded toe box and sole

Replace the former capsule feet. Each foot is a mirrored shoe group anchored at its unchanged zero-angle ankle pivot; at rest it follows the rigid shin rotation. Use the same geometry on both sides, with local +x directed outward from the body:

| Shoe part | Primitive | Exact local dimensions / placement relative to ankle |
|---|---|---|
| Shoe upper / toe box | Rounded rectangle | x=-0.350U, y=-0.400U; width 1.350U, height 0.440U; corner radius 0.220U (a rounded toe-positive profile). The heel is inward; the round toe end extends outward. Upper core is muted teal, inset 0.105U inside the ink contour. |
| Sole band | Rounded rectangle | x=-0.250U, y=-0.400U; width 1.140U, height 0.100U; radius 0.050U. Fill deep charcoal to make one thin, separate bottom band against the teal upper. No skin/peach shoe panel. |
| Toe pivot | Rotation pivot | (0.950,-0.180)U relative to ankle, outward through the front of the shoe. A future toe group may rotate about this exact pivot; shoe art is never redrawn or stretched. |

The ankle pivots stay exactly **left (-0.82,0.45)U and right (0.82,0.45)U** in the zero-angle reference pose. With s=-1 for left and s=+1 for right, the reference toe pivot coordinates are (ankleX+s·0.950, ankleY-0.180): (-1.770,0.270)U and (1.770,0.270)U. The rounded upper spans 1.350U (94.5 px native, about 47 px at phone width); the charcoal sole band is 0.100U high (7 px native). Both sides use identical mirrored shoe proportions.

## Exact body pivots — unchanged reference table

The existing front-view pivots below are unchanged. Left/right x-coordinates mirror about x=0.

| Joint / endpoint | Left (x,y) in U | Right (x,y) in U |
|---|---:|---:|
| Neck | (0,7.16) | (0,7.16) |
| Shoulder | (-1.20,6.50) | (1.20,6.50) |
| Elbow | (-2.05,5.55) | (2.05,5.55) |
| Wrist / hand root | (-2.18,4.50) | (2.18,4.50) |
| Hip | (-0.62,3.98) | (0.62,3.98) |
| Knee | (-0.75,2.05) | (0.75,2.05) |
| Ankle / shoe root | (-0.82,0.45) | (0.82,0.45) |
| Toe | (-1.770,0.270) | (1.770,0.270) |

Front-view arm centerline lengths remain upper arm **√1.625 = 1.27475U** and forearm **√1.1194 = 1.05802U**. Leg centerline lengths remain thigh **√3.7418 = 1.93437U** and lower leg **√2.5649 = 1.60153U**.

### v4 static rest angles (not animation)

In the front view, `s=-1` left and `s=+1` right; outward-positive means toward that side’s hand/toes. The upper-arm and thigh reference segments keep their v3 pivots. Rotate only each distal chain at the shared joint, preserving the segment’s centerline length:

- **Elbow/forearm:** set the forearm direction to **12° outward from vertical-down**. Relative to the v3 reference vector from elbow to wrist this is an additional **4.95° outward** rotation. Keep the elbow pivot fixed; rotate the forearm and attached wrist/hand group together.
- **Knee/shin:** set the shin direction to **12° outward from vertical-down**, i.e. toward the toe-facing side in this flat front view. Relative to the v3 front reference vector from knee to ankle this is an additional **9.5° outward** rotation. Keep the knee pivot fixed; rotate the shin and attached ankle/shoe/toe group together. The thigh-to-shin direction change is about **8.15°** in the front view, a small but visible rest bend.

For a segment of length L leaving pivot (x,y), the rest endpoint is `(x+s·L·sin(12°), y-L·cos(12°))`. The listed wrist, ankle, and toe coordinates remain the exact zero-angle/reference pivot table values above; their v4 rest positions are derived by these rigid rotations, not by changing a pivot or stretching a segment. Both limbs use the same absolute local outward angle, so the rest pose remains mirrored. No motion, timing, or animation is part of this deliverable.

The three-quarter drawing retains the established far-side pivots: shoulder (-1.20,6.50), elbow (-1.75,5.35), wrist (-1.90,4.30); hip (-0.40,3.98), knee (-0.35,2.046273), ankle (-0.30,0.445523). Near-side pivots remain the front right-side coordinates. Far hand and shoe groups still use the same mirrored local component geometry; their view placement does not redefine the front-view pivots or proportions.

If the design is approved and animated later, rotate existing capsule/rounded-rectangle/ellipse groups around the exact listed neck, shoulder, elbow, wrist, finger-root, hip, knee, ankle, and toe pivots. Never redraw a pose outline, stretch a part, or patch an edge. This is a construction requirement, not authorization to animate in this task.

## Hair and clothing detail

Hair is a simple symmetric scalloped fringe constructed from **three overlapping ellipses**, all filled with the existing deep-charcoal ink and clipped to the head ellipse. In head-local coordinates, the left and right lobes are centered at (-0.55,+1.08)U and (+0.55,+1.08)U, each with radii 0.43U × 0.24U; the centered lobe is at (0,+1.15)U with radii 0.45U × 0.20U. This is a mirror-paired short fringe, not a hair cap, gradients, strokes, strands, or extra colors. The close-up uses the identical fringe and head proportions at uniform scale; three-quarter rotates the fringe with its head.

Minimal clothing marks use only the existing ink: a centered V collar from (-0.30,7.04)U through (0,6.82)U to (0.30,7.04)U, and a shallow symmetric waist seam from (-1.00,4.30)U through (0,4.24)U to (1.00,4.30)U. Torso/limbs stay muted teal; the single amber chest circle remains the only accent. The shoe uses only teal upper fill and the existing deep-charcoal sole color; the amber chest mark remains the sole accent.

## Face, palette, and contour system

The front head is an ellipse centered at (0,8.45)U with radii 1.25U × 1.35U. Eye centers remain (-0.38,8.52)U and (0.38,8.52)U. Each eye white is an ellipse of radii 0.175U × 0.235U, each pupil a 0.088U-radius circle, each glint a 0.026U-radius circle; pupil/glint offsets mirror. The centered smile runs from x=-0.24U to +0.24U with control point (0,7.86)U. The face close-up is a uniform enlargement of this exact face, with the same hair construction.

| Use | Color |
|---|---|
| Page background | Warm paper `#F5F1E9` |
| Contours, pupils, hair | Deep charcoal `#26323A` |
| Head | Warm peach `#F1C9A4` |
| Torso, arms, legs, palms, fingers, shoe upper | Muted teal `#6C9E9B` |
| Shoe sole | Deep charcoal `#26323A`, contrasting band; no peach/skin patch |
| Eye whites and glints | Soft white `#FFFDF8` |
| Single accent | Amber `#EFB94E`, chest circle only |

The standard contour width is **0.105U = 7.35 px** at full-body size, or 3.675 px at 360 px-wide phone display. Use that same outline width on the head, torso, limb chains, hand and shoe outlines, and face strokes. Capsule cores remain constant width; use no gradients, shadows, sketch marks, or extra color accents. Hair ellipses are solid fill shapes clipped to the head, not separately outlined primitives.

## Proof and acceptance gates

1. **Files:** all four PNGs decode at exactly 720×1280. Full-body and face images are separate; the hand/foot detail is a separate page.
2. **Mirror geometry:** compare the front character crop reflected about x=0, excluding labels. The hands, finger count/spacing, thumb, shoes, sole bands, fringe lobes, garment seams, and body pivots must be exact left/right reflections. The delivered front PNG character crop has a local raster mirror result of **0 differing RGB channel samples**; inspect at native and 360 px widths.
3. **Construction / contour:** all outside edges come from ellipses, rounded rectangles, or constant-width round-ended capsules; garment seams use the same standard line width. No overlapping contours may create visible joint bulges, notches, lumpy silhouettes, or inconsistent outline weight.
4. **Hand/foot/joint read:** inspect all four pages at native size and 360 px. The three fingers fan at -8°/0°/+8° and read as a relaxed hand, not a comb; the teal rounded shoe upper and 0.100U charcoal sole band read as footwear, with no skin-colored shoe panel. Forearms and shins show their 12° outward rest directions while capsule widths remain constant and no elbow/knee bulge appears.
5. **Character read:** verify the symmetric fringe reads as hair rather than a headband, collar and waist seam read as clothing, face remains friendly/clear, and the single amber accent remains the only accent. Owner eye review is the final gate; this document does not claim owner approval.

**Hold point:** no animation, pose sheet, or scene integration until the owner accepts this v3 design sheet.
