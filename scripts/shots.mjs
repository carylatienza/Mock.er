// Renders every fixture from every angle through the real app and saves one contact sheet.
// Usage: npm run shots [-- fixture fixture ...]   Output: .shots/sheet.png
import { mkdir, writeFile } from 'node:fs/promises';
import { fixture, goTo, launch, openApp, serve, snapshot, upload } from '../tests/browser.mjs';

const VIEWS = ['Front', '3/4', 'Right', 'Back', 'Left'];
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['tank', 'tee', 'white', 'pattern', 'tank+back', 'logo', 'busy', 'chart'];
const out = new URL('../.shots/', import.meta.url);
await mkdir(out, { recursive: true });

const server = await serve();
const { browser, close } = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  let rows = '';
  for (const name of names) {
    await openApp(page, server.url);
    // "tank+back" uploads tank as the front and back as the back.
    const [front, back] = name.split('+');
    await upload(page, fixture(front));
    if (back) await upload(page, fixture(back), 1);
    if (name === 'logo') await page.getByRole('button', { name: /graphic/i }).click();
    rows += `<h2>${name}</h2>`;
    for (const view of VIEWS) {
      await goTo(page, view);
      const url = await snapshot(page);
      await writeFile(new URL(`${name}-${view.replace('/', '')}.png`, out), Buffer.from(url.split(',')[1], 'base64'));
      rows += `<img src="${url}" alt="${view}">`;
    }
  }
  const sheet = await browser.newPage({ viewport: { width: 1650, height: 900 } });
  await sheet.setContent(`<style>body{margin:8px;width:1630px;background:#ddd;font:14px sans-serif}h2{margin:6px 0 2px;font-size:14px}img{width:320px;height:320px;margin-right:4px;background:radial-gradient(#fff,#ededE9)}</style>${rows}`);
  await sheet.screenshot({ path: new URL('sheet.png', out).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  console.log('Saved .shots/sheet.png');
} finally {
  await close();
  server.stop();
}
