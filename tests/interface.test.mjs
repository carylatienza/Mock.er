// The interface in a real browser: keyboard, touch, small screens, and automated accessibility checks.
// Run `npm run build` first, then `npm run test:app`.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { fixture, goTo, launch, openApp, serve, snapshot, upload } from './browser.mjs';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const SIDEWAYS = { ...PHONE, viewport: { width: 844, height: 390 } };
const DESKTOP = { viewport: { width: 1280, height: 800 } };

let server, browser, close;
before(async () => {
  server = await serve();
  ({ browser, close } = await launch());
});
after(async () => {
  await close?.();
  server?.stop();
});

/** Opens the app in a fresh window, and closes it whatever happens. */
async function withPage(options, run) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Playwright only watches for file pickers once something listens. Starting that at the
  // same moment as the key press loses the race about two times in three.
  page.on('filechooser', () => {});
  try {
    await openApp(page, server.url);
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const pressed = (page) => page.locator('[aria-pressed=true]').allTextContents();

test('automated accessibility checks pass in every state', async () => {
  for (const [size, options] of Object.entries({ desktop: DESKTOP, phone: PHONE })) {
    await withPage(options, async (page) => {
      await page.addScriptTag({ path: axePath });
      const check = async (state) => {
        await page.waitForTimeout(300); // let fades finish, or their contrast is measured half-way
        const found = await page.evaluate(async () => (await window.axe.run()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`));
        assert.deepEqual(found, [], `${state} on ${size}`);
      };
      await check('empty');
      await upload(page, fixture('tank'));
      await check('loaded');
      await goTo(page, 'Back');
      await check('derived back');
      await page.getByText('Logo on chest').click();
      await check('logo');
      await upload(page, fixture('busy'));
      await check('warning');
    });
  }
});

test('the whole flow works by keyboard', async () => {
  await withPage(DESKTOP, async (page) => {
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '');
    const tabTo = async (name) => {
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        if (name.test(await focused())) return;
      }
      assert.fail(`Tab never reached ${name}`);
    };
    await tabTo(/upload your design/i);
    if (process.env.BROWSER === 'firefox') {
      // Playwright's Firefox never reports a file picker, even for a plain file input.
      // Check that the key press reaches the input with permission to open one.
      await page.evaluate(() => document.querySelector('input[type=file]').addEventListener('click', () => { window.allowed = navigator.userActivation.isActive; }));
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => window.allowed), true);
      await page.locator('input[type=file]').first().setInputFiles(fixture('tank'));
    } else {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
      await chooser.setFiles(fixture('tank'));
    }
    await page.getByRole('button', { name: 'Back', exact: true }).waitFor();
    assert.match(await focused(), /replace design/i, 'focus was lost when the artwork arrived');

    await tabTo(/^$/); // the placement radios have no text of their own
    await page.keyboard.press('ArrowRight');
    await tabTo(/left to right/i);
    await page.keyboard.press('ArrowRight');
    await page.getByText('1% right').waitFor();
    await tabTo(/^Back$/);
    await page.keyboard.press('Enter');
    await page.getByText('Derived back').waitFor();
    await page.getByRole('button', { name: /export/i }).focus();
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    assert.equal(download.suggestedFilename(), 'mocker-back-derived.png');
  });
});

test('on a phone, everything is big enough to tap and nothing scrolls the page', async () => {
  for (const options of [PHONE, SIDEWAYS]) await withPage(options, async (page) => {
    await upload(page, fixture('tank'));
    await page.getByText('Logo on chest').tap();
    await page.getByTitle('Clay').tap();
    await page.getByText('Match base').tap();
    const { small, header, scrolled } = await page.evaluate(() => ({
      small: [...document.querySelectorAll('button, label:has(input), input[type=range]')]
        .filter((el) => !el.querySelector('input[type=range]'))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(({ el, r }) => `${el.getAttribute('aria-label') ?? el.textContent} ${r.width.toFixed()}x${r.height.toFixed()}`),
      header: document.querySelector('header').getBoundingClientRect().top,
      scrolled: scrollY || document.documentElement.scrollWidth > innerWidth,
    }));
    assert.deepEqual(small, []);
    // The view bar must not sit on the jersey: look for solid pixels just above it.
    await goTo(page, 'Front');
    const covered = await page.evaluate(() => {
      const source = document.querySelector('canvas[data-engine]');
      const from = source.getBoundingClientRect(), bar = document.querySelector('[aria-label=View]').getBoundingClientRect();
      const c = document.createElement('canvas');
      c.width = source.width; c.height = source.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(source, 0, 0);
      const row = Math.round((bar.top - from.top) * (source.height / from.height));
      return ctx.getImageData(0, row, c.width, 1).data.some((v, i) => i % 4 === 3 && v > 250);
    });
    assert.ok(!covered, 'the view bar covers the hem');
    assert.equal(header, 0);
    assert.ok(!scrolled, 'the page itself scrolled');
  });
});

test('the jersey is never cropped, on any screen', async () => {
  for (const viewport of [{ width: 300, height: 900 }, { width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    await withPage({ viewport }, async (page) => {
      await upload(page, fixture('white'));
      for (const view of ['Front', 'Back']) {
        await goTo(page, view);
        await snapshot(page);
        const touching = await page.evaluate(async () => {
          const source = document.querySelector('canvas[data-engine]');
          const c = document.createElement('canvas');
          c.width = source.width; c.height = source.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(source, 0, 0);
          const { data } = ctx.getImageData(0, 0, c.width, c.height);
          let n = 0;
          for (let y = 0; y < c.height; y++) for (const x of [0, c.width - 1]) if (data[(y * c.width + x) * 4 + 3] > 200) n++;
          return n;
        });
        assert.equal(touching, 0, `${view} at ${viewport.width} px wide`);
      }
    });
  }
});

test('the marked view is always the real one', async () => {
  await withPage(DESKTOP, async (page) => {
    await upload(page, fixture('tank'));
    assert.deepEqual(await pressed(page), ['3/4']);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    // Exporting in the middle of the turn still saves the view that was asked for.
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /export/i }).click()]);
    assert.equal(download.suggestedFilename(), 'mocker-back-derived.png');
    assert.deepEqual(await pressed(page), ['Back']);

    const box = await page.locator('canvas[data-engine]').boundingBox();
    await page.mouse.move(box.x + 300, box.y + 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 420, box.y + 300, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(100);
    assert.deepEqual(await pressed(page), [], 'dragging should clear the marked view');
    // A preset pressed straight after a flick must land exactly, not drift past.
    await page.mouse.move(box.x + 200, box.y + 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 900, box.y + 300, { steps: 2 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Left', exact: true }).evaluate((b) => b.click());
    await page.waitForTimeout(1200);
    assert.deepEqual(await pressed(page), ['Left']);
  });
});

test('with reduced motion, the camera jumps', async () => {
  await withPage({ ...DESKTOP, reducedMotion: 'reduce' }, async (page) => {
    await upload(page, fixture('tank'));
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const soon = await snapshot(page);
    await page.waitForTimeout(600);
    assert.equal(soon, await snapshot(page), 'the camera was still moving');
  });
});

/** Uploads once, and reports how the page itself was kept busy. */
async function uploadLoad(page) {
  await page.evaluate(() => {
    window.tasks = [0];
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver((list) => window.tasks.push(...list.getEntries().map((e) => e.duration))).observe({ type: 'longtask' });
    }
    window.reads = 0;
    const real = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...args) { window.reads++; return real.apply(this, args); };
  });
  await upload(page, fixture('tank'));
  await page.waitForTimeout(500);
  return page.evaluate(() => ({ freeze: Math.max(...window.tasks), reads: window.reads }));
}

test('uploading does not freeze the page', async (t) => {
  let worker, fallback;
  await withPage(DESKTOP, async (page) => {
    // Playwright's WebKit for Windows is built without it. Safari has had it since 16.4.
    if (await page.evaluate(() => typeof OffscreenCanvas === 'undefined')) return t.skip('no canvas in workers here');
    worker = await uploadLoad(page);
  });
  if (!worker) return;
  await withPage(DESKTOP, async (page) => {
    await page.evaluate(() => { delete window.Worker; });
    fallback = await uploadLoad(page);
  });
  assert.equal(worker.reads, 0, 'the page read the image itself instead of leaving it to the worker');
  assert.ok(fallback.reads > 0, 'the check itself saw no reading');
  // Without a graphics card, as in CI, drawing blocks the page for longer than the image work
  // does, so times only mean something on a real computer. Only Chromium reports them.
  if (!process.env.CI && fallback.freeze > 0) {
    assert.ok(worker.freeze < fallback.freeze / 3, `froze for ${worker.freeze} ms, against ${fallback.freeze} ms without the worker`);
  }
});

test('uploads still work when the worker cannot start', async () => {
  await withPage(DESKTOP, async (page) => {
    await page.evaluate(() => {
      window.Worker = class {
        postMessage() { setTimeout(() => this.onerror(new Event('error'))); }
        terminate() {}
      };
    });
    await upload(page, fixture('tank'));
    await page.getByTitle('tank.png').waitFor();
    await page.locator('input[type=file]').first().setInputFiles(fixture('corrupt'));
    await page.getByText('We couldn’t open that file.').waitFor();
  });
});

test('nothing is drawn while nothing changes', async () => {
  await withPage(DESKTOP, async (page) => {
    await upload(page, fixture('tank'));
    await goTo(page, 'Back');
    const draws = await page.evaluate(async () => {
      let n = 0;
      for (const name of ['drawArrays', 'drawElements']) {
        const real = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function (...args) { n++; return real.apply(this, args); };
      }
      // A slow machine needs a while to finish the last turn. After that, a whole second must be silent.
      let idle;
      for (let i = 0; i < 15 && idle !== 0; i++) {
        const before = n;
        await new Promise((r) => setTimeout(r, 1000));
        idle = n - before;
      }
      const settled = n;
      document.querySelector('[aria-label=View] button').click();
      await new Promise((r) => setTimeout(r, 600));
      return { idle, turning: n - settled };
    });
    assert.equal(draws.idle, 0);
    assert.ok(draws.turning > 0, 'the check itself saw no drawing');
  });
});

test('a slow upload never replaces a newer one', async () => {
  await withPage(DESKTOP, async (page) => {
    await page.evaluate(() => {
      delete window.Worker; // so that decoding can be slowed down from here
      const real = window.createImageBitmap;
      let first = true;
      window.createImageBitmap = async (...args) => {
        if (first) { first = false; await new Promise((r) => setTimeout(r, 1500)); }
        return real(...args);
      };
    });
    const input = page.locator('input[type=file]').first();
    await input.setInputFiles(fixture('logo'));
    await input.setInputFiles(fixture('tank'));
    await page.getByTitle('tank.png').waitFor();
    await page.waitForTimeout(2000);
    assert.equal(await page.getByTitle('logo.png').count(), 0);
    assert.equal(await page.getByText('Mapping your artwork').count(), 0);
  });
});

test('a file dropped anywhere is used, and the sample works', async () => {
  await withPage(DESKTOP, async (page) => {
    await page.getByRole('button', { name: 'Try a sample' }).click();
    await page.getByTitle('Sample design').waitFor();
    assert.equal(await page.locator('.text-warn').count(), 0, 'the sample should not raise a warning');
    const bytes = await page.evaluate(async () => {
      const blob = await new Promise((r) => { const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').fillRect(40, 20, 120, 160); c.toBlob(r); });
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([blob], 'dropped.png', { type: 'image/png' }));
      document.querySelector('header').dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
      return blob.size;
    });
    assert.ok(bytes > 0);
    await page.getByTitle('dropped.png').waitFor();
  });
});

test('a browser without 3D gets an explanation instead of a blank page', async () => {
  await withPage(DESKTOP, async (page) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
      };
    });
    await page.reload();
    await page.getByText('This browser can’t show 3D.').waitFor();
    await page.getByRole('button', { name: 'Try a sample' }).click();
    await page.getByTitle('Sample design').waitFor();
    assert.ok(await page.getByRole('button', { name: /export/i }).isDisabled());
  });
});
