// The city's screens (row R7), without a graphics chip. Each check has a broken twin that must fail it.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { SCREENS } from '../../pages/screens/corner';
import { Card, Channel, COLUMNS } from '../../src/screens/channel';
import { burn, lampsOf, mean, USUAL } from '../../src/screens/lamps';
import { CABINET, cropOf, FACE, frameOf, mended, Screens, type Screen } from '../../src/screens/screens';
import { lateness, loudness } from '../../src/screens/speakers';

/** a renderer that only counts what it is asked to draw */
function counter(): { draws: () => number; renderer: THREE.WebGPURenderer } {
  let n = 0; const o: Record<string, unknown> = { render: () => { n++; }, readRenderTargetPixelsAsync: () => new Promise(() => { /* never */ }) };
  const get = (_: unknown, k: string): unknown => (k in o ? o[k] : /^get/.test(k) ? (q: unknown) => q ?? new THREE.Color() : () => undefined);
  return { draws: () => n, renderer: new Proxy(o, { get }) as unknown as THREE.WebGPURenderer };
}
const glass = { cracks: new THREE.Texture(), dirt: new THREE.Texture() };
import { MIDDLE, expose } from '../../src/screens/channel';

describe('one picture', () => {
  it('is drawn once for thirty screens, and not again until it changes', () => {
    const { draws, renderer } = counter(), channel = new Channel(), card = new Card(new THREE.Texture()); channel.put(card);
    for (let i = 0; i < 10; i++) channel.tick(renderer);
    expect(SCREENS.length).toBe(30); expect(channel.drawn).toBe(1); expect(draws()).toBe(2); // the picture, and one glance at its light
    card.changed(); channel.tick(renderer); expect(channel.drawn).toBe(2);
    // the broken way: every screen with a picture of its own
    const each = SCREENS.map(() => { const c = new Channel(); c.put(new Card(new THREE.Texture())); c.tick(renderer); return c.drawn; }).reduce((a, b) => a + b, 0);
    expect(each).toBe(30);
  });
  it('fills glass of any shape without stretching him', () => {
    const wide = 16 / 9; for (const s of SCREENS) { const [x, y] = cropOf(s.wide, s.tall); expect(Math.max(x, y)).toBe(1); expect((x * wide) / y).toBeCloseTo(s.wide / s.tall, 5); }
    expect((1 * wide) / 1).not.toBeCloseTo(4 / 3, 1); // no cut: he would be a quarter thinner on an old set
  });
  it('hangs on one mesh with one material, no two of one age and dirt', () => {
    const all = new Screens(new THREE.Texture(), SCREENS, glass); expect(Array.isArray(all.mesh.material)).toBe(false);
    expect(new Set(SCREENS.map((s) => [s.kind, s.wide.toFixed(2), s.age, s.dirt, s.tint].join())).size).toBe(30);
    expect(() => new Screens(new THREE.Texture(), Array.from({ length: 65 }, (_, i) => ({ ...SCREENS[0], id: `${i}` })), glass)).toThrow(/64/);
  });
});

describe('the light of a screen', () => {
  const wall: Screen = { id: 'w', kind: 'lamps', at: [0, 5, 0], turn: 0, wide: 12, tall: 6.75 }, all = new Screens(new THREE.Texture(), [wall], glass), { sources, beams } = lampsOf([wall]);
  const lit = (light: Float32Array): number[][] => { const out: number[][] = []; burn(all, beams, light, 7, (l, r, g, b) => { out[l - 7] = [r, g, b]; }); return out; };
  /** red on the left half, blue on the right */
  const two = Float32Array.from({ length: COLUMNS * 3 }, (_, i) => { const right = Math.floor(i / 3) >= COLUMNS / 2; return i % 3 === 0 ? +!right : i % 3 === 2 ? +right : 0; });
  it('has the colour of the part of the picture it stands before', () => {
    const l = lit(two); expect(l).toHaveLength(4); expect(sources[0].at[0]).toBeLessThan(sources[3].at[0]);
    expect(l[0][0]).toBeGreaterThan(1); expect(l[0][2]).toBe(0); expect(l[3][0]).toBe(0); expect(l[3][2]).toBeGreaterThan(1);
    // the broken way: one mean for all, and the street turns one purple
    const flat: [number, number, number] = [0, 0, 0]; mean(two, 0, COLUMNS, flat); expect(flat).toEqual([0.5, 0, 0.5]);
  });
  it('is what the grids were told, for the usual picture', () => {
    const usual = Float32Array.from({ length: COLUMNS * 3 }, (_, i) => USUAL[i % 3]); lit(usual).forEach((c, i) => c.forEach((v, k) => expect(v).toBeCloseTo(sources[i].colour[k] * sources[i].power, 4)));
  });
  it('goes out with the screen, and stands in front of it', () => {
    all.turn('w', false); all.tick(0.2); const some = lit(two)[0][0]; all.tick(1); expect(some).toBeGreaterThan(0); expect(lit(two).flat().every((v) => v === 0)).toBe(true); all.turn('w', true); all.tick(1); expect(all.level(0)).toBe(1);
    for (const s of SCREENS) { const m = frameOf(s), out = new THREE.Vector3().setFromMatrixColumn(m, 2), at = new THREE.Vector3(...s.at); for (const q of lampsOf([s]).sources) expect(new THREE.Vector3(...q.at).sub(at).dot(out)).toBeGreaterThan(0.25); }
  });
});

