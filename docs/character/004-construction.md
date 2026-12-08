# Character 004 — geometric construction specification, v5

**Scope:** static design sheet only. No animation, runtime rig, or extra pose sheets are included. v5 rebuilds the body language while retaining the approved face, hair, palette, amber chest mark, fanned hands, and shoe design.

## Proofs

All four are standalone 720×1280 flat 2D pages:

- `proofs/character-004/character-004-front.png` — front view, organic torso, tapered limbs, and relaxed asymmetric rest stance.
- `proofs/character-004/character-004-three-quarter.png` — same body geometry and pose angles, with the established head turn.
- `proofs/character-004/character-004-face-close-up.png` — unchanged approved face and fringe.
- `proofs/character-004/character-004-hand-foot-close-up.png` — unchanged approved finger fan and teal shoe with charcoal sole.

## Coordinate system and retained head / details

Use **U = 70 px** in the full-body sheets. Coordinates are in U, with (0,0) at the midpoint between the sole contacts; x increases to the character’s right and y upward. The page is centered at x=360 px and the sole line is y=1050 px. The head center remains (0,8.45U), with radii 1.25U × 1.35U; nominal top y=9.80U. The face features and their dimensions are unchanged from the approved sheet. The same clipped, symmetric three-ellipse fringe stays attached to the head. The front view keeps 0° head rotation; the three-quarter view rotates the head 25° about (-0.12U,8.45U).

Retained face details: eye centers (-0.38,8.52)U and (+0.38,8.52)U; eye whites radii 0.175U × 0.235U; pupils radius 0.088U; glints radius 0.026U; centered smile endpoints x=±0.24U with control point (0,7.86U). No new facial marks or hair colors are introduced.

## Body rebuild — rounded organic torso and neck

The old rounded rectangle is removed. The torso is one deterministic **rounded-trapezoid primitive** with bilateral symmetry, broad shoulders, a visible but soft waist taper, and rounded hips/belly. It is a specified cubic contour, not a hand-drawn/freeform trace:

```text
M -.34,6.70
C -.65,6.68 -1.05,6.56 -1.22,6.34
C -1.34,6.18 -1.28,5.94 -1.18,5.68
C -1.08,5.42 -1.00,5.08 -.98,4.76
C -.97,4.55 -1.05,4.37 -1.08,4.16
C -1.12,3.94 -.90,3.77 -.62,3.70
C -.30,3.62 .30,3.62 .62,3.70
C .90,3.77 1.12,3.94 1.08,4.16
C 1.05,4.37 .97,4.55 .98,4.76
C 1.00,5.08 1.08,5.42 1.18,5.68
C 1.28,5.94 1.34,6.18 1.22,6.34
C 1.05,6.56 .65,6.68 .34,6.70
Q 0,6.72 -.34,6.70 Z
```

The shoulder span is about 2.68U; narrowest waist span is 1.96U; rounded hip span is about 2.16U. Keep the path symmetric; do not change its left/right controls to create the relaxed pose. Fill muted teal and use the established 0.105U outer contour.

Add a short visible neck: rounded rectangle x=-0.285U, y=6.36U, width 0.570U, height 0.820U, radius 0.210U, warm-peach fill and standard outline. The head overlaps its top; the shoulder/torso top overlaps its base. This leaves a short neck bridge instead of a head attached directly to shoulder corners.

Keep the V collar at (-0.30,6.52)U → (0,6.28)U → (0.30,6.52)U and the shallow garment/waist seam (-0.78,4.45)U → (0,4.38)U → (0.78,4.45)U. Retain the single amber circle centered at (0,5.45)U, radius 0.220U. These marks rotate with the torso as part of its pose; they do not change the torso shape.

## Tapered limb construction

Every upper/lower limb is a **rounded truncated-cone chain**: straight centerline segments between exact pivots, linearly tapered between specified endpoint widths, with round outer caps only at the limb ends. Draw each limb as one connected silhouette path so adjoining segments share a pivot and a single contour—never draw elbow or knee balls, overlapping outlined capsules, or decorative joint rings. Apply the same segment widths and lengths to the mirrored anatomical pair. At a shared joint the two segment core widths match exactly.

