# Mock.er — Product Requirements Document (v1)

Technical depth and rationale tables live in [SPEC.md](./SPEC.md). Agents should read this PRD first.

**Status (2026-12-26):** v1 is built and in review. The one exit criterion still open is whether
designers accept the render. See §13 for progress, [problems.md](./problems.md) for known issues, and
[handoff.md](./handoff.md) for what to do next and a list of all project documents.

## 1. Summary

Mock.er is a client-side 3D jersey mockup generator for teamwear designers. A user uploads flat jersey artwork (with or without a background), the app isolates the garment and wraps it onto a 3D jersey mesh, they orbit the garment in the browser, and export any angle as PNG. The wedge is that general mockup tools treat a jersey as a flat canvas. Mock.er understands front, back, side panels, and seams as separate garment surfaces. v1 runs entirely in the browser with no backend, database, or per-render server cost.

## 2. Goals

- **Primary:** Prove that a flat PNG on a real 3D mesh can look client-ready in three.js (the core product risk).
- **Secondary:** Ship the full v1 loop (upload → orbit → export) as a validation slice for teamwear workflows.
- **Non-goal:** Replace Illustrator, generate marketing posters, or support every garment type in v1.

## 3. Non-goals (v1)

| Cut | Why |
|---|---|
| Vector / trace output (`.ai`, `.svg`) | Separate hard problem, different tool |
| Marketing poster generator with editable text | Second product surface; worthless until the render is good |
| T-shirt and hoodie meshes | One garment first |
| Accounts, auth, billing, storage | v1 is a validation slice |
| PSD import | Only if source files turn out to be layer-structured |
| Video export | Near-free later via the viewer; not now |
| Generative AI in the render path | Warps logos and numbers; fatal for client proofs |

## 4. Audience

| Audience | What they need fast |
|---|---|
| Teamwear designer | Upload flat art, see it on a real 3D jersey, export angles for client review |
| Design lead / client | Trust that the mockup reflects garment structure (back exists, sides exist), not a flat paste |
| Future you (maintainer) | Locked decisions and UV panel model so texture work does not scatter across conditionals |

Designers need confidence that an unknown back is **labeled derived**, not silently invented.

## 5. User stories

1. **Upload** — I upload one image of flat jersey artwork, with or without a background. The app isolates the garment and the front panel receives the design.
2. **Orbit** — I drag to rotate the jersey freely around an invisible mannequin (garment only, no body).
3. **Export** — I export the current view or a preset angle as PNG.
4. **Derived back** — When only one image is uploaded, the back is filled from extracted base color, plus stripes and bands that clearly run round the body. The UI and every export that shows it label the back as derived. I can upload the real back instead.
5. **Side panels** — Side panels auto-fill from extracted base color, with an optional override swatch.
6. **Placement** — Default is **wrap**: the isolated garment is warped to the mesh silhouette so its neckline, hem, and side seams land on the mesh's. For a bare logo or crest I switch to **place as graphic**, which does an aspect-preserving auto-fit on the front panel plus a manual nudge handle.
7. **Color readout** — I can see the extracted base color as hex and as approximate CMYK. Display only; it does not change the render. No Pantone (licensed IP).

## 6. Functional requirements

### 6.1 Input

- Accept PNG with transparency **and** uploads that still have a background — isolating the garment is the pipeline's job (§6.4), not the user's.
- Artwork must still be flat, not pre-lit. A `looksBaked` heuristic (distinct-color-bucket count) raises a dismissible warning; it does not block the upload.
- Single front image in v1; back is derived, not uploaded.

### 6.2 Garment model (domain)

Encode panels explicitly, not as scattered conditionals:

| Panel | v1 behavior |
|---|---|
| Front | User artwork warped onto the front UV island |
| Back | Uploaded, or derived from base color plus solid stripes and full bands; labeled in the UI and the export |
| Side panels | Painted on the edges of the back when a side color is chosen |
| Sleeves | Extracted base color, or the side color |

The mesh comes from one of two places:

- **A garment `.glb`** at `public/jersey.glb`, used automatically when present
  (`src/lib/loadMesh.ts`). Only its shape is used; its UVs are replaced to match the contract below.
