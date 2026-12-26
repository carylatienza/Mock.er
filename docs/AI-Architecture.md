# Mock.er AI architecture

**Status: Mock.er has no AI in it today.** That is deliberate. This document records why, where AI could be added safely, and what must be true before it is.

Everything under "Proposed" is a design, not something that has been built.

## The rule

> AI may decide **which pixels are the garment**. It may never **draw** pixels.

Generative AI in the render path is ruled out (PRD §3) because it warps logos and numbers, which is fatal in a client proof. Finding the garment's outline is different: the result is a mask, and every visible pixel still comes from the designer's file.

## Today

Each step that could look like AI is ordinary, repeatable code:

| Step | Method | File |
|---|---|---|
| Find the garment | Transparency, or a flood-fill from the image border | `src/lib/segment.ts` |
| Pick the base colour | Most common colour | `src/lib/color.ts` |
| Detect baked shading | Count of distinct colours | `src/lib/color.ts` |
| Fit artwork to the jersey | Contour mapping | `src/lib/warp.ts` |
| Create the back | Base colour plus edge stripes | `src/lib/texture.ts` |

The known weak point is finding the garment. Flood-fill fails on busy or gradient backgrounds, and the app does not always notice (audit A-10).

## Proposed: background removal in the browser

### Where it fits

```mermaid
flowchart TD
  A[Upload] --> B{Transparent<br/>background?}
  B -- Yes --> M[Mask]
  B -- No --> C[Flood-fill]
  C --> D{Cut-out<br/>looks right?}
  D -- Yes --> M
  D -- No --> E[Offer: remove background]
  E -- Accepted --> F[ML model in a Web Worker]
  F --> M
  E -- Declined --> G[Warn, use graphic mode]
  M --> W[Existing wrap pipeline]
```

`segment()` already returns a `Mask`. A model only needs to return the same type, so nothing after it changes.

### Requirements

| Requirement | Why |
|---|---|
| Runs on the user's device | No backend, no cost per render, and artwork stays private |
| Model files served from our own site | The app makes no outside requests today; a CDN would break that |
| Downloaded only when the user accepts | Most uploads never need it |
| Runs in a Web Worker | Uploads already block the page for about 0.7 s (A-14) |
| Falls back to a warning | A slow or unsupported device must still work |
| Licence allows commercial use | See below |

[ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/) (`onnxruntime-web`) runs models in the browser and fits these requirements.

### Model options

Licences as stated on each project's page on 2026-12-26. Check again before adopting one.

| Model | Licence | Usable commercially? | Notes |
|---|---|---|---|
| [MODNet](https://github.com/ZHKKKe/MODNet) | Apache 2.0 | Yes | [Browser-ready version](https://huggingface.co/Xenova/modnet) exists. Made for portraits of people, so results on flat garments are unknown |
| [BiRefNet lite](https://huggingface.co/ZhengPeng7/BiRefNet_lite) | MIT | Yes | 44.4M parameters. Its page mentions no browser version, so it would need converting |
| [RMBG 1.4](https://huggingface.co/briaai/RMBG-1.4) and [2.0](https://huggingface.co/briaai/RMBG-2.0) | Non-commercial | **No**, without a paid agreement | A comment in `segment.ts` suggests this one. Do not use it as is |
| [IMG.LY background removal](https://github.com/imgly/background-removal-js) | AGPL 3.0 | Only under AGPL terms | Would likely require publishing the app's source |

**Recommendation:** test MODNet and BiRefNet lite on real uploads before choosing. Neither is proven on this kind of image.

### How to judge it

Build a set of about 30 real uploads with hand-drawn masks: plain, gradient, and busy backgrounds, plus white garments on white. A model is worth adding only if it:

1. beats flood-fill on busy and gradient backgrounds,
2. is no worse on plain ones, and
3. keeps the neckline and hem clean, because the wrap follows those edges.

Measure outline accuracy, download size, and time on an ordinary laptop. Set the pass marks before running the test.

### When to start

After v1 exit, and only if failed cut-outs turn out to be common. Fixing the missing warning (A-10) comes first and needs no AI.

## Considered and not planned

| Idea | Position |
|---|---|
| Generate the jersey image | Rejected. Warps logos and numbers |
| Generate the 3D model | Rejected. Ships baked textures and one automatic UV layout, which breaks the panel system (PRD §10) |
| Invent the back design | Rejected. The back must be derived openly, or uploaded |
| Remove baked shading | Open question in PRD §15. It would alter the designer's pixels, so it breaks the rule above unless the user approves the result |
| Chat or text features | None planned |

## AI in development

The project is built with coding agents, credited in commit messages. `AGENTS.md` holds agent instructions, and `next dev` rewrites part of it, so keep custom rules outside the marked block. Agents should read [handoff.md](./handoff.md) first, then the PRD.
