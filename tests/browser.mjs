// Shared helpers for anything that drives the real app in a browser.
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

/** Serves the production build, with its security headers. Run `npm run build` first. */
export { startServer as serve } from '../scripts/serve.mjs';

/** BROWSER picks the engine. Chromium means the installed Edge or Chrome, which needs no download. */
export async function launch() {
  const name = process.env.BROWSER ?? 'chromium';
  const engine = { chromium, firefox, webkit }[name];
  const installed = process.platform === 'win32' ? 'msedge' : 'chrome'; // GitHub's machines include Chrome
  const browser = await engine.launch(name === 'chromium' ? { channel: installed } : {});
  return { browser, close: () => browser.close() };
}

export const fixture = (name) => fileURLToPath(new URL(`fixtures/${name}.png`, import.meta.url));

const revision = (page) => page.evaluate(() => Number(document.querySelector('canvas[data-engine]')?.dataset.revision ?? 0));

/** Opens the app and waits until the garment is on screen. */
export async function openApp(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => Number(document.querySelector('canvas[data-engine]')?.dataset.revision) > 0, null, { timeout: 60_000 });
}

/** Uploads through the real file input and waits until the garment shows the result. */
export async function upload(page, file, input = 0) {
  const before = await revision(page);
  await page.locator('input[type=file]').nth(input).setInputFiles(file);
  await page.waitForFunction((n) => Number(document.querySelector('canvas[data-engine]')?.dataset.revision) > n, before, { timeout: 60_000 });
}

export async function goTo(page, view) {
  await page.getByRole('button', { name: new RegExp(`^${view}$`, 'i') }).click();
  await page.waitForTimeout(700); // outlasts the camera move and damping
}

/** The viewer's own pixels, without the interface on top. */
export const snapshot = (page) => page.evaluate(() => document.querySelector('canvas[data-engine]').toDataURL('image/png'));