- **A procedural fallback** (`src/lib/jersey.ts`): one parametric superellipse-torso surface
  sliced into a front and a back, plus sleeves and a closed hem.

The repository includes a T-shirt model. Its licence is unproven, see
[THIRD_PARTY.md](../THIRD_PARTY.md). The fallback looks computer-made, so a cleared garment file is
the intended path for release.

Mesh requirements either way: separate UV islands for front / back / left / right, no baked
textures, clean topology, under ~50k polys.

#### UV contract (locked)

This is the interface between the geometry and the texture pipeline (§6.4). It is
load-bearing: both sides are written against it. A `.glb` does not need matching UVs, because the
loader rebuilds them. Front and back each run from side seam to side seam. The two side islands
belong to the sleeves.

| Panel  | UV island            | Canvas region (px, 2048²)  |
|--------|----------------------|----------------------------|
| Front  | u 0.0-0.5, v 0.5-1.0 | x 0-1024,    y 0-1024      |
| Back   | u 0.5-1.0, v 0.5-1.0 | x 1024-2048, y 0-1024      |
| Side L | u 0.0-0.5, v 0.0-0.5 | x 0-1024,    y 1024-2048   |
| Side R | u 0.5-1.0, v 0.0-0.5 | x 1024-2048, y 1024-2048   |

Within each island, `v = 1` is the garment's top edge (neckline / armhole curve) and `v = 0`
is the hem; `u` runs across the panel width. Each panel fills its rect completely — the
silhouette lives in the geometry, not in empty UV space.

### 6.3 Viewer

- Real 3D mesh with UV mapping (not AI image generation).
- Orbit controls in browser (three.js via @react-three/fiber).
- Invisible mannequin: garment alone, no body rig.

### 6.4 Texture pipeline

Three stages, all Canvas 2D. The uploaded design is **warped to the garment silhouette**, not
fitted as a rectangle — a rectangular fit puts the artwork's neckline wherever the rectangle's
top edge lands, which is what makes a mockup read as a sticker on a mannequin.

1. **Isolate** (`src/lib/segment.ts`) — accept the upload with or without a background. Use the
   alpha channel when the PNG has real transparency; otherwise flood-fill inward from the
   borders with a color tolerance, despeckle, and keep the largest connected component.
   Produces a garment mask, bounding box, and coverage fraction.
2. **Wrap** (`src/lib/warp.ts`) — build a per-column silhouette (topY / bottomY for every column
   of the source), then fill the front UV island by inverse mapping: for each destination texel,
   `srcX = minX + u*(maxX-minX)` and `srcY = lerp(topY(srcX), bottomY(srcX), 1-v)`, sampled
   bilinearly. Below the shoulders every row stays level, so chest bands do not bend. Every column is normalized between the garment's own top and bottom contour, so
   the design's neckline lands on the mesh's neckline, its hem on the hem, its side seams on the
   seams. This is what makes it wrap as fabric rather than sit flat.
3. **Composite** (`src/lib/texture.ts`) — sleeves and side panels from the extracted base color or the
   override swatch; the back as uploaded, or derived (`src/lib/deriveBack.ts`). Apply the composited 2048² canvas to the mesh material.

**Guard:** if the mask is empty, covers under ~10% or over 95% of the frame, or reaches more than 25%
of its border, segmentation has failed. Warn, with the cause and a next step.

**Known ceiling:** flood-fill is not real matting and fails on busy or gradient backdrops.
Upgrade path is an ML matting model.

**"Place as graphic" mode:** the silhouette warp assumes the upload is a whole front-facing
jersey design. A bare logo or crest would be stretched across the entire panel by that warp, so
a second mode keeps aspect-preserving auto-fit plus manual nudge. Wrap is the default.

### 6.5 Lighting and materials

- Three-point studio lighting plus contact shadows. No HDRI in v1.
- Procedurally generated fabric normal map. No downloaded texture maps.
- Rationale: drei's `<Environment preset>` fetches HDRIs from a CDN at runtime, and the drei
  docs warn it "is not meant to be used in production environments and may fail as it relies on
  CDNs". That contradicts §13's client-side-with-no-server-dependency criterion and breaks
  offline.
