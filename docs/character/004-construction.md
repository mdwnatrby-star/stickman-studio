# Character 004 — geometric construction specification, v3

**Deliverable:** static design sheet only. No animation, scene implementation, pose sheet, or production rig is included. Character 004 remains built from scratch using geometric parts; the rejected one-contour character construction is not used.

## Design-sheet proof files

Each proof is a standalone 720×1280 flat 2D page:

- `proofs/character-004/character-004-front.png` — front view with mirrored three-finger hands, toe-cap shoes, hair, and minimal garment seams.
- `proofs/character-004/character-004-three-quarter.png` — three-quarter view using the same part sizes and near/far overlap.
- `proofs/character-004/character-004-face-close-up.png` — front face and clipped symmetric fringe at uniform enlargement.
- `proofs/character-004/character-004-hand-foot-close-up.png` — enlarged hand and shoe component detail.

## Coordinate system and base unit

Use **U = 70 px**. Full-body design coordinates are in U with (0,0) at the midpoint between the two sole contacts, x increasing to the character’s right and y increasing upward. The page is centered at x=360 px; the sole line is y=1050 px. Geometry dimensions below describe fill dimensions; centered contours use the standard outline width defined below.

Head top y=9.80U and sole contacts y=0 give a nominal height of **9.80U (686 px)** before outline extension. Preserve the approved v2 head, face, torso, palette, proportions, and exact pivot coordinates; v3 adds only the specified hair, clothing seams, fingered hands, and toe-box shoes.

## Base primitives and body proportions

| Part | Primitive | Fixed construction |
|---|---|---|
| Head | Ellipse | Center (0, 8.45U); radii 1.25U × 1.35U. For three-quarter, keep the radii and rotate the ellipse 25° about (-0.12U, 8.45U). |
| Torso | Rounded rectangle | x=-1.275U, y=3.970U; width 2.550U, height 3.250U; corner radius 0.420U. Upright in both views. |
| Upper/lower arms | Constant-width capsule segments | Core width 0.380U; joined as continuous same-width round-cap chains at the elbow, between the exact shoulder, elbow, and wrist pivots below. |
| Upper/lower legs | Constant-width capsule segments | Core width 0.430U; joined as continuous same-width round-cap chains at the knee, between the exact hip, knee, and ankle pivots below. |
| Chest accent | Circle | Center (0,5.45U), radius 0.220U; the only amber accent. |

Pivots are the capsule centerline endpoints; no joint balls or visible joint markers are added. Draw the torso over the limbs at their attachment points. Hand and shoe groups attach to the exact existing wrist and ankle pivots.

## Hands — three fingers plus thumb

Replace the former plain capsule hands. Each hand is a mirrored geometric assembly: a rounded-rectangle palm, three separated finger capsules, and one splayed thumb capsule. Every finger is the same capsule primitive and the opposite hand is an exact reflection. Use no mitten blob, fused paddle, extra digits, finger joints drawn as circles, or hand-specific freeform outline.

Hand-local coordinates use the wrist pivot as (0,0), +y upward, and +x pointing outward from the body. Reflect the complete group across its wrist axis for the other hand. The existing front wrist pivots remain **left (-2.18,4.50)U and right (2.18,4.50)U**.

| Hand part | Primitive | Exact local dimensions / placement |
|---|---|---|
| Palm | Rounded rectangle | x=-0.410U, y=-0.480U; width 0.820U, height 0.480U; radius 0.160U. The top edge meets the wrist pivot. |
| Three fingers | Capsules | Each core width 0.120U. Root pivots are (-0.400,-0.400), (0,-0.400), and (0.400,-0.400)U relative to wrist; centerline tips extend straight down by 0.420U, 0.500U, and 0.420U respectively. The center finger is longer. |
| Thumb | Capsule | Core width 0.130U; pivot (0.320,-0.180)U relative to wrist; fixed relaxed centerline endpoint (0.650,-0.480)U. This short diagonal splays outward. |

These root locations are the rotation pivots: each finger and thumb is its own one-segment group rotating from its listed root; its capsule length and width never change. For front-view world coordinates, let s=-1 for left and s=+1 for right. A local pivot (x,y) maps to (wristX+s·x, wristY+y). Thus all digit pivots, lengths, and shapes mirror exactly. The 0.400U spacing between adjacent finger roots leaves a 0.070U dark-outline clearance with 0.120U finger cores and 0.105U outlines; at 360 px display width this gap is about 2.45 px. The detail proof makes the finger separation legible at larger scale too.

## Shoes — rounded toe box and sole

Replace the former capsule feet. Each foot is a mirrored shoe group anchored at its unchanged ankle pivot. Use the same geometry on both sides, with local +x directed outward from the body:

| Shoe part | Primitive | Exact local dimensions / placement relative to ankle |
|---|---|---|
| Shoe upper/toe-box body | Rounded rectangle | x=-0.350U, y=-0.400U; width 1.350U, height 0.440U; radius 0.190U. The heel is inward; the rounded toe extends outward. |
| Toe-cap panel | Ellipse | Center (0.650,-0.180)U; radii 0.220U × 0.120U. Use existing warm-peach skin fill, edged with the standard ink contour; no new accent color. |
| Sole seam | Round-ended line | From (-0.220,-0.310)U to (0.400,-0.310)U, in the standard ink width. It stays inside the upper and reads as a sole separation. |
| Toe pivot | Rotation pivot | (0.950,-0.180)U relative to ankle, outward through the front of the shoe. A future toe group may rotate about this exact pivot; toe art is never redrawn or stretched. |

