# Kitchen Blueprint 001 — Late-night refrigerator scene, flat 2D port

**Status:** build-ready design brief; no scene implementation in this task.
**Target branch:** `arena/c80cba1c-stickman-studio`
**Source being ported:** `src/scene-kitchen.js` on `main` (the WebGL scene named “Late-night refrigerator kitchen”).
**Character authority:** accepted Character 003 / Dot foundation and the owner-approved Dot proofs. Do not change Dot while the owner’s final check is pending.

## Port rule

Re-author the scene for Canvas 2D at 720×1280. This is not a mesh-to-vector tracing exercise: preserve the scene’s readable story actions and distinctive kitchen props, while drawing new, intentional, closed outer contours. Reuse Dot’s accepted palette, face logic, pose contours and shared outline treatment. No Three.js, WebGL, stacked-primitive character construction, visible joints, simulated 3D lighting, or volumetric camera is part of this port.

The repository has no separate `story-001` script or beat-sheet file. Therefore, this blueprint treats the existing `createKitchenScene().evaluate(time)` behavior from 0–5 seconds as the canonical Story 001 beat sequence. In particular, it does **not** invent a food pickup: the existing scene depicts a late-night fridge discovery, a reach toward the lit shelves, a smile, and a final over-shoulder look. A hand-held item is out of scope until a story source specifies one.

---

## 1. Inventory — legacy scene decisions

Status meanings: **KEEP** = retain this story-readable element or function, redrawn in the approved 2D language where needed; **REBUILD-2D** = replace its WebGL geometry, material, texture, light, or camera implementation with the named flat drawing; **DROP** = remove because it is unreadable at phone size, redundant, or unsupported by the story. No existing mesh or shader is carried over.

### Room shell and set dressing

| Legacy item (quantity) | Status | Why |
|---|---|---|
| Scene identity/background: “Late-night refrigerator kitchen,” near-black teal background and exponential fog | REBUILD-2D | Keep the quiet night mood, but use a fixed flat deep-teal wall/floor palette instead of fog or a 3D background. |
| Painted rear wall (1), left return wall (1), right return wall (1), dark ceiling slab (1) | REBUILD-2D | Keep an enclosed kitchen read with two or three overlapping wall planes; the ceiling is mostly cropped and should be omitted unless it helps the opening frame. |
| Back and left baseboards (2 runs) | REBUILD-2D | Keep as one quiet lower-wall band to anchor wall-to-floor separation. |
| Repeated wall stiles (11) | DROP | Their repeated vertical lines become visual noise at phone scale and do not support a story beat. |
| Dark oak plank floor plane with seeded wood-grain CanvasTexture | REBUILD-2D | Keep floor and warm wood cue; replace procedural grain, randomized strokes, and texture sampling with a solid floor field and at most 4–6 broad plank seams. |
| Moonlit window group: glass (1), vertical casings (2), horizontal casings (2), center mullion (1), cross rail (1) | REBUILD-2D | Preserve the window’s upper-right night cue as one framed flat shape with only the divisions that survive at 360 px display width. |
| Pale moon (1) and seeded stars (14) | REBUILD-2D | Keep one simple moon and no more than 5 visible stars; fourteen tiny points are not individually legible on a phone. |
| Three small wall hooks | DROP | They are not used by a beat and compete with the fridge silhouette. |
| Hanging linen tea towel (1) | KEEP | It adds a single homey color shape; draw one closed cloth contour, with no more than two broad inset stripes. |
| Tea-towel stripes (3) | REBUILD-2D | Retain only as two thick interior strokes clipped to the towel; remove the tiny 3D box strips. |

### Refrigerator and door

