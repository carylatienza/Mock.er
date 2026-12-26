# Mock.er audit

**Date:** 2026-12-26 · **Code audited:** `dev` at `0125fd6`

> **All 20 findings are fixed** on `build/phase-5`, with one part still open: the garment model's licence (A-08). This page is kept as the record of what was wrong. See [build-log.md](./build-log.md) for the fixes.

**Verdict: not ready for v1 exit.** The whole loop works (upload, orbit, export), but the render does not yet pass the "client-ready" test in [PRD.md](./PRD.md) §13, and exported back views break the product's own disclosure rule.

The biggest single improvement is already in the repo: the 3D model on `main` looks far better than the generated mesh on `dev` (see A-08).

## How this was checked

- Clean install, tests, typecheck, lint, production build, and `npm audit` on Node 24.18.
- The production build was driven in a real browser (Edge, software rendering, 1440×900) with generated test artwork: a jersey on transparent, the same jersey on white, a jersey on a busy background, a logo on white, and a corrupt file.
- Mesh distortion and text contrast were calculated from the source, not judged by eye.
- Two fixes were tried temporarily, then removed: the shadow setting (A-04) and `main`'s model (A-08).

**Not checked:** real designer artwork, Safari, Firefox, phones, GPU rendering, screen readers, or whether any security advisory can actually be exploited here.

## What works

| Check | Result |
|---|---|
| `npm run build`, `npm run lint` | Pass |
| Pipeline tests, run directly | 4 of 4 pass |
| Requests to other servers while running | None |
| Export | 1600×1600 PNG with a transparent background; the on-screen canvas is restored afterwards |
| Jersey on a white background | Isolated and wrapped with no warning |
| Derived-back badge on the Back preset | Shown |

## Findings

| ID | Severity | Finding |
|---|---|---|
| A-01 | Critical | Exported back views do not say the back is derived |
| A-02 | Critical | Straight chest bands and lettering bend into a V |
| A-03 | High | Artwork is squeezed to about 65% width at the centre of the chest |
| A-04 | High | False diagonal ribbing covers the fabric |
| A-05 | High | The derived back shows mirrored letters |
| A-06 | High | 14 known dependency vulnerabilities, 2 critical |
| A-07 | High | Upload cannot be reached by keyboard |
| A-08 | High | `dev` and `main` have split, and each has something the other needs |
| A-09 | High | `npm test` fails on Node 24 |
| A-10 | High | A failed cut-out on a busy background is not reported |
| A-11 | Medium | The side colour also recolours the back |
| A-12 | Medium | "Place graphic" keeps the image background |
| A-13 | Medium | Controls overlap on small screens |
| A-14 | Medium | Upload freezes the page for about 0.7 s |
| A-15 | Medium | Typecheck fails on a fresh clone |
| A-16 | Medium | Small text is too faint |
| A-17 | Medium | Part of the derived back shows with no badge |
| A-18 | Medium | No CI, and most of the pipeline has no tests |
| A-19 | Medium | The PRD and SPEC disagree with the code about the mesh |
| A-20 | Low | Small cleanups |

---

### A-01 · Exported back views do not say the back is derived

**Where:** `src/components/Viewer.tsx:116-141`, `src/components/Controls.tsx:82`

The badge is a page element on top of the canvas, so it never reaches the PNG. SPEC.md names this exact case as "the failure mode that gets blamed on us".

![Exported back view with no disclosure, showing mirrored letters](./images/audit-export-back.jpg)

**Fix:** draw a short caption into the export whenever the back is visible. Adding `derived-back` to the filename helps, but is not enough alone because files get renamed.

### A-02 · Straight chest bands bend into a V

**Where:** `src/lib/warp.ts:41,75-77` against `src/lib/jersey.ts:194-196`

The test artwork has a straight band and straight lettering:

![Front view: the band and lettering dip in the middle](./images/audit-front.jpg)

