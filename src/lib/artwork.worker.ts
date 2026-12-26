import { loadArtwork, type Loaded } from './loadImage.ts';

export type Job = { id: number; source: Blob | ImageData };
export type Done = { id: number; loaded: Loaded | null };

// TypeScript types this file as if it ran on the page, where postMessage is different.
const scope = self as unknown as {
  onmessage: (e: MessageEvent<Job>) => void;
  postMessage: (message: Done, transfer?: Transferable[]) => void;
};

scope.onmessage = async ({ data: { id, source } }) => {
  try {
    const loaded = await loadArtwork(source);
    const { warped, derived, jersey, logo } = loaded.art;
    // Hand the pixels over instead of copying them. A set, because two can be the same image.
    const pixels = new Set([warped, derived, jersey, logo].flatMap((img) => (img ? [img.data.buffer] : [])));
    scope.postMessage({ id, loaded }, [...pixels]);
  } catch {
    scope.postMessage({ id, loaded: null });
  }
};