| Legacy item (quantity) | Status | Why |
|---|---|---|
| Refrigerator carcass: rear panel (1), sides (2), top/base (2), front jambs (2), opening sills (2) | REBUILD-2D | The open fridge is the scene’s central story prop; draw one cabinet silhouette and a clear cavity/opening, not a stack of box primitives. |
| Dark cavity back (1) and luminous liner (1) | REBUILD-2D | Preserve the dark-to-cool reveal as two flat nested fields clipped to the refrigerator contour; no emissive material or volumetric glow. |
| Fixed glass shelves (4) and front trims (4) | REBUILD-2D | Keep the shelf rhythm, but reduce to 3 readable shelf lines plus one restrained front edge; clear glass/refraction is not necessary. |
| Food jars (3) and lids (3) | REBUILD-2D | Keep three distinct, simple stocked-shelf silhouettes as scale cues; each jar is one rounded outer shape with one lid line, not a cylinder stack. |
| Refrigerator LED strips (2) | REBUILD-2D | Replace with one soft, bounded cool interior color field; two tiny strips are not a useful phone-size detail. |
| Animated hinge group and rounded door slab (1) | KEEP | Door-opening motion is a core action; redraw as a single door contour with discrete closed, half-open, and open drawings/rotated 2D viewport layer. |
| Door inner liner (1), clear door shelves (3), shelf rails (3) | REBUILD-2D | Keep the door’s inside surface visible when open, but use a flat inner field and at most two shelf marks so the door does not become a busy grid. |
| Vertical door handle (1) | REBUILD-2D | Keep one clearly placed handle mark integrated into the door drawing. |
| Door magnets (3) | KEEP | Preserve three small warm/cool color notes as simple flat circles only if each remains distinct at phone scale. |
| Paper notes (2) | KEEP | Keep two paper rectangles as a lived-in cue; they are not story text. |
| Note handwriting (5 strokes total: four on cream note, one on blue note) | DROP | Micro-writing is illegible at delivery size and must not be implied as readable copy. |

### Counter and props

| Legacy item (quantity) | Status | Why |
|---|---|---|
| Lower-cupboard carcass (1) | REBUILD-2D | Keep the right-side counter mass as one or two flat cabinet blocks with one outer contour. |
| Recessed cabinet doors (4), inset panels (4), pulls (4) | REBUILD-2D | Retain a maximum of two broad door divisions and two handle strokes; four repeated inset stacks over-detail the phone frame. |
| Dark stone countertop (1) and bevel (1) | REBUILD-2D | Keep one strong horizontal counter silhouette and one lighter edge line; no reflective material or bevel mesh. |
| Glazed tile backsplash plane and upper trim (1 each) | REBUILD-2D | Retain one backsplash color band and at most 3 wide grout lines; drop the procedural 64×48 tile texture. |
| Ceramic fruit bowl (1) and fruit (3: red apple, green apple, lemon) | KEEP | Keep bowl plus the three clear fruit colors as the counter’s most readable small prop cluster; render fruit as flat colored shapes inside one bowl contour. |
| Stoneware mug (1), coffee surface (1), torus handle (1) | REBUILD-2D | Keep one recognizable mug with an oval coffee mark and a single C-shaped handle line; do not use a torus/cylinder stack. |
| Wooden cutting board and grip (1 each) | REBUILD-2D | Merge board and grip into one rounded board silhouette with a single interior handle opening/mark. |
| Two-slot toaster (1), slots (2), dial (1) | REBUILD-2D | Keep the toaster as a simple rounded silhouette; two dark slot marks and one dial are the maximum interior details. |
| Terracotta herb pot and rim (1 each), leaves (3) | REBUILD-2D | Keep one plant as a pot-plus-leaf silhouette; draw leaves as two or three broad flat lobes, not spheres. |
| Stool seat (1), legs (4), footrest (1) | REBUILD-2D | Keep the stool as a recognizable single-contour set-dressing shape; it is not a sitting beat in the current 0–5 s scene, so Dot does not sit on it. |
| Pendant cord, shade, and switched-off bulb (1 each) | DROP | The fixture is cropped at the top, stays unlit, and contributes neither a story beat nor useful light. |

### Lights, camera, and render setup

