// A sheet painted once gives its canvas back when it is on the graphics chip, never before, and is a whole picture again if it is taken off the chip and shown once more.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { isOnce, paintedOnce } from '../../src/look/painted-once';

const canvas = (width: number, height: number): HTMLCanvasElement => ({ width, height, getContext: () => null }) as unknown as HTMLCanvasElement;
/** as three does it: it tells the picture that it is up, and notes its version down after that */
const sent = async (t: THREE.Texture): Promise<void> => { (t.onUpdate as unknown as (t: THREE.Texture) => void)(t); await Promise.resolve(); };

it('gives the canvas back once it is sent, and not a moment earlier', async () => {
  const c = canvas(1024, 512), t = paintedOnce(new THREE.CanvasTexture(c)); expect(isOnce(t)).toBe(true); expect([c.width, c.height]).toEqual([1024, 512]);
  await sent(t); expect([c.width, c.height]).toEqual([0, 0]);
});
it('keeps it when it was painted anew while it was being sent, and gives it back after that one', async () => {
  const c = canvas(1024, 512), t = paintedOnce(new THREE.CanvasTexture(c)); (t.onUpdate as unknown as (t: THREE.Texture) => void)(t); t.needsUpdate = true; await Promise.resolve(); expect(c.width).toBe(1024);
  await sent(t); expect(c.width).toBe(0);
});
it('has a picture with a size again when it was taken off the chip: one without any would break off the whole drawing', async () => {
  const made = canvas(0, 0); vi.stubGlobal('document', { createElement: () => made }); const t = paintedOnce(new THREE.CanvasTexture(canvas(64, 64))); await sent(t); const { version } = t; t.dispose();
  expect((t.image as HTMLCanvasElement).width).toBe(4); expect(t.version).toBeGreaterThan(version); vi.unstubAllGlobals();
});
it('leaves one alone that never was sent', () => { const c = canvas(64, 64), t = paintedOnce(new THREE.CanvasTexture(c)); t.dispose(); expect(t.image).toBe(c); });
