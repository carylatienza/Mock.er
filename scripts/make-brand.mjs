// Draws the home-screen icon, the favicon, and the sharing image from src/app/icon.svg and the
// real app. Run `npm run build` first, then `npm run brand`, then build again.
import { readFile, writeFile } from 'node:fs/promises';
import { launch, openApp, serve } from '../tests/browser.mjs';

const app = new URL('../src/app/', import.meta.url);
const icon = await readFile(new URL('icon.svg', app), 'utf8');
const server = await serve();
const { browser, close } = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const draw = async (html, width, height) => {
    await page.setViewportSize({ width, height });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:100%;height:100%}</style>${html}`);
    return page.screenshot({ omitBackground: true });
  };

  // Phones round the corners themselves, so their icon is a full square.
  await writeFile(new URL('apple-icon.png', app), await draw(icon.replace('rx="7" ', ''), 180, 180));

  // An .ico file is a short header in front of a PNG.
  const png = await draw(icon, 32, 32);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = head[7] = 32;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  await writeFile(new URL('favicon.ico', app), Buffer.concat([head, png]));

  await page.setViewportSize({ width: 1200, height: 800 });
  await openApp(page, server.url);
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await page.getByTitle('Sample design').waitFor();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /export/i }).click()]);
  const jersey = (await readFile(await download.path())).toString('base64');
  await page.setViewportSize({ width: 1200, height: 630 });
  // Drawn over the running app, because that is where the font is loaded.
  await page.evaluate(({ jersey, font, icon }) => {
    const card = document.createElement('div');
    card.style.cssText = `position:fixed;inset:0;z-index:99;overflow:hidden;color:#171717;font-family:${font};background:radial-gradient(90% 120% at 72% 20%,#fff 0%,#f4f4f1 60%,#e6e6e1 100%)`;
    card.innerHTML = `<img src="data:image/png;base64,${jersey}" style="position:absolute;right:-90px;top:-110px;width:860px;height:860px;max-width:none">
      <div style="position:absolute;left:80px;top:72px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600"><span style="width:52px;height:52px;display:block">${icon}</span>Mock.er</div>
      <div style="position:absolute;left:80px;bottom:80px;width:560px"><p style="font-size:76px;line-height:1.04;font-weight:600;letter-spacing:-0.03em">Turn flat artwork into 3D.</p><p style="margin-top:22px;font-size:30px;line-height:1.35;color:#666">See your jersey design on a real garment, in your browser.</p></div>`;
    document.body.append(card);
    return card.querySelector('img').decode();
  }, { jersey, font, icon });
  await writeFile(new URL('opengraph-image.png', app), await page.screenshot());
  console.log('Saved the icons and the sharing image in src/app.');
} finally {
  await close();
  server.stop();
}