| Legacy setup | Status | Why |
|---|---|---|
| Strong cool fridge spotlight (1; 55 intensity, 7.5 range, shadow map 128²) and target object | REBUILD-2D | Preserve the cool reveal with a small, bounded flat liner field behind the shelf opening; discard the spotlight, target object, and shadow map. |
| Refrigerator interior spill point light (1; intensity animates 1→16) | REBUILD-2D | Preserve the timing of the brighter reveal by changing one clipped interior color field over the existing 3.0–3.4 s interval. |
| Cool character rim/face point light (1) | REBUILD-2D | Keep a restrained cool cheek/shoulder accent only where a flat interior color mark improves Dot’s separation from the fridge. |
| Warm room-side cheek/shoulder kicker (1) | REBUILD-2D | Preserve the warm-vs-cool story contrast as one low-area warm fill color on Dot/room, not as a light calculation. |
| Camera-side cool fill (1) | DROP | It duplicates the fridge/ambient cool fill and makes the legacy face overlit; the front and OTS compositions must work from palette contrast alone. |
| Dim window/moon point fill (1) | REBUILD-2D | Keep the moonlit window as a static cool night color shape; no point-light falloff. |
| Deep-teal hemisphere ambient (1) and soft-window hemisphere return (1) | REBUILD-2D | Their overall color contribution becomes the two flat room/wall color fields. |
| Teal bounce point light (1) and soft room readability bounce (1) | DROP | They are secondary 3D illumination sources; replace their useful contrast with fixed wall/counter color relationships, not extra glows. |
| `PerspectiveCamera(43°, 720/1280, near .08, far 40)`, initial position (2.6, 1.75, 1.6), animated target/focus | REBUILD-2D | Preserve the shot order and reframing as two hand-composed 720×1280 drawings; use whole-layer Canvas transforms/crops only where specified below, with no perspective camera. |
| Shot A push from the right, FOV 43°→48° through reach, then hard cut at 3.0 s to locked OTS at (2.8, 2.4, .5), FOV 50° | KEEP | The push and the 3.0 s cut are story staging; rebuild as discrete designed compositions, not a 3D camera move. |
| Focus tracking and DOF options (aperture .04, max blur .0045, focus tolerance .16); DOF is explicitly disabled during evaluation | DROP | The shipped scene has no active DOF; flat focus keeps contours crisp and avoids a fake blur effect. |
| Post settings: bloom .28/threshold .985, vignette .16, warmth .10, cool .18 | REBUILD-2D | Use a single restrained edge-darkening flat overlay only if the proof shows it helps; no bloom, blur, or full-frame color wash. |
| WebGL renderer, shadows, Mesh/Canvas textures, seeded procedural texture generation | DROP | These are implementation mechanics, not story assets; the new scene is a deterministic Canvas 2D draw pass. |

---

## 2. Look — one world with Character 003

### Palette

Use the owner-approved Dot values unchanged for the character: **outline `#392d2a`, skin `#f4c9a7`, shirt `#e87957`, trouser shade `#bd5945`, hair `#684638`, cheek `#e9947e`, gold accent `#efbd54`**. Do not tint Dot blue to match the refrigerator.

Kitchen palette is a quiet, muted extension of the same warm/cool world:

- Night wall: `#253634`; rear wall plane: `#344341`.
- Floor: `#342c27`; baseboard/cabinet shadow field: `#202a28`.
- Cabinets/counter: `#29312e` / `#262d2f`; warm counter edge: `#565248`.
- Fridge enamel: `#8c9ba0`; inner cavity: `#15282d`; cool liner: `#b9d5dc` (bounded area, never pure white).
- Window: `#081b31`; moon/window light: `#d8dfd5` used sparingly.
- Prop accents: retain only existing fruit red `#9e4935`, leaf `#536d50`, ceramic `#7d9b9a`, and paper `#e2d2ab`/`#9bb5b2` where visible.

Keep the background’s largest dark area above/behind Dot, while Dot’s coral shirt and peach face remain the warm focal colors. The open cavity is the only large cool highlight.

### Contours and interior details

