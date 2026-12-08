# Character 004 — geometric construction specification, v5b

**Scope:** static design sheet only. v5b incorporates the reference-sheet lessons of clothing volume, expressive brows, bigger hands/feet, and stance attitude without copying any reference character. No animation, runtime rig, or PR/merge work is included. The approved face, hair, eyes, smile, palette, and single amber accent are retained; the body anatomy and v5 organic torso contour remain unchanged beneath the new garments.

## Proofs

All four standalone pages are exactly 720×1280:

- `proofs/character-004/character-004-front.png` — front outfit, larger details, and belt-side arm pose.
- `proofs/character-004/character-004-three-quarter.png` — identical construction and stance with the established 25° head turn.
- `proofs/character-004/character-004-face-close-up.png` — approved face with the new symmetric brows.
- `proofs/character-004/character-004-hand-foot-close-up.png` — enlarged hand and sneaker construction.

The design remains built from flat geometric primitives: rounded rectangles, ellipses, capsules, and smooth tapered limb chains. No image patching, textures, gradients, animation, or reference-character copying.

## Coordinate frame and retained head/body anatomy

Use **U = 70 px** on the full-body pages. Coordinates are in U with (0,0) at the sole baseline midpoint, x increasing to the character’s right and y upward. Page center is x=360 px; baseline is y=1050 px. The head remains centered at (0,8.45U), radii 1.25U × 1.35U. The 3-quarter head remains turned 25° about (-0.12U,8.45U); head turn does not change face-feature proportions.

The neck remains the v5 rounded rectangle x=-0.285U, y=6.36U, width .570U, height .820U, radius .210U, warm-peach fill. The underlying torso path is the same symmetric v5 contour, with shoulder span 2.68U, waist span 1.96U, and rounded hip span about 2.16U. It has not been reshaped to make the outfit fit. The underlying bilateral limb dimensions and lengths remain unchanged from v5; garments are separate overlaid shapes.

### Approved face, plus expressive brows

Keep the eye centers at (-.38,8.52)U and (+.38,8.52)U; eye-white radii .175U × .235U; pupil radii .088U; glint radii .026U; centered smile endpoints x=±.24U with control point (0,7.86U). Keep the original clipped, symmetric three-ellipse fringe. Add the same two dark-charcoal rounded brow strokes to the front and close-up proofs, mirrored about x=0:

```text
left:  M -.58,8.91 Q -.42,8.98 -.24,8.92
right: M  .24,8.92 Q  .42,8.98  .58,8.91
stroke width .075U, round caps and joins
```

The lifted outer ends read friendly and confident, not angry. Brows stay below the fringe and above the eyes. The 3-quarter brow pair follows that view’s existing eye layout. Do not change the approved eyes, pupils, glints, smile, head, or hair.

## Clothing with geometric volume

### Open short overshirt / jacket

The jacket is a second garment mass placed over the unchanged torso, not a replacement torso shape. Its rounded-rectangle shell is x=-1.48U, y=3.82U, width 2.96U, height 2.88U, corner radius .96U, muted-teal fill, and standard charcoal outline. This is slightly wider than the 2.68U shoulder span of the underlying torso; the generously rounded corners keep the silhouette soft. The cropped hem sits above the leg construction.

The center-front opening is an inset warm-white shirt primitive: rounded rectangle x=-.49U, y=3.98U, width .98U, height 2.51U, radius .26U, with a clean charcoal contour. The shirt and the single amber chest circle centered at (0,5.45U), radius .22U, remain visible. Retain the V collar at (-.30,6.48) → (0,6.23) → (.30,6.48)U. Two short charcoal lapel strokes define the open front. Matched rounded patch pockets on both jacket panels use x=-1.22U and +.84U, y=5.40U, each .38U×.34U, radius .09U, with a light .045U outline. The jacket hem uses one shallow seam; no badge, extra accent, or asymmetric garment detail is added.

### Overshirt sleeves and pants

The v5 anatomical arm chains retain their same mirrored lengths, pivots, and core widths (.46/.34/.22U at shoulder/elbow/wrist). The overshirt sleeve is a second, slightly roomier tapered chain along the exact same centerlines, widths (.60/.48/.36U), with a .41U×.24U rounded cuff at each wrist. Sleeve and cuff geometry are identical left/right; only centerline angles differ. The outer sleeve is layered visibly over the jacket front, then the enlarged hand overlays its cuff.

