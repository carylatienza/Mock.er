// Shared helpers for anything that drives the real app in a browser.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));

/** BROWSER picks the engine. Chromium means the installed Edge or Chrome, which needs no download. */
export async function launch() {
  const name = process.env.BROWSER ?? 'chromium';
  const engine = { chromium, firefox, webkit }[name];
  const installed = process.platform === 'win32' ? 'msedge' : 'chrome'; // GitHub's machines include Chrome
  const browser = await engine.launch(name === 'chromium' ? { channel: installed } : {});
  return { browser, close: () => browser.close() };
}

/** Serves the production build. Run `npm run build` first. */
export async function serve(port = 4123) {
  const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
  const child = spawn(process.execPath, [next, 'start', '-p', String(port)], { cwd: root, stdio: 'ignore' });
  const url = `http://localhost:${port}/`;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error('The server stopped. Is the port free, and is the app built?');
    if (await fetch(url).then((r) => r.ok, () => false)) return { url, stop: () => child.kill() };
    await new Promise((r) => setTimeout(r, 200));
  }
  child.kill();
  throw new Error('The server did not start.');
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
