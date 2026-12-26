# Mock.er

Turn flat jersey artwork into a 3D jersey you can rotate and save as an image. For teamwear designers who need a quick, honest preview to show a client.

![The Mock.er editor on a desktop and a phone](docs/images/phase-3-interface.jpg)

Everything runs in the browser. There is no server, account, or tracking, and artwork never leaves the device.

## What it does

1. **Upload** a jersey design, on a transparent or plain background. The app cuts it out and shows you the result.
2. **See it in 3D.** The design is fitted to the front from shoulders to hem. For a logo, choose **Logo on chest** instead.
3. **Turn it** by dragging, or pick Front, 3/4, Right, Back, or Left.
4. **Export** the view as a 1600×1600 PNG with a transparent background.

If you only upload a front, the back is a guess: the base colour, plus any stripes and bands that clearly run round the body. Every export that shows a guessed back says so in the picture and in its file name. Upload the real back to remove the label.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run check` | Types, lint, unit tests, and build. Run it before every pull request |
| `npm run test:app` | Drives the built app in a real browser. Set `BROWSER=firefox` or `webkit` for others |
| `npm start` | Serves the finished build with its security headers |
| `npm run shots` | Saves every test design from every angle to `.shots/sheet.png` |
| `npm run shots:ui` | Saves every screen at three widths to `.shots/` |
| `npm run speed` | Measures page freezes and colour-drag smoothness |
| `npm run brand` | Redraws the icons and sharing image |

The browser tests use the Edge or Chrome already on your computer. For the others, run `npx playwright install firefox webkit` once.

## Put it online

`npm run build` creates plain files in `out/`, which any static host can serve.

- **Set `SITE_URL`** to the public address when building, or the sharing image will not show in chat apps.
- **Security headers** are ready in `public/_headers` (Cloudflare Pages, Netlify) and `vercel.json`. On another host, copy them from there.
- **Not yet cleared:** the garment model's licence is unproven. Read [THIRD_PARTY.md](THIRD_PARTY.md) before any public release.

## Learn more

Start with the [handoff](docs/handoff.md). It says where things stand, where the code is, and which document answers which question.
