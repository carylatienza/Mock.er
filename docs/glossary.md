# Mock.er glossary

The words this project uses, and the ones to avoid. Use these terms in code, docs, and the interface.

## The garment

**Jersey**:
The 3D garment a design is shown on, without a body inside it.
_Avoid_: shirt, model, mockup

**Panel**:
One of the four surfaces a jersey is divided into: Front, Back, Side L, and Side R.
_Avoid_: face, section, part

**Side L / Side R**:
The side panels as seen by someone facing the front of the jersey, not the wearer's own left and right.
_Avoid_: left side, right side (without saying whose)

**Sleeve**:
The short tube at each shoulder. It belongs to its side panel and takes that panel's colour.

**Seam**:
The line where two panels meet.
_Avoid_: edge, border

**Neckline**:
The top edge of the garment at the neck.
_Avoid_: collar (a collar is a separate piece this jersey does not have)

**Hem**:
The bottom edge of the garment.

**Yoke**:
The upper part of the front, from the neckline to where the design stops following the neck's curve.

## The design

**Artwork**:
The image a designer uploads.
_Avoid_: design file, texture, asset

**Flat artwork**:
Artwork with no lighting, folds, or shadows in it. The product expects this.

**Baked shading**:
Lighting or shadows already painted into the artwork. The jersey is then lit twice and looks muddy.
_Avoid_: pre-lit, rendered artwork

**Base colour**:
The most common colour in the garment area of the artwork.
_Avoid_: main colour, average colour (it is not an average)

**Side colour**:
The colour of the side panels: the base colour, unless the designer picks another.
_Avoid_: accent colour

**Graphic**:
Artwork that is only a logo or crest, not a whole jersey.
_Avoid_: decal, sticker

## Preparing and placing

**Isolate**:
To separate the garment in the artwork from its background.
_Avoid_: crop, segment (in the interface)

**Cut-out**:
The result of isolating: the garment without its background. In code this is the **mask**.

**Coverage**:
How much of the image the cut-out fills.

**Silhouette**:
The outline of the garment in the artwork.

**Wrap**:
To fit whole-jersey artwork to the front panel so its neckline, hem, and seams land on the jersey's own.
_Avoid_: paste, map, project

**Place as graphic**:
To put a graphic on the front panel at its own proportions, then adjust it by hand.

**Nudge**:
A manual change to a graphic's position or size.

## The back

**Derived back**:
A back made from the base colour and carried-over stripes because the designer uploaded only a front. It must always be labelled.
_Avoid_: generated back, AI back, auto back

**Carry-over**:
Stripes at the sides of the front continuing onto the derived back.

## Viewing and delivering

**Orbit**:
To rotate the view around the jersey by dragging.

**Preset**:
A fixed viewing angle: Front, 3/4, Right, Back, or Left.

**Export**:
The PNG a designer downloads. It is the client-facing deliverable.
_Avoid_: screenshot, render, save

**Client-ready**:
Good enough that a designer would send it to a client unchanged. This is the bar for v1.

## Texture terms

**Texture**:
The single image wrapped around the whole jersey, holding all four panels.
_Avoid_: artwork (which is only the upload)

**UV contract**:
The fixed agreement on which part of the texture belongs to which panel.

**Generated mesh**:
The jersey shape built by code, used when no garment file is available.
_Avoid_: procedural jersey, placeholder

**Garment file**:
A jersey shape supplied as a 3D file, used instead of the generated mesh.

## Easily confused

- **Artwork, texture, export.** Artwork goes in, the texture goes around the jersey, and the export comes out.
- **Derived and generated.** The back is *derived* from the artwork. Only the mesh is *generated*. Saying "generated back" suggests AI, which Mock.er does not use.
- **Wrap and place.** Wrap is for whole jerseys. Place is for logos.
