import { CompressedTexture } from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';

type Operation = { ok(): void; fail(): void };
type Device = { hasFeature(name: string): boolean; isWebGPURenderer: true };
class Loader {
  static active: Loader[] = [];
  workerConfig = { bc: false, s3tc: false, etc2: false, etc1: false, pvrtc: false };
  limit = 0;
  released = 0;
  transcoderPending: Promise<void> | null = null;
  workerPool = { workerStatus: 0, queue: [], dispose: () => { this.released++; } };
  pending: Operation[] = [];
  detectSupport(r: Device) {
    for (const flag of ['bc', 's3tc', 'etc2', 'etc1', 'pvrtc'] as const)
      this.workerConfig[flag] = r.hasFeature('texture-compression-' + flag);
    return this;
  }
  setWorkerLimit(n: number) { this.limit = n; }
  parse(_file: ArrayBuffer, done: (t: object) => void, no: (e: Error) => void) {
    if (!this.transcoderPending) { Loader.active.push(this); this.transcoderPending = Promise.resolve(); }
    const ok = () => done(new CompressedTexture([], 4, 4));
    const fail = () => no(new Error('truncated'));
    if (Loader.hold) this.pending.push({ ok, fail });
    else ok();
  }
  static hold = false;
  dispose() { this.workerPool.dispose(); }
}

afterEach(() => {
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.doUnmock('three/addons/loaders/KTX2Loader.js'); vi.resetModules();
  Loader.hold = false; Loader.active.length = 0;
});

async function family() {
  vi.resetModules();
  vi.doMock('three/addons/loaders/KTX2Loader.js', () => ({ KTX2Loader: Loader }));
  vi.stubGlobal('ProgressEvent', class {});
  vi.stubGlobal('navigator', { gpu: { requestAdapter: async () => ({ features: new Set(['texture-compression-bc', 'texture-compression-etc2']) }) } });
  vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(8)));
  (await import('../../src/core/hands')).HANDS.phone = true;
  const { compressed } = await import('../../src/look/pictures');
  const { Scans } = await import('../../src/look/scans/scans');
  const create = Scans as unknown as new (device: Device, skip: number) => { decoded(bytes: Uint8Array): Promise<unknown> };
  // WebGPUBackend exposes S3TC with BC and ETC1 with ETC2. A raw adapter
  // gives us only the two WebGPU feature names above.
  const scans = (bc: boolean, pvrtc = false) => new create({ isWebGPURenderer: true, hasFeature: k => k === 'texture-compression-pvrtc' ? pvrtc : bc && /^texture-compression-(bc|s3tc|etc2|etc1)$/.test(k) }, 1);
  return { picture: () => compressed('http://local.test/awning.ktx2', undefined, []), scans };
}

test('WebGL reports ETC1 and PVRTC separately and reuses a matching renderer decoder', async () => {
  const { picture, scans } = await family();
  const extensions = new Set(['WEBGL_compressed_texture_etc', 'WEBGL_compressed_texture_etc1',
    'WEBGL_compressed_texture_s3tc', 'EXT_texture_compression_bptc', 'WEBGL_compressed_texture_pvrtc']);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ getExtension: (k: string) => extensions.has(k) ? {} : null }) }) });
  const matching = scans(true, true);
  await Promise.all([picture(), matching.decoded(new Uint8Array(8))]);
  expect(Loader.active).toHaveLength(1);
  await scans(true, false).decoded(new Uint8Array(8));
  expect(Loader.active.map(x => x.workerConfig.pvrtc)).toEqual([true, false]);
});

test('the hardware probe and the renderer share one phone decoder and one release timer', async () => {
  const { picture, scans } = await family();
  const stone = scans(true);
  await Promise.all([picture(), stone.decoded(new Uint8Array(8))]);
  expect(Loader.active).toHaveLength(1);
  const first = Loader.active[0]!;
  expect(first.limit).toBe(1);
  vi.useFakeTimers();
  await stone.decoded(new Uint8Array(8));
  vi.advanceTimersByTime(1000);
  await stone.decoded(new Uint8Array(8));
  vi.advanceTimersByTime(1000); expect(first.released).toBe(0);
  vi.advanceTimersByTime(501); expect(first.released).toBe(1);
  await scans(false).decoded(new Uint8Array(8));
  expect(Loader.active.map(x => x.workerConfig.bc)).toEqual([true, false]);
  expect(Loader.active[1]!.limit).toBe(1);
}, 5000);

test('a corrupt picture lets the other material finish and retries on a clean decoder', async () => {
  const { scans } = await family();
  Loader.hold = true;
  const floor = scans(true), wood = scans(true);
  const failed = floor.decoded(new Uint8Array(8)), good = wood.decoded(new Uint8Array(8));
  const first = Loader.active[0]!;
  first.pending[0]!.fail();
  await expect(failed).rejects.toThrow('truncated');
  expect(first.released).toBe(0);
  // Retry immediately, while the wood is still in progress. A second worker
  // would double the phone budget for the same feature set.
  const retry = floor.decoded(new Uint8Array(8));
  await Promise.resolve();
  expect(Loader.active).toHaveLength(1);
  expect(first.pending).toHaveLength(2);
  Loader.hold = false;
  first.pending[1]!.ok();
  await Promise.all([good, retry]);
  expect(first.released).toBe(1);
  expect(Loader.active).toHaveLength(2);
  expect(Loader.active[1]!.limit).toBe(1);
}, 5000);

test('a worker that goes silent can be retired before the next scan', async () => {
  const { scans } = await family();
  Loader.hold = true;
  vi.useFakeTimers();
  const floor = scans(true), pending = floor.decoded(new Uint8Array(8));
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(45001);
  await expect(pending).rejects.toThrow(/decoder/);
  expect(Loader.active[0]!.released).toBe(1);
  Loader.hold = false;
  await floor.decoded(new Uint8Array(8));
  expect(Loader.active).toHaveLength(2);
}, 5000);
