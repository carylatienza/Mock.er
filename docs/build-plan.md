# Mock.er build plan

Everything from today's code to a public v1. Written 2026-12-26 against `dev` at `0125fd6`.

It continues PRD §12: steps 1 to 8 are built, but step 4 ("Look at it") has not passed. IDs such as A-02 refer to [audit.md](./audit.md); N-1 to N-5 are [new findings](#new-findings) from writing this plan. Record finished work in [build-log.md](./build-log.md).

## The plan in one minute

| Phase | Result | Gate to leave it |
|---|---|---|
| [0. Foundation](#phase-0-foundation) | One healthy branch with CI | A fresh clone of `main` passes every check |
| [1. Render](#phase-1-a-render-a-client-would-accept) | Artwork sits correctly on a real garment | **Go/no-go: a designer would send it to a client** |
| [2. Trust](#phase-2-output-people-can-trust) | No export misleads, no failure is silent | Every export and warning check passes |
| [3. Interface](#phase-3-the-interface) | The approved design, usable by anyone | Full flow by keyboard and at 390 px |
| [4. Speed and coverage](#phase-4-speed-and-coverage) | Uploads never freeze the page | No blocking task over 50 ms |
| [5. Ship](#phase-5-ship) | Public site | Release checklist passes on real devices |
| [6. After v1](#phase-6-after-v1) | Next features, chosen on evidence | |

```mermaid
flowchart LR
  P0[0 Foundation] --> P1[1 Render]
  P0 --> P2[2 Trust]
  P1 --> G{Go / no-go}
  G -->|Pass| P3[3 Interface]
  G -->|Fail| M[Fix the cause<br/>and test again]
  M --> G
  P2 --> P3
  P3 --> P4[4 Speed]
  P4 --> P5[5 Ship]
```

**Two rules**

1. Phase 1 decides whether the product works at all. Do not start Phase 3 until it passes.
2. Phase 2 can run beside Phase 1. They share only `texture.ts` and `Viewer.tsx`, so merge often.

Sizes (S, M, L) compare tasks with each other. They are not time estimates.

## Why we think Phase 1 will work

The Phase 1 fixes were prototyped in a scratch copy and rendered in a browser. Nothing in this repository was changed.

![Prototype on main's model: front, three-quarter, right, and back views](./images/plan-prototype.jpg)

Compare it with the [same kind of artwork today](./images/audit-front.jpg).

| Measured | Today | Prototype |
|---|---|---|
| Bend in a level chest band at mid-height, as a share of garment height | 10.1% | 0% |
| Artwork width at the centre of the chest, against true | 67% | 100% |
| Jagged panel edges | Yes | None at the side seams, small steps at the shoulder |
| False ribbing | Yes | Gone |

The first two rows are calculated for the generated mesh with a sleeveless outline. The others are judged by eye on `main`'s model.

**What it does not prove:** it used clean made-up artwork, one model, and software rendering. It also left out the side panels behind the side seam, which the real build must keep (task 1.6). Lettering near the side seam still shows on the back (task 2.3).

## New findings

| ID | Finding | Handled in |
|---|---|---|
| N-1 | The audit's fix for A-02 folds the mesh at the armhole if it reuses today's easing curve and 28% yoke. A straight-line version never folds | 1.4 |
| N-2 | Fixing A-03 alone swaps a squeeze for a stretch. Width and height are fitted separately, so the test artwork came out 39% too wide on the generated mesh and about 15% too narrow on `main`'s model | 1.7 |
| N-3 | Sleeves break the fit twice. On the mesh, they are squashed into the edge of the front panel. In the artwork, drawn sleeves count as body width and shrink the design | 1.5, 1.6 |
| N-4 | Colours are off. White artwork (244, 241, 234) renders as (208, 207, 204), and navy (20, 33, 61) as (16, 23, 43). Changing the tone mapping alone does not fix it | 1.8 |
| N-5 | The model's origin is unknown. It is the same file as `models/shirt.glb` in [mini-jersey-studio](https://github.com/FrancescoCastaldi/mini-jersey-studio), whose code is MIT, but its README names no model author. Our public repository already contains the file | 1.2 |

---

## Phase 0: Foundation

**Goal:** one branch, one set of commands, checked automatically.

| # | Task | Fixes | Size | Needs |
|---|---|---|---|---|
| 0.1 | Save the light editor | A-08 | S | |
| 0.2 | Commit these documents | | S | |
| 0.3 | Repair the scripts | A-09, A-15 | S | |
| 0.4 | Upgrade dependencies | A-06, A-20 | S | 0.3 |
| 0.5 | Merge `dev` into `main` | A-08 | M | 0.2, 0.4 |
| 0.6 | Add CI and protect `main` | A-18 | S | 0.5 |
| 0.7 | Clear out leftovers | A-19, A-20 | S | 0.5 |

### 0.1 Save the light editor

It exists only as untracked files in the original `Documents\GitHub\Mock.er` folder, on a `main` with no commits. **Do this first, and do not pull or switch to `main` there before it is done.**

```bash
git switch -c archive/light-editor
git add -A && git status        # check: no node_modules, no .env
git commit -m "Archive light-themed editor"
git push -u origin archive/light-editor
```

**Done when:** the branch is on GitHub and its file list matches the folder. Never merge it. It is a reference for Phase 3.

### 0.2 Commit these documents

They are uncommitted on `yasmnngls/project-docs`. Commit them and open a pull request into `dev`.

### 0.3 Repair the scripts

In `package.json`:

```json
"scripts": {
  "test": "node --test \"src/lib/**/*.test.ts\"",
  "typecheck": "next typegen && tsc --noEmit",
  "check": "npm run lint && npm run typecheck && npm test && npm run build"
},
"engines": { "node": ">=22.18" }
```

Keep `dev`, `build`, `start`, and `lint`. The Node version matters because the tests run TypeScript directly. Move `@types/node` to match.

**Done when:** `npm run check` passes on a fresh clone.

### 0.4 Upgrade dependencies

```bash
npm install next@16.5.3 eslint-config-next@16.5.3 three-stdlib
npm audit fix
npm run check
```

**Tried in a scratch copy:** 14 vulnerabilities became 0, and build, lint, typecheck, and all 4 tests passed with no code changes.

### 0.5 Merge `dev` into `main`

A trial merge gave two conflicts: `src/app/page.tsx` and `src/components/Viewer.tsx`.

1. Branch from `main` and merge `dev` into it.
2. Take `dev`'s version of every file.
3. Delete what only `main`'s version used: `Jersey.tsx`, `MockupShell.tsx`, `src/lib/garment/`, `scripts/build-jersey-glb.mjs`, and `public/sample-design.png`.
4. Keep `public/models/jersey.glb` and its README.
5. Check that `git diff origin/dev` lists only those two model files.

Then tell everyone with a clone, and retire `dev` and `v1-jersey-wrap`. New work branches from `main`.

The app does not use the model yet, because it looks for `/jersey.glb`. Task 1.6 connects it.

### 0.6 Add CI and protect `main`

`.github/workflows/ci.yml`:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run check
      - run: npm audit --audit-level=high
```

Then require this check and a pull request before merging to `main`.

**Done when:** a pull request with a deliberately broken test cannot be merged.

### 0.7 Clear out leftovers

- Delete the five starter SVGs in `public/`.
- Remove the Arial rule from `globals.css` so Geist applies.
- Correct the triangle count in `jersey.ts` (12,128) and the RMBG suggestion in `segment.ts`.
- Update SPEC.md to say a model is used when present.

---

## Phase 1: A render a client would accept

**Goal:** pass PRD §12 step 4.

| # | Task | Fixes | Size | Needs |
|---|---|---|---|---|
| 1.1 | Build a picture test | | M | 0.6 |
| 1.2 | Settle the model's licence | A-08, N-5 | S | |
| 1.3 | Remove the false ribbing | A-04 | S | 1.1 |
| 1.4 | Share one height rule | A-02, N-1 | M | 1.1 |
| 1.5 | Fit the body, not the sleeves | A-03, N-3 | M | 1.4 |
| 1.6 | Rebuild how the model is divided | A-08, N-3 | L | 1.4 |
| 1.7 | Match the garment to the artwork's proportions | N-2 | S | 1.5, 1.6 |
| 1.8 | Correct the colours | N-4 | M | 1.3 |
| 1.9 | **Go/no-go** | PRD §11 | M | All above |

### 1.1 Build a picture test

Passing tests did not catch the bent band, so every change here needs to be looked at.

- Add `playwright` as a development dependency. Nothing extra ships to users.
- Save these as image files in `tests/fixtures/`: a sleeveless jersey, a sleeved jersey, a white jersey on white, a jersey on a busy background, a logo on white, and a corrupt file. The two jerseys need a level band, a round badge, and lettering that reaches the side.
- Upload each through the real file input, click each view button, and save a screenshot. Set `data-ready` on the viewer once the model and texture are drawn, so the script knows when to capture.
- Attach the screenshots to each CI run for people to review. Do not fail the build on pixel differences.

**Done when:** `npm run shots` produces one sheet covering every artwork and view.

### 1.2 Settle the model's licence

Ask the owner of mini-jersey-studio where `shirt.glb` came from, and find the original author's terms. The licence must allow commercial use **and** public hosting of the raw file, because a browser app gives every visitor a copy.

| Answer | Action |
|---|---|
| Terms allow both | Record the source and licence in `THIRD_PARTY.md` |
| No clear answer | Use it for the designer test only. Commission or buy a replacement before Phase 5, and remove the file from the repository |

Write one page for a possible commission now: a sleeveless basketball jersey with flat seams, no baked textures, under 50k triangles, and full rights. SPEC.md originally estimated about $150.

### 1.3 Remove the false ribbing

In `Viewer.tsx`, add `shadow-normalBias={0.03}` to the key light. Confirm the value on a real GPU, since it has only been seen in software rendering.

### 1.4 Share one height rule

The warp and the mesh must agree on what a texture row means. Add `src/lib/drape.ts` and use it in all three places:

```ts
export const YOKE = 0.28;

/** Texture row t (0 = top edge, 1 = hem) to height. Level below the yoke, and never folds. */
export function rowToHeight(top: number, shoulder: number, hem: number, t: number) {
  const level = shoulder + (hem - shoulder) * t;
  if (t >= YOKE) return level;
  const yoke = shoulder + (hem - shoulder) * YOKE;
  const topIsAboveYoke = hem < shoulder ? top > yoke : top < yoke;
  if (topIsAboveYoke) return top + (yoke - top) * (t / YOKE);
  return hem < shoulder ? Math.min(top, level) : Math.max(top, level); // deep armhole
}
```

It works for both the mesh (y goes up) and images (y goes down).

| File | Change |
|---|---|
| `warp.ts` | Replace the easing block with `rowToHeight`. Use the median hem of the body instead of each column's own |
| `jersey.ts` | Replace the straight interpolation at line 196 |
| `loadMesh.ts` | Use the inverse, `heightToRow` |

When a sample lands just outside the garment, use the nearest garment pixel in that column. The first prototype skipped those samples, which left holes along the neckline and failed the existing warp test.

**Tests**

- Height always falls as `t` rises, for every neck and armhole depth from 0 to 45%.
- `heightToRow` undoes `rowToHeight`.
- Artwork and mesh together: a level line below the yoke stays level to within 0.5% of garment height.

### 1.5 Fit the body, not the sleeves

- Add `bodySpan(mask)` to `warp.ts`. It takes the median left and right edges between 60% and 92% of the way down, where sleeves do not reach. Map the front panel to that span instead of the full width.
- In `jersey.ts`, compute `u` from the real position: `(r * sin(theta) / chestRX + 1) / 2`.

**Tests:** the same design with and without sleeves gives the same body, to within 1%.

**v1 limit:** artwork drawn on sleeves is not shown. Sleeves take the side colour. Ask about this in 1.9.

### 1.6 Rebuild how the model is divided

Today each triangle joins a panel by its angle, which causes ragged seams and squashed sleeves. Replace that with straight cuts.

1. Move the geometry work out of `loadMesh.ts` into `src/lib/panels.ts`. It takes and returns plain arrays, so it can be tested without a browser.
2. Put the measurements in one settings object, so a new model needs new numbers and no new code:

   | Setting | Value for this model |
   |---|---|
   | File | `/models/jersey.glb` |
   | Body half-width | 0.32 |
   | Armpit height | 0.21 |
   | Side seam depth | -0.03 |
   | Back panel starts | 140° from front centre |

   Heights assume the model is scaled to 1.24 tall and centred, as the loader does now.
3. Cut every triangle that crosses a sleeve plane (`x = ±0.32`, above the armpit only), the side seam, or the back panel's edge. Each piece then belongs to exactly one panel.
4. Assign panels:

   | Panel | Where |
   |---|---|
   | Front | Body, side seam to side seam |
   | Side L, Side R | Body from the side seam to 140°, plus the sleeves |
   | Back | The rest of the body |

5. Set `u` on the front from the true x position across the chest, then switch to the angle around the body between 40° and 60°. This stops the artwork smearing along the side. Use the switch only below the armpit, fading it out between y = 0.15 and y = 0.30. Otherwise stripes flare at the shoulder.
6. Set `v` with `heightToRow`, using a top edge measured per column of x.

The areas in the UV contract do not change. The generated mesh stays as the fallback.

**Tests**

- Every triangle lies in one panel, and no triangle crosses two texture areas.
- Total surface area is the same before and after cutting.
- No sleeve triangle uses the front texture.

**Watch for:** the small steps in the stripe at the shoulder seam. Smoothing the top edge or adding a shoulder cut should remove them.

### 1.7 Match the garment to the artwork's proportions

A shirt cut slightly wider looks normal. A stretched number does not. So scale the garment, not the artwork:

- `ratio` = the artwork body's width ÷ height, divided by the garment's.
- Limit it to between 0.8 and 1.25, then scale the model by `√ratio` in width and depth and `1/√ratio` in height.
- Keep the shadow at the hem, and check the taller shape still fits the camera.

**Test:** a circle at the centre of the chest is round to within 5% for artwork from 0.5 to 0.8 wide per unit of height. Outside the limits some distortion remains, by design.

### 1.8 Correct the colours

Designers will compare the render with brand colours. react-three-fiber applies film-style tone mapping by default, and the lights are too dim for flat artwork.

- Try `NoToneMapping` and `NeutralToneMapping`, and tune the light strengths with each.
- Measure a chart of eight colours, including white, black, and saturated red and royal blue, on the front of the chest.

**Done when:** white reaches at least 235 without losing the folds, and every colour keeps its hue. Record the final values and the largest error in the build log.

### 1.9 Go/no-go

**Show:** five real flat designs, front and three-quarter exports, with no explanation. Include one sleeveless, one sleeved, one mostly white, one with an all-over pattern, and one with lettering near the side.

**Ask at least two teamwear designers:**

1. Would you send this to a client? If not, what stops you?
2. Is this the right garment shape?
3. Is a plain back acceptable, or would you upload your own?
4. Does it matter that artwork on the sleeves is missing?

**Pass (proposed):** each designer says yes to at least four of the five, and no "no" is about bent, stretched, or wrongly coloured artwork. Agree this mark before showing anything.

| If the "no" is about | Then |
|---|---|
| Garment shape | Commission the basketball jersey from 1.2, add its settings, and test again |
| Fabric or lighting | One round only: a local `.hdr` file and free fabric maps (PRD §10), then test again |
| The idea itself | Stop. Revisit the PRD before writing more code |

---

## Phase 2: Output people can trust

**Goal:** no export misleads a client, and no failure is silent.

| # | Task | Fixes | Size | Needs |
|---|---|---|---|---|
| 2.1 | Use one rule for "the back is showing" | A-17 | S | 0.6 |
| 2.2 | Put the caption in the export | A-01 | M | 2.1 |
| 2.3 | Carry stripes, not letters | A-05 | M | 0.6 |
| 2.4 | Keep the back on the base colour | A-11 | S | 0.6 |
| 2.5 | Notice failed cut-outs | A-10 | M | 0.6 |
| 2.6 | Remove the background in graphic mode | A-12 | S | 2.5 |
| 2.7 | Clean up warnings and resets | A-20 | S | 2.5 |
| 2.8 | Optional: upload a real back | PRD §15 | M | 1.5, 2.2 |

### 2.1 Use one rule for "the back is showing"

Add `isBackVisible(angle)` to `presets.ts`. The badge and the export caption must both use it, so they can never disagree. Find the angle by painting the back panel bright magenta and rotating until it first appears. Recheck it after 1.6 lands.

**Done when:** no angle shows magenta without the badge.

### 2.2 Put the caption in the export

In `Viewer.tsx`, copy the 1600×1600 render to a 2D canvas, draw the caption, and save from there.

- Text: "Back derived from front artwork", bottom left, on a light pill so it reads on any background.
- Add it only when `isBackVisible` is true.
- Name files by view: `mocker-front.png`, `mocker-back-derived.png`.
- Use `toBlob` instead of `toDataURL`, and restore the on-screen size even if saving fails.

**Test:** export each preset in a browser. Back exports contain the caption, front exports do not, and all are 1600×1600.

### 2.3 Carry stripes, not letters

In `texture.ts`, check each column of the 12% edge strip. If one colour covers at least 60% of its height, paint the whole column that colour. Otherwise use the base colour.

**Test:** a side stripe with lettering over it gives a clean stripe and no letter pixels. Horizontal bands will stop at the seam. That is acceptable for v1.

### 2.4 Keep the back on the base colour

Fill the back from `baseColor`, and use the side colour only for the two side areas (`texture.ts` line 36). **Test:** changing the side colour changes no pixel of the back.

### 2.5 Notice failed cut-outs

Add `edgeContact` to `Mask`: the share of the image border that counts as garment. Warn when it is above about 25%, or when coverage is above 95%. Set the final numbers using the fixtures from 1.1.

| Case | Expected |
|---|---|
| Transparent or plain background | No warning |
| Busy background | "Couldn't separate the jersey" warning |
| White jersey on white | Warning if the outline is lost |
| Square artwork that fills the frame | A different message, because there is no outline to follow |

### 2.6 Remove the background in graphic mode

Draw the masked image, cropped to its bounds. If the cut-out failed, draw the original and keep the warning. **Test:** a logo on white shows no white block.

### 2.7 Clean up warnings and resets

- Give each warning an `id`, a cause, and a next step. Use the wording in [design-plan.md](./design-plan.md).
- Let people dismiss them (PRD §6.1).
- Replace raw browser errors with plain text.
- Reset position and scale on every new upload.

### 2.8 Optional: upload a real back

Only if decision 5 is yes. Store artwork as `{ front, back }`, and run the back through the same cut-out and warp. When a back exists, remove the badge and caption. The derived back stays the default.

---

## Phase 3: The interface

**Goal:** the design in [design-plan.md](./design-plan.md), after its direction is approved.

**Take the look from the light editor, not its engine.** It loads lighting from a CDN, exports at window size, and fits artwork as a rectangle. All three break rules in SPEC.md.

| # | Task | Fixes | Size | Needs |
|---|---|---|---|---|
| 3.1 | Approve the screens | Decision 4 | S | 1.9 |
| 3.2 | Separate state from layout | | M | 3.1 |
| 3.3 | Build the desktop layout | | L | 3.2 |
| 3.4 | Build every state | A-20 | M | 3.3 |
| 3.5 | Improve the view controls | A-20 | M | 3.3 |
| 3.6 | Build the small-screen layout | A-13 | M | 3.3 |
| 3.7 | Accessibility pass | A-07, A-16 | M | 3.4 to 3.6 |

**3.1 Approve the screens.** Draw desktop and phone versions of the empty, working, wrapped, warning, and back-view states. Get a yes before writing code.

**3.2 Separate state from layout.** Move everything in `page.tsx` into a `useMockup` hook with the fields in [data-model.md](./data-model.md). No visual change.

**3.3 Build the desktop layout.** Replace `Controls.tsx` with small parts:

| Component | Holds |
|---|---|
| `EditorShell` | Header, sidebar, stage |
| `DesignPanel` | Upload button, cut-out preview, file name, notices |
| `PlacementPanel` | Wrap or graphic, sliders, reset |
| `ColourPanel` | Base colour, RGB or CMYK, side colour |
| `ViewBar` | View buttons |
| `DerivedBadge`, `Notice` | Disclosure and warnings |

Define the design plan's colours once in `globals.css` and use them by name.

**3.4 Build every state.** Follow the states table in [site-map.md](./site-map.md). Disable Export until there is artwork. Add "Try sample artwork" using a sleeveless jersey with a real outline, because the light editor's sample is a plain rectangle. Add a message for browsers without WebGL.

**3.5 Improve the view controls.** Move the camera over about 300 ms, or instantly when reduced motion is on. Mark the active view and clear it when the user drags.

**3.6 Build the small-screen layout.** Below 1024 px, the viewer goes on top with controls beneath. Pull the camera back so the jersey is never cropped. Touch targets are at least 44 px.

**3.7 Accessibility pass.** Complete the checklist in the design plan. Add an automated accessibility check to the browser tests, then try the flow with a screen reader.

**Gate:** the full flow works by keyboard and at 390, 768, and 1440 px wide. All text meets 4.5:1. The build matches the approved screens side by side.

---

## Phase 4: Speed and coverage

| # | Task | Fixes | Size | Needs |
|---|---|---|---|---|
| 4.1 | Record a baseline | | S | 1.9 |
| 4.2 | Cache the warped front | A-14 | S | 4.1 |
| 4.3 | Move image work to a Web Worker | A-14 | L | 4.2 |
| 4.4 | Shrink the model download | | S | 1.2 |
| 4.5 | Draw only when something changes | | S | 3.5 |
| 4.6 | Fill the test gaps | A-18 | M | 2.7 |

**4.1 Record a baseline.** Note upload time, the longest blocking task, and frame rate on one ordinary laptop and one phone. Today an upload blocks for about 0.7 s.

**4.2 Cache the warped front.** Split `drawComposite` into two steps: warp the front, then paint the panels. Changing the side colour must not repeat the warp.

**4.3 Move image work to a Web Worker.** Run reading, cut-out, colour, and warp in the worker, and pass buffers across without copying. Give each upload a number and ignore results from older ones. If the worker fails to start, run the same functions on the page.

**4.4 Shrink the model download.** The file is 1.0 MB, and more than half is textures the app throws away. Remove them once, and commit the smaller file. Also drop the separate `HEAD` request, since a failed load already falls back.

**4.5 Draw only when something changes.** Set `frameloop="demand"` to save battery. Check that dragging, camera moves, export, and texture updates still draw.

**4.6 Fill the test gaps.** Cover `segment`, `texture`, and `color`. Add one browser test for the whole flow: upload, rotate, change colour, export. Upload 20 files in a row and confirm memory settles.

**Gate:** no blocking task over 50 ms during an upload, and dragging stays smooth on the test phone.

---

## Phase 5: Ship

| # | Task | Size | Needs |
|---|---|---|---|
| 5.1 | Choose hosting | S | |
| 5.2 | Build as static files | S | 0.4 |
| 5.3 | Lock down the site | S | 5.1 |
| 5.4 | Test on real devices | M | Phase 4 |
| 5.5 | Add the public details | S | 1.2 |
| 5.6 | Release | S | All above |

**5.1 Choose hosting.** PRD §8 says Vercel's free tier. [Vercel's terms](https://vercel.com/legal/terms) limit that tier to personal or non-commercial use, so a paid or company product needs a paid plan or another host. See decision 6.

**5.2 Build as static files.** Set `output: 'export'` in `next.config.ts`. The app needs no server, and this leaves no Next.js server running to attack. **Tried in a scratch copy:** it builds, at 1.9 MB before the model. `npm start` stops working, so update that script and the README.

**5.3 Lock down the site.** Static builds cannot set headers from Next.js, so set them at the host. Use a content security policy that allows connections only to our own site. This enforces the promise that artwork never leaves the device.

**5.4 Test on real devices.** Run the full flow on Chrome, Edge, Firefox, and Safari, plus one iPhone and one Android phone. Check large photos, exports, the shadow setting from 1.3, and the colours from 1.8.

**5.5 Add the public details.** Page title, description, icon, and share image. A line saying "Your artwork stays on this device". `THIRD_PARTY.md` with the model's credit. A feedback link, since there is no analytics.

**5.6 Release**

- [ ] `main` passes CI, and `npm audit` is clean
- [ ] Every row of [v1 exit](#v1-exit) is met
- [ ] The model's licence is recorded, or the model is replaced
- [ ] The live site makes no requests to other sites
- [ ] Upload to export works on the live site
- [ ] The release is tagged `v1.0.0`, and the previous deploy can be restored
- [ ] The build log, handoff, and PRD §13 are updated

### v1 exit

| PRD §13 criterion | Met by |
|---|---|
| Flat artwork, with or without a background, wraps onto the front | 1.4 to 1.7, 2.5 |
| The jersey rotates smoothly | 4.5, 5.4 |
| PNG export from the current view or presets | 2.2 |
| Derived back is labelled, sides fill with an override | 2.1 to 2.4 |
| Everything runs in the browser | 5.2, 5.3 |
| Passes the "client-ready" eye test | 1.9 |

---

## Phase 6: After v1

Start none of these without the evidence in the second column.

| Feature | Build it when | Notes |
|---|---|---|
| Basketball jersey model | Designers reject the T-shirt shape | May move into Phase 1 |
| Back upload | Asked for in 1.9, if not already built | Task 2.8 |
| Sleeve artwork | Asked for in 1.9 | Needs its own texture area, so the UV contract changes |
| Better background removal | Failed cut-outs are common | [AI-Architecture.md](./AI-Architecture.md) |
| Names and numbers | Teams ask for roster proofs | Live text, never generated images |
| Video turntable | Clients ask for motion | Runs in the browser with WebCodecs |
| More garments | v1 is used regularly | One settings object each, after 1.6 |
| Client links with comments | Designers say PNGs are not enough | Needs a backend, which is a new product decision |
| Print-ready vector files | Printers ask | A separate, hard problem |

## How each task is done

1. One task, one branch, one pull request into `main`.
2. Read the related guide in `node_modules/next/dist/docs/` before writing Next.js code.
3. Write the failing test first wherever a test is listed.
4. For anything visible, attach the picture sheet from 1.1, before and after.
5. Name the finding it fixes, such as A-02, in the pull request.
6. Add a build log entry, and update any document the change makes wrong.

A task is done when its check passes in CI **and** someone has looked at the result.

## Risks

| Risk | Sign | Response |
|---|---|---|
| Real artwork behaves worse than made-up artwork | Poor results in 1.9 | Collect real files now, and add them to the fixtures with permission |
| The model cannot be used | No answer in 1.2 | Commission early. It is the only task with an outside wait |
| The render passes but the garment is wrong for basketball | Shape objections in 1.9 | The settings object in 1.6 makes a swap cheap |
| Colours never match exactly | 1.8 stalls | Agree an acceptable error, and say renders are not colour proofs |
| Phases 1 and 2 collide | Repeated conflicts in `texture.ts` | Merge 2.3 and 2.4 before starting 1.6 |
| Two versions of the app return | Work starts from an old branch | Finish 0.5 before any feature work |

## Decisions needed

The plan assumes each recommendation. A different answer changes only the tasks listed.

| # | Decision | Affects | Recommendation |
|---|---|---|---|
| 1 | Is `dev` the base for everything? | 0.5 | Yes, already confirmed for the documents |
| 2 | Is a T-shirt shape acceptable for v1? | 1.9 | Use it for the designer test, then decide from their answer |
| 3 | Caption inside the exported image? | 2.2 | Yes, small, bottom left |
| 4 | Light or dark interface? | Phase 3 | Light. Reasons are in the design plan |
| 5 | Add an optional back upload to v1? | 2.8 | Yes. Similar products have it (PRD §16) |
| 6 | Will this be commercial? | 1.2, 5.1 | Assume yes, so the licence and hosting are safe either way |

## Every audit finding, and where it is fixed

| Finding | Task | Finding | Task |
|---|---|---|---|
| A-01 | 2.2 | A-11 | 2.4 |
| A-02 | 1.4 | A-12 | 2.6 |
| A-03 | 1.5, 1.7 | A-13 | 3.6 |
| A-04 | 1.3 | A-14 | 4.2, 4.3 |
| A-05 | 2.3 | A-15 | 0.3 |
| A-06 | 0.4 | A-16 | 3.7 |
| A-07 | 3.7 | A-17 | 2.1 |
| A-08 | 0.1, 0.5, 1.2, 1.6 | A-18 | 0.6, 4.6 |
| A-09 | 0.3 | A-19 | 0.7 |
| A-10 | 2.5 | A-20 | 0.4, 0.7, 2.7, 3.4, 3.5, 4.4 |

## Start here

0.1, then 0.2. Collect five real designs and send the licence question (1.2) on the same day, because both depend on other people.