The underlying leg chains also retain the v5 mirrored lengths, pivots, and core widths (.58/.42/.28U at hip/knee/ankle). Pants are a roomy outer chain following those exact same points with widths (.68/.53/.39U). Add a rounded waistband x=-.82U, y=3.72U, size 1.64U×.30U, radius .12U, tilted with the torso; keep one understated center fly seam. Each ankle has the same .60U×.22U rounded cuff band, radius .09U, aligned to the shin angle. The cuff overlaps the sneaker upper. These garment overlays add mass but do not move or resize the anatomy.

## Larger hand and footwear construction

### Hands — 125% scale, same finger construction

Scale the whole approved hand group uniformly **1.25× about its wrist root**. This enlarges the palm and finger fan together while preserving the exact same construction: rounded-rectangle palm x=-.410U, y=-.480U, .820U×.480U, radius .160U; three .120U capsule fingers, lengths .420/.500/.420U; and the .130U thumb capsule. Finger roots remain (-.400,-.400), (0,-.400), (+.400,-.400)U, with local angles -8°/0°/+8°. The thumb pivot remains (.320,-.180)U and its endpoint (.650,-.480)U before group scaling. Wrist-local +x points outward and the complete hand part is mirrored for the opposite side.

The right hand rests at the belt/waist as the action pose. Its thumb alone rotates -90° about the unchanged thumb root, hooking inward; the mirrored hand and all finger/thumb dimensions remain identical. The left hand hangs relaxed. No glove seam or new hand color is introduced.

### Chunky sneakers — 125% scale

Scale each approved shoe construction uniformly **1.25×**, mirrored about its ankle-side root. The rounded charcoal outer upper is the existing 1.35U×.55U primitive (local x=-.350U, y=-.450U; radius .245U); its teal core is 1.14U×.36U (x=-.245U, y=-.365U; radius .170U). The charcoal sole band is 1.19U×.155U (x=-.285U, y=-.450U; radius .075U), visibly taller than v5’s sole. Add just two short charcoal lace bars at local y=-.235U and -.105U. No extra accent color, skin-colored shoe panel, or curved decorative mark.

The ankle remains the shoe/cuff pivot. The shoe upper is seated so the scaled sole bottom lands exactly on y=0 in both static poses; the cuff overlaps the upper at the ankle. Retain the toe pivot at local (1.1875,-.225)U from the scaled shoe root, mirrored for the other foot. Shoes and cuffs have identical dimensions; their angles/grounding are pose treatment only.

## Retuned pivot table and fixed anatomy lengths

The following are the zero-angle reference pivots (before torso and joint rotations); the left/right part dimensions and reference points are exact mirrors. Distal pose pivots are derived by rotating fixed-length segments, never by stretching a garment or anatomy segment.

| Reference pivot | Character-left (x,y) U | Character-right (x,y) U |
|---|---:|---:|
| Neck center | (0,6.76) | (0,6.76) |
| Shoulder | (-1.04,6.22) | (1.04,6.22) |
| Elbow reference | (-1.46,5.20) | (1.46,5.20) |
| Wrist / hand root reference | (-1.55,4.23) | (1.55,4.23) |
| Hip | (-.54,3.95) | (.54,3.95) |
| Knee reference | (-.60,2.02) | (.60,2.02) |
| Ankle reference | (-.62,.45) | (.62,.45) |
| Toe pivot reference | (-1.8075,.3375) | (1.8075,.3375) |

Fixed mirrored segment lengths: upper arm **1.10309U**; forearm **.97416U**; thigh **1.93093U**; shin **1.57013U**. Full anatomical core widths remain .46/.34/.22U for arm chains and .58/.42/.28U for leg chains. The overlaid clothing widths are specified above and are not anatomy changes.

Applying the v5b rest angles yields these derived, shared pivots (rounded to .001U):

