# Mock.er build log

What was built, what was checked, and what was left open. Newest first.

Entries before 2026-12-26 were reconstructed from commit messages. Their "Checked" lines are the authors' own claims at the time.

---

## 2026-12-26 · Phase 5: ready to ship · `build/phase-5`

**Built / Fixed:** tasks 5.1, 5.3, 5.4, and P-7. Static build, security headers for three common hosts, icons, sharing image, "not found" and error pages, and a device checklist. Every document now matches the code.

**Checked:** 34 of 34 unit tests and 20 of 20 browser tests in Edge, under the real security headers. The same 20 pass in Firefox 162. In WebKit 27.2, 19 pass and the freeze test is skipped, because WebKit for Windows lacks a feature it needs. Flat colours in the exports are identical in all three.

**Left open:** everything that needs people. The list is in [handoff.md](./handoff.md).

---

## 2026-12-26 · Phase 4: speed and coverage · `build/phase-4`

**Built / Fixed:** A-14, A-18, and tasks 4.1 to 4.5. Image work runs in a Web Worker, with a fallback on the page. The jersey is only drawn when something changes.

| On this laptop | Before | After |
|---|---|---|
| Longest freeze during an upload | about 780 ms | under 50 ms |
| Dragging a colour | 6 frames a second | 40 frames a second |
| Drawing while nothing moves | constantly | never |

**Changed from the plan:** the browser tests live in `tests/`, not `e2e/`. Model slimming was already done in Phase 0.

**Checked:** 34 of 34 unit tests and 17 of 17 browser tests. `npm run speed` repeats the measurements. Colours were compared before and after: flat areas are identical, and under 1% of pixels, all on edges, differ slightly.

**Left open:** speed has not been measured on a phone.

---

## 2026-12-26 · Phase 3: the light interface · `build/phase-3`

**Built / Fixed:** A-07, A-13, A-16, A-20, P-8, and tasks 3.2 to 3.6. Header, sidebar, cut-out preview, optional back, notices, view bar, sample design, and messages for every state, including browsers without 3D.

**Changed from the plan:** the screens were built first and are waiting for review (task 3.1), as agreed. Wording changes are listed in `design-plan.md`.

**Checked:** 22 of 22 unit tests and 14 of 14 browser tests, including axe-core in five states on desktop and phone. Four old bugs were put back one at a time and each was caught.

**Left open:** your review of the screens. A real screen reader and real phones have not been tried.

---

## 2026-12-26 · Phase 2: output people can trust · `build/phase-2`

**Built / Fixed:** A-01, A-05, A-10, A-11, A-12, A-17, P-3, P-6, and the notices and reset parts of A-20. The back can now be uploaded (decision D5). When it is not, exports that show it carry a caption.

**Changed from the plan:** the badge and caption start at 45 degrees, not 70. The back now begins at the side seam, so it comes into view earlier.

**Checked:** 21 of 21 unit tests and 5 of 5 browser tests. The browser tests export every view and read the saved PNGs.

**Left open:** one limit is by design. The derived back carries solid stripes and full bands only, so an all-over pattern stops at the side seam.

---

## 2026-12-26 · Phase 1: the render · `build/phase-1`

