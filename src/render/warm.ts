// Use Three's parallel linker on the actual, hidden WebGL frames. The
// program keys depend on the render target, lights, geometry and skin.
// compileAsync(scene, camera) alone misses most first-view programs.
import type * as THREE from 'three/webgpu';

interface Item { pipeline: object; getBindings(): unknown }
type Promises = Promise<void>[];
interface Backend {
  isWebGLBackend?: boolean;
  parallel?: object | null;
  createRenderPipeline(item: Item, promises: Promises | null): void;
}

export type Report = (done: number, total: number) => void;
export type Warmup = ReturnType<typeof warmStreetShaders>;

// Asking Safari to link the whole street at once lost the GL context in
// iOS Simulator. Leave at most four links outstanding. The other option,
// asking for LINK_STATUS on each draw, froze the loading page for 22 s.
const WINDOW = 4;

export function warmStreetShaders(renderer: THREE.WebGPURenderer) {
  const backend = renderer.backend as unknown as Backend;
  const pipes = (renderer as unknown as { _pipelines?: { isReady?: unknown } })._pipelines;
  if (!backend.isWebGLBackend || !backend.parallel || typeof backend.createRenderPipeline !== 'function' ||
      typeof pipes?.isReady !== 'function') return null;
  const create = backend.createRenderPipeline;
  let waiting: Promise<void> | null = null;

  async function link(queue: Item[], report: Report) {
    let next = 0, done = 0;
    report(0, queue.length);
    async function worker() {
      while (next < queue.length) {
        const work: Promises = [];
        create.call(backend, queue[next++], work);
        await Promise.all(work);
        report(++done, queue.length);
      }
    }
    await Promise.all(Array.from({ length: Math.min(queue.length, WINDOW) }, worker));
  }

  return {
    get waiting() { return waiting; },
    // r187 checks isReady before drawing. During this hidden pass the
    // missing programs are skipped. Resume only after Three has set up
    // every binding, then render the scene in full before revealing it.
    frame(draw: () => void, report: Report) {
      const queue: Item[] = [];
      backend.createRenderPipeline = function(item, promises) {
        if (promises) return create.call(this, item, promises);
        // A render object can be reused in a different pass. Capture the
        // matching pipeline and bindings while this pass owns them.
        const bindings = item.getBindings();
        queue.push({ pipeline: item.pipeline, getBindings: () => bindings });
      };
      try { draw(); } finally { backend.createRenderPipeline = create; }
      if (queue.length) waiting = link(queue, report).finally(() => { waiting = null; });
      return waiting;
    },
  };
}