describe('his voice', () => {
  it('comes late from far away, and at the lips from near by', () => {
    expect(lateness(3)).toBeLessThan(0.02); expect(lateness(132)).toBeCloseTo(0.385, 2); // the far wall over the gorge
  });
  it('is quieter with every metre, and a wall carries farther than a set', () => {
    for (const w of [0.5, 1.4, 12]) for (let d = 1; d < 200; d *= 1.3) expect(loudness(w, d * 1.3)).toBeLessThanOrEqual(loudness(w, d));
    expect(loudness(12, 130)).toBeGreaterThan(0.012); expect(loudness(0.5, 130)).toBeLessThan(0.012);
  });
});

describe('the live camera\'s exposure', () => {
  // a face as bright as `light`, through the film's curve, as Channel draws it
  const film = (x: number): number => Math.min(1, Math.max(0, (x * (x * 2.51 + 0.03)) / (x * (x * 2.43 + 0.59) + 0.14))), after = (light: number, step: (now: number, middle: number) => number): number => { let e = 1; for (let i = 0; i < 40; i++) e = step(e, film(light * e)); return film(light * e); };
  it('brings a dim face and a glaring one to the same middle, and stays there', () => { for (const light of [0.06, 0.3, 1.5]) expect(after(light, expose)).toBeCloseTo(MIDDLE, 2); });
  it('would leave the glaring one burnt out without it, as it was', () => { expect(after(1.5, (now) => now)).toBeGreaterThan(0.85); });
  it('never runs away in the dark', () => { expect(expose(8, 0)).toBe(8); expect(expose(1 / 64, 1)).toBe(1 / 64); });
});

describe('what is dead on a screen', () => {
  // his eyes and his mouth in each painted picture, in points of 1672 by 941 from the left top: desk, lift, close, supper
  const HIS = [[757, 899, 215, 236], [795, 885, 318, 342], [764, 885, 212, 240], [810, 884, 300, 325], [594, 836, 262, 318], [686, 834, 455, 500], [765, 835, 250, 268], [770, 830, 292, 312]] as const;
  const inPicture = HIS.map(([a, b, top, foot]) => [a / 1672, 1 - foot / 941, b / 1672, 1 - top / 941] as const);
  /** the cabinets, of all that a wall has, which may die and yet touch his eyes or his mouth */
  const blinding = (s: Screen, whole: readonly number[]): number => {
    const c = cropOf(s.wide, s.tall); let n = 0;
    for (let y = 0; y * CABINET < s.tall; y++) for (let x = 0; x * CABINET < s.wide; x++) {
      const box = [x * CABINET / s.wide, y * CABINET / s.tall, (x + 1) * CABINET / s.wide, (y + 1) * CABINET / s.tall] as const, mid = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] as const;
      if (mid[0] > whole[0]! && mid[0] < whole[2]! && mid[1] > whole[1]! && mid[1] < whole[3]!) continue;
      const on = [(box[0] - 0.5) * c[0] + 0.5, (box[1] - 0.5) * c[1] + 0.5, (box[2] - 0.5) * c[0] + 0.5, (box[3] - 0.5) * c[1] + 0.5] as const;
      if (inPicture.some((h) => on[0] < h[2] && on[2] > h[0] && on[1] < h[3] && on[3] > h[1])) n++;
    }
    return n;
  };
  const walls = SCREENS.filter((s) => s.kind === 'lamps');
  it('never lies on his eyes or his mouth, on any screen', () => {
    for (const [a, b, c, d] of inPicture) { expect(a).toBeGreaterThan(FACE[0]); expect(b).toBeGreaterThan(FACE[1]); expect(c).toBeLessThan(FACE[2]); expect(d).toBeLessThan(FACE[3]); }
    expect(walls.length).toBeGreaterThan(5); for (const s of walls) expect(blinding(s, mended(s)), s.id).toBe(0);
  });
  it('and it did, on the tall sign, when any cabinet could die, or any but the middle ones', () => {
    const tall = SCREENS.find((s) => s.id === 'over')!; expect(blinding(tall, [0, 0, 0, 0])).toBeGreaterThan(0);
    expect(walls.some((s) => blinding(s, [0.2, 0.2, 0.8, 0.8]) > 0)).toBe(true);
  });
});
