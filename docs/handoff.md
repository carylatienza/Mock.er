# Mock.er handoff

**Last updated:** 2026-12-26 · **Describes:** `dev` at `0125fd6`

Read this first. It covers where the project stands and what to do next.

## In one minute

Mock.er turns flat jersey artwork into a 3D jersey you can rotate and export as a PNG. It runs entirely in the browser, with no backend.

**The full flow works. The render is not good enough yet**, and that is the one thing the product depends on. The first look failed the team's own eye test in August, and the December audit found why it still falls short.

The most promising next step: `main` has a 3D model that looks much better than the mesh `dev` generates, and it already works with `dev`'s loader.

## Do this next

1. **Save the light-themed editor.** It exists only as uncommitted files on one computer.
2. **Fix the project basics:** the `test` script, the Next.js security update, and CI.
3. **Bring `main`'s model into `dev`** and fix the three render bugs (A-02, A-03, A-04).
4. **Show real designs to a real designer.** Decide whether to continue from their answer.

Details are in the [build plan](./build-plan.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

| Check | Command | Today |
|---|---|---|
| Build | `npm run build` | Passes |
| Lint | `npm run lint` | Passes |
| Tests | `node --test "src/lib/**/*.test.ts"` | 4 of 4 pass |
| Typecheck | `npx next typegen && npx tsc --noEmit` | Passes |

Do not rely on `npm test`; it fails on Node 24 (A-09).

To try a real model, save one as `public/jersey.glb` and reload. From a clone that has `main`:

```bash
git show origin/main:public/models/jersey.glb > public/jersey.glb
```

In PowerShell 5.1, `>` corrupts binary files, so use Git Bash. Confirm the model's licence before committing it.

## Branches

| Branch | State |
|---|---|
| `dev` | The one to build on. Same commit as `v1-jersey-wrap` |
| `v1-jersey-wrap` | Where `dev`'s work was done |
| `main` | Older, separate version. Useful for its model file |
| `yasmnngls/project-docs` | These documents |

## Where things are

| Path | Job |
|---|---|
| `src/app/page.tsx` | All state, and the upload flow |
| `src/components/Viewer.tsx` | 3D scene, camera, lighting, export |
| `src/components/Controls.tsx` | All interface controls |
| `src/lib/segment.ts` | Finds the garment in the image |
| `src/lib/warp.ts` | Fits the artwork to the front panel |
| `src/lib/texture.ts` | Draws all four panels into one texture |
| `src/lib/jersey.ts` | Generates the fallback mesh |
| `src/lib/loadMesh.ts` | Loads a real model |
| `src/lib/color.ts`, `presets.ts` | Colour helpers, camera angles |

## Things that will trip you up

- **The UV contract is shared by three files.** Changing it in one breaks the others silently. See [data-model.md](./data-model.md).
- **Passing tests do not mean a good render.** The warp test passes while the chest band is visibly bent. Always look in a browser.
- **`preserveDrawingBuffer` must stay on**, or exports come out blank.
- **Do not use drei's `<Environment preset>`.** It downloads files from a CDN at runtime.
- **Next.js 16 differs from most tutorials.** Read the guides in `node_modules/next/dist/docs/`, as `AGENTS.md` says.
- **`next dev` rewrites part of `AGENTS.md`.** Put your own rules outside the marked block.
- **SPEC.md is slightly out of date** about the mesh (A-19). The PRD is current.

## Do not change without asking

These are settled, with reasons in [SPEC.md](./SPEC.md):

- No generative AI in the render
- No backend, accounts, or database
- The derived back is always labelled
- No Pantone colours
- One garment for v1

## Waiting on a decision

| Question | Recommendation |
|---|---|
| Is `dev` the base? | Yes |
| Is a T-shirt shape acceptable for v1? | Yes, for the designer test |
| Should exports carry a derived-back caption? | Yes |
| Light or dark interface? | Light |

## Documents

| Document | Answers |
|---|---|
| [PRD.md](./PRD.md) | What are we building, and why? |
| [SPEC.md](./SPEC.md) | Why was it decided this way? |
| [audit.md](./audit.md) | What is wrong today? |
| [build-plan.md](./build-plan.md) | What happens next, in what order? |
| [build-log.md](./build-log.md) | What has already happened? |
| [design-plan.md](./design-plan.md) | What should it look like? |
| [data-model.md](./data-model.md) | What data exists, and what are the rules? |
| [site-map.md](./site-map.md) | What screens and states are there? |
| [AI-Architecture.md](./AI-Architecture.md) | Where is AI allowed? |
| [glossary.md](./glossary.md) | What do our words mean? |

## Before you hand off again

Add an entry to the build log, then update the date, commit, "Do this next", and "Waiting on a decision" here.
