# Problems and how they were solved

Problems hit while building v1, in plain language. Newest last. Task numbers refer to the [build plan](./build-plan.md).

## 1. The build plan was overwritten

**What happened:** two sessions wrote `build-plan.md` at the same time, and the second save replaced the first. The surviving version contained a height rule that folds the garment at deep armholes, a bug the first version had already fixed.

**Fix:** both versions are in git history. The current file is the first version plus the second one's best ideas: an early picture test, a security check in CI, and a third-party notices file.

**Watch for:** only one session should edit this folder at a time. Commit documents early so a lost version can be recovered.

## 2. The height rule folded the garment at deep armholes

**What happened:** the first version of the shared height rule turned the surface back on itself wherever an armhole reached below the yoke.

**Why:** it applied the "rows are level" rule before checking whether that column had even started.

**Fix:** columns that start low are handled first (`src/lib/drape.ts`). A test now walks every depth from 0 to 45%.

**Watch for:** do not swap the straight blend for a smooth curve. Both curves tried at this yoke height folded.

## 3. Sleeveless designs smeared over the shoulders

**What happened:** a basketball design has no artwork above its armholes, but the T-shirt model has fabric there. The edge pixels were stretched up to fill it, so trim became a wide smear.

**Fix:** the outer part of the design is pulled in at armhole height, so its armhole edge meets the model's armhole seam (`fitBody` in `src/lib/warp.ts`). The middle of the chest is never touched.

**Watch for:** straight vertical stripes near the armhole lean slightly outward above the armpit.

## 4. The back panel was too narrow for a real back design

**What happened:** the original layout gave the back only the middle 80° of the body. An uploaded back would have been squeezed to about half its width.

**Fix:** front and back now each run from side seam to side seam, on both the model and the fallback mesh. The four texture areas are unchanged. The two side areas now belong to the sleeves, and side panels are painted at the edges of the back.

**Watch for:** older documents that describe a 140° to 220° back.

## 5. Artwork wobbled where the chest turns into the side

**What happened:** numbers near the side looked pulled, because the switch from "flat" to "wrapped" assumed one body width at every height.

**Fix:** the width is now measured at each height (`flankTurn` in `src/lib/panels.ts`).

**Watch for:** some stretch at the sides is unavoidable. A flat front view has no information about the side of the body.

## 6. The fabric broke into scales on the shoulders

**What happened:** the weave used the artwork's coordinates, which are heavily stretched over the shoulders.

**Fix:** the weave has its own evenly scaled coordinates (`weaveUV` in `src/lib/panels.ts`).

## 7. The badge angle had to change

**What happened:** the plan said to label the back from 70°. With the wider back panel, 16% of what you see at 70° can already be back.

**Fix:** the label starts at 45°, where the back is under 6% of the picture from any height. A test measures this on the real garment.

**Watch for:** the 3/4 view (35°) still shows a sliver of back, about 2%, beside the side seam. It only ever continues the side stripe, so it is not labelled.

## 8. A test design was wrong, not the app

**What happened:** the "busy background" test passed as a clean cut-out. The test image had see-through gaps, so the app trusted its transparency, which is correct.

**Fix:** the test image now has a solid background, like a real photo.

**Watch for:** a transparent PNG is always trusted. If someone exports a jersey with a busy background *and* some transparency, there is no warning.

## 9. Slanted patterns looked like chest bands

**What happened:** chevrons that flatten out near the shoulder were copied to the back as bands.

**Fix:** a band must fill at least one full row, edge to edge, before it is carried over.

## 10. Tapping a control scrolled the whole page

**What happened:** on phones and tablets, choosing "Logo on chest" pushed the header and jersey off the screen. The hidden radio buttons were positioned against the page instead of their panel, so the browser scrolled the page to reach them.

**Fix:** the controls are now anchored inside their panel, and the page itself cannot scroll. A test taps each kind of control on a phone, upright and sideways.

**Watch for:** any new visually hidden input needs a parent with `relative`.

## 11. Three new tests could not fail

