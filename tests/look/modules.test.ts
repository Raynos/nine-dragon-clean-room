import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { letsTextsGo } from '../../src/look/modules';

/** what of a module nobody holds is gone at once here: the real one waits for the browser to tidy up */
class Gone { static all: object[] = []; constructor(private readonly is: object) {} deref(): object | undefined { return Gone.all.includes(this.is) ? undefined : this.is; } }
function stage(gpu = true) {
  const made: { label: string; code: string }[] = [], kept = new Map<object, { module?: { module: object; entryPoint: string } }>(), text = { stage: 'fragment', name: 'wall', code: 'fn main() {}' };
  const device = { createShaderModule: (d: { label: string; code: string }) => { made.push({ ...d }); return { n: made.length }; } };
  const backend = { isWebGPUBackend: gpu, device, get: (p: object) => { let is = kept.get(p); if (!is) kept.set(p, (is = {})); return is; }, createProgram(p: typeof text) { this.get(p).module = { module: device.createShaderModule({ label: 'fragment_wall', code: p.code }), entryPoint: 'main' }; } };
  letsTextsGo({ backend }); backend.createProgram(text); return { made, is: backend.get(text).module! };
}
beforeEach(() => { vi.useFakeTimers(); Gone.all = []; vi.stubGlobal('WeakRef', Gone); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('gives the same module to everybody who asks soon after', () => {
  const { made, is } = stage(), m = is.module; Gone.all.push(m); vi.advanceTimersByTime(3000); expect(is.module).toBe(m); vi.advanceTimersByTime(3000); expect(is.module).toBe(m); expect(made.length).toBe(1);
});
it('lets it go after a while, and makes it anew of the same text', () => {
  const { made, is } = stage(), m = is.module; Gone.all.push(m); vi.advanceTimersByTime(5000); const again = is.module; expect(again).not.toBe(m); expect(is.module).toBe(again); expect(made).toEqual([made[0], made[0]]); expect(made[0]).toEqual({ label: 'fragment_wall', code: 'fn main() {}' });
});
it('takes the old one back while the browser still has it', () => { const { made, is } = stage(), m = is.module; vi.advanceTimersByTime(9000); expect(is.module).toBe(m); expect(made.length).toBe(1); });
it('is copied by three with Object.assign, module and all', () => { const { is } = stage(); expect(Object.assign({}, is, { buffers: [] })).toEqual({ module: is.module, entryPoint: 'main', buffers: [] }); });
it('leaves WebGL2 alone', () => { const { is } = stage(false); vi.advanceTimersByTime(9000); expect(Object.getOwnPropertyDescriptor(is, 'module')!.get).toBeUndefined(); });
