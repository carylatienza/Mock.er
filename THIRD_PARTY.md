# Third-party files

## Garment model: `public/jersey.glb`

**Not cleared for release.**

| | |
|---|---|
| Copied from | `models/shirt.glb` in [mini-jersey-studio](https://github.com/FrancescoCastaldi/mini-jersey-studio) |
| That project's licence | MIT, for its code |
| Who made the model | Unknown. The file is named `T_Shirt_male` inside and lists no author, and the project does not credit one |

The MIT licence only covers the model if the project's owner had the right to share it. Until that is confirmed, use the model for development and private tests only. The message to send and a brief for a replacement are in [garment-licence.md](./docs/garment-licence.md).

**If it cannot be confirmed:**

1. Delete `public/jersey.glb`. Mock.er then uses the garment it generates in code, which has no licence question.
2. Run `npm run build && npm run brand`, because the sharing image shows the model.
3. Replace the screenshots in `docs/images/`.

## Packages in the app

| Package | Licence |
|---|---|
| next, react, react-dom | MIT |
| three, three-stdlib | MIT |
| @react-three/fiber, @react-three/drei | MIT |

These bring in smaller packages of their own. Development tools are listed in `package.json` and are not part of the finished app.

## Fonts

Geist and Geist Mono, under the SIL Open Font License 1.1. They are downloaded when the app is built and served with it.

## This repository

Mock.er itself has no licence yet, so others may read the code but not reuse it. That is a decision for its owners.