| Segment | Full core width at proximal pivot | Full core width at distal pivot |
|---|---:|---:|
| Upper arm, shoulder→elbow | 0.460U | 0.340U |
| Forearm, elbow→wrist | 0.340U | 0.220U |
| Thigh, hip→knee | 0.580U | 0.420U |
| Shin, knee→ankle | 0.420U | 0.280U |

A segment with endpoint centers P₀/P₁ and half-widths r₀/r₁ uses linear taper: at normalized distance t, center=P₀+t(P₁−P₀) and half-width=r₀+t(r₁−r₀). Build the two boundary sides from the shared pivot centerline; keep the same radius at both adjoining segment endpoints. Use the established dark outline, nominally 0.105U, around the connected outer silhouette. The taper is symmetric across each segment centerline; pose changes only its centerline angles. This keeps shoulders/thighs substantial and wrists/ankles narrower without deforming either side’s anatomy.

## Retuned reference pivots and segment lengths

The front reference skeleton below is the **zero-rest-angle construction table**, before the stated torso and joint rotations. The pivot positions are exact; rest-pose wrist, elbow, knee, and ankle locations are derived by rigidly rotating fixed-length segments about their parents. That is how the limb can bend without changing its anatomy or moving a joint off its shared endpoint.

| Reference pivot | Left (x,y) U | Right (x,y) U |
|---|---:|---:|
| Neck center | (0,6.76) | (0,6.76) |
| Shoulder | (-1.04,6.22) | (1.04,6.22) |
| Elbow | (-1.46,5.20) | (1.46,5.20) |
| Wrist / hand root | (-1.55,4.23) | (1.55,4.23) |
| Hip | (-0.54,3.95) | (0.54,3.95) |
| Knee | (-0.60,2.02) | (0.60,2.02) |
| Ankle / shoe root | (-0.62,0.45) | (0.62,0.45) |
| Toe pivot | (-1.57,0.27) | (1.57,0.27) |

The reference lengths, identical across the left/right anatomical pairs, are: upper arm **√(0.42²+1.02²)=1.10309U**; forearm **√(0.09²+0.97²)=0.97416U**; thigh **√(0.06²+1.93²)=1.93093U**; shin **√(0.02²+1.57²)=1.57013U**. At rest, calculate each distal endpoint from its fixed parent pivot and this length; do not use the zero-angle endpoint as a second constraint or stretch a part.

### Static rest-pose angles (not animation)

Angles are measured from vertical-down; positive means outward from the body on that side. Let s=-1 on the character’s left and s=+1 on the right. A segment of length L from pivot (x,y) at local outward angle θ ends at `(x+s·L·sinθ, y−L·cosθ)`. Torso pivot transforms also carry the shoulder/hip attachments and clothing marks together.

| Part / joint | Left rest angle | Right rest angle | Pose read |
|---|---:|---:|---|
| Torso + pelvis tilt about (0,4.50U) | +2° | +2° | Gentle lean toward the left supporting leg; the torso’s own contour remains symmetric. |
| Neck orientation (follows torso) | +2° | +2° | Short neck rotates with the torso; head remains 0° front-on (25° turn in the three-quarter proof). |
| Upper arm at shoulder | +8° | +14° | Left arm hangs nearer vertical; right upper arm opens slightly farther out. |
| Forearm at elbow | +6° | −6° | Left arm is almost straight (2° relative bend); right arm is comfortably bent (20° relative bend). |
| Hand orientation at wrist | 0° | 0° | Hand geometry remains attached without changing its own proportions. |
| Thigh at hip | +2° | +8° | Left leg is the bearing leg; right hip/thigh is relaxed outward. |
| Shin at knee | +1° | −6° | Left knee stays nearly straight (1°); right knee relaxes inward relative to its thigh (14° bend). |
| Shoe at ankle / toe | 0° / 0° | 0° / 0° | Soles stay grounded and identical. |
| Finger fan at each finger root | −8° / 0° / +8° | mirrored | Existing inner/middle/outer fan is retained. |

