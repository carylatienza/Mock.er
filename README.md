# Mock.er

Turn flat jersey artwork into a rotatable 3D mockup in the browser.

## Run

```bash
npm install
node scripts/generate-jersey-glb.mjs   # if public/models/jersey.glb is missing
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo flow

1. Open the app — empty state shows **Turn flat artwork into 3D**
2. Drop a transparent PNG jersey design
3. Artwork maps onto the 3D jersey front
4. Drag to orbit
5. Click **Side** — side panels use extracted base color
6. Click **Back** — **DERIVED BACK** label appears
7. Click **3/4**, then **Export PNG**

Everything runs client-side. No backend or auth.

## Stack

Next.js · React Three Fiber · Three.js · @react-three/drei

See [PRD.md](./PRD.md) and [SPEC.md](./SPEC.md).