- Upgrade path: drop an `.hdr` into `public/` and switch to `<Environment files>`.

### 6.6 Export

- PNG export of current view or preset angles, named after the view.
- When a derived back is visible (more than 45° from the front), the image carries the caption
  "Back derived from front artwork" and `-derived` in its name.
- Fixed **1600x1600** output: temporarily resize the renderer, render synchronously, capture,
  restore. The deliverable must not vary with the designer's window size.
- Preset angles: Front, Back, Left, Right, 3/4.
- Implementation constraint: the R3F canvas needs `gl={{ preserveDrawingBuffer: true }}` or
  the copied image is blank.
- No server render path.

## 7. UX requirements

- Label derived back prominently. Never ship an invented back without disclosure.
- No Pantone picker. Show hex and CMYK as numbers only, and label the CMYK figures approximate.
- Wrap is the default placement mode. Manual nudge still exists, but it belongs to graphic mode:
  auto-fit alone feels broken there, manual alone feels like homework.
- Warn, don't block, on failed segmentation and on `looksBaked` uploads.
- Minimal chrome in v1. The viewer is the product.

## 8. Technical constraints

| Need | Library | License |
|---|---|---|
| App shell | Next.js (App Router) | MIT |
| Renderer | three.js | MIT |
| React bindings | @react-three/fiber | MIT |
| Controls, contact shadows, GLTF (upgrade path) | @react-three/drei | MIT |
| PSD import (deferred) | ag-psd | MIT |

Mesh generation, segmentation, silhouette warp, texture compositing, base-color extraction, and PNG export use plain geometry math and Canvas 2D. No extra libraries.

- **No backend, GPU farm, or database.**
- **Hosting:** any static host. Vercel's free tier does not allow commercial use.
- **R3F:** Client-only; dynamic import with `ssr: false` at the page boundary.

## 9. Locked decisions

See [SPEC.md](./SPEC.md) for full rationale table. Summary:

- Real UV-mapped mesh, not generative AI.
- Browser three.js only; zero per-render cost.
- A garment `.glb` is used when present; the procedural mesh is the fallback.
- Flat artwork only (no baked shading), but a background is fine — the app isolates the garment.
- Front artwork is warped to the garment silhouette, not fitted as a rectangle.
- Derived back is explicit in product and UI.
- No downloaded assets: lighting is three-point + contact shadows, fabric normal is procedural.

## 10. Assets to source

**One: a garment mesh.** Everything else is generated in code. `main` holds a candidate, a T-shirt
shape credited to an MIT-licensed project. Confirm that licence covers the mesh before shipping it.

| Asset | v1 | Upgrade path |
|---|---|---|
| Garment mesh | `.glb` at `public/jersey.glb`, with the procedural mesh as fallback | A commissioned basketball jersey `.glb` |
| Studio lighting | Three-point lights + contact shadows | `.hdr` in `public/` via `<Environment files>` |
| Fabric normal | Generated procedurally | CC0 normal + roughness maps (ambientCG, Poly Haven) |

Authoring the geometry means authoring the UVs, so the front / back / side islands are exact by
construction instead of reverse-engineered from a third party's unwrap — and the entire texture
pipeline depends on those islands existing. It also unblocks the build immediately.

An AI-generated mesh (e.g. Meshy) was considered and **rejected**: those ship baked textures and
a single auto-unwrapped atlas, which §6.2 forbids and which makes panel-aware texturing
impossible.

Blender (free) would only be needed to verify UV islands on a future `.glb`, not for modeling.

## 11. Assumptions to validate (day one)

1. Flat PNG on mesh looks client-ready **in three.js** (not Blender — Blender would mislead).
2. Typical Photoshop exports are flat artwork, not shaded mockups.
3. Cheap derived back (base color + stripe carry-over) is acceptable for v1.

| # | Result so far |
|---|---|
| 1 | **Not proven.** The first look failed (commit `6c33b4c`). Later fixes helped, but the audit found bent lines, squeezed artwork, and false ribbing (A-02 to A-04) |
| 2 | Not tested with real designer files |
| 3 | Not tested with a designer. The back currently shows mirrored letters (A-05) |

