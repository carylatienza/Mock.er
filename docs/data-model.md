# Mock.er data model

**There is no database.** Everything lives in browser memory and is gone on refresh. No cookies, local storage, accounts, or uploads to a server. This is a locked decision (PRD §3).

This document describes the in-memory data, the texture layout every module relies on, and the rules that keep them consistent.

## How data flows

```mermaid
flowchart LR
  F[Uploaded file] --> I[Pixels<br/>max 1400 px]
  subgraph Worker [In the background]
    I --> M[Mask] --> C[Cut-out]
    M --> W[Wrapped front]
    M --> B[Base colour]
    W --> K[Derived back]
    B --> K
  end
  C --> A[Artwork]
  W --> A
  B --> A
  K --> A
  A --> T[Texture atlas<br/>2048 x 2048]
  U[Placement, nudge,<br/>side colour] --> T
  T --> G[Jersey mesh]
  G --> P[PNG<br/>1600 x 1600]
```

## Editor state

Held in `src/lib/useEditor.ts`. This is the only application state.

| Field | Type | Starts as | On a new front |
|---|---|---|---|
| `front` | `Upload \| null` | `null` | Replaced |
| `back` | `Upload \| null` | `null` | Kept |
| `side` | `RGB \| null` | `null` | Cleared |
| `mode` | `'wrap' \| 'graphic'` | `'wrap'` | Kept |
| `nudge` | `Nudge` | `{ x: 0, y: 0, scale: 1 }` | Reset |
| `raised` | `Notice[]` | `[]` | The front's notices are replaced |
| `busy` | `'front' \| 'back' \| null` | `null` | Set while working |

If a file cannot be read, only the notices change and the previous artwork stays. Uploads are numbered, so a slow one never replaces a newer one. Removing the front also removes the back.

The current view and whether the back is showing are read from the camera, in `Stage.tsx`.

## Types

### `RGB` · `src/lib/color.ts`

`[number, number, number]`, each 0 to 255. Hex and CMYK are display formats calculated from it and never stored.

### `Upload` · `src/lib/useEditor.ts`

One uploaded image: its `Artwork`, file `name`, and original `width` and `height`.

### `Artwork` · `src/lib/artwork.ts`

Everything worked out from one image. Calculated once, in the background.

| Field | Type | Meaning |
|---|---|---|
| `baseColor` | `RGB` | Most common colour in the garment |
| `notices` | `NoticeId[]` | Problems found, from `notices.ts` |
| `warped` | `ImageData \| null` | Fitted to the front panel. `null` if there is no outline to follow |
| `derived` | `ImageData \| null` | The guessed back, before any side colour |
| `aspect` | `number \| null` | Body width divided by height |
| `jersey` | `ImageData` | The cut-out, largest piece only |
| `logo` | `ImageData` | The cut-out, every piece |

### `Mask` · `src/lib/segment.ts`

Which pixels belong to the garment. Used while working, then discarded.

| Field | Type | Meaning |
|---|---|---|
| `width`, `height` | `number` | Same size as the image |
| `alpha` | `Uint8Array` | One value per pixel, 255 = garment. Largest piece only |
| `bbox` | `Box` | Bounds; `maxX` is `-1` when empty |
| `coverage` | `number` | Garment share of the frame, 0 to 1 |
| `border` | `number` | Share of the frame's edge that is garment. High means the background was not found |
| `pieces` | `{ alpha, bbox }` | The same for every piece, for logos |

### `Nudge` · `src/lib/texture.ts`

| Field | Range | Meaning |
|---|---|---|
| `x`, `y` | -1 to 1 | Offset in half-panel units |
| `scale` | 0.2 to 2 | Multiplier on the fitted size |

Used only in graphic mode.

### `CompositeOpts` · `src/lib/texture.ts`

Everything needed to draw the texture: `front`, `back`, `mode`, `nudge`, `baseColor`, `sideOverride`. The same input always gives the same texture. No `back` means it is derived.

### `JerseyPanels` · `src/lib/jersey.ts`

The generated mesh, used when there is no model file: five pieces, 11,488 triangles.

| Piece | Triangles | Texture area |
|---|---|---|
| `front`, `back` | 5,120 each | Front, Back |
| `sleeveL`, `sleeveR` | 576 each | Side L, Side R |
| `hem` | 96 | One flat point in Side L |

Left and right are as seen by someone facing the front of the jersey.

### `LoadedJersey` · `src/lib/loadMesh.ts`

The result of loading `public/jersey.glb`: `geometry`, `meshes` (how many the file held), and `triangles`. It is `null` when the file is missing, and the generated mesh is used instead.

### `Preset` · `src/lib/presets.ts`

Camera angle in degrees: `front` 0, `3/4` 35, `right` 90, `back` 180, `left` -90.

## UV contract

The agreement between the mesh and the texture. **Locked:** changing it means changing `panels.ts`, `jersey.ts`, `warp.ts`, and `texture.ts` together.

| Panel | UV area | Canvas area (px) | Covers |
|---|---|---|---|
| Front | u 0 to 0.5, v 0.5 to 1 | x 0 to 1024, y 0 to 1024 | Front half, side seam to side seam |
| Back | u 0.5 to 1, v 0.5 to 1 | x 1024 to 2048, y 0 to 1024 | Back half, side seam to side seam |
| Side L | u 0 to 0.5, v 0 to 0.5 | x 0 to 1024, y 1024 to 2048 | One sleeve |
| Side R | u 0.5 to 1, v 0 to 0.5 | x 1024 to 2048, y 1024 to 2048 | The other sleeve |

In every area, the top edge is the garment's top edge and the bottom edge is the hem. Side panels are painted onto the outer 18% of the back, below the armpit.

A second set of coordinates, `uv1`, places the fabric weave at the same scale everywhere.

## Rules

| Rule | Checked by |
|---|---|
| A level line in the artwork is level on the garment, within 0.5% of its height | Unit test, on both meshes |
| A circle on the chest is round, within 3% | Unit test |
| Every triangle belongs to one panel, and sleeves never show artwork | Unit test |
| The back always uses the base colour, never the side colour | Unit test |
| No letters reach a derived back | Unit test |
| An export showing a derived back carries the caption and `-derived` in its name | Browser test |
| Nothing is requested from another site | Browser test and security headers |

## Output

| Field | Value |
|---|---|
| Format | PNG, 1600×1600, transparent background |
| Filename | `mocker-<view>.png`, or `mocker-<view>-derived.png` |
| Caption | "Back derived from front artwork", when a derived back is visible (more than 45° from the front) |

## Memory

| Item | Size |
|---|---|
| Wrapped front, derived back | 4.2 MB each |
| Cut-outs, for an image of 1400×1400 | Up to 7.8 MB each, two per image |
| Texture atlas, 2048×2048 | 16.8 MB, plus a copy on the GPU |

The original pixels and the mask are freed when the background work ends.

## If saving is ever added

Accounts and storage are out of scope for v1. If that changes, save the inputs (original files, mode, nudge, side colour) and rebuild everything else. The mask, base colour, and texture are all calculated from those.