- Canvas 2D only, 720×1280 native draw size. Dot remains a single closed outer `Path2D`; pose changes are full alternate drawings, never separate limbs or joints.
- Match Dot’s existing output outline: about **5 px at 720×1280** for the hero contour, compensated for any whole-art scale. Major refrigerator/door/counter contours: **4–5 px**; secondary prop outlines: **3–4 px**; interior marks: **2–3 px**. At 360 px display width these stay roughly 1–2.5 px.
- Major hero props (fridge body, open door, Dot, counter silhouette, stool) each have a hand-shaped, continuous outside path. Architectural planes may be closed flat shapes; edges are intentional and shared, not doubled seam stacks.
- Fill areas with solid color. Details are clipped inside their owning silhouette: 3 shelf strokes, 2–3 jar marks, 2 grout lines, 2 fruit highlights at most. No repeating wood grain, random speckles, star fields of tiny dots, texture noise, tiny handwriting, metallic shine, volumetric shadows, or gradients.
- Use round joins/caps and slightly asymmetrical curves. Do not outline every interior color boundary; use one seam/edge line only when it clarifies construction.
- Draw simple 2D overlap/contact shadows as one broad dark shape under the fridge, counter, stool, and Dot only if the still proof demonstrates a need. No blurred drop-shadow stack.
- Door-open lighting is an area-color change inside the opening, with a soft-edged but bounded silhouette; it must not bleach Dot’s face, erase shelf contours, or create a bloom halo.

---

## 3. Layout — 720×1280 portrait blocking

Use one stable master portrait composition for Shot A and a single planned tighter redraw/crop for Shot B. No responsive object reflow, arbitrary orbit, or 3D parallax.

### Shot A: establish, open, reach (0.00–3.00 s)

Approximate screen rectangles are design targets in pixels, measured from the top-left of a 720×1280 frame:

| Element | Master-frame placement | Read/overlap rule |
|---|---|---|
| Rear wall | x=0–720, y=0–1040 | Dark, quiet plane; retain negative space above the action. No text/title overlay. |
| Window | x=474–660, y=155–370 | Moon and a few stars read as “night” without competing with the fridge opening. |
| Refrigerator body/cavity | x=245–485, y=285–970 | Main vertical shape; opening at x=265–465. Three shelves stay visible when open. |
| Door | Starts over the left half of the opening, ends open toward x=100–280 | Closed/mid/open outlines must not cover Dot’s eyes or the reachable upper shelf. Door hinge is a 2D pivot around the left jamb. |
| Counter/cupboards | x=445–720, y=735–1085 | Countertop is a clear horizontal line; it may overlap the fridge’s lower-right edge but not the open cavity. Fruit bowl at x=500–590, y=685–775. |
| Stool | x=370–490, y=940–1190 | Set dressing at the counter edge; does not block Dot’s feet or become a sit beat. |
| Dot stand mark | Feet around (210, 1170); full-body bounds roughly x=35–405, y=610–1175 | Dot occupies the left/center third and overlaps only the fridge’s lower-left corner. Head/face stays clear of the door edge. |
| Dot sit placement (alternate blocking only) | Center the approved SIT pose over the stool seat, hip/seat contact at about (430, 950); pose bounds roughly x=315–520, y=665–955, with knees/feet kept above or just in front of the counter base | This is an explicit optional layout placement for a separate still/story, not a Story 001 beat: Dot sits on the stool at frame-right, in front of the lower fridge/cupboard overlap, with face unobscured. Do not insert it into the five-second clip. |
| Walk mark | One short step from x≈95 to x≈165, feet baseline y≈1170 | Six-frame walk segment ends at the stand mark; do not walk across the screen. |
| Floor | y=1040–1280 | Warm dark field, 4–6 broad seams recede toward y≈1010; no busy texture. |

Sightline: Dot begins looking toward the closed fridge seam at about (350, 600), then tracks the bright **upper shelf** around (390, 510) while leaning/reaching. The reach hand must visibly land on/near the upper shelf, never on the door edge or counter. Leave a clean 24 px visual gap between Dot’s eyes/head outline and the refrigerator jamb in Shot A.

