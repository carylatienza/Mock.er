# Mock.er build plan

The full path from `dev` at `0125fd6` to a finished v1. Updated 2026-12-26.

**Status on 2026-12-26: Phases 0 to 5 are built and in review.** What remains needs people:

| Task | Waiting for |
|---|---|
| 1.1 Garment licence | An answer from the model's source |
| 1.2, 1.8 Real artwork and go/no-go | Designers. The build went ahead first, by agreement |
| 3.1 Agree on the screens | A review of the finished interface |
| 5.2, 5.6 Host and release | The project owner |
| 5.5 Real devices | Anyone with a Mac, iPhone, or Android phone |
| 6 Exit review | The release |

The text below is the original plan. Where the build differs, the reason is in [build-log.md](./build-log.md) and [problems.md](./problems.md). The main ones: the derived-back label starts at 45°, not 70°; the back runs from seam to seam, with side panels painted on it; and browser tests live in `tests/`.

It continues PRD §12: all eight steps there are built, but step 4 ("Look at it") has not passed. IDs such as A-02 refer to [audit.md](./audit.md). IDs such as P-1 are [new findings](#new-findings) from writing this plan. Record finished work in [build-log.md](./build-log.md).

## The plan in one minute

| Phase | Outcome | Gate to leave it |
|---|---|---|
| [0. One healthy codebase](#phase-0-one-healthy-codebase) | One branch, safe dependencies, automatic checks | A fresh clone of `main` passes CI |
| [1. A render a client would accept](#phase-1-a-render-a-client-would-accept) | Artwork sits on a real garment without distortion | **Go/no-go with real designers** |
| [2. Output people can trust](#phase-2-output-people-can-trust) | Every guess is labelled, every failure explained | No export hides a derived back |
| [3. The interface](#phase-3-the-interface) | The light layout, usable by keyboard and on a phone | Full flow by keyboard and at 390 px |
| [4. Speed and coverage](#phase-4-speed-and-coverage) | No freeze on upload, tests that catch bad renders | No blocking task over 50 ms |
| [5. Ship it](#phase-5-ship-it) | A public address designers can open | Release checklist complete |
| [6. v1 exit review](#phase-6-v1-exit-review) | A decision on what comes next | Every PRD §13 criterion met |

```mermaid
flowchart LR
  P0[0 Codebase] --> P1[1 Render]
  L[Garment licence] --> P1
  D[Real artwork] --> G
  P1 --> G{Go / no-go}
  G -- Go --> P2[2 Trust]
  G -- No --> C[Commission a jersey] --> P1
  P2 --> P3[3 Interface]
  P2 --> P4[4 Speed]
  P3 --> P5[5 Ship]
  P4 --> P5
  P5 --> P6[6 Exit review]
```

**Phase 1 decides whether the product works.** Do not start Phase 3 until it passes. Phases 3 and 4 can run side by side.

**Start two things today**, because they wait on other people: the garment licence (1.1) and real artwork (1.2).

Sizes are relative: **S** is one or two files, **M** is several files with tests, **L** crosses modules or needs a few rounds of looking and adjusting.

## What has already been tried

The riskiest steps were rehearsed in throwaway copies before being written down. Nothing in `src/` has changed.

![The Phase 1 prototype from the front, 3/4, right, and back](./images/plan-prototype.jpg)

*The Phase 1 prototype. Compare it with [the same garment file today](./images/audit-glb-front.jpg).*

| Rehearsed | Result |
|---|---|
| Merge `dev` into `main` (0.4) | Works. Two conflicts, both settled by taking `dev`'s version |
| Next.js 16.5.3 and `npm audit fix` (0.2) | 0 vulnerabilities. Build, typecheck, lint, and 4 of 4 tests pass |
| Static export (5.1) | Builds to a 1.9 MB folder, before adding the garment file |
| New height rule (1.3) | By calculation, bands below the yoke are exactly level. They bend by up to 13% of garment height today |
| Splitting the garment along its seams (1.4) | Clean panel edges, no stripes on the sleeves |
| Matching the garment to the artwork (1.5) | Works on both meshes |

**The prototype is a proof, not finished code.** Known gaps: it has no side panels (the back runs from seam to seam), stripes step slightly at the shoulder, and it was only tried with two made-up designs in software rendering.

## New findings

These are not in the audit. The first two change the fixes it recommends.

| ID | Finding | Handled in |
|---|---|---|
| P-1 | The audit's fix for A-02 folds the mesh at the armhole if it reuses today's yoke curve. A straight-line blend does not | 1.3 |
| P-2 | Fixing A-03 alone replaces the squeeze with a stretch. Width and height are fitted separately, so the test design came out 39% too wide on the generated mesh | 1.5 |
| P-3 | "Place as graphic" fits logos to a square, but the garment file's front is 0.64 wide by 1.24 tall. A round logo would come out at about half its width | 1.5 |
| P-4 | Colours shift. White artwork (244, 241, 234) renders as (208, 207, 204), and navy (20, 33, 61) as (16, 23, 43) | 1.6 |
| P-5 | The garment file's origin is unknown. It is byte-for-byte the same as one in an MIT-licensed project, but that project does not say who made it | 1.1 |
| P-6 | The derived-back badge appears at 120°, when about 26% of the visible garment is already derived back | 2.1 |
| P-7 | Vercel's free plan is limited to personal or non-commercial use ([terms](https://vercel.com/legal/terms)). PRD §8 assumes it for hosting | 5.2 |
| P-8 | The light editor moves its camera in a straight line, so going from Front to Back passes through the jersey. It also loads lighting from a CDN, which the PRD forbids | 3.4 |

---

## Phase 0: One healthy codebase

### 0.1 Save everything that exists only on one computer

**Size:** S · **Fixes:** part of A-08

1. Commit these documents to `yasmnngls/project-docs` and open a pull request.
2. Save the light editor to its own branch. In `Documents\GitHub\Mock.er`:

   ```bash
   git switch -c archive/light-editor
   git add -A
   git commit -m "Archive the light-themed editor"
   git push -u origin archive/light-editor
   ```

Do not pull or check out another branch in that folder first. Its files are untracked, so they could be overwritten. The repository is public, so read through the files before pushing.

**Done when:** both branches are on GitHub.

### 0.2 Fix the tooling

**Size:** S · **Fixes:** A-06, A-09, A-15, part of A-20 · **Files:** `package.json`, `package-lock.json`

1. Upgrade, then clear the rest:

   ```bash
   npm i --save-exact next@16.5.3 eslint-config-next@16.5.3
   npm i three-stdlib
   npm audit fix
   ```

2. Set the scripts:

   ```json
   "typecheck": "next typegen && tsc --noEmit",
   "test": "node --test \"src/lib/**/*.test.ts\"",
   "check": "npm run typecheck && npm run lint && npm test && npm run build"
   ```

3. Add `"engines": { "node": ">=22.18" }`. The tests import `.ts` files directly, which older versions cannot do without a flag.

**Done when:** `npm run check` passes on a fresh clone and `npm audit` reports 0.

### 0.3 Add CI

**Size:** S · **Needs:** 0.2 · **Fixes:** part of A-18 · **Files:** `.github/workflows/ci.yml`

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request:
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run check
      - run: npm audit --audit-level=high
```

Then protect `main` so that a pull request and a passing check are required.

**Done when:** a pull request with a deliberate type error is blocked.

### 0.4 Merge `dev` into `main`

**Size:** M · **Needs:** 0.1 to 0.3, decision D1 · **Fixes:** A-08

These commands were rehearsed. The only differences left from `dev` are the garment file and its readme.

```bash
git switch -c merge-dev-into-main origin/main
git merge origin/dev                 # conflicts in page.tsx and Viewer.tsx
git checkout origin/dev -- .         # take dev's version of everything
git rm -r src/components/Jersey.tsx src/components/MockupShell.tsx \
  src/lib/garment scripts public/sample-design.png
git mv public/models/jersey.glb public/jersey.glb
git add -A
git diff --cached --stat origin/dev  # must list only the two model files
```

Moving the file to `public/jersey.glb` makes `dev`'s loader use it. It is already public on `main`, so this does not change its exposure, but 1.1 still decides whether it stays.

**Done when:** `main` runs `dev`'s app with the garment file, and `dev` and `v1-jersey-wrap` are deleted with the team's agreement.

### 0.5 Clear out leftovers

**Size:** S · **Needs:** 0.4 · **Fixes:** A-19, part of A-20

- Delete the five unused SVGs in `public/`.
- Remove Arial from `globals.css` so Geist applies.
- Correct the triangle count in `jersey.ts:83`, and the RMBG suggestion in `segment.ts:12`.
- Update SPEC.md: a garment file is used when present, and the generated mesh is the fallback.

**Phase gate:** a fresh clone of `main` passes CI, and `main` is the only long-lived branch.

---

## Phase 1: A render a client would accept

### 1.1 Settle the garment file's licence

**Size:** S, then waiting · **Start now** · **Fixes:** P-5, part of A-08

An MIT licence only counts if the person granting it owned the model. The file names itself `T_Shirt_male`, lists no author, and appears in `mini-jersey-studio` without a credit.

1. Ask that project's owner where the model came from.
2. Give it a fixed deadline. If there is no clear answer, replace the file.
3. When replacing it, check that the licence allows **serving the file to the public**. Mock.er runs in the browser, so every visitor downloads the model.

It can be used privately for the go/no-go while this is open. It cannot be in a public release.

**Done when:** `THIRD_PARTY.md` names the author, the licence, and a link that proves both.

### 1.2 Collect real artwork

**Size:** S, then waiting · **Start now**

Ask teamwear designers for five real front designs, with permission to test with them. Cover: a transparent PNG, a plain background, a busy background, a sleeveless basketball cut, and a sleeved cut. Include at least one dark kit, one white kit, and one with a straight chest band.

The repository is public, so keep client artwork out of it. Commit only made-up designs as test files.

**Done when:** five designs are in a shared private folder.

### 1.3 Use one height rule everywhere

**Size:** M · **Needs:** 0.4 · **Fixes:** A-02, P-1 · **Files:** new `src/lib/drape.ts`; `warp.ts`, `jersey.ts`, `loadMesh.ts`

The artwork and the mesh must agree on what each row of the texture means. Put the rule in one file and call it from all three places. The code is in [Appendix A](#appendix-a-the-height-rule).

- **Below the yoke:** rows are level.
- **Above the yoke:** a straight-line blend from each column's own top edge to the yoke line.

Bend of a level line, from artwork to garment, as a share of garment height:

| Line position | Today | New rule |
|---|---|---|
| 25% down, inside the yoke | 14.6% | 3.5% |
| 35% down, chest band | 13.2% | 0% |
| 50% down, number | 10.1% | 0% |

*Calculated for a sleeveless design on the generated mesh.*

Two details from the prototype:

- Keep each sample inside the garment's real edge. Otherwise the smoothed outline lands on transparent pixels, leaves holes at the neckline, and fails the existing warp test.
- Measure the artwork's hem as the middle value across the body, not per column. Sleeve columns end at the cuff, not the hem.

**Done when:** the level-line test in 1.7 passes for both meshes, and rows never fold at any column.

### 1.4 Map the garment file properly

**Size:** L · **Needs:** 1.3 · **Fixes:** part of A-03, the rest of A-08 · **Files:** `loadMesh.ts`, `warp.ts`

Today panels are assigned by angle. The garment's body is 0.32 wide on each side but its sleeves reach 0.56, so both sleeves are crushed into the outer edge of the front.

1. **Describe the garment** in one typed object, measured from this file: body half-width 0.32, armpit height 0.21, side seam at z = -0.03. A replacement garment then means new numbers, not new code.
2. **Cut triangles along the seams** instead of assigning whole faces. This removes the jagged edges. Cut at the two armholes, at the side seam, and where the side panels meet the back.
3. **Keep the side panels.** Front runs from seam to seam. Each side panel is the 50° behind the seam. The back is the remaining 80°. The prototype skipped this, and PRD story 5 needs it.
4. **Place artwork by true width across the chest**, so nothing is squeezed. Blend to the angle around the body near the flanks, so side stripes do not smear. Apply that blend only below the armpit, because it flares at the shoulders. See [Appendix B](#appendix-b-the-flank-blend).
5. **Fit the artwork's body to the garment's body.** Find the body from the lower part of the cut-out, where sleeves never reach. Sleeves take the side colour.
6. Use the same true-width rule in `jersey.ts`, so the fallback matches.

The texture layout in PRD §6.2 stays locked. Only how the garment file reaches it changes.

**Done when:** the front, 3/4, side, and back views show clean seams, no artwork on the sleeves, and side stripes of even width.

### 1.5 Keep the artwork's proportions

**Size:** M · **Needs:** 1.4 · **Fixes:** the rest of A-03, P-2, P-3 · **Files:** `warp.ts`, `texture.ts`, `Viewer.tsx`

- **Wrap:** scale the garment slightly to match the artwork's body shape, wider and shorter or narrower and taller. A shirt cut a little wider is believable. A stretched number is not. The prototype scaled by 1.17 on the garment file. Limit the total change to between 0.8 and 1.25, then review that range with real designs.
- **Graphic:** fit the logo using the front panel's real width and height, not the square texture area. Do not scale the garment in this mode.

**Done when:** a circle in the centre of the artwork measures within 3% of round in a front export, in both modes.

### 1.6 Correct the light and colour

**Size:** M · **Needs:** 1.4 · **Fixes:** A-04, P-4 · **Files:** `Viewer.tsx`

1. Add `shadow-normalBias={0.03}` to the key light. This removed the false ribbing in both the audit and the prototype. Confirm it on a real graphics card.
2. Calibrate colour. The viewer uses a film-style tone curve by default, but switching it off is not enough:

| Artwork colour | Default | Neutral | AgX | None |
|---|---|---|---|---|
| White 244, 241, 234 | 208, 207, 204 | 201, 199, 193 | 183, 182, 180 | 207, 204, 199 |
| Gold 224, 160, 32 | 204, 157, 49 | 193, 136, 10 | 182, 144, 82 | 195, 140, 41 |
| Navy 20, 33, 61 | 16, 23, 43 | 5, 21, 49 | 30, 43, 67 | 34, 41, 60 |

*Middle value of each colour across the front of the garment.*

Adjust the light strength and the tone curve together, using a test design of flat colour patches. Folds will always shade the fabric, so judge the flat, front-facing chest.

**Done when:** white artwork reads as white next to a white page, and designers accept their own brand colours in 1.8.

### 1.7 Test the mesh and texture together

**Size:** M · **Alongside:** 1.3 to 1.5 · **Fixes:** part of A-18 · **Files:** new `src/lib/geometry.test.ts`

Today's warp test passes while the chest band is visibly bent, because it never looks at the mesh. Follow points from the artwork, through the texture, to the garment:

| Test | Passes when |
|---|---|
| Level line | A straight line below the yoke varies by less than 0.5% of garment height |
| Round circle | Width and height at the chest centre match within 3% |
| No folds | Height never rises between the top edge and the hem, in every column, including armholes deeper than the yoke |
| Texture layout | Every triangle stays inside its own panel's area |
| Sleeves | No sleeve triangle uses the front area |

**Picture test, built before 1.3.** Numbers alone missed the bent band, so every render change also gets looked at. `npm run shots` uploads made-up designs through the real file input, visits every view, and saves one contact sheet. It uses Playwright as a development-only tool. People review the sheet; the build does not fail on pixel differences.

To make the geometry testable, separate the mapping in `loadMesh.ts` from the file download.

**Done when:** the level-line, circle, and sleeve tests fail on today's code, and all five pass on the new code.

### 1.8 Go/no-go

**Size:** M · **Needs:** 1.1 to 1.7

1. Export Front, 3/4, and Back for all five real designs.
2. Show them to three teamwear designers, one at a time, without explaining anything.
3. Ask: *"Would you send this to a client as it is? What would stop you?"*
4. Ask separately about the T-shirt shape (D2) and the derived back (PRD §11).

**Proposed pass mark:** at least two of three designers would send at least four of the five designs. Agree on it before the first session, not after.

| Result | Next step |
|---|---|
| Pass | Start Phase 2 |
| Fails on the garment's shape | Commission a basketball jersey built to the texture layout. SPEC.md originally estimated about $150. Pause feature work until it arrives |
| Fails on light, colour, or fit | One more round of the task that failed, then ask again |
| Fails twice | Stop, and revisit the product idea before building more |

**Phase gate:** a written result in the build log, with the designers' own words.

---

## Phase 2: Output people can trust

### 2.1 Label the derived back everywhere it shows

**Size:** M · **Needs:** 1.4, decision D3 · **Fixes:** A-01, A-17, P-6 · **Files:** new `src/lib/backVisible.ts`; `Viewer.tsx`

1. Write one function that decides whether the back is in view, and use it for both the badge and the export. Turn it on **past 70°** from the front, not 120°. At 70° about 1% of the visible garment is back, even from above.
2. In the export, draw the 1600×1600 render onto a second canvas and add the caption from the design plan: "Back derived from front artwork".
3. Name the file by angle, such as `mocker-back-derived.png`.

The 70° figure was measured on the garment file with an 80° back panel. Measure again if either changes.

**Done when:** exports at Right, Back, and Left carry the caption, Front and 3/4 do not, and the text is readable when the image is scaled to 800 px.

### 2.2 Make a cleaner derived back

**Size:** M · **Fixes:** A-05, A-11 · **Files:** `texture.ts`

- Fill the back from the base colour, never the side colour.
- Carry a side stripe over only when one colour fills most of that column's height. Start at 60%.
- Carry a chest band over only when one colour fills the full strip on both sides.
- Leave everything else as base colour, which removes the mirrored letters.

Write this as a plain function on pixel data so it can be tested without a browser.

**Done when:** the test design keeps its stripes and band on the back and shows no part of any letter.

### 2.3 Report failed cut-outs

**Size:** S · **Fixes:** A-10 · **Files:** `segment.ts`, `page.tsx`

- Add how much of the image border counts as garment to the `Mask` result. A high share means the background was never found. Set the limit using the designs from 1.2.
- Return reasons, not sentences: `cutout-empty`, `cutout-background`, `baked`, `unreadable`. The interface turns them into the wording in the design plan.
- For a background failure, suggest a transparent PNG. Do not suggest graphic mode, which would show the same background.

**Done when:** every design from 1.2 gives the correct reason, or none.

### 2.4 Remove the background in graphic mode

**Size:** S · **Needs:** 1.5 · **Fixes:** A-12 · **Files:** `texture.ts`

Draw only the cut-out, and fit its bounds rather than the whole image, so empty space around a logo does not shrink it. If the cut-out failed, draw the original and show the warning.

**Done when:** a logo on white shows no white block on a dark jersey.

### 2.5 Accept a real back design

**Size:** M · **Only if D5 is yes** · **Files:** `page.tsx`, `texture.ts`, `Controls.tsx`

Run a second upload through the same steps into the back panel. With a real back, hide the badge and the caption. Removing it returns to the derived back.

Decide this before Phase 3, because it changes the sidebar layout.

**Done when:** a front and back pair exports correctly from every angle, with no "derived" label.

**Phase gate:** no export shows a derived back without saying so, and every failed cut-out gives a reason that matches its cause.

---

## Phase 3: The interface

Follow [design-plan.md](./design-plan.md) for colours, type, wording, and layout.

### 3.1 Agree on the screens

**Size:** S · **Needs:** decision D4

Draw four states at 1440 and 390 px wide: empty, artwork loaded, warning, and back in view. Get them approved before writing code.

### 3.2 Move the state out of the page

**Size:** S · **Fixes:** part of A-20 · **Files:** `page.tsx`, new `src/lib/useEditor.ts`

Put the ten state values and the upload flow in one hook. Reset position and scale on each new upload. No visible change.

### 3.3 Build the shell and panels

**Size:** L · **Needs:** 3.1, 3.2 · **Fixes:** A-07, part of A-20 · **Files:** new `src/components/editor/`

Bring over from `archive/light-editor`: the header, sidebar, upload area, view bar, slider styles, and stage background. **Do not** bring its viewer, texture code, or PNG-only check, because `dev`'s versions do more.

| Component | Beyond the light editor's version |
|---|---|
| Upload area | Accepts any image, with drop, focus, and busy states |
| Artwork preview | Shows the **cut-out**, not the original |
| Placement | Wrap or graphic, with sliders for graphic only |
| Colour | RGB or CMYK values, "Match base", four presets, any colour |
| View bar | Five angles, with the current one marked |
| Notices | Cause, next step, and a dismiss button, announced to screen readers |
| Export | In the header, disabled until there is artwork |

Set the design plan's colours as theme variables in `globals.css` and use only those names.

### 3.4 Improve the camera

**Size:** M · **Fixes:** P-8, part of A-20 · **Files:** `Viewer.tsx`

- Move between angles in about 300 ms **around** the jersey, not through it. Jump straight there when the system asks for reduced motion.
- Mark the current angle, and clear it when the user drags.
- Move the camera back on narrow screens so the jersey is never cropped.
- Show a message if 3D graphics are unavailable.

### 3.5 Small screens

**Size:** M · **Needs:** 3.3 · **Fixes:** A-13

Below 1024 px, put the viewer on top at about 55% of the height with the controls scrolling beneath. Touch targets are at least 44 px.

### 3.6 Accessibility pass

**Size:** M · **Needs:** 3.3 to 3.5 · **Fixes:** A-07, A-16

Work through the checklist in the design plan: keyboard only, then a screen reader, then an automated contrast check.

**Phase gate:** upload, adjust, change angle, and export all work by keyboard and at 390 px wide, and all text reaches 4.5:1.

---

## Phase 4: Speed and coverage

### 4.1 Stop repeating the warp

**Size:** S · **Needs:** 2.2 · **Fixes:** part of A-14 · **Files:** `texture.ts`

Keep the warped front and redo it only when the artwork or mode changes. Changing the side colour then only repaints flat areas.

**Done when:** dragging the colour picker stays smooth on an ordinary laptop.

### 4.2 Move pixel work off the main thread

**Size:** M · **Needs:** 4.1 · **Fixes:** the rest of A-14 · **Files:** new `src/lib/pipeline.worker.ts`

Run isolating, colour checks, and warping in a Web Worker. Those files already avoid the page, so they can move as they are. Number each job and ignore results from an older upload.

**Done when:** uploading a 1200×1400 image causes no blocking task over 50 ms.

### 4.3 Fill the test gaps

**Size:** M · **Fixes:** A-18

| File | Cover |
|---|---|
| `segment.ts` | Transparent, plain, and busy backgrounds; white on white; empty image |
| `texture.ts` | Base and side colours, stripe rule, graphic mode |
| `loadMesh.ts` | Missing file, broken file, more than one garment |
| `backVisible.ts` | Every preset, and just either side of 70° |

### 4.4 Test in a real browser

**Size:** M · **Needs:** Phase 3 · **Fixes:** the rest of A-18 · **Files:** new `e2e/`

Add Playwright as a development-only tool. In CI: upload a made-up design, visit each angle, export, and check that the PNG is 1600×1600, is not blank, has a level chest band, and carries the caption where it should. Also check that **no request goes to another site**, which protects the PRD's privacy promise.

Measure positions in the image rather than comparing whole screenshots, which break on tiny rendering differences.

### 4.5 Slim the garment file

**Size:** S · **Needs:** 1.1

The file is 1.05 MB, but the shape is only about 0.37 MB of it. The rest is mostly textures the loader ignores. Remove them, and stop redrawing the viewer when nothing changes.

**Phase gate:** no blocking task over 50 ms on upload, and undoing any Phase 1 fix makes CI fail.

---

## Phase 5: Ship it

### 5.1 Export as a static site

**Size:** S · **Files:** `next.config.ts`

Set `output: 'export'`. Mock.er has no server features, so the build becomes plain files that any host can serve, and no Next.js server runs in production. `npm start` stops working, so replace it with a static file server and update the README.

### 5.2 Choose the host

**Size:** S · **Needs:** 5.1, decision D6

A static site can go on Vercel, Cloudflare Pages, Netlify, or similar. If Mock.er will make money, Vercel's free plan does not allow it (P-7). Check the terms of whichever you choose. Turn on previews for each pull request.

### 5.3 Finish the page

**Size:** S

A real icon, title, description, and sharing image, a "not found" page in the same style, and an updated README. Add one line near the upload area: "Your artwork never leaves this device."

### 5.4 Licences

**Size:** S · **Needs:** 1.1

Add `THIRD_PARTY.md`, listing the garment file and open-source packages. The repository is public but has no licence of its own, so decide whether others may reuse the code.

### 5.5 Check real devices

**Size:** M · **Needs:** Phases 3 and 4

| Device | Check |
|---|---|
| Chrome, Edge, Firefox on Windows | Full flow |
| Safari on Mac | Full flow, plus colours |
| Safari on iPhone | Upload from photos, touch rotation, saving the export |
| Chrome on a mid-range Android phone | The same, plus speed |

Export the same design on each and compare the images side by side. The audit covered only Edge with software rendering.

### 5.6 Release

**Size:** S

- [ ] CI passes on `main`
- [ ] 1.1 is settled in writing
- [ ] `npm audit` reports 0
- [ ] The five real designs export correctly on the live address
- [ ] No requests to other sites on the live address
- [ ] Rolling back to the previous version has been tried once
- [ ] The release is tagged, and the build log and handoff are updated

**Phase gate:** a designer who has never seen Mock.er can open the address and export an image without help.

---

## Phase 6: v1 exit review

Give the live address to the designers from 1.8 and any others who are willing. Watch at least three of them use it on their own artwork.

| Question | Why it matters |
|---|---|
| Did they send an export to a real client? | This is the whole point of v1 |
| Where did they get stuck? | Sets the first fixes |
| How many cut-outs failed? | Decides whether AI background removal is worth it |
| Did they ask for their own back design? | Decides D5, if it is still open |
| What did they ask for first? | Orders the list below |

There is no tracking in the app, so ask people directly. Then mark each PRD §13 criterion as met or not, and write the decision in the build log.

### After v1

Build these only when their trigger happens.

| Idea | Trigger |
|---|---|
| Background removal with an ML model ([AI-Architecture.md](./AI-Architecture.md)) | Failed cut-outs are common with real designs |
| Basketball jersey shape | Designers object to the T-shirt |
| Player names and numbers | Designers export the same kit many times |
| Turntable video | Clients ask to see it moving |
| Vector export with seam allowance | A printer or factory asks for files |
| More garments | v1 is in regular use |
| Client links and comments | People want it enough to justify a backend, which v1 rules out |
| Poster generator | Designers already use exports in posters |

---

## Decisions needed

The plan assumes the recommended answer unless you say otherwise.

| # | Decision | Blocks | Recommendation |
|---|---|---|---|
| D1 | Is `dev` the base for everything? | 0.4 | **Yes.** Its pipeline is further along and better documented |
| D2 | Is a T-shirt shape acceptable for v1? | 1.8 | **Yes for the go/no-go**, then let designers decide. The README and SPEC.md currently promise a basketball jersey |
| D3 | Caption inside exported images? | 2.1 | **Yes**, small, bottom left |
| D4 | Light or dark interface? | 3.1 | **Light.** Reasons are in the design plan |
| D5 | Accept a real back design in v1? | 2.5 | **Yes.** It is the clearest gap against similar products (PRD §16), and it reuses the front's steps |
| D6 | Will v1 be commercial? | 5.2 | **Decide before choosing a host** |

## Risks

| Risk | Chance | Impact | Response |
|---|---|---|---|
| Designers reject the render | Medium | Ends or reshapes the project | Test early (1.8), before any interface work |
| The garment licence cannot be proven | High | Blocks release, not development | Start now, set a deadline, budget for a replacement |
| Real artwork breaks assumptions that made-up designs did not | High | Rework in 1.3 to 1.5 | Get real designs before finishing Phase 1 |
| Colours cannot match closely enough on a lit garment | Medium | Weakens trust with clients | Judge flat areas only, and say colours are approximate |
| A replacement garment needs new measurements | Medium | Small rework | Keep them in one object (1.4) |
| Phones run out of memory or are too slow | Low | Affects small screens only | Check in 5.5, then halve the texture size on phones |

## Working rules

- **One task, one pull request**, with its audit ID in the title.
- **A render change needs a picture.** Add before and after images to the pull request. Passing tests do not prove it looks right.
- **Done means** CI passes, the "Done when" line is true, and the build log has an entry.
- **Read the Next.js guide first.** This version differs from most tutorials. See `node_modules/next/dist/docs/`.
- **Do not add** a backend, generative AI in the render, runtime CDN files, or Pantone colours.

## Every audit finding, and where it is fixed

| Finding | Task | Finding | Task |
|---|---|---|---|
| A-01 | 2.1 | A-11 | 2.2 |
| A-02 | 1.3 | A-12 | 2.4 |
| A-03 | 1.4, 1.5 | A-13 | 3.5 |
| A-04 | 1.6 | A-14 | 4.1, 4.2 |
| A-05 | 2.2 | A-15 | 0.2 |
| A-06 | 0.2 | A-16 | 3.6 |
| A-07 | 3.3, 3.6 | A-17 | 2.1 |
| A-08 | 0.1, 0.4, 1.1, 1.4 | A-18 | 0.3, 1.7, 4.3, 4.4 |
| A-09 | 0.2 | A-19 | 0.5 |
| A-10 | 2.3 | A-20 | 0.2, 0.5, 3.2 to 3.4 |

---

## Appendix A: The height rule

For `src/lib/drape.ts`. It works for artwork, where y grows downward, and for the mesh, where y grows upward.

```ts
export const YOKE = 0.28;

/** Texture row t (0 = top edge, 1 = hem) to height. Level below the yoke, and never folds. */
export function rowToHeight(top: number, shoulder: number, hem: number, t: number): number {
  const level = shoulder + (hem - shoulder) * t;
  const yokeLine = shoulder + (hem - shoulder) * YOKE;
  const down = hem > shoulder;
  // This column starts below the yoke, such as a deep armhole: hold its top edge until level passes it.
  if (down ? top >= yokeLine : top <= yokeLine) return down ? Math.max(top, level) : Math.min(top, level);
  return t >= YOKE ? level : top + (yokeLine - top) * (t / YOKE);
}

/** The reverse, for meshes that already have a shape. */
export function heightToRow(top: number, shoulder: number, hem: number, y: number): number {
  const t = (y - shoulder) / (hem - shoulder);
  const yokeLine = shoulder + (hem - shoulder) * YOKE;
  if (t >= YOKE || (hem > shoulder ? top >= yokeLine : top <= yokeLine)) return Math.min(1, Math.max(0, t));
  return Math.min(YOKE, Math.max(0, (YOKE * (y - top)) / (yokeLine - top)));
}
```

Two traps, both hit while planning:

- **Do not smooth the blend** without testing it again. Both curved versions tried at this yoke height folded at the armhole.
- **Handle deep columns first.** A column that starts below the yoke, like a basketball armhole, folds if the level rule is applied before the check for it. Include one in the "No folds" test.

## Appendix B: The flank blend

For `loadMesh.ts`. Returns -1 to 1 across the front. `z` is measured forward from the side seam.

```ts
function panelX(x: number, y: number, z: number): number {
  const angle = (Math.atan2(Math.abs(x), Math.max(0, z)) * 180) / Math.PI;
  const flank = smoothstep(angle, 40, 60);       // starts beside the chest
  const belowArm = 1 - smoothstep(y, 0.15, 0.3); // off at the shoulders
  const k = flank * belowArm;
  const trueWidth = Math.min(1, Math.abs(x) / BODY_HALF_WIDTH);
  const around = 0.7 + (0.3 * (angle - 49)) / 41; // 0.7 at 49°, 1 at the seam
  return Math.sign(x) * (trueWidth * (1 - k) + around * k);
}
```

These numbers fit the current garment file only. They belong in the garment description from 1.4.
