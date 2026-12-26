# Device checklist

What automated tests cannot confirm. **Nothing here has been done yet.** About 15 minutes per device.

## Already tested automatically

The full flow passes in Edge 159, Firefox 162, and WebKit 27.2 (the engine behind Safari), all on one Windows laptop. The one exception is the freeze test, which cannot run in WebKit on Windows. Flat colours in the exports were identical in all three.

That is not the same as real devices. Safari on a Mac or iPhone uses different graphics hardware, and the phone tests only imitated a phone.

## Devices

| Device | Tested by | Date | Result |
|---|---|---|---|
| Safari on a Mac | | | |
| Safari on an iPhone | | | |
| Chrome on a mid-range Android phone | | | |
| Firefox on Windows | | | |

## Steps

Use the same design on every device.

1. [ ] Open the app. The blank jersey appears within a few seconds.
2. [ ] Upload a design. On a phone, choose it from Photos. The page does not freeze while it works. **Safari matters most here**, because the freeze fix could not be tested in its engine.
3. [ ] The preview shows a clean cut-out.
4. [ ] Drag the jersey. It follows smoothly, and the page does not scroll.
5. [ ] On a phone, pinch to zoom. Only the jersey zooms.
6. [ ] Press each view button. The camera glides and the right button is marked.
7. [ ] In Back view, the "Derived back" label shows.
8. [ ] Drag through the colour picker. The jersey keeps up.
9. [ ] Export Front and Back. **On an iPhone, check that the image is saved and where it goes.**
10. [ ] Open both exports. Back has the caption and Front does not.
11. [ ] On a phone, turn it sideways. Nothing is cut off.
12. [ ] In Firefox, press Tab until the upload box is outlined, then Enter. A file picker opens.

## Afterwards

- [ ] Put the Front exports from every device side by side. The colours match.
- [ ] Do the whole flow once with a screen reader: VoiceOver (Mac, iPhone), TalkBack (Android), or NVDA (Windows).
- [ ] Add anything that failed to [problems.md](./problems.md).
