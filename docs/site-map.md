# Mock.er site map

Mock.er is a **single-page app**. There is one page, and everything happens on it.

## Routes

| Route | What it is |
|---|---|
| `/` | The editor |
| Any other path | "This page doesn't exist", with a link back |

If something breaks unexpectedly, "Something went wrong" appears with a Reload button. There is no API, sign-in, or redirect.

## The editor

```
/
├── Header
│   ├── Mock.er
│   └── Export PNG                  off until there is artwork
├── Controls                        left, or below the jersey on small screens
│   ├── Notices                     only when something needs attention
│   ├── Design
│   │   ├── Upload your design      becomes a preview of the cut-out
│   │   ├── Add the back            optional, appears after the front
│   │   └── Try a sample            only while empty
│   ├── Placement                   after upload
│   │   ├── Full jersey | Logo on chest
│   │   └── Left to right, Up and down, Size, Reset     logo only
│   └── Colour                      after upload
│       ├── Base colour, with hex and approximate CMYK
│       └── Sides and sleeves: Match base, four presets, any colour
└── Preview
    ├── Derived-back label          whenever a guessed back is in view
    ├── Jersey                      drag to turn, scroll or pinch to zoom
    └── Front | 3/4 | Right | Back | Left
```

## States

| State | How you get there | What shows |
|---|---|---|
| Loading | First second or so | "Loading the jersey…", only if it is slow |
| Empty | First load | Blank jersey, headline, upload, sample |
| Dragging | A file is held over the window | "Drop to put it on the jersey" |
| Working | A file is chosen | "Mapping your artwork…" |
| Loaded | Upload finishes | Artwork on the jersey, all controls |
| Logo | "Logo on chest" is selected | Position and size sliders |
| Guessed back in view | Camera passes 45° from the front | Derived-back label |
| Notice | Poor cut-out, a logo in jersey mode, or shading | The cause and a next step; artwork still shows |
| Error | The file cannot be read | A notice; earlier artwork stays |
| No 3D | The browser has no WebGL 2 | An explanation in place of the jersey |

Refreshing the page always returns to Empty, because nothing is saved.

## User flow

```mermaid
flowchart LR
  A[Open the page] --> B[Upload the front]
  B --> C[Check the cut-out and the jersey]
  C -->|Logo only| D[Logo on chest, adjust]
  C --> E[Change side colour]
  D --> E
  C -->|Has a back design| K[Add the back]
  K --> F
  E --> F[Pick an angle]
  F --> G[Export PNG]
  G --> F
```

## What the browser requests

The page, its scripts, styles, and fonts, the garment model (`/jersey.glb`), and the icons. All come from the same address. The security headers make the browser refuse any other, and tests check both.

## Planned pages

None. PRD §7 asks for minimal chrome because "the viewer is the product". A new feature should be a control or a mode in the editor before it becomes a page.