| Rest pivot | Character-left (x,y) U | Character-right (x,y) U |
|---|---:|---:|
| Shoulder | (-1.157,6.143) | (.918,6.288) |
| Elbow | (-1.311,5.051) | (1.331,5.266) |
| Wrist / cuff root | (-1.413,4.082) | (.679,4.542) |
| Hip | (-.500,3.914) | (.577,3.989) |
| Knee | (-.601,1.985) | (1.011,2.108) |
| Ankle | (-.601,.415) | (.820,.549) |
| Grounded shoe root | (-.601,.563) | (.820,.563) |
| Toe pivot | (-1.789,.338) | (2.008,.338) |

The ankle cuff overlaps the sneaker; the grounded shoe root uses a small vertical seating correction so the enlarged identical soles share baseline y=0 even though the ankle pivots are at slightly different heights. This affects only the static shoe seating, not leg length or anatomy.

## Static v5b rest-pose angles

Angles are measured from vertical-down; positive is outward on each side. Let s=-1 for character-left and s=+1 for character-right. For a segment of fixed length L at angle θ, `(x,y)` ends at `(x+s·L·sinθ, y−L·cosθ)`. The torso, neck, shirt, jacket shell, and jacket marks rotate together +4° about (0,4.50U); the pelvis/waistband follows that same tilt. Torso contour itself remains symmetric.

| Joint / part | Character-left | Character-right | Static pose read |
|---|---:|---:|---|
| Torso + pelvis + jacket + neck tilt | +4° | +4° | Upper body leans over the supporting left leg. |
| Upper arm at shoulder | +8° | +22° | Left hangs; right elbow opens out to set the waist-rest action. |
| Forearm at elbow | +6° | −42° | Left is nearly straight (2° relative bend); right is distinctly bent inward (64° relative bend). |
| Hand at wrist | 0° | 0° | Palm/finger construction stays unchanged. |
| Right thumb at its root | 0° | −90° | Right thumb hooks inward toward the belt; geometry remains same size. |
| Thigh at hip | +3° | +13° | Left side bears weight; right leg relaxes outward. |
| Shin at knee | 0° | −7° | Left supporting shin stays straight; right knee relaxes (20° relative bend). |
| Cuff / shoe | 0° | 0° | Cuffs and chunky soles remain grounded and mirrored. |
| Finger roots | −8°/0°/+8° | same mirrored fan | Retained three-finger hand construction. |

The rest-angle asymmetry is limited to pose: upper/lower arm centerlines, thigh/shin centerlines, the right thumb rotation, and shared torso tilt. Segment lengths, width profiles, garment shapes, face parts, hands, and shoes remain mirrored. The right forearm bends toward the waist while the left arm hangs; the left leg remains the support. The three-quarter sheet uses the same construction and angles, changing only the established head turn and part overlap. These are static rest-pose angles, not animation keys.

## Approved palette and line treatment

| Use | Color |
|---|---|
| Warm-paper page | `#F5F1E9` |
| Contours, hair, pupils, shoe sole, lace bars | `#26323A` |
| Head/neck skin | `#F1C9A4` |
| Jacket, pants, sleeves, cuffs, hands, shoe upper | `#6C9E9B` |
| Shirt, eye whites, glints | `#FFFDF8` |
| Single amber accent | `#EFB94E`, chest circle only |

Use smooth, clean .105U outer contours and flat fills. Smaller garment seams may use lighter solid strokes. No scratchy linework, gradients, texture, extra amber marks, mechanical joint balls, or robot panels.

## Verification gates

1. All four PNGs remain exactly 720×1280; inspect native and 360px display widths.
2. Clothing reads as a soft, open overshirt over a visible shirt, roomy cuffed pants, and confident chunky sneakers—not a box, armor, or machine torso.
3. The brow addition is friendly/confident; approved eyes, smile, and fringe remain unchanged.
4. Both sides have exact mirrored anatomical and garment shapes. Natural asymmetry comes only from the rest-angle table and right-thumb pose; no lopsided anatomy, joint bulges, lumpy contour, or unintended overlap.
5. The arm-at-waist action reads clearly, the left leg visibly supports the relaxed stance, and both large hands/shoes remain proportionate rather than clownish.
6. Owner acceptance remains the final “cartoon person, not machine” test; numeric construction checks do not substitute for that judgment.

**Hold point:** no animation, scene integration, or extra pose sheet until the owner accepts v5b.
