import { it, expect } from 'vitest';
// @ts-expect-error r187 doesn't export types for renderer internals
import Pipelines from 'three/src/renderers/common/Pipelines.js';
import Renderer from 'three/src/renderers/common/Renderer.js';
import WebGLBackend from 'three/src/renderers/webgl-fallback/WebGLBackend.js';
import { warmStreetShaders } from '../../src/render/warm';

it('Three still skips pending draws and links the captured pipeline and bindings', () => {
  expect(String((Renderer.prototype as any)._renderObjectDirect)).toContain('this._pipelines.isReady( renderObject )');
  expect(String(Pipelines.prototype.isReady)).toContain('pipelineData.pipeline');
  expect(String((WebGLBackend.prototype as any).createRenderPipeline)).toContain('promises.push');
  expect(String((WebGLBackend.prototype as any)._completeCompile)).toContain('renderObject.getBindings()');
});

function rig() {
  const calls: number[] = [], completions: (() => void)[] = [];
  const backend = {
    isWebGLBackend: true, parallel: true,
    createRenderPipeline(item: { pipeline: { id: number }; getBindings(): number }, work: Promise<void>[] | null) {
      const id = item.pipeline.id;
      calls.push(id);
      work?.push(new Promise<void>(go => completions.push(() => {
        expect(item.getBindings()).toBe(id);
        go();
      })));
    },
  };
  const renderer = { backend, _pipelines: { isReady: () => true } };
  return { calls, completions, backend, renderer, warm: warmStreetShaders(renderer as never)! };
}

it('bounds parallel links, tracks completed work and restores normal draws before awaiting', async () => {
  const { calls, completions, backend, warm } = rig();
  const item = { pipeline: { id: 0 }, getBindings() { return this.pipeline.id; } };
  const before = backend.createRenderPipeline;
  const progress: number[] = [];
  const wait = warm.frame(() => {
    for (let id = 0; id < 7; id++) {
      item.pipeline = { id };
      backend.createRenderPipeline(item, null);
    }
  }, n => progress.push(n));
  expect(backend.createRenderPipeline).toBe(before);
  expect(wait).toBe(warm.waiting);
  expect(calls).toEqual([0, 1, 2, 3]);
  for (let n = 0; n < 7; ++n) {
    expect(completions.length).toBeLessThanOrEqual(4);
    completions.pop()!();
    await Promise.resolve();
    await Promise.resolve();
  }
  await wait;
  expect(calls).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(progress).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(warm.waiting).toBeNull();
  expect(warm.frame(() => {}, () => {})).toBeNull();
});

it('leaves other backends and explicit compiles alone and restores hooks on error', () => {
  const { renderer, backend, warm, calls } = rig();
  const create = backend.createRenderPipeline;
  expect(() => warm.frame(() => {
    backend.createRenderPipeline({ pipeline:{ id: 11 }, getBindings: () => 11 }, []);
    expect(calls).toEqual([11]);
    throw Error('draw failed');
  }, () => {})).toThrow('draw failed');
  expect(backend.createRenderPipeline).toBe(create);
  backend.parallel = false;
  expect(warmStreetShaders(renderer as never)).toBeNull();
  backend.parallel = true;
  backend.isWebGLBackend = false;
  expect(warmStreetShaders(renderer as never)).toBeNull();
});
