# Character 003 — Foundation Redesign Brief

**Status:** foundation reset and concept exploration only. Pip, Moss, and Skip are retired as construction studies; no direction is selected, no production character is authorized, and the owner chooses only after reviewing the proof frames.

## Why Characters 001 and 002 failed at the foundation

Character 001 and all three Character 002 directions were built from the same underlying recipe: stacked primitive solids, ball-like joints and hands, and a separate bead-like neck between head and torso. Curves, soft materials, clothing colors, and friendlier faces changed the finish, not the construction. At silhouette scale they still read as assembled mannequins. The work was anatomy-first—place a head, torso, limbs, and joints—rather than silhouette-first: make one unmistakable, expressive character shape. That is a foundational failure, not a detail pass. Do not patch either generation.

## Chosen construction method: true 2D vector-style drawing

Build the concepts as flat, screen-space drawings with Canvas 2D vector paths: one continuous filled-and-outlined outer contour per character, with clothing incorporated into that contour; facial marks and only essential interior color shapes are drawn directly onto the same flat surface. Use a confident, consistent dark outline, broad simple color fields, and flat shading (or no shading). Construct arms, body, and legs as a single flowing silhouette, not as separate body parts laid over one another. Hands are small mitten/nub contours belonging to the pose, not spheres or finger assemblies. There are no visible joints, neck objects, mesh seams, dimensional overlaps, or primitive boundaries.

This is the best fit for the requested proof pipeline and appeal target. The repository's earlier character harness is Three.js/WebGL, but these deliverables are fixed 720×1280 illustrations, not rigged production assets. Chromium supports Canvas 2D natively, so the selected flat style can be drawn directly at delivery size without inventing a continuous 3D body mesh, mesh-union pipeline, or lighting pass. Bezier paths make the outside silhouette one designed shape by construction; a uniform outline makes boundaries intentional rather than exposing intersections; screen-space facial marks stay crisp at phone scale. The dedicated Canvas 2D proof renderer is lightweight and repeatable under the existing frame-time and blown-pixel gates. If a later runtime needs scene placement, the artwork can be carried as a flat sprite/texture; that does not change the construction method into a 3D mannequin. The tradeoff is explicit: these are 2D characters, not volumetric models. Pose changes should be composed as alternate drawings or simple shape deformations, not by reverting to a ball-and-tube rig.

**Hard construction bans:** no stacked primitives; no ball joints; no bead neck; no separate sphere hands; no disconnected limb pieces; no shading or overlap that suggests a joint; no anatomy-first mannequin under the clothes. If a boundary is visible in the silhouette or face proof, the construction fails regardless of render metrics.

## Three distinct directions on the same 2D foundation

These are concept options, not revisions of Pip, Moss, or Skip. Keep the art direction consistent across them: flat fills, a bold warm-dark outline, clean negative spaces, expressive face marks, and a single uninterrupted outer silhouette. Each full-body drawing is a relaxed pose with attitude, not a neutral turnaround stance.

### A. Dot — the curious comma

- **Silhouette logic:** A large lopsided round head flows through a short neck bridge into a compact, tilted body and two softly splayed legs with broad integrated feet. The arms make an asymmetric comma gesture: one curls low and outward while the other sweeps high; their rounded ends are part of the outline. A side-swept fringe breaks the head contour. The read is one flowing figure, not a stack of head, neck, torso, and limbs.
- **Face design:** Two compact oval eyes sit low in the face, with one brow arched higher and the other nearly level. A small off-center smile turns upward at only one corner; its shape can switch to a tiny open “oh” for surprise. Keep white eye highlights as drawn marks, not raised geometry.
- **Clothing-as-body:** A short persimmon-orange one-piece pullover/body fill follows the single torso-and-limb contour. A butter-yellow pocket mark is printed directly inside it. The sleeves are continuous with the body; there is no collar object or separate cuff geometry.
- **Palette:** Warm cream face, deep ink-brown outline, persimmon-orange clothing, warm-brown hair, coral cheeks, and a butter-yellow pocket accent.
- **Personality:** Dot is an eager, thoughtful explorer who leans toward a mystery before remembering to be cautious.

