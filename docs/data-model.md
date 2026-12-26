# Mock.er data model

**There is no database.** Everything lives in browser memory and is gone on refresh. No cookies, local storage, accounts, or uploads to a server. This is a locked decision (PRD §3).

This document describes the in-memory data, the texture layout every module relies on, and the rules that keep them consistent.

## How data flows

```mermaid
flowchart LR
  F[Uploaded file] --> I[ImageData<br/>max 1400 px]
  I --> M[Mask]
  I --> B[Base colour]
  M --> B
  I --> C[CompositeOpts]
  M --> C
  B --> C
  U[Mode, nudge,<br/>side colour] --> C
  C --> T[Texture atlas<br/>2048 x 2048]
  T --> G[Jersey mesh]
  G --> P[PNG<br/>1600 x 1600]
```

## Editor state

Held in `src/app/page.tsx`. This is the only application state.

| Field | Type | Starts as | On new upload |
|---|---|---|---|
| `image` | `ImageData \| null` | `null` | Replaced |
| `mask` | `Mask \| null` | `null` | Replaced |
| `baseColor` | `RGB` | `[46, 50, 58]` | Recalculated |
| `sideOverride` | `RGB \| null` | `null` | Cleared |
| `mode` | `'wrap' \| 'graphic'` | `'wrap'` | Kept |
| `nudge` | `Nudge` | `{ x: 0, y: 0, scale: 1 }` | Kept (see audit A-20) |
| `readout` | `'rgb' \| 'cmyk'` | `'rgb'` | Kept |
| `warnings` | `string[]` | `[]` | Replaced |
| `backVisible` | `boolean` | `false` | Set by the camera |
| `busy` | `boolean` | `false` | True while processing |

If a file cannot be read, only `warnings` changes and the previous artwork stays.

## Types

### `RGB` · `src/lib/color.ts`

`[number, number, number]`, each 0 to 255. Hex and CMYK are display formats calculated from it and never stored.

### `Mask` · `src/lib/segment.ts`

Which pixels belong to the garment.

| Field | Type | Meaning |
|---|---|---|
| `width`, `height` | `number` | Same size as the image |
| `alpha` | `Uint8Array` | One value per pixel, 255 = garment |
| `bbox` | `{ minX, minY, maxX, maxY }` | Bounds; `maxX` is `-1` when empty |
| `coverage` | `number` | Garment share of the frame, 0 to 1 |

### `Silhouette` · `src/lib/warp.ts`

The garment's top and bottom contour, built from a mask and discarded after the warp.

| Field | Type | Meaning |
|---|---|---|
| `topY`, `bottomY` | `Float32Array` | First and last garment row per column, `NaN` if none |
| `minX`, `maxX` | `number` | First and last garment column |

### `Nudge` · `src/components/Controls.tsx`

| Field | Range | Meaning |
|---|---|---|
| `x`, `y` | -1 to 1 | Offset in half-panel units |
| `scale` | 0.2 to 2 | Multiplier on the fitted size |

Used only in graphic mode.

### `CompositeOpts` · `src/lib/texture.ts`

Everything needed to draw the texture: `image`, `mask`, `mode`, `nudge`, `baseColor`, `sideOverride`. The same input always gives the same texture.

### `JerseyPanels` · `src/lib/jersey.ts`

The generated mesh: seven pieces, 12,128 triangles.

| Piece | Triangles | Texture area |
|---|---|---|
| `front` | 5,120 | Front |
| `back` | 2,560 | Back |
| `sideL`, `sideR` | 1,600 each | Side L, Side R |
| `sleeveL`, `sleeveR` | 576 each | Shared with the matching side |
| `hem` | 96 | One flat point in Side L |

Left and right are as seen by someone facing the front of the jersey.

### `LoadedJersey` · `src/lib/loadMesh.ts`

The result of loading `public/jersey.glb`: `geometry`, `meshes` (how many the file held), and `triangles`. It is `null` when the file is missing, and the generated mesh is used instead.

### `Preset` · `src/lib/presets.ts`

Camera angle in degrees: `front` 0, `3/4` 35, `right` 90, `back` 180, `left` -90.

## UV contract

The agreement between the mesh and the texture. **Locked:** changing it means changing `jersey.ts`, `loadMesh.ts`, and `texture.ts` together.

| Panel | UV area | Canvas area (px) | Angle around the body |
|---|---|---|---|
| Front | u 0 to 0.5, v 0.5 to 1 | x 0 to 1024, y 0 to 1024 | -90° to 90° |
| Back | u 0.5 to 1, v 0.5 to 1 | x 1024 to 2048, y 0 to 1024 | 140° to 220° |
| Side L | u 0 to 0.5, v 0 to 0.5 | x 0 to 1024, y 1024 to 2048 | 220° to 270° |
| Side R | u 0.5 to 1, v 0 to 0.5 | x 1024 to 2048, y 1024 to 2048 | 90° to 140° |

In every area, the top edge is the garment's top edge and the bottom edge is the hem. Each panel fills its area completely.

## Rules

| Rule | Holds today? |
|---|---|
| `mask` is always the same size as `image` | Yes |
| The side colour is `sideOverride`, or `baseColor` if there is none | Yes |
| The back is filled from `baseColor` | **No**, it follows the side colour (A-11) |
| A level line in the artwork is level on the mesh | **No** (A-02) |
| Wrapping needs at least 10% coverage | Yes, but there is no upper check (A-10) |
| Loaded models have their own UVs replaced | Yes |

## Output

| Field | Value |
|---|---|
| Format | PNG, 1600×1600, transparent background |
| Filename | `mocker-<timestamp>.png` |
| Metadata | None. The file does not record that a back is derived (A-01) |

## Memory

| Item | Size |
|---|---|
| Uploaded image, at most 1400×1400 | 7.8 MB |
| Mask at that size | 2 MB |
| Texture atlas, 2048×2048 | 16.8 MB, plus a copy on the GPU |

## If saving is ever added

Accounts and storage are out of scope for v1. If that changes, save the inputs (original file, mode, nudge, side colour) and rebuild everything else. The mask, base colour, and texture are all calculated from those.