At 360 px-wide phone display, acceptance targets are: Dot’s face at least **70 px wide**; refrigerator opening at least **90 px wide**; the open door, upper shelf, and one jar must remain separate; fruit cluster at least **35 px wide**. No text on paper needs to be readable.

### Shot B: over-shoulder fridge reveal (hard cut at 3.00 s)

Redraw/recompose the same 720×1280 canvas, not a perspective camera orbit: Dot’s back/near shoulder occupies x=0–310, y=480–1280; the open refrigerator opening is x=285–620, y=230–1010; the upper shelf/jar target is in the right-center at roughly (470, 470); counter/fruit may peek at x=560–720, y=800–1040. Preserve the fixed open-door state and keep the refrigerator opening unoccluded by Dot’s head. This is the established final OTS composition, not a new scene.

**Pose use:** Dot walks once, then stands/leans/reaches; Dot does **not** sit in Story 001. Keep the approved charming SIT drawing available for other story work, but do not invent a stool-sitting action here.

---

## 4. Beats — map the implemented Story 001 timeline

Durations follow `scene-kitchen.js`’s existing 0–5 s evaluator: door open easing `.08–1.18 s`; anticipation `.40–.95 s`; step `.82–1.20 s`; lean `.85–3.10 s`; reach `.85–1.25 s` in and `2.55–2.95 s` out; surprise peaks `1.0–1.8 s` and fades by `2.6 s`; smile blends `2.8–3.4 s`; hard shot cut at `3.0 s`; interior spill rises `3.0–3.4 s`. Preserve these event times unless a later story script supersedes this blueprint.

| Beat / clip segment | Time and duration | Required drawing/state | Story read |
|---|---:|---|---|
| 1. Quiet late-night establish | 0.00–0.40 s · 0.40 s | Shot A still; Dot `front-idle`; door at its slight initial crack; window moon visible. Hold the still composition. | Night, kitchen, Dot alone; calm before curiosity. |
| 2. Notices the fridge / anticipation | 0.40–0.85 s · 0.45 s | Dot `curious-glance` drawing: head/eyes turn toward the seam, shoulders stay soft; door begins its opening drawing sequence at 0.08 s and is visibly moving here. | His attention is pulled to the fridge, not to an arbitrary prop. |
| 3. One short approach and opening reveal | 0.85–1.20 s · 0.35 s | Play the approved six-frame Dot WALK drawing at 6 fps for one brief step, ending at the stand mark. Show door closed → half-open → open as three whole-door contour states; cavity field brightens with it. | Dot approaches as the cold light appears. No interpolated limb rig. |
| 4. Peek / surprised discovery | 1.20–1.85 s · 0.65 s | `lean-peek-surprised` full one-contour Dot drawing; eyes/brows use accepted face logic and point toward the upper shelf. Door fully open; shelf jars legible. | A clear, warm reaction to what he sees. |
| 5. Reach and inspect | 1.85–2.55 s · 0.70 s | `reach-upper-shelf` full one-contour drawing with a broad shirt sleeve and mitten hand; hand overlaps one shelf/jar target by a clear 8–16 px. Hold the end pose for at least 0.25 s. | Intentional reach into the open fridge, not a vague wave. No item is removed in this source story. |
| 6. Retract / soft smile | 2.55–3.00 s · 0.45 s | `reach-retract-smile` whole drawing; reach fades by 2.95 s, smile begins at 2.8 s. Hold the last Shot A frame to 3.00 s. | The peek/reach resolves into pleased curiosity. |
| 7. OTS cut / shelf inspection | 3.00–3.40 s · 0.40 s | Hard cut to the designed Shot B composition. Dot’s back/shoulder is foreground; upper shelf and cool liner become prominent. Interior field brightens across 3.0–3.4 s. | Reorientation is clear because the fridge remains the same screen-side anchor. |
| 8. Quiet payoff hold | 3.40–5.00 s · 1.60 s | Shot B held drawing with one subtle whole-head bob/settle (optional two full drawings); no additional prop action or new shot. | End on Dot contentedly studying the open fridge; do not fabricate a snack-taking beat. |

