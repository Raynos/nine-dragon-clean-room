// Deferred canvas strokes otherwise all run on the page when it hands the first picture to the GPU.
import { CELL, COLS, tubes } from './tubes';

const scope = globalThis as unknown as { fonts: FontFaceSet; postMessage(m: ImageBitmap | null, transfer?: Transferable[]): void };
self.onmessage = async ({ data: cells }: MessageEvent<string[]>) => {
  try {
    await Promise.all([
      new FontFace('Nine Dragon Song', `url("${new URL('../look/letters/song.woff2', import.meta.url)}")`, { weight: '900' }),
      new FontFace('Nine Dragon Kai', `url("${new URL('../look/letters/kai.woff2', import.meta.url)}")`, { weight: '700' }),
    ].map(async f => scope.fonts.add(await f.load())));
    const sheet = new OffscreenCanvas(CELL * COLS, CELL * Math.ceil(cells.length / COLS));
    tubes(sheet.getContext('2d')!, cells);
    const bitmap = sheet.transferToImageBitmap();
    scope.postMessage(bitmap, [bitmap]);
  } catch { scope.postMessage(null); }
};