## 12. Build order

Milestone = steps 1–4. Steps 5–8 follow once the render is validated.

1. three.js viewer + orbit controls + placeholder mesh
2. Procedural jersey mesh, verify UV islands against the §6.2 contract
3. Upload → isolate → warp onto front UV island → apply as texture
4. **Look at it.** Go/no-go on assumption 1.
5. Graphic mode: auto-fit + manual nudge
6. Base-color extraction → side panels + derived back
7. Three-point lighting + procedural fabric material pass
8. Angle presets + fixed-resolution PNG export

All eight are built. **Step 4 has not passed.** What comes next is in [build-plan.md](./build-plan.md).

## 13. Success criteria (v1 exit)

| Criterion | Status on 2026-12-26 |
|---|---|
| User can upload flat artwork (background or not) and see it wrapped onto the front panel of a 3D jersey | Met. Busy backgrounds are not cut out, and the app says so |
| User can orbit the jersey smoothly in the browser | Met on one Windows laptop, in three browser engines. Phones not tested |
| User can export PNG from current view or presets | Met |
| Derived back is labeled in the UI; side panels fill from base color with override | Met, on screen and in exports |
| Entire flow runs client-side with no account or server dependency | Met |
| Flat PNG on mesh passes the "client-ready" eye test (assumption 1) | **Open.** The distortions from the audit are fixed, but no designer has judged it yet. See [designer-test.md](./designer-test.md) |

## 14. Out of scope (later)

Poster generator with live editable text, t-shirt/hoodie meshes, panel-separated vector export with seam allowance, roster personalization, video turntable via WebCodecs. See [SPEC.md](./SPEC.md).

## 15. Open questions

- [ ] De-shading pipeline if users upload baked mockup renders? v1 only detects and warns via
      `looksBaked` (§6.1); it does not correct.
- [ ] Is a T-shirt shape acceptable for v1, or must it be a basketball jersey?
- [x] Should exports that show the back carry a "derived" caption inside the image? **Yes.**
- [x] Light or dark interface? **Light**, see [design-plan.md](./design-plan.md).
- [x] Add an optional back upload to v1? **Yes.** Some similar products (§16) give the back its own artwork. The
      derived back would stay as the default when only a front is uploaded.

Export resolution and preset angles (§6.6), and the color readout
(§5 story 7, §7) are resolved and recorded in those sections.

## 16. Similar products

From each product's own website on 2026-12-26. None were tested hands-on.

| | [Konfiwear](https://konfiwear.com/solutions/3d-jersey-mockup) | [LoomDraw](https://www.loomdraw.com/) | [3DMockups](https://www.3dmockups.app/mockup-generators) | Mock.er |
|---|---|---|---|---|
| Input | AI, EPS, PDF, SVG, PNG, JPG | Text brief, references, or PNG, JPG, WebP | PNG, or AI-made artwork | One image, any background |
| How art fits the garment | Laid out on a 2048 px UV sheet for exact alignment | Separate front, back, sleeve, and collar panels | Placed on the 3D garment; all-over prints cover every panel and sleeve | Fitted to the front automatically |
| Back | Not described; likely part of the sheet | Its own panel, with player name and number | Its own surface | Derived from the front |
| Client review | Link with comments and approval | View-only 3D link | Not described | Send the PNG |
| Output | 3D link and quote | Print-ready CMYK PDFs | Photos and video, on paid plans | PNG |
| Uses AI for | Photos of a model wearing the design | Drawing the kit | Making artwork | Nothing |

**What this means for Mock.er**

- **Our edge is the automatic fit.** A designer can drop in a flat front image with no template or
  layout work. None of these pages describe doing that, so the wrap has to look right.
- **Our gap is the back.** LoomDraw and 3DMockups put the designer's artwork on it. Mock.er fills it
  in from the front, along with the sides.
- **Basketball needs its own shape.** 3DMockups describes its basketball jersey as sleeveless with
  deep armholes, which the T-shirt candidate in §10 is not.
- **Client links need a backend**, which v1 rules out (§8). Consider them only after v1.

