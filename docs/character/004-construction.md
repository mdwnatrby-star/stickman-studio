# Character 004 — geometric construction specification

**Deliverable scope:** design sheet only. This document and the three proof PNGs are the complete first deliverable. No animation, walk/point/sit pose sheets, scene integration, Dot edits, or production rig are included. Character 004 is designed from scratch and does not inherit Dot’s one-contour method.

## Design-sheet proofs

Each image is a standalone 720×1280 flat 2D design sheet:

- `proofs/character-004/character-004-front.png` — front view, neutral upright construction.
- `proofs/character-004/character-004-three-quarter.png` — three-quarter read, with the same primitive sizes and near/far overlap.
- `proofs/character-004/character-004-face-close-up.png` — uniformly enlarged front face using the same feature coordinates.

## Coordinate system and base unit

Use one fixed construction unit **U = 70 px** in the full-body drawings. Coordinates are in U, with **(0, 0)** at the midpoint of the two sole-contact points; x increases to the character’s right and y increases upward. Do not eyeball or individually distort a part. Table measurements refer to each primitive’s fill geometry; apply the centered outline specified below afterward. The layout is centered at x=360 px and the sole line is y=1050 px.

The full-body head top is at y=9.80U and the soles at y=0: nominal character height **9.80U = 686 px**, before the centered outline’s half-width extension. This remains the same in both full-body views.

## Primitive inventory and fixed dimensions

| Part | Primitive | Fixed dimensions / construction |
|---|---|---|
| Head | Ellipse | Center (0, 8.45U); radii 1.25U × 1.35U. In the three-quarter drawing only, use the same ellipse rotated 25° and centered at (-0.12U, 8.45U); do not alter its radii. |
| Torso | Rounded rectangle | x=-1.275U, y=3.970U; width 2.550U, height 3.250U, corner radius 0.420U. Upright in both drawings. |
| Upper/lower arms | Round-ended capsules | Constant filled core width 0.380U; no taper, elbow ball, or variable-width section. Each capsule runs between the listed pivots. |
| Upper/lower legs | Round-ended capsules | Constant filled core width 0.430U; no taper, knee ball, or variable-width section. Each capsule runs between the listed pivots. |
| Hands | Capsules | Each side uses the same horizontal capsule, 0.700U long × 0.380U core width. Front-view centers are (±2.19U, 4.23U), rotated outward by 7° as a mirrored pair. |
| Feet | Capsules | Each side uses the same horizontal capsule, 0.960U long × 0.400U core width, centered at y=0.20U. Front-view centers are x=±1.13U. The bottom of each foot meets y=0 exactly. |
| Chest mark | Circle | One flat amber circle, center (0, 5.45U), radius 0.220U. It is the sole color accent. |

Capsule construction is a straight center segment with round caps and fixed stroke/core width. No freehand curves, custom limb outlines, joint spheres, protruding fingers, or asymmetrical hand/foot shapes are permitted. Each left/right hand pair and foot pair uses the exact same capsule dimensions; the front-view placement is mirrored about x=0.

## Joint pivots and segment lengths

Pivots are exact endpoint coordinates, not visual estimates. In the front view, the paired x-coordinates are mirrored exactly.

| Joint / endpoint | Left side (x, y) in U | Right side (x, y) in U |
|---|---:|---:|
| Neck pivot | (0, 7.16) | (0, 7.16) |
| Shoulder | (-1.20, 6.50) | (1.20, 6.50) |
| Elbow | (-2.05, 5.55) | (2.05, 5.55) |
| Wrist | (-2.18, 4.50) | (2.18, 4.50) |
| Hip | (-0.62, 3.98) | (0.62, 3.98) |
| Knee | (-0.75, 2.05) | (0.75, 2.05) |
| Ankle | (-0.82, 0.45) | (0.82, 0.45) |

The head/torso overlap hides the neck pivot; do not add a neck bead or a visible joint marker. The upper arm connects shoulder→elbow; forearm connects elbow→wrist; thigh connects hip→knee; lower leg connects knee→ankle. Resulting front-view centerline lengths are fixed by those coordinates:

- Upper arm: **√1.625 = 1.27475U**; forearm: **√1.1194 = 1.05802U**.
- Thigh: **√3.7418 = 1.93437U**; lower leg: **√2.5649 = 1.60153U**.

