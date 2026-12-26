// Saves the interface in every state, on a desktop, a tablet, and a phone.
// Run `npm run build` first. Usage: npm run shots:ui   Output: .shots/ui-<state>-<width>.png
import { mkdir } from 'node:fs/promises';
import { fixture, goTo, launch, openApp, serve, upload } from '../tests/browser.mjs';

const SCREENS = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024, hasTouch: true, isMobile: true },
  { width: 390, height: 844, hasTouch: true, isMobile: true },
];
const STATES = {
  empty: async () => {},
  loaded: async (page) => upload(page, fixture('tank')),
  back: async (page) => {
    await upload(page, fixture('tank'));
    await goTo(page, 'Back');
  },
  'real-back': async (page) => {
    await upload(page, fixture('tank'));
    await upload(page, fixture('back'), 1);
    await goTo(page, 'Back');
  },
  warning: async (page) => upload(page, fixture('busy')),
  logo: async (page) => {
    await upload(page, fixture('logo'));
    await page.getByText('Logo on chest').click();
    await goTo(page, 'Front');
  },
  // The states a script cannot reach by using the app are faked at the browser's edge.
  dragging: async (page) => page.evaluate(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['x'], 'x.png', { type: 'image/png' }));
    dispatchEvent(new DragEvent('dragenter', { dataTransfer }));
  }),
  working: async (page) => {
    await page.evaluate(() => { window.createImageBitmap = () => new Promise(() => {}); });
    await page.locator('input[type=file]').first().setInputFiles(fixture('tank'));
  },
  'no-3d': async (page) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
      };
    });
    await page.reload();
    await page.getByText('This browser can’t show 3D.').waitFor();
  },
};

const only = process.argv.slice(2);
const out = new URL('../.shots/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
await mkdir(out, { recursive: true });
const server = await serve();
const { browser, close } = await launch();
try {
  for (const { width, height, hasTouch = false, isMobile = false } of SCREENS) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch, isMobile });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('page error:', e.message));
    page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
    for (const [name, reach] of Object.entries(STATES)) {
      if (only.length && !only.includes(name)) continue;
      await openApp(page, server.url);
      await reach(page);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}ui-${name}-${width}.png` });
    }
    await context.close();
  }
  console.log('Saved .shots/ui-*.png');
} finally {
  await close();
  server.stop();
}