The authored construction set needed for this storyboard is: approved Dot `front`, `walk-cycle` and `sit` (sit unused here), plus new closed-contour `curious-glance`, `lean-peek-surprised`, `reach-upper-shelf`, `reach-retract-smile`, and `OTS-back/shoulder` drawings. Each is drawn as a complete character outline with matching head, hair, face, outline weight and shirt/trouser fills. The fridge door needs three complete silhouette states (closed, half, open); the room remains the same hand-drawn layout across both shots.

---

## 5. Proofs and gates — exact evidence before accepting a builder pass

All captures are **720×1280 PNGs**, rendered by the new Canvas 2D kitchen proof runner. The owner’s box is the acceptance machine. Any sandbox run must say “local”; it cannot stand in for owner-machine measurements. Measure synchronous draw time with `performance.now()` around one complete scene/frame render, after one discarded warm-up for each state. Record all ten subsequent samples and report the **maximum**, not only the mean. For video, record the maximum across all 120 frames.

Blown-pixel calculation is the existing luma definition: `Y=.2126R+.7152G+.0722B`; blown means `Y > 245`. Every still and every sampled/encoded frame must remain **≤12% blown pixels**. Also retain the existing scene readability floors from `out/timing-kitchen.txt`: frame 0 mean luma **>28/255 target** (hard minimum 20/255); Shot B frames mean luma **≥20/255**; at t=4.0 s the central 40% mean luma is **≥50/255**. Report these separately from frame time.

| Capability to prove | Exact render artifact(s) | Measured gate | Required eye review |
|---|---|---|---|
| Master portrait composition and night read | `proofs/kitchen/blueprint-001/beat-01-establish.png` at 0.00 s and `beat-08-ots-hold.png` at 4.00 s | Both are 720×1280; max draw ≤700 ms/frame; blown ≤12%; frame-0/Shot-B luma floors above. Record Dot/fridge/counter bounding boxes. | At full size and 360 px wide, instantly read Dot + kitchen + night; Dot’s face and fridge opening do not collide; OTS target remains visible. |
| Door, shelves, and light reveal | `door-closed.png` (0.00 s), `door-half.png` (0.65 s), `door-open.png` (1.20 s) | Each ≤700 ms/frame, ≤12% blown; all 3 shelf strokes remain inside cavity bounds; opening width at least 90 px in Shot A. | Closed/half/open order reads as a single door swinging on its left hinge; open state exposes shelves and does not cover Dot’s face. |
| Dot stand, approach, anticipation, and surprise | `beat-02-anticipation.png` (0.65 s), `beat-03-walk-contact-01.png` (0.90 s), `beat-04-peek.png` (1.50 s) | Each ≤700 ms/frame, ≤12% blown; automated path audit: exactly one closed outer Dot contour per authored pose (one `M`, final `Z`); foot baseline and face bounds remain inside frame. | Dot remains unmistakably the accepted Dot; walk reads as one small step; surprise/eyes track the fridge, with no joints or path breaks. |
| Reach, contact, retraction, smile | `beat-05-reach.png` (2.20 s), `beat-06-retract-smile.png` (2.80 s), `beat-07-precut.png` (2.95 s) | Each ≤700 ms/frame, ≤12% blown; record hand and shelf-target boxes; at reach contact the hand overlaps the target by 8–16 px without hiding the jar. | Arm is a broad shirt-filled contour ending in Dot’s mitten; the reach reads toward a shelf; no floating hand, gap, extra finger or elbow joint. |
| OTS framing/cut and bright interior | `beat-08-ots-cut.png` (3.20 s), `beat-08-ots-hold.png` (4.00 s) | ≤700 ms/frame; ≤12% blown; frame mean luma ≥20/255 and central-40% luma at 4.0 s ≥50/255. | Hard cut is intentional; Dot occupies left foreground, fridge is to the right, upper shelf stays visible, and the cooler area does not wash out contours. |
| Entire animation and timing | `proofs/kitchen/blueprint-001/kitchen-story-001.mp4`, H.264, 720×1280, 24 fps, exactly **120 frames / 5.00 s**; `kitchen-story-001-sheet.png` contact sheet from beat stills | Verify codec, dimensions, fps, duration, and frame count with `ffprobe`; capture the frame-time max over all 120; every frame ≤12% blown. Any failed encoded frame blocks the clip. | Review every beat still and the clip once at full size, then the five-second clip at phone size; check door continuity, head bob, turn/cut, readable emotional payoff, and no silhouette swimming. |

