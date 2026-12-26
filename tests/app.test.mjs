// Drives the built app in a real browser. Run `npm run build` first, then `npm run test:app`.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fixture, goTo, launch, openApp, serve, upload } from './browser.mjs';
import { readFileSync } from 'node:fs';
import { parseHeaders } from '../scripts/serve.mjs';
import { readPng } from './png.mjs';

let server, browser, close, page;
const requests = [], errors = [];

before(async () => {
  server = await serve();
  ({ browser, close } = await launch());
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  page = await context.newPage();
  page.on('request', (r) => requests.push(r.url()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); // includes anything the security headers block
});
after(async () => {
  await close?.();
  server?.stop();
});

async function exportView(view) {
  await goTo(page, view);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /export/i }).click()]);
  if (process.env.KEEP) await download.saveAs(`.shots/${download.suggestedFilename()}`);
  return { name: download.suggestedFilename(), png: readPng(await download.path()) };
}

const pixel = ({ data, width }, x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
/** The caption's pill is the only thing that ever reaches this corner. */
const hasCaption = (png) => pixel(png, 66, 1522).join() === '255,255,255,255';

/** Bounds and per-column middles of the pixels that match. */
function find(png, matches) {
  let minX = Infinity, maxX = -1, minY = Infinity, maxY = -1;
  const columns = new Map();
  for (let y = 0, i = 0; y < png.height; y++) for (let x = 0; x < png.width; x++, i += 4) {
    if (png.data[i + 3] < 255 || !matches(png.data[i], png.data[i + 1], png.data[i + 2])) continue;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    const c = columns.get(x) ?? [0, 0];
    columns.set(x, [c[0] + y, c[1] + 1]);
  }
  return { w: maxX - minX + 1, h: maxY - minY + 1, middles: [...columns.values()].map(([sum, n]) => sum / n) };
}

test('exports are 1600 px, named by view, and captioned only when the back is a guess', async () => {
  await openApp(page, server.url);
  await upload(page, fixture('tank'));
  for (const [view, name, captioned] of [
    ['Front', 'mocker-front.png', false],
    ['3/4', 'mocker-3-4.png', false],
    ['Right', 'mocker-right-derived.png', true],
    ['Back', 'mocker-back-derived.png', true],
    ['Left', 'mocker-left-derived.png', true],
  ]) {
    const out = await exportView(view);
    assert.equal(out.name, name);
    assert.deepEqual([out.png.width, out.png.height], [1600, 1600]);
    assert.equal(hasCaption(out.png), captioned, `${view} caption`);
    assert.ok(pixel(out.png, 800, 800)[3] === 255, `${view} is blank`);
    assert.equal(pixel(out.png, 5, 5)[3], 0, 'the background stays transparent');
  }
});

test('a real back removes the caption', async () => {
  await upload(page, fixture('back'), 1);
  const out = await exportView('Back');
  assert.equal(out.name, 'mocker-back.png');
  assert.ok(!hasCaption(out.png));
});

test('in the export, a circle is round and a level line is level', async () => {
  await openApp(page, server.url);
  await upload(page, fixture('target'));
  const { png } = await exportView('Front');
  const circle = find(png, (r, g, b) => r > 150 && b > 150 && g < 90);
  assert.ok(Math.abs(circle.w / circle.h - 1) < 0.05, `the circle is ${circle.w} x ${circle.h}`);
  const line = find(png, (r, g, b) => g > 150 && b > 150 && r < 170 && g - r > 40);
  const spread = Math.max(...line.middles) - Math.min(...line.middles);
  assert.ok(line.w > 400 && spread < 1600 * 0.01, `the line moves ${spread.toFixed(1)} px over ${line.w} px`);
});

test('a file that is not an image is reported and changes nothing', async () => {
  await page.locator('input[type=file]').first().setInputFiles(fixture('corrupt'));
  await page.getByText('We couldn’t open that file.').waitFor();
});

test('nothing leaves the site, and nothing crashes', () => {
  const outside = requests.filter((url) => !url.startsWith(server.url) && !/^(blob|data):/.test(url));
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
});

test('the browser itself refuses to send anything elsewhere', async () => {
  const blocked = await page.evaluate(() => new Promise((resolve) => {
    addEventListener('securitypolicyviolation', (e) => resolve(e.effectiveDirective));
    fetch('https://example.com', { method: 'POST', body: 'artwork' }).then(() => resolve('sent'), () => {});
  }));
  assert.equal(blocked, 'connect-src');
});

test('every host gets the same security headers', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const vercel = JSON.parse(read('../vercel.json')).headers.map(({ source, headers }) =>
    [source.replace('(.*)', '*'), Object.fromEntries(headers.map((h) => [h.key, h.value]))]);
  assert.deepEqual(vercel, parseHeaders(read('../public/_headers')));
});

test('a wrong address gets a page that leads back', async () => {
  const response = await page.goto(`${server.url}nothing-here`);
  assert.equal(response.status(), 404);
  await page.getByRole('link', { name: 'Open Mock.er' }).click();
  await page.getByText('Turn flat artwork into 3D.').waitFor();
});