**Cause:** two modules disagree about what a row of the texture means. `warp.ts` stops following the neckline 28% of the way down and treats rows as level from there. `jersey.ts` keeps stretching every column from its own top edge to the hem, so the same row sits lower under the neck. At chest height the difference is 0.098 units on a 1.24-unit garment, about 8% of its height.

**Fix:** use one shared height function in both places, and the same rule in `loadMesh.ts`. **Correction, 2026-12-26:** reusing today's easing curve folds the mesh at the armhole, where the drop (0.28) is deeper than at the neck (0.17). A straight-line blend does not. The tested code is in the [build plan](./build-plan.md#appendix-a-the-height-rule).

### A-03 · Artwork is squeezed at the centre of the chest

**Where:** `src/lib/jersey.ts:187`, `src/lib/loadMesh.ts:182`

A circle comes out as an egg:

![A round logo rendered as a tall egg on a white block](./images/audit-graphic-logo.jpg)

**Cause:** `u` is computed from `sin(theta)`, which is only right for a round body. This body is a flattened superellipse. At the centre, one unit of `u` covers 0.696 world units, against 1.070 for one unit of `v`.

**Fix:** compute `u` from the real x position: `u = (r(theta) * sin(theta) / chestRX + 1) / 2`. For a loaded model, use each vertex's x against the panel's half-width. **Correction, 2026-12-26:** on its own this swaps the squeeze for a stretch, because width and height are fitted separately. The garment's proportions must also be matched to the artwork (build plan, task 1.5).

### A-04 · False diagonal ribbing covers the fabric

**Where:** `src/components/Viewer.tsx:163`

The wavy lines on lit surfaces are the garment casting shadows on itself, not the weave.

**Fix (tested):** adding `shadow-normalBias={0.03}` to the key light removed the ribbing and let the real weave show. Confirm the value on a GPU.

### A-05 · The derived back shows mirrored letters

**Where:** `src/lib/texture.ts:59-73`

The outer 12% of the front is mirrored onto the back. If lettering reaches that strip, fragments of it appear backwards.

**Fix:** carry over only colours that run most of the strip's height, so stripes survive and letters do not.

### A-06 · Known vulnerabilities in dependencies

`npm audit` reports 14: 2 critical, 4 high, 8 moderate. The critical ones are in `next` 16.3.3 and `cross-spawn`. Most of the `next` advisories involve features this app does not use, such as `use cache` and `next/og`, but exposure has not been assessed.

**Fix:** move `next` and `eslint-config-next` to 16.5.3 or later (the fix version `npm audit` gives), run `npm audit fix`, then repeat the checks. Do this before any public deploy.

### A-07 · Upload cannot be reached by keyboard

**Where:** `src/components/Controls.tsx:90-118`

The drop zone is a clickable `div` and the file input is hidden, so Tab goes straight to the camera presets. Without a mouse there is no way to start.

**Fix:** make the drop zone a real `button`.

### A-08 · `dev` and `main` have split

They share only the first commit. `dev` is 3 commits ahead and `main` is 1 ahead, with a separate viewer and pipeline each. A third version, a light-themed editor, exists only as uncommitted files on one computer.

`dev`'s model loader was committed as untested because no model file was available. `main` has one, `public/models/jersey.glb`. Loaded through `dev`'s code, it gives this:

![main's model rendered through dev's loader](./images/audit-glb-front.jpg)

This is much closer to a real garment. Known problems:

- Panel edges are jagged at the shoulders and sides.
- The front panel spans 180°, so stripe colours spill onto the sleeves.
- It is a T-shirt shape, not a basketball jersey.
- `main` credits it to an MIT-licensed project. Confirm the licence covers the model itself before shipping it.

**Fix:** keep `dev`'s pipeline, bring over the model, commit the light editor to its own branch, and merge through one pull request.

### A-09 · `npm test` fails on Node 24

**Where:** the `test` script in `package.json`

`node --test src/lib/` treats the folder as a file and stops with "Cannot find module".

