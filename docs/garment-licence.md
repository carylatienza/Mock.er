# Clearing the garment model

`public/jersey.glb` cannot be in a public release until someone confirms who made it. Background is in [THIRD_PARTY.md](../THIRD_PARTY.md). **Status: message not sent yet.**

## Message to the project it came from

Open an issue on [mini-jersey-studio](https://github.com/FrancescoCastaldi/mini-jersey-studio/issues):

> Hi, thanks for sharing this project. I would like to use `models/shirt.glb` in a browser app, where every visitor downloads the file.
>
> Did you make the model yourself? If not, could you share where it came from and its licence? If you did, does the MIT licence cover the model too, including commercial use and hosting the file publicly?

Set a deadline of two weeks. No clear answer means replacing the model.

## Brief for a replacement

| | |
|---|---|
| Garment | Sleeveless basketball jersey, regular fit, on an invisible body |
| Pose | Straight, facing +Z, light natural folds |
| Format | One `.glb`, one mesh, under 50,000 triangles |
| Seams | Side seams and armholes clean enough to cut along a straight line |
| Not needed | UVs, textures, or materials. The app replaces them |
| Rights | Commercial use, public hosting of the raw file, and changes, in writing |

SPEC.md once estimated about $150.

## Fitting a new model

1. Save it as `public/jersey.glb` and run `node scripts/slim-model.mjs`.
2. Measure the armholes, armpits, and side seams, and update `TEE` in `src/lib/panels.ts`.
3. Run `npm test`, then `npm run shots`, and look at the sheet.
4. Record the author and licence in `THIRD_PARTY.md`.