### B. Nori — the soft hill

- **Silhouette logic:** A gently sloped, wide-at-the-bottom body rises directly into a smaller round head with one broad leaf-shaped hair sweep. The outside contour makes a low, calm hill; one arm rests against the belly while the other opens outward in welcome. Feet are integrated as soft outward notches at the base, never shoe-balls. The silhouette is grounded and generous rather than tall or jointed.
- **Face design:** Small, close-set eyes, soft level brows, and a short curved smile create a patient, quietly amused expression. Restrained coral cheek dabs sit flat inside the face; nothing protrudes from the head contour.
- **Clothing-as-body:** A sage one-piece tunic/body fill follows the wide, hill-like torso directly into the arms and legs. A butter-yellow neckline is a flat printed accent and one coral patch sits off-center. No separate apron or vest over an anatomical torso.
- **Palette:** Sage green, warm oat-cream skin, muted coral, and a deep forest outline.
- **Personality:** Nori is an unhurried, attentive friend who makes small discoveries feel worth celebrating.

### C. Zip — the bright zigzag

- **Silhouette logic:** A slightly forward-tilted head and compact body form one energetic diagonal into a broad, planted stance. One arm sweeps high in a loose arc while the other curls low and outward; both end in rounded contour nubs. A clipped forelock breaks the crown. The silhouette is lively and readable without elbows or knees being called out as joints.
- **Face design:** Small oval eyes glance upward toward the raised hand; one brow lifts into a playful question and the other sits lower. A lopsided grin carries the mischief, with expression changes drawn as a few clear line changes rather than modeled features.
- **Clothing-as-body:** One continuous lilac garment fill follows the torso and limbs as part of the outer contour. A marigold pocket and two short curved sleeve marks are flat printed details, not a hood volume, cuff geometry, or limb joints.
- **Palette:** Soft lilac, warm peach, marigold yellow, and deep plum-brown outline.
- **Personality:** Zip is a playful improviser who turns every pause into the beginning of a game.

## Proof requirements and acceptance

Render each direction as two separate proof frames: full-body front and face close-up. Every frame is exactly 720×1280, uses the same background, scale, outline weight, and flat rendering treatment, and presents the character in a relaxed pose with attitude. Include a filled-black silhouette diagnostic for each full-body pose. The face close-up must retain the same face proportions and expression logic as its full-body drawing.

- Existing proof gates remain: at most 700 ms per frame and at most 12% blown pixels. Local measurements must be labeled as local, never represented as owner-box results.
- The actual acceptance bar is owner judgment that a viewer would love the design and a visual inspection showing no joint or primitive boundary anywhere.
- A passing numerical gate cannot excuse a mannequin read, broken contour, or visible construction seam.
- These are comparison proofs only. Do not choose a winner, make a production character, or open a PR. Wait for the owner to select a direction.

## Sources

The following references and takeaways were supplied in the owner's foundation review; they motivate the flat, silhouette-led approach rather than serving as a mandate to copy any named artist's designs.

1. GridVids, Alan Becker tutorials (2011/2016): 2D stick-figure animation in Adobe Flash/Animate, frame-by-frame, with thick outlines; personality carried by motion and timing. https://gridvids.com/alanbeckertutorials
2. Bloop Animation, stick-figure course listing: 2D stick-figure animation reference. https://www.bloopanimation.com/
3. Animationclub School, “Animator vs. Animation — How a Simple Stickman Became an Internet Classic,” 2025-12-08: Alan Becker's simple 2D figures and animation approach. https://animationclub.school/blog/animator-vs-animation-how-a-simple-stickman-became-an-internet-classic/
4. Cartoon Brew, Cas van de Pol interview, 2021-06-25: the cited account of his Ultimate Recap cartoons, made with highly caricatured flat characters in 2D Adobe Flash. https://www.cartoonbrew.com/
5. *The Animation Studies Journal*, article id/135, 2020-12-05, discussed via Animperia, “Storytime Animation,” updated 2026-12-04: round-faced flat personas identified by features such as hair or hoodie, with voice and facial reaction carrying the video. https://journal.animationstudies.org/article/id/135/ ; https://animperia.com/learn/storytime-animation