**What happened:** all the interface tests passed first time. Putting old bugs back showed that three of four tests missed them, for example because no test screen was narrow enough to crop the jersey.

**Fix:** the tests are stricter, and each one now fails when its bug returns.

**Watch for:** a new test that has never failed proves little. Break the code once to check it.

## 12. A flick made the camera miss its view

**What happened:** pressing a view button straight after a fast drag left the jersey 1.4° off. That is enough to name the export "custom" instead of "left".

**Fix:** the leftover spin is cancelled before the camera moves.

## 13. A test that failed at random

**What happened:** the keyboard test sometimes timed out waiting for the file picker. The app opened it every time. The test tool only starts watching when asked, and lost that race in 8 of 12 runs.

**Fix:** the test starts watching when the page opens. 12 of 12 runs then passed.

## 14. A pale ring around logos

**What happened:** logos on a white background kept a one-pixel white outline on the jersey.

**Fix:** pixels on the cut edge now take the colour just inside them.

## 15. Dragging a colour was choppy, and the usual tool missed it

**What happened:** the "long task" measurement said everything was fine, but the jersey updated only 6 times a second. The browser was converting all 4 million texture pixels on every change, outside the part that tool measures.

**Fix:** the graphics card does the conversion while drawing. It now runs at about 40 frames a second with the same colours.

**Watch for:** the texture in `Viewer.tsx` must stay marked `NoColorSpace`. Changing it back to sRGB looks the same and is six times slower.

## 16. A test run that never ended

**What happened:** three.js reports download progress with a class only browsers have. In Node the first load crashed, and the next one waited for it forever.

**Fix:** the test supplies the class, and every unit test now has a one-minute limit.

## 17. CI spent 8 minutes downloading a browser

**Fix:** the tests use the Chrome already installed on GitHub's machines.

## 18. The second build on the same computer failed

**What happened:** builds now go to `out/`. The next build tried to check a leftover file in there and stopped. CI starts clean each time, so it would never have shown this.

**Fix:** type checks skip `out/`.

**Watch for:** older branches do not have this fix. After switching from `build/phase-5` to an earlier one, delete `out/` before building.

## 19. Firefox seemed to ignore the upload button

**What happened:** the keyboard test failed in Firefox because no file picker opened.

**Why:** the test tool never reports file pickers in Firefox, not even for a plain file input. The app does the right thing: the key press reaches the input with permission to open one.

**Fix:** the Firefox test checks for that permission instead.

**Watch for:** this is worth one real key press in Firefox. It is on the [device checklist](./device-checklist.md).

## 20. Two tests passed here and failed in CI

**What happened:** the Phase 4 checks for "uploading does not freeze the page" and "nothing is drawn while nothing changes" failed on GitHub.

**Why:** GitHub's computers have no graphics card, so they draw the jersey with the processor. That alone blocked the page for about 370 ms, with or without the background worker, and it was still drawing when the second test began counting. The app was fine. The tests were measuring the machine.

**Fix:** the first test now checks that the page never reads the image itself, and compares times only on a real computer. The second waits until a full second is silent. Both pass with software drawing, and both still fail when the bug they guard against is put back.

**Watch for:** on a computer without a working graphics card, the app will still pause briefly while it draws. That is not covered by the speed figures in the build log.

## 21. The freeze fix does not run in WebKit on Windows

**What happened:** the stricter test from problem 20 showed that WebKit was doing the image work on the page, not in the background. The older test was skipped there, so it had hidden this.

**Why:** the background worker needs a feature called `OffscreenCanvas`, which WebKit's Windows build [leaves out](https://bugs.webkit.org/show_bug.cgi?id=314113). Safari has had it since [version 16.4](https://www2.webkit.org/show_bug.cgi?id=263010), the oldest version [our styling supports](https://tailwindcss.com/docs/compatibility). So real Safari should use the worker, but nobody has confirmed it.

**Fix:** none needed in the app. It already falls back to doing the work on the page, and uploads still succeed. The test now skips only when the feature is missing.

**Watch for:** check this on a real Mac or iPhone. It is step 2 of the [device checklist](./device-checklist.md).
