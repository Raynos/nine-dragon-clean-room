// Shaders, once built, are kept for good.
//
// three.js throws a shader away when the last mesh using it is disposed. The city's meshes come and go with the hero, so
// the same seventy shaders were built again every time a street was dressed: 280 builds in 40 s of play, each holding
// the frame. There are few different ones (tools/bench/run.mjs counts them), so keeping them costs little.
// This reaches inside three.js 0.187: tests/render/keep.test.ts fails if an upgrade moves the parts it needs.
import type * as THREE from 'three/webgpu';

interface Inside {
  _pipelines: { _releasePipeline(p: unknown): void; _releaseProgram(p: unknown): void } | null;
  _nodes: { nodeBuilderCache: Map<unknown, unknown> } | null;
}

/** call once, after `renderer.init()` */
export function keepShaders(renderer: THREE.WebGPURenderer): void {
  const r = renderer as unknown as Inside, pipes = r._pipelines, nodes = r._nodes;
  if (typeof pipes?._releasePipeline !== 'function' || typeof pipes._releaseProgram !== 'function' || !(nodes?.nodeBuilderCache instanceof Map)) {
    console.warn('keepShaders: three.js has changed inside; shaders will be built again as streets come and go');
    return;
  }
  pipes._releasePipeline = () => {};
  pipes._releaseProgram = () => {};
  // the shader's text, which takes longer to write than to compile
  nodes.nodeBuilderCache.delete = () => false;
}