**Fix (tested):** `node --test "src/lib/**/*.test.ts"` passes 4 of 4.

### A-10 · A failed cut-out is not reported

**Where:** `src/lib/warp.ts:11`, `src/app/page.tsx:63`

The check only catches masks that are too small (under 10%). On a busy background the opposite happens: almost the whole photo counts as garment and is wrapped onto the jersey. The only warning shown was about baked shading, which is a different problem.

**Fix:** also warn when the background was never found, for example when the mask touches most of the frame edge.

### A-11 · The side colour also recolours the back

**Where:** `src/lib/texture.ts:33-36`

Choosing a side colour repaints the back, while the badge still says "base colour". PRD §6.2 says the back comes from the base colour. **Fix:** fill the back from `baseColor`.

### A-12 · "Place graphic" keeps the image background

**Where:** `src/lib/texture.ts:49-54`

This mode draws the original image, so a logo on white becomes a white block (pictured in A-03). The failed-cut-out warning recommends this mode, which makes it worse. **Fix:** apply the mask here too.

### A-13 · Controls overlap on small screens

The panel and bottom bar overlap at 768 and 390 pixels wide, but not at 1024. At 390 the jersey is also cropped.

![Mobile view with overlapping controls](./images/audit-mobile.jpg)

### A-14 · Upload freezes the page

Processing a 1200×1400 image takes about 0.7 s on the test laptop, all on the main thread: 0.33 s to isolate the garment, 0.07 s for colour checks, and 0.28 s to warp. In wrap mode, every side-colour change repeats the warp (`src/app/page.tsx:86`). **Fix:** cache the warped front, then move the pixel work to a Web Worker.

### A-15 · Typecheck fails on a fresh clone

**Where:** `src/app/layout.tsx:21`

`LayoutProps` is a generated type, so `tsc --noEmit` fails until a build has run. **Fix (tested):** add a `typecheck` script that runs `next typegen && tsc --noEmit`.

### A-16 · Small text is too faint

Normal text needs a contrast of 4.5:1. On the control panel:

| Text | Contrast | Used for |
|---|---|---|
| `white/25` | 2.11 | File hint, CMYK disclaimer |
| `white/35` | 3.11 | Labels, slider values, reset |
| `white/45` | 4.48 | Drop zone |

These run at 9 to 11 px. The CMYK disclaimer matters most, because it stops people trusting the numbers for print.

### A-17 · Part of the derived back shows with no badge

**Where:** `src/components/Viewer.tsx:151`

The badge appears past 120°. At the Right preset (90°), the edge of the back panel is already visible.

### A-18 · No CI, and most of the pipeline has no tests

The 4 tests cover colour helpers and the warp. Nothing covers `segment.ts`, `texture.ts`, `jersey.ts`, or `loadMesh.ts`. The warp test passes while A-02 is visible, because it only checks the texture and never the mesh.

### A-19 · PRD and SPEC disagree with the code about the mesh

The code loads `public/jersey.glb` when present and falls back to the generated mesh. The PRD said no `.glb` is used; it was corrected alongside this audit. **SPEC.md still needs the same update.**

### A-20 · Small cleanups

- `three-stdlib` is imported (`loadMesh.ts:2`, `Viewer.tsx:6`) but missing from `package.json`.
- Every page load logs a 404 for `/jersey.glb` while no model is present.
- A corrupt file shows the browser's raw error, "The source image could not be decoded."
- Warnings cannot be dismissed, although PRD §6.1 says they can.
- No camera preset is marked as active, and Export is enabled with no artwork loaded.
- Position and scale carry over to the next upload (`page.tsx:74-78`).
- `jersey.ts:83-84` says 12,224 triangles. The real count is 12,128.
- Five starter SVGs in `public/` are unused, and `globals.css` sets Arial over Geist.
- A comment in `segment.ts:12` suggests RMBG, whose licence is non-commercial. See [AI-Architecture.md](./AI-Architecture.md).
