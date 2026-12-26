import type { Done, Job } from './artwork.worker.ts';
import { loadArtwork, type Loaded } from './loadImage.ts';

type Waiting = { source: Job['source']; resolve: (loaded: Loaded | Promise<Loaded>) => void; reject: (e: Error) => void };

let worker: Worker | null | undefined; // undefined until first used, null when it cannot run
let nextId = 0;
const waiting = new Map<number, Waiting>();

/** Old browsers, strict security settings, or a failed download can all stop the worker. */
function giveUp() {
  worker?.terminate();
  worker = null;
  for (const { source, resolve } of waiting.values()) resolve(loadArtwork(source));
  waiting.clear();
}

function start() {
  try {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('No canvas in workers.');
    worker = new Worker(new URL('./artwork.worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = giveUp;
    worker.onmessage = ({ data: { id, loaded } }: MessageEvent<Done>) => {
      const job = waiting.get(id);
      waiting.delete(id);
      if (loaded) job?.resolve(loaded);
      else job?.reject(new Error('Not an image.'));
    };
  } catch {
    worker = null;
  }
}

/** Processes artwork without freezing the page, or on the page when a worker cannot run. */
export function prepareArtwork(source: Job['source']): Promise<Loaded> {
  if (worker === undefined) start();
  if (!worker) return loadArtwork(source);
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { source, resolve, reject });
    worker!.postMessage({ id, source } satisfies Job);
  });
}
