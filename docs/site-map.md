# Mock.er site map

Mock.er is a **single-page app**. There is one page, and everything happens on it.

## Routes

| Route | What it is | Rendering |
|---|---|---|
| `/` | The editor | Static page; the 3D viewer loads in the browser only |
| Any other path | Next.js default "not found" page | Static |

There are no API routes, dynamic routes, sign-in, or redirects.

## The editor

```
/
├── Wordmark                    top left
├── Derived-back badge          top centre, only when the back is in view
├── 3D viewer                   full screen, drag to orbit, scroll to zoom
├── Control panel               bottom left
│   ├── Upload / replace artwork
│   ├── Warnings
│   ├── Wrap garment | Place graphic
│   │   └── X, Y, Scale         graphic mode only
│   ├── Base colour, RGB | CMYK
│   └── Side panel colour, reset
└── View bar                    bottom centre
    ├── Front | 3/4 | Right | Back | Left
    └── Export PNG
```

## States

| State | How you get there | What shows |
|---|---|---|
| Empty | First load | Plain dark jersey, upload area, view bar |
| Processing | A file is chosen | "Processing…" in the upload area |
| Wrapped | Upload finishes | Artwork on the jersey, all controls |
| Graphic | "Place graphic" is selected | Adds position and scale sliders |
| Back in view | Camera passes 120° from the front | Derived-back badge |
| Warning | Poor cut-out, or shading detected | Message under the upload area; artwork still shows |
| Error | The file cannot be read | Message under the upload area; earlier artwork stays |

Refreshing the page always returns to Empty, because nothing is saved.

## User flow

```mermaid
flowchart LR
  A[Open the page] --> B[Upload artwork]
  B --> C[Check the wrap]
  C -->|Logo only| D[Place graphic, adjust]
  C --> E[Change side colour]
  D --> E
  E --> F[Pick an angle]
  F --> G[Export PNG]
  G --> F
```

## Files the browser requests

| Path | Status |
|---|---|
| `/jersey.glb` | Optional model. Returns 404 on `dev` because no file is included, and the generated mesh is used |
| `/favicon.ico` | Next.js default |
| `/file.svg`, `/globe.svg`, `/next.svg`, `/vercel.svg`, `/window.svg` | Unused starter files, safe to delete |

Nothing is requested from other sites. Fonts are bundled at build time.

## Planned pages

None. PRD §7 asks for minimal chrome because "the viewer is the product". A new feature should be a control or a mode in the editor before it becomes a page.
