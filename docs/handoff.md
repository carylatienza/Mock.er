# Mock.er handoff

**Last updated:** 2026-12-26 · **Describes:** `build/phase-5`

Read this first. It covers where the project stands and what to do next.

## In one minute

Mock.er turns flat jersey artwork into a 3D jersey you can rotate and export as a PNG. It runs entirely in the browser.

**The build is finished, and nothing is merged or released.** Phases 0 to 5 of the [build plan](./build-plan.md) are in six pull requests. What is left needs people: a review, designers' opinions, and a licence answer.

**The biggest open question is still whether designers find the render good enough to send to a client.** It has only been tried with made-up artwork.

## Do this next

| | Who | How |
|---|---|---|
| 1. Review the interface | Project owner | `npm run build && npm run shots:ui`, or just use the app |
| 2. Merge the six pull requests, in order | Repository admin | See below |
| 3. Send the garment licence message | Project owner | Ready to paste in [garment-licence.md](./garment-licence.md) |
| 4. Show it to 3 to 5 designers with real artwork | Project owner | Questions and score sheet in [designer-test.md](./designer-test.md) |
| 5. Try it on real phones and a Mac | Anyone | [device-checklist.md](./device-checklist.md), about 15 minutes each |
| 6. Pick a host and release | Project owner | Task 5.2 and 5.6 in the [build plan](./build-plan.md) |

Do not release publicly before 3 and 4 have good answers.

## Pull requests

Each one builds on the one before, so merge them in this order.

| PR | Branch | What it does |
|---|---|---|
| #1 | `build/phase-0` | Joins `dev` and `main`, security updates, CI |
| #2 | `build/phase-1` | A render without distortion, on a real garment shape |
| #3 | `build/phase-2` | Labelled exports, clear errors, optional back |
| #4 | `build/phase-3` | The light interface |
| #5 | `build/phase-4` | No freezing, smooth colours, more tests |
| #6 | `build/phase-5` | Static build, security headers, icons, documents |

Merge with **"Create a merge commit"**, not "Squash". After each merge, GitHub points the next pull request at `main` if the merged branch is deleted. Otherwise change its base to `main` by hand.

Afterwards, protect `main` so that CI must pass, and delete `dev`, `v1-jersey-wrap`, and the `build/` branches. Keep `archive/light-editor`: it is the only copy of the first light interface.

## Where things are

| Path | Job |
|---|---|
| `src/components/editor/` | The interface. `Editor.tsx` is the layout |
| `src/lib/useEditor.ts` | All state, and the upload flow |
| `src/components/Viewer.tsx` | 3D scene, camera, lighting, export |
| `src/lib/prepareArtwork.ts`, `artwork.worker.ts` | Runs image work in the background |
| `src/lib/artwork.ts` | The steps for one image, in order |
| `src/lib/segment.ts` | Cuts the garment out of the image |
| `src/lib/warp.ts`, `drape.ts` | Fits the artwork to the front panel |
| `src/lib/deriveBack.ts` | Guesses the back |
| `src/lib/panels.ts`, `loadMesh.ts` | Divides the garment model into panels |
| `src/lib/jersey.ts` | Generates the fallback garment |
| `src/lib/texture.ts` | Draws all panels into one texture |
| `src/lib/notices.ts` | Every warning, and when it shows |
| `tests/` | Browser tests, helpers, and made-up designs |

## Things that will trip you up

- **Passing tests do not mean a good render.** Run `npm run shots` and look.
- **The panel layout is shared.** `panels.ts`, `jersey.ts`, `warp.ts`, and `texture.ts` rely on it. See [data-model.md](./data-model.md).
- **The seam measurements belong to one model.** A new `jersey.glb` needs its own numbers in `panels.ts`.
- **Keep the jersey texture `NoColorSpace`.** sRGB looks the same and is six times slower.
- **Never load anything from another site.** The security headers block it, including drei's `<Environment preset>`.
- **Delete `out/` before building an older branch.** Only `build/phase-5` knows to skip it.
- **Next.js 16 differs from most tutorials.** Read the guides in `node_modules/next/dist/docs/`, as `AGENTS.md` says.
- **`next dev` rewrites part of `AGENTS.md`.** Put your own rules outside the marked block.

More, with causes and fixes, in [problems.md](./problems.md).

## Do not change without asking

These are settled, with reasons in [SPEC.md](./SPEC.md):

- No generative AI in the render
- No backend, accounts, or database
- A guessed back is always labelled, on screen and in the export
- No Pantone colours
- One garment for v1

## Waiting on a decision

| Question | Recommendation |
|---|---|
| Is a T-shirt shape acceptable for v1? | Let the designer test decide |
| Which host? | Cloudflare Pages. Vercel's free plan does not allow commercial use |
| May others reuse this code? The repository is public with no licence | Decide before release |
| Add a white-background export? | Later, if designers ask |

## Documents

| Document | Answers |
|---|---|
| [PRD.md](./PRD.md) | What are we building, and why? |
| [SPEC.md](./SPEC.md) | Why was it decided this way? |
| [build-plan.md](./build-plan.md) | What is the full plan? |
| [build-log.md](./build-log.md) | What has already happened? |
| [problems.md](./problems.md) | What went wrong, and how was it fixed? |
| [design-plan.md](./design-plan.md) | What should it look like? |
| [data-model.md](./data-model.md) | What data exists, and what are the rules? |
| [site-map.md](./site-map.md) | What screens and states are there? |
| [designer-test.md](./designer-test.md) | How do we find out if it is good enough? |
| [device-checklist.md](./device-checklist.md) | What must be checked by hand? |
| [garment-licence.md](./garment-licence.md) | How do we clear the model? |
| [audit.md](./audit.md) | What was wrong before Phase 0? |
| [AI-Architecture.md](./AI-Architecture.md) | Where is AI allowed? |
| [glossary.md](./glossary.md) | What do our words mean? |

## Before you hand off again

Add an entry to the build log, then update the date, branch, "Do this next", and "Waiting on a decision" here.
