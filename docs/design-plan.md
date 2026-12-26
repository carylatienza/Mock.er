# Mock.er design plan

**Status: built, waiting for your review.** Phase 3 of the [build plan](./build-plan.md) follows this design. Run `npm run shots:ui` to see every state at three widths. Changes made while building are listed at the end.

## Principles

1. **The jersey is the interface.** Controls stay quiet and out of the way.
2. **Never hide a guess.** Anything the app made up, such as the back, says so on screen and in the export.
3. **Say what went wrong and what to do.** Warn without blocking.
4. **One obvious next step** in every state.

## Where we are

Two interfaces exist. Neither is complete.

| | Dark (`dev`) | Light (uncommitted local copy) |
|---|---|---|
| Layout | Floating panel and bar over a full-screen viewer | Header, fixed left sidebar, viewer in a frame |
| Empty state | Upload box in a corner | Headline, large upload area, sample artwork |
| Artwork preview | No | Yes, with name and size |
| Active view shown | No | Yes |
| Export before upload | Enabled | Disabled |
| Upload by keyboard | No | Yes |
| Wrap and graphic modes | Yes | No |
| CMYK readout | Yes | No |
| Side colour | Any colour | Four presets |
| Small screens | Controls overlap | Sidebar stays 268 px wide |

## Recommended direction

**Use the light layout with `dev`'s features and engine.**

- Its sidebar never covers the jersey, which removes most of the overlap problem.
- It already has the empty state, preview, and active states that `dev` lacks.
- A light stage is closer to how product shots are usually presented.

The dark version's strength is focus on the jersey, and dark kits get lost against it. If you prefer dark, keep the layout below and change only the colours.

## Layout

**Desktop, 1024 px and up**

```
┌──────────────────────────────────────────────────┐
│ Mock.er                  filename    Export PNG  │
├────────────┬─────────────────────────────────────┤
│ Design     │ [Derived back]                      │
│  preview   │                                     │
│  warnings  │                                     │
│ Placement  │               jersey                │
│  wrap/place│                                     │
│  sliders   │                                     │
│ Colour     │                                     │
│  base      │                                     │
│  sides     │    Front  3/4  Right  Back  Left    │
└────────────┴─────────────────────────────────────┘
```

**Below 1024 px:** the viewer sits on top at about 55% of the height, with controls in a scrolling sheet below. The view bar stays attached to the viewer, and Export stays in the header. Pull the camera back on narrow screens so the jersey is never cropped.

## Colours

From the light version, adjusted where contrast was too low.

| Role | Value | Notes |
|---|---|---|
| Background | `#f7f7f5` | |
| Surface | `#ffffff` | Sidebar, header |
| Border | `#e8e8e5` | Decorative only |
| Text | `#171717` | Also the main button |
| Secondary text | `#666666` | Was `#737373`, which falls just short on the background |
| Faint text | Remove | Was `#a3a3a3` at 2.5:1; use secondary text |
| Warning text | `#8a6500` | Was `#b58900` at 3.2:1 |
| Stage | `#ffffff` to `#edede9` | Soft radial gradient |

Define these once as theme variables in `globals.css` and use them by name. Neither version does this fully today.

The interface stays neutral so the only strong colour on screen is the jersey.

## Type

Geist for text and Geist Mono for numbers and hex codes. Both are already installed, but `globals.css` sets Arial on the page body, which needs removing.

| Use | Size |
|---|---|
| Empty-state headline | 34 px |
| Controls and body | 13 px |
| Labels and hints | 12 px, the minimum |

Today's interface goes down to 9 px.

## Components

| Component | Must do |
|---|---|
| Upload area | Be a real button, accept drops, and show hover, focus, dragging, and busy states |
| Artwork preview | Show the **cut-out**, not only the original, so a bad cut-out is obvious |
| Placement switch | Two options, announced as selected or not |
| Sliders | Name, value, arrow keys, and one reset |
| Side colour | "Match base" first, then the four presets, then any colour |
| Derived badge | Visible whenever any of the back is, and repeated in the export |
| View bar | Mark the active angle and clear it when the user drags |
| Export | Disabled until there is artwork |
| Warnings | An icon with text, the cause, a next step, and a dismiss button |

## Copy

| Moment | Text |
|---|---|
| Empty headline | Turn flat artwork into 3D. |
| Empty help | See your jersey design on a real garment. |
| Working | Mapping your artwork… |
| Bad cut-out | We couldn't separate the jersey from its background. Try a transparent PNG. |
| Baked shading | This image already has shadows, so it may look muddy. Flat artwork works best. |
| Unreadable file | We couldn't open that file. Try a PNG or JPG. |
| Derived badge | Derived back · guessed from the front |
| Export caption | Back derived from front artwork |

## Motion

- Move the camera between presets over about 300 ms instead of jumping.
- Fade the badge and warnings in quickly.
- Turn all of it off when the system asks for reduced motion.
- No automatic spinning.

## Accessibility checklist

- [x] The whole flow works by keyboard, with visible focus *(tested)*
- [x] All text reaches 4.5:1 *(tested in every state)*
- [ ] Warnings are announced to screen readers *(built, not yet tried with a real screen reader)*
- [x] The viewer has a text label naming the current view
- [x] Touch targets are at least 44 px on phones *(tested)*
- [x] Nothing depends on colour alone

## Decide before building

1. **Light or dark?** Recommended: light.
2. **Where does the export caption go?** Recommended: bottom left, small, only when the back is visible.
3. **Is the transparent export background intended?** It is what happens today, but no document says so. Recommended: keep it and add a white option later.

## What changed while building

| Planned | Built | Why |
|---|---|---|
| "Wrap" and "Graphic" | **Full jersey** and **Logo on chest** | Says what happens, with no jargon |
| Upload area in the sidebar and over the jersey | Sidebar only, plus drop anywhere | One clear next step, and the jersey stays visible |
| RGB or CMYK switch | Both shown together | One control fewer |
| Front preview only | Front and optional back, side by side on phones | The back can now be uploaded |
| Stacked layout below 1024 px | Same, but side by side on a phone held sideways | Stacking left the jersey too little height |
