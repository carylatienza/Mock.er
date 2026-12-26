// Serves the finished build the way a static host does, including public/_headers.
// Usage: npm start [-- port]   Run `npm run build` first.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../out', import.meta.url));
const TYPES = {
  '.css': 'text/css', '.glb': 'model/gltf-binary', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon',
  '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};

/** Reads a _headers file into [path pattern, headers] pairs. */
export function parseHeaders(text) {
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) { rules.push([line.trim(), {}]); continue; }
    const colon = line.indexOf(':');
    rules.at(-1)[1][line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return rules;
}

/** Port 0 picks any free one. */
export async function startServer(port = 0) {
  const rules = parseHeaders(await readFile(join(root, '_headers'), 'utf8').catch(() => {
    throw new Error('There is no build to serve. Run `npm run build` first.');
  }));
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    for (const [pattern, headers] of rules) {
      if (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern) {
        for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
      }
    }
    const file = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path));
    const inside = file.startsWith(root + sep);
    const found = inside ? await readFile(file).catch(() => readFile(`${file}.html`)).catch(() => null) : null;
    if (found) {
      res.setHeader('Content-Type', TYPES[extname(file)] ?? (extname(file) ? 'application/octet-stream' : TYPES['.html']));
      res.end(found);
    } else {
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      res.end(await readFile(join(root, '404.html')));
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, resolve));
  return {
    url: `http://localhost:${server.address().port}/`,
    stop: () => { server.close(); server.closeAllConnections(); },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await startServer(Number(process.argv[2] ?? 3000));
  console.log(`Mock.er is running at ${url}`);
}
