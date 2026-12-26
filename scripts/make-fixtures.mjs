// Draws the made-up jersey designs in tests/fixtures. Run after changing a design: npm run fixtures
import { mkdir, writeFile } from 'node:fs/promises';
import { launch } from '../tests/browser.mjs';

const W = 1200, H = 1300;
const L = 280, R = 920, T = 120, B = 1180; // body box: 640 x 1060
const NAVY = '#14213d', GOLD = '#e0a020', CREAM = '#f4f1ea', RED = '#c8102e';

const tank = `M${L + 170} ${T} Q600 ${T + 260} ${R - 170} ${T} L${R - 100} ${T + 15} Q${R - 110} ${T + 330} ${R} ${T + 370} L${R} ${B} L${L} ${B} L${L} ${T + 370} Q${L + 110} ${T + 330} ${L + 100} ${T + 15} Z`;
const tee = `M${L + 170} ${T} Q600 ${T + 200} ${R - 170} ${T} L${R - 20} ${T + 40} L${R + 190} ${T + 330} L${R + 40} ${T + 420} L${R} ${T + 330} L${R} ${B} L${L} ${B} L${L} ${T + 330} L${L - 40} ${T + 420} L${L - 190} ${T + 330} L${L + 20} ${T + 40} Z`;
const back = `M${L + 170} ${T} Q600 ${T + 90} ${R - 170} ${T} L${R - 100} ${T + 15} Q${R - 110} ${T + 330} ${R} ${T + 370} L${R} ${B} L${L} ${B} L${L} ${T + 370} Q${L + 110} ${T + 330} ${L + 100} ${T + 15} Z`;

const text = (s, y, size, fill, x = 600) =>
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="700" font-size="${size}" text-anchor="middle" fill="${fill}">${s}</text>`;

/** Side stripes, a level chest band, lettering that reaches both sides, and a round badge. */
const kit = (stripe, ink) => `
  <rect x="${L}" width="46" height="${H}" fill="${stripe}"/><rect x="${R - 46}" width="46" height="${H}" fill="${stripe}"/>
  <rect x="${L - 200}" y="${T + 505}" width="${R - L + 400}" height="26" fill="${stripe}"/>
  ${text('NORTHSIDE', T + 470, 98, ink)}${text('24', T + 860, 330, ink, 510)}
  <circle cx="790" cy="${T + 740}" r="85" fill="none" stroke="${ink}" stroke-width="20"/>`;

const cut = (path, base, art, extra = '') =>
  `<clipPath id="c"><path d="${path}"/></clipPath>${extra}<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${base}"/>${art}</g>`;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const busy = Array.from({ length: 420 }, () =>
  `<circle cx="${rnd() * W}" cy="${rnd() * H}" r="${20 + rnd() * 70}" fill="hsl(${rnd() * 360} 55% ${25 + rnd() * 55}%)"/>`).join('');

const chevrons = Array.from({ length: 16 }, (_, i) =>
  `<path d="M0 ${i * 90 + 120} L600 ${i * 90} L1200 ${i * 90 + 120} v34 L600 ${i * 90 + 34} L0 ${i * 90 + 154} Z" fill="#8f0b20"/>`).join('');

export const PATCHES = [CREAM, '#ffffff', '#111111', NAVY, GOLD, RED, '#1d4ed8', '#0f7a3d'];
const chart = PATCHES.map((c, i) =>
  `<rect x="${400 + (i % 4) * 100}" y="${T + 420 + (i >> 2) * 130}" width="100" height="130" fill="${c}"/>`).join('');

const designs = {
  tank: cut(tank, NAVY, kit(GOLD, CREAM)),
  tee: cut(tee, NAVY, kit(GOLD, CREAM) + `<path d="M${R} 0h300v700h-300zM0 0h${L}v700H0z" fill="${RED}"/>`, `<rect width="${W}" height="${H}" fill="#fff"/>`),
  white: cut(tank, CREAM, kit(NAVY, NAVY)) + `<path d="${tank}" fill="none" stroke="#9a9a9a" stroke-width="5"/>`,
  pattern: cut(tank, RED, chevrons + text('24', T + 800, 330, '#fff')),
  busy: cut(tank, NAVY, kit(GOLD, CREAM), `<rect width="${W}" height="${H}" fill="#8a7f6a"/>${busy}`),
  back: cut(back, NAVY, `<rect x="${L}" width="46" height="${H}" fill="${GOLD}"/><rect x="${R - 46}" width="46" height="${H}" fill="${GOLD}"/>${text('MILLER', T + 300, 92, CREAM)}${text('24', T + 720, 430, CREAM)}`),
  // Measuring targets: a level line and a true circle on the centre of the chest, and flat colours.
  target: cut(tank, '#777777', `<rect y="${T + 330}" width="${W}" height="16" fill="#00ffff"/><circle cx="600" cy="${T + 560}" r="120" fill="#ff00ff"/>`),
  chart: cut(tank, '#777777', chart),
  logo: `<rect width="${W}" height="${H}" fill="#fff"/><circle cx="600" cy="650" r="260" fill="${RED}"/><circle cx="600" cy="650" r="215" fill="none" stroke="#fff" stroke-width="16"/>${text('N', 780, 360, '#fff')}`,
};

const dir = new URL('../tests/fixtures/', import.meta.url);
await mkdir(dir, { recursive: true });
const { browser, close } = await launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const [name, body] of Object.entries(designs)) {
  await page.setContent(`<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);
  await writeFile(new URL(`${name}.png`, dir), await page.screenshot({ omitBackground: true }));
}
await writeFile(new URL('corrupt.png', dir), 'This is not an image.\n');
await close();
console.log(`Wrote ${Object.keys(designs).length + 1} fixtures.`);
