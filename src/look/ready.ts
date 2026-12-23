// Shaders made in the background. Asked for while drawing, as three.js does it, the first picture of a place stands still until
// the graphics chip has translated every one of them: 14 to 16 s on a Mac that has never seen them (22 December 2026). Here they
// are asked for all at once and beside the drawing. What is not ready is left out of the picture and stands in it as soon as it is.
//
//   const ready = inBackground(renderer);      right after renderer.init()
//   await ready.all(() => pictures);           every shader asked for so far is there, and two pictures more asked for none
//
// So cover the picture until all() has ended, or show only what may come piece by piece. Whatever is drawn only once in a
// while (a sun's shadow, a meter's first reading) has to be drawn again after it. WebGL2 is left as it is.
import type * as THREE from 'three/webgpu';
import { works } from '../core/works';

type Promises = Promise<unknown>[];
/** three counts who needs it, and throws a finished shader away with the last one. One more is counted here: what the graphics chip has made once stays for as long as the page, and the next place finds it */
interface Used { usedTimes: number }
interface Backend { isWebGPUBackend?: boolean; createRenderPipeline(item: unknown, promises: Promises | null): void }
export interface Ready {
  /** shaders asked for, and those of them that are there */ readonly asked: number; readonly here: number;
  /** whose shaders they are, in the order they were asked for. What comes in here during play was missing from a picture: show it once before */ readonly names: readonly string[];
  /** ends when nothing is on its way and two pictures in a row have asked for nothing. `pictures`: how many were drawn so far */
  all(pictures: () => number): Promise<void>;
}

export function inBackground(renderer: THREE.WebGPURenderer): Ready {
  const backend = renderer.backend as unknown as Backend, was = backend.createRenderPipeline; let asked = 0, here = 0; const names: string[] = [];
  if (backend.isWebGPUBackend) backend.createRenderPipeline = function (item, promises) {
    const mine: Promises = promises ?? []; const from = mine.length;
    was.call(this, item, mine); asked++; works(); const { pipeline: p } = item as { pipeline?: Used & { vertexProgram?: Used; fragmentProgram?: Used } }; for (const x of [p, p?.vertexProgram, p?.fragmentProgram]) if (x) x.usedTimes++;
    const { material, object } = item as { material?: { name?: string; type?: string }; object?: { name?: string } }; names.push(`${material?.name || material?.type || '?'} on ${object?.name || '?'}`);
    void Promise.allSettled(mine.slice(from)).then(() => { here++; works(); });
  };
  return {
    get asked() { return asked; }, get here() { return here; }, names,
    async all(pictures) {
      for (let seen = -1, since = 0; ;) {
        if (asked !== seen || here < asked) { seen = asked; since = pictures(); } else if (pictures() >= since + 2) return;
        await new Promise((done) => setTimeout(done, 8));
      }
    },
  };
}