**Gate policy:** numeric thresholds are necessary, not sufficient. The owner’s visual review is mandatory for acceptance. Anything without a story purpose, legible 2D rendering, and a proof in this table is dropped. In particular, no proof is planned for physics, reflections/refraction, physically correct light falloff, simulated depth of field, unreadable note copy, hidden shelf contents, or sound; those features are not part of this port.

---

## 6. Risks and mitigations

| Risk | Mitigation / rejection check |
|---|---|
| Flat becomes cheap clip-art rather than the accepted flat-charming Dot world | Use hand-authored, slightly irregular outer contours, one restrained outline system, warm/cool color relationships, and deliberate overlap. Do not substitute generic icon packs, stock kitchen silhouettes, or stacks of rounded rectangles. Owner reviews the contact sheet beside Dot’s accepted full-body proof. |
| Dark palette crushes Dot, door, or room boundaries on a phone | Keep the face/mitten/door edge separated by value as well as hue; retain the explicit luma floors in the proof table; reduce background detail before brightening the whole frame. |
| Open-fridge cool field blows out to white and destroys shelf/character edges | Keep the bright fill bounded to the cavity, use pale blue rather than white, cap blown pixels at 12%, and visually inspect the 1.2/2.2/4.0 s proof frames. No bloom. |
| Character appears pasted onto a flat room | Give the fridge, Dot, counter, and floor intentional overlap order; use one or two static contact shadows only if they survive the eye test; preserve a shared outline color/weight. Do not add fake 3D shading to compensate. |
| Props collapse into tiny lines or clutter the Dot reach | Enforce the phone-size minimums in Layout; merge micro-details, keep only the named shelf/fruit/toaster cues, and remove anything that fails the 360 px sheet review. |
| Door, reaching arm, or shot cut causes contour tangencies | Reserve the 24 px head/jamb gap in Shot A; test door closed/half/open and reach states separately; preserve the 8–16 px hand-to-shelf contact and no other accidental overlaps. Use whole closed pose redraws rather than a rig. |
| Reach looks like a point/wave or seems to grab empty air | Author a dedicated one-contour reach with a broad tapered shirt sleeve and mitten; aim at the upper-shelf jar silhouette; review at full and phone scale. Do not add a floating hand or skeletal joint. |
| Shot B no longer reads as the same physical kitchen | Keep fridge, opening, jar and counter on the same screen-side anchors as Shot A; redraw the crop/OTS view from those anchors and compare the two cut frames side by side. |
| No separate Story 001 script is present in the repository | Treat the exact 0–5 s event timings in `src/scene-kitchen.js` as this blueprint’s source of truth; preserve its open/lean/reach/smile/3 s cut. Do not invent a pickup or extra character beat. |
| Builder “proves” local results as owner-machine performance or substitutes a numeric pass for visual quality | Label each generated report’s host as local/owner; only the owner’s machine establishes the performance gate, and no merge/publish follows without the owner’s explicit eye review. |

**Build order:** first implement static room and Dot establishment; next door-state drawings; then the full-contour Dot pose set and action composition; then Shot B redraw/cut; finally encode and run the complete proof/gate sequence. No scene code is included in this blueprint task.