The three-quarter sheet preserves these segment lengths rather than scaling them. For the near/far projection, its far-side pivots are: shoulder (-1.20, 6.50), elbow (-1.75, 5.35), wrist (-1.88, 4.30); hip (-0.40, 3.98), knee (-0.35, 2.046273), ankle (-0.30, 0.445523). Near-side pivots remain the front-view right-side coordinates. The far foot capsule is translated inward to x=-0.70U; the near foot remains x=1.13U. This asymmetry is view placement only, not a changed anatomy or a new pose.

If this design is later approved for animation, rotate the existing capsules about the named neck, shoulder, elbow, hip, and knee pivots. Keep the capsule dimensions and pivot-to-pivot lengths fixed. Do not redraw silhouettes, patch an edge, stretch a limb, or introduce another construction method. This is a future-use constraint, not an animation deliverable here.

## Face placement and phone-size read

Front-view eye centers are (-0.38U, 8.52U) and (0.38U, 8.52U), an exact 0.76U pair spacing. Each white eye is an ellipse with radii 0.175U × 0.235U; each dark pupil is a 0.088U-radius circle and each white glint a 0.026U-radius circle. Mirror the pupil/glint offsets as well as the eye centers. The smile is one centered, round-capped quadratic stroke from x=-0.24U to x=0.24U, with control point (0, 7.86U).

The close-up is a uniform 200 px/U enlargement of the same head ellipse and the same eye/mouth dimensions and positions; it is not a redesigned face. In the three-quarter drawing, retain the same eye primitive sizes, turn the head 25°, and move the face group toward the near side. Omit the nose mark; the turned eye placement and smile provide the view cue without a snout-like symbol. No blush, hair, brow decorations, text, or additional accent marks are part of this sheet.

At a 360 px-wide phone display, the front head remains about 87.5 px wide, eye whites are about 12.25 px wide, and the paired-eye center spacing is about 26.6 px. Acceptance review must confirm the face and smile still read clearly at that size.

## Palette and line system

| Use | Color |
|---|---|
| Background | Warm paper `#F5F1E9` |
| All ink contours and pupils | Deep charcoal `#26323A` |
| Head fill | Warm peach `#F1C9A4` |
| Torso and all limb/hand/foot fills | Muted teal `#6C9E9B` |
| Eye whites and glints | Soft white `#FFFDF8` |
| Only accent | Amber `#EFB94E`, chest circle only |

The sole outline weight is **0.105U = 7.35 px** at full-body size (3.675 px at 360 px display width). Apply the same ink width to all outlined primitives and drawn facial strokes. No secondary stroke weights, sketch lines, gradient, shadow, texture, grain, or additional interior colors. Eye whites are unoutlined flat fills; pupils are solid ink.

## Verification gates before approval

1. **Canvas and files:** all three PNGs must decode as exactly 720×1280. No extra image panels or alternate poses are part of this delivery.
2. **Construction audit:** every outside edge must be a circle/ellipse, rounded rectangle, or round-ended capsule. All dimensions and pivot coordinates must match the tables; edge continuity must not depend on hand-drawn patches. Any non-primitive or visibly lumpy/wobbling edge fails.
3. **Front mirror gate:** reflect only the front character crop about the vertical centerline, excluding page labels. Left/right primitive centers, shapes, capsule widths, hand/foot shapes, and pivot coordinates must match exactly in vector construction. For a raster comparison, allow only antialiasing variance: no more than **0.5%** differing pixels in the 200×700 px paired character crop and no channel delta above **24/255**. The current local PNG comparison is **339/140,000 pixels (0.242%)**, maximum channel delta **14/255**; this is a local raster check, not owner approval.
4. **Line/proportion gate:** all ink contours remain 0.105U; head/torso/limb measurements and the four segment lengths above match exactly. Any inconsistent line weight, stretched part, or pivot drift fails.
5. **Phone-size/owner review:** inspect the front, three-quarter, and close-up at 360 px width and at native size. Owner eye review is required for lovable/readable face, clean primitive edges, sensible three-quarter read, and acceptance of the design. Numeric checks do not replace that review.

**Hold point:** do not begin any animation or implementation, and do not modify Dot, until the owner approves this Character 004 design sheet.