The ankle pivots stay exactly **left (-0.82,0.45)U and right (0.82,0.45)U**. With s=-1 for left and s=+1 for right, toe pivot world coordinates are (ankleX+s·0.950, ankleY-0.180): (-1.770,0.270)U and (1.770,0.270)U. The toe panel spans 0.440U (30.8 px native, about 15.4 px at 360 px display); the upper spans 1.350U (94.5 px native, about 47 px at phone width). Both views use these same mirrored shoe proportions.

## Exact body pivots — retained from v2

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

The three-quarter drawing retains the established far-side pivots: shoulder (-1.20,6.50), elbow (-1.75,5.35), wrist (-1.90,4.30); hip (-0.40,3.98), knee (-0.35,2.046273), ankle (-0.30,0.445523). Near-side pivots remain the front right-side coordinates. Far hand and shoe groups still use the same mirrored local component geometry; their view placement does not redefine the front-view pivots or proportions.

If the design is approved and animated later, rotate existing capsule/rounded-rectangle/ellipse groups around the exact listed neck, shoulder, elbow, wrist, finger-root, hip, knee, ankle, and toe pivots. Never redraw a pose outline, stretch a part, or patch an edge. This is a construction requirement, not authorization to animate in this task.

## Hair and clothing detail

Hair is a simple symmetric scalloped fringe constructed from **three overlapping ellipses**, all filled with the existing deep-charcoal ink and clipped to the head ellipse. In head-local coordinates, the left and right lobes are centered at (-0.55,+1.08)U and (+0.55,+1.08)U, each with radii 0.43U × 0.24U; the centered lobe is at (0,+1.15)U with radii 0.45U × 0.20U. This is a mirror-paired short fringe, not a hair cap, gradients, strokes, strands, or extra colors. The close-up uses the identical fringe and head proportions at uniform scale; three-quarter rotates the fringe with its head.

Minimal clothing marks use only the existing ink: a centered V collar from (-0.30,7.04)U through (0,6.82)U to (0.30,7.04)U, and a shallow symmetric waist seam from (-1.00,4.30)U through (0,4.24)U to (1.00,4.30)U. Torso/limbs stay muted teal; the single amber chest circle remains the only accent. The shoe toe panel reuses the head’s peach fill, not a new accent.

## Face, palette, and contour system

The front head is an ellipse centered at (0,8.45)U with radii 1.25U × 1.35U. Eye centers remain (-0.38,8.52)U and (0.38,8.52)U. Each eye white is an ellipse of radii 0.175U × 0.235U, each pupil a 0.088U-radius circle, each glint a 0.026U-radius circle; pupil/glint offsets mirror. The centered smile runs from x=-0.24U to +0.24U with control point (0,7.86)U. The face close-up is a uniform enlargement of this exact face, with the same hair construction.

| Use | Color |
|---|---|
| Page background | Warm paper `#F5F1E9` |
| Contours, pupils, hair | Deep charcoal `#26323A` |
| Head and shoe toe panel | Warm peach `#F1C9A4` |
| Torso, arms, legs, palms, fingers, shoe uppers | Muted teal `#6C9E9B` |
| Eye whites and glints | Soft white `#FFFDF8` |
| Single accent | Amber `#EFB94E`, chest circle only |

The standard contour width is **0.105U = 7.35 px** at full-body size, or 3.675 px at 360 px-wide phone display. Use that same outline width on the head, torso, limb chains, hand and shoe components, toe panel, and face strokes. Capsule cores remain constant width; use no gradients, shadows, sketch marks, or extra color accents. Hair ellipses are solid fill shapes clipped to the head, not separately outlined primitives.

## Proof and acceptance gates

1. **Files:** all four PNGs decode at exactly 720×1280. Full-body and face images are separate; the hand/foot detail is a separate page.
2. **Mirror geometry:** compare the front character crop reflected about x=0, excluding labels. The hands, finger count/spacing, thumb, shoes, toe panels, fringe lobes, garment seams, and body pivots must be exact left/right reflections. The delivered front PNG character crop has a local raster mirror result of **0 differing RGB channel samples**; inspect at native and 360 px widths.
3. **Construction / contour:** all outside edges come from ellipses, rounded rectangles, or constant-width round-ended capsules; the toe seam and garment seams use the same standard line width. No overlapping contours may create visible joint bulges, notches, lumpy silhouettes, or inconsistent outline weight.
4. **Hand/foot read:** inspect the new detail page and full-body page at native size and 360 px. Three fingers and one thumb remain individually separated; the peach toe cap, teal upper, and sole line read as footwear, not a club.
5. **Character read:** verify the symmetric fringe reads as hair rather than a headband, collar and waist seam read as clothing, face remains friendly/clear, and the single amber accent remains the only accent. Owner eye review is the final gate; this document does not claim owner approval.

**Hold point:** no animation, pose sheet, or scene integration until the owner accepts this v3 design sheet.
