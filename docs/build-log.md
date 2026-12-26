# Mock.er build log

What was built, what was checked, and what was left open. Newest first.

Entries before 2026-12-26 were reconstructed from commit messages. Their "Checked" lines are the authors' own claims at the time.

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