**Built / Fixed:** A-02, A-03, A-04, the rest of A-08, and P-1 to P-4 (P-3 only for shape; the logo's background is Phase 2). Artwork now stays level, round, and in its own panel on the real garment. Also adds a picture test, `npm run shots`.

**Checked:** 12 of 12 tests. Eight are new and trace artwork onto the real mesh; six old bugs were put back one at a time and each was caught. Colours were measured on an Intel GPU: white 244 renders at 237 (was 208), and all hues stay within 2 degrees.

**Largest colour error:** green 15, 122, 61 renders as 10, 127, 63, and white 255 as 242. Judge flat areas only; folds always shade the fabric.

**Left open:** the go/no-go has not been run. It needs real designs and real designers, see [designer-test.md](./designer-test.md). The garment's licence is also open, see [garment-licence.md](./garment-licence.md).

---

## 2026-12-26 · Phase 0: one codebase · `build/phase-0`

**Built / Fixed:** A-06, A-09, A-15, A-19, and most of A-08 and A-18. `dev` and `main` are one codebase again, `npm audit` reports 0, and CI runs every check. The light editor is saved on `archive/light-editor`.

**Checked:** a fresh clone passes `npm ci` and `npm run check`.

**Left open:** protecting `main` and deleting the old branches need the repository owner.

---

## 2026-12-26 · Audit and project documents

**Branch:** `yasmnngls/project-docs`, from `dev` at `0125fd6`. No app code changed.

**Added:** audit, build plan, data model, AI architecture, site map, glossary, design plan, handoff, and this log. Updated the PRD.

**Checked:**
- Build and lint pass. The 4 tests pass when run directly, but `npm test` fails on Node 24.
- Full flow driven in a real browser. 20 findings recorded in [audit.md](./audit.md).
- Tried and removed: `shadow-normalBias={0.03}` clears the false ribbing.
- Tried and removed: `main`'s model works with `dev`'s loader (19,517 triangles) and looks much better than the generated mesh. This is the first test of that loader with a real file.

**Found the causes of two older problems:**
- The "slightly wavy" chest band noted in `6c33b4c` comes from the warp and mesh using different height rules (A-02).
- The remaining ribbing is a shadow error, not the fabric weave (A-04).

**Open:** the branch split, the go/no-go on render quality, and the choice of light or dark interface.

---

## 2026-12-26 · `dev` branch created

`dev` was pushed at `0125fd6`, the same commit as `v1-jersey-wrap`. No new code.

---

## 2026-08-28 22:45 · Load a real model when present · `0125fd6`

**Branch:** `v1-jersey-wrap`

**Why:** after three rounds of tuning, the generated mesh still looked computer-made.

**Built:**
- `loadMesh.ts` loads `public/jersey.glb`, discards its UVs, and rebuilds them to the UV contract.
- The generated mesh stays as the fallback, with better armholes, body shape, shoulders, and a closed hem.

**Checked:** lint, typecheck, build, and 4 of 4 tests. Fallback viewed in a browser.

**Left open:** the loader was not tested with a real file. One 404 is logged per load when no model exists.

---

## 2026-08-28 22:26 · Sleeves and segmentation fixes · `6c33b4c`

**Branch:** `v1-jersey-wrap`

**Why:** the first look at the render (PRD step 4) **failed the eye test**.

**Fixed:**
- Segmentation was discarding much of the artwork. Coverage on the test image went from 0.403 to 0.619.
- The front panel covered only 100°, which crushed the design. It now covers 180°.
- Added sleeves; the mesh had been a tank top.
- Reduced the fabric pattern from 24 repeats to 9.

**Checked:** lint, typecheck, build, 4 of 4 tests, and a real browser.

**Left open:** the chest band is slightly wavy, and the derived back has blobby artifacts.

---

## 2026-08-28 22:04 · Viewer with a shirt model · `69b95ca`

**Branch:** `main`

A separate build of the same idea: a shirt `.glb`, flat UV projection, artwork on the front, and a labelled derived back. No checks were recorded. This is where `main` and the later `dev` line split.

---

## 2026-08-28 22:04 · v1 loop · `dec3a06`

**Branch:** `v1-jersey-wrap`

**Built:** the full loop from PRD §12: isolate, wrap, composite, generated mesh, orbit, presets, and 1600×1600 export.

**Checked:** lint, typecheck, build, and 4 of 4 tests. The warp test was proven to fail when the warp is replaced with a plain paste.

**Left open:** nobody had looked at it in a browser yet.

---

## 2026-08-28 20:58 · Project start · `455b849`

PRD, SPEC, and an empty Next.js app with a blank 3D viewer.

---

## Entry template

```markdown
## YYYY-MM-DD · Title · `commit`

**Branch:**
**Why:**
**Built / Fixed:** (use audit IDs where they apply)
**Checked:** what was run, and the result
**Left open:**
```
