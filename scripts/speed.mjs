// Measures how smooth the app feels: page freezes during an upload, and the frame rate
// while a colour is dragged. Run `npm run build` first. Usage: npm run speed
import { fixture, launch, openApp, serve, upload } from '../tests/browser.mjs';

const server = await serve();
const { browser, close } = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await openApp(page, server.url);
  const longest = async (label, run) => {
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.tasks = [];
      window.watcher?.disconnect();
      window.watcher = new PerformanceObserver((list) => window.tasks.push(...list.getEntries().map((e) => Math.round(e.duration))));
      window.watcher.observe({ type: 'longtask' }); // reports only tasks over 50 ms
    });
    await run();
    await page.waitForTimeout(1000);
    console.log(label, 'tasks over 50 ms:', JSON.stringify(await page.evaluate(() => window.tasks)));
  };
  await longest('First upload ', () => upload(page, fixture('tank')));
  await longest('Second upload', () => upload(page, fixture('tee')));
  await longest('Back upload  ', () => upload(page, fixture('back'), 1));

  await page.waitForTimeout(500);
  const ms = await page.evaluate(async () => {
    const input = document.querySelector('input[type=color]');
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    const start = performance.now();
    for (let i = 0; i < 40; i++) {
      set.call(input, `#${(i * 6).toString(16).padStart(2, '0')}4060`);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(requestAnimationFrame);
    }
    return (performance.now() - start) / 40;
  });
  console.log(`Dragging a colour: ${Math.round(ms)} ms a frame, ${Math.round(1000 / ms)} frames a second`);
} finally {
  await close();
  server.stop();
}