The torso rotates as one symmetric part by +2° about (0,4.50U), leaning over the left support. Different shoulder/elbow and hip/knee angles create the asymmetry. **Only pose angles differ left-to-right:** the part widths, taper rules, centerline lengths, local shape controls, hands, shoes, and reference pivot table stay mirrored. The three-quarter sheet uses the same reference lengths and rest angles; it turns the head and layers the far-side limbs, without shortening or reshaping those parts. No animation or timing is authored.

## Retained hands, shoes, and their pivots

### Three-finger hand

Keep the approved rounded-rectangle palm (x=-0.410U, y=-0.480U, size 0.820U×0.480U, radius 0.160U), three equal-width 0.120U finger capsules, and 0.130U splayed thumb. Wrist-local +x points outward; mirror the entire hand group for the opposite side. Finger roots stay at (-0.400,-0.400), (0,-0.400), and (+0.400,-0.400)U; lengths are 0.420U, 0.500U, and 0.420U. Root pivots rotate by -8°, 0°, and +8° from vertical-down. Thumb pivot remains (0.320,-0.180)U with endpoint (0.650,-0.480)U. Preserve finger and thumb pivots relative to the wrist; do not redraw them.

### Teal shoe and charcoal sole

Keep the approved rounded shoe upper, mirrored outward from the ankle: local rounded rectangle x=-0.350U, y=-0.400U, size 1.350U×0.440U, corner radius 0.220U, with muted-teal core. The separate charcoal sole band is x=-0.250U, y=-0.400U, size 1.140U×0.100U, radius 0.050U. No skin-colored shoe detail. Toe pivot remains (0.950,-0.180)U relative to ankle. The reference ankle/toe coordinates are retained in the pivot table; rest positions follow the rotated shin rigidly.

## Approved palette, face, and line treatment

| Use | Color |
|---|---|
| Background | Warm paper `#F5F1E9` |
| Contours, hair, pupils, shoe sole | Deep charcoal `#26323A` |
| Head and neck | Warm peach `#F1C9A4` |
| Torso, tapered limbs, hands, shoe upper | Muted teal `#6C9E9B` |
| Eye whites and glints | Soft white `#FFFDF8` |
| Single accent | Amber `#EFB94E`, chest circle only |

Keep the smooth 0.105U outer contour and clean flat fills. Interior collar/waist details may be slightly thinner (0.08U) but remain solid and clean. No sketchy strokes, texture, gradient, extra accent, mechanical joint circles, or boxy torso panels.

## Verification gates

1. All four proof PNGs are exactly 720×1280 and inspected at native size and 360 px display width.
2. **Cartoon-person read:** owner review confirms the visible neck, shoulder breadth, waist taper, rounded hip, clothing seams, and natural relaxed stance read as a person—not a robot or dress/box silhouette.
3. **Anatomy symmetry:** mirrored reference coordinates, segment lengths, taper widths, hands, shoes, and torso path are identical. Any left/right variation is explained only by the rest-angle table. No side-specific body reshaping.
4. **Taper/joints:** shoulder→elbow→wrist and hip→knee→ankle chains use the specified widths, shared endpoint radii, and exact pivot connections; no width spike, contour overlap, joint ball, notch, or lumpy edge. Taper transitions are smooth at full size and phone size.
5. **Stance:** the left leg visibly bears weight, the right knee is relaxed, the pelvis has the slight stated tilt, the left arm hangs straighter, and the right arm is more bent. Neither asymmetry nor body tilt may look like malformed anatomy.
6. The original face, hair, collar, single amber mark, fingered hands, and shoes remain recognizably unchanged. Acceptance is the owner’s eye review; numerical geometry does not substitute for the person-not-machine test.

**Hold point:** no animation, scene integration, or extra pose sheet until the owner accepts the v5 body design.
