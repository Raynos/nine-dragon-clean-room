import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { grows, letsGo, whole } from '../../src/look/let-go';

const made = (v = 7): THREE.CompressedTexture => { const t = new THREE.CompressedTexture([{ data: new Uint8Array(16).fill(v), width: 4, height: 4 }] as never, 4, 4); t.needsUpdate = true; return t; };
const bytes = (t: THREE.CompressedTexture): Uint8Array => (t.mipmaps as unknown as { data: Uint8Array }[])[0]!.data;
/** what three does with a picture before it draws (Textures.updateTexture) */
class Chip {
  up: number[] | null = null; private noted: number | null = null;
  constructor(private readonly t: THREE.CompressedTexture) { t.addEventListener('dispose', () => { this.up = null; this.noted = null; }); }
  draws(): void { const { t } = this; if (this.noted === t.version) return; if (t.version > 0) { this.up = [...bytes(t)]; (t.onUpdate as unknown as (t: THREE.Texture) => void)?.(t); } else this.up = []; this.noted = t.version; }
}
const rest = (): Promise<void> => new Promise((r) => setTimeout(r));

describe('a picture\'s copy in the page', () => {
  it('goes once the picture is up, and the picture stays up', async () => {
    let asked = 0; const t = letsGo(made(), async () => (asked++, made())), chip = new Chip(t); chip.draws(); await rest();
    expect(bytes(t).length).toBe(0); chip.draws(); expect(chip.up!.length).toBe(16); expect(asked).toBe(0); expect((t.image as { width: number }).width).toBe(4);
  });
  it('comes again by itself when the picture was taken off the chip, as often as that happens', async () => {
    const t = letsGo(made(), async () => made(9)), chip = new Chip(t); chip.draws(); await rest();
    for (let i = 0; i < 3; i++) { t.dispose(); chip.draws(); expect(chip.up).toEqual([]); await rest(); chip.draws(); expect(chip.up![0]).toBe(9); await rest(); expect(bytes(t).length).toBe(0); }
  });
  it('is there before the first drawing for whoever waits, and never sends an empty one up', async () => {
    const t = letsGo(made(), async () => made(5)), chip = new Chip(t); chip.draws(); await rest(); t.dispose(); await whole(t); chip.draws(); expect(chip.up!.length).toBe(16); await rest();
    t.needsUpdate = true; chip.draws(); expect(chip.up!.length).toBe(16); await rest(); chip.draws(); expect(chip.up![0]).toBe(5);
  });
  it('tries again when the file did not come', async () => {
    let n = 0; const t = letsGo(made(), async () => { if (!n++) throw new Error('no'); return made(3); }), chip = new Chip(t); chip.draws(); await rest(); t.dispose();
    await expect(whole(t)).rejects.toThrow('no'); await whole(t); chip.draws(); expect(chip.up![0]).toBe(3);
  });
  const finer = (v: number): THREE.CompressedTexture => { const t = new THREE.CompressedTexture([{ data: new Uint8Array(64).fill(v), width: 8, height: 8 }, { data: new Uint8Array(16).fill(v), width: 4, height: 4 }] as never, 8, 8); t.needsUpdate = true; return t; };
  it('gets one step more in its place, whether it is up or was never drawn, and lets that go too', async () => {
    for (const drawn of [true, false]) {
      const t = letsGo(made(), async () => finer(9)), chip = new Chip(t); if (drawn) { chip.draws(); await rest(); } grows(t, finer(8));
      chip.draws(); expect([chip.up!.length, chip.up![0], (t.image as { width: number }).width, t.mipmaps!.length]).toEqual([64, 8, 8, 2]); await rest(); expect(bytes(t).length).toBe(0); chip.draws(); expect(chip.up![0]).toBe(8);
    }
  });
  it('is not put up again for that when nobody has it on the chip: it comes finer when it is wanted', async () => {
    const t = letsGo(made(), async () => finer(9)), chip = new Chip(t); chip.draws(); await rest(); t.dispose(); grows(t, finer(8)); expect(chip.up).toBeNull();
    chip.draws(); await rest(); chip.draws(); expect([chip.up!.length, chip.up![0]]).toEqual([64, 9]);
  });
});
