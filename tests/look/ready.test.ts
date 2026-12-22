// Shaders in the background: nobody waits for one while drawing, and all() ends only when the last is there and no picture asks for more.
import { expect, it } from 'vitest';
import type * as THREE from 'three/webgpu';
import { inBackground } from '../../src/look/ready';

const rest = (ms: number) => new Promise((done) => setTimeout(done, ms));
function chip(webgpu = true) {
  const ends: (() => void)[] = [], waited: string[] = [];
  const backend = { isWebGPUBackend: webgpu, createRenderPipeline(item: string, promises: Promise<unknown>[] | null) { if (!promises) { waited.push(item); return; } promises.push(new Promise<void>((done) => ends.push(done))); } };
  return { ends, waited, backend, ready: inBackground({ backend } as unknown as THREE.WebGPURenderer) };
}

it('asks for a shader beside the drawing, not in its way', () => {
  const { backend, waited, ends, ready } = chip();
  backend.createRenderPipeline('wall', null);
  expect(waited).toEqual([]); expect(ends.length).toBe(1); expect([ready.asked, ready.here]).toEqual([1, 0]);
});
it('leaves WebGL2 as it is', () => {
  const { backend, waited } = chip(false);
  backend.createRenderPipeline('wall', null); expect(waited).toEqual(['wall']);
});
it('is ready when the last is there and two pictures more have asked for nothing', async () => {
  const { backend, ends, ready } = chip(); let pictures = 0, done = false;
  backend.createRenderPipeline('wall', null); backend.createRenderPipeline('floor', null);
  void ready.all(() => pictures).then(() => { done = true; });
  pictures = 9; ends[0](); await rest(40); expect(done).toBe(false); // the floor is on its way
  ends[1](); await rest(40); expect(done).toBe(false); // no picture since
  pictures = 10; backend.createRenderPipeline('late', null); await rest(40); pictures = 20; await rest(40); expect(done).toBe(false); // one more was asked for
  ends[2](); await rest(40); pictures = 21; await rest(40); expect(done).toBe(false);
  pictures = 22; await rest(40); expect(done).toBe(true); expect([ready.asked, ready.here]).toEqual([3, 3]);
});
