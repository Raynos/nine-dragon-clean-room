import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { DOOR, arch, awning, balcony, coveredBridge, door, hangSign, neonSign, pier, rail, shop, shutFront, towerRing, wallWith } from '../../src/look/parts/parts';
import { GORGE_BOXES, GORGE_SPOT, gorge } from '../../src/look/stand/gorge';
import { lane } from '../../src/look/stand/street';
import { litBy } from '../../src/look/parts/steam';
import neon from '../../src/look/parts/neon.json';
import outline from '../../src/look/parts/outline.json';
import words from '../../src/look/parts/words.json';
import { SIGNS } from '../../src/look/signs';

const drawn = (draw: (s: Shape) => void): Shape => { const s = new Shape(); draw(s); return s; };
/** how much of the mesh faces away from where its points say it does */
const inside = (s: Shape): number => {
  const g = s.build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), at = g.getIndex()!; let bad = 0, all = 0;
  const v = (i: number): number[] => [p.getX(i), p.getY(i), p.getZ(i)];
  for (let i = 0; i < at.count; i += 3) { const [a, b, c] = [at.getX(i), at.getX(i + 1), at.getX(i + 2)], [A, B, C] = [v(a), v(b), v(c)], u = B.map((q, k) => q - A[k]), w = C.map((q, k) => q - A[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], area = Math.hypot(...f); all += area;
    if (f[0] * (n.getX(a) + n.getX(b) + n.getX(c)) + f[1] * (n.getY(a) + n.getY(b) + n.getY(c)) + f[2] * (n.getZ(a) + n.getZ(b) + n.getZ(c)) < 0) bad += area; }
  return bad / all;
};
/** the rule a stranger reads: light over it, and somewhere to go behind it */
const looksOpen = (s: Shape): boolean => s.lamps.length > 0 && s.build().boundingBox!.min.z < -1.5;

describe('doors', () => {
  it('that are open have a lamp and a hall behind', () => expect(looksOpen(drawn((s) => door(s, { open: true })))).toBe(true));
  it('that are shut have neither', () => { const s = drawn((q) => door(q, { open: false })); expect(s.lamps).toHaveLength(0); expect(s.build().boundingBox!.min.z).toBeGreaterThan(-DOOR.thick); });
  it('with only a lamp over a shut leaf do not pass for open', () => expect(looksOpen(drawn((s) => { door(s, { open: false }); s.lamp({ at: [0, 2.3, .3], colour: [1, 1, 1], power: 30, reach: 6, kind: 'lamp' }); }))).toBe(false));
  it('of a shop stand on a floor, all the way to the room behind', () => { const s = drawn((q) => shop(q, { wide: 3.5, high: 2.75, room: 8 })), g = s.build(), at = g.getAttribute('position'), n = g.getAttribute('normal'); let far = 0; for (let i = 0; i < at.count; i++) if (Math.abs(at.getY(i)) < 1e-6 && n.getY(i) > .9) far = Math.min(far, at.getZ(i)); expect(far).toBeLessThanOrEqual(-.75); });
  it('hold for shops: a shut front is dark, an open one is lit', () => { expect(drawn((s) => shutFront(s, { wide: 3.5, high: 2.75 })).lamps).toHaveLength(0); expect(drawn((s) => shop(s, { wide: 3.5, high: 2.75, room: 8 })).lamps.length).toBeGreaterThan(0); });
});

describe('every part', () => {
  const parts: Record<string, (s: Shape) => void> = {
    pier: (s) => pier(s, { high: 9 }), arch: (s) => arch(s, { span: 8, rise: 3, deep: 2 }), rail: (s) => rail(s, [[0, 0, 0], [6, 0, 0], [6, 0, 5]]), bridge: (s) => coveredBridge(s, { long: 10 }),
    ring: (s) => towerRing(s, { radius: 20 }), open: (s) => door(s, { open: true }), shut: (s) => door(s, { open: false }), front: (s) => shutFront(s, { wide: 3, high: 2.6 }), shop: (s) => shop(s, { wide: 3.5, high: 2.75, room: 8, stools: 2 }), neon: (s) => { neonSign(s, '茶館', { size: 1, colour: [1, 0, 0], both: true }); },
    'great sign': (s) => hangSign(s, '麵', { size: 1.7, colour: [1, 0, 0], turn: 52 }), 'railed balcony': (s) => balcony(s, { wide: 3, kind: 'rail' }), 'walled balcony': (s) => balcony(s, { wide: 3, kind: 'wall' }), kitchen: (s) => shop(s, { wide: 3.9, high: 2.75, room: 13, stand: .9 }),
  };
  for (const [name, draw] of Object.entries(parts)) it(`${name} faces outwards`, () => expect(inside(drawn(draw))).toBeLessThan(.01));
  it('turned inside out would be caught', () => expect(inside(drawn((s) => s.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], { scan: 'plain' }, { normal: [0, 0, -1] })))).toBe(1));
  it('stays cheap: a shop under 4,000 triangles, a bridge under 4,000, a ring of doors and windows under 40,000', () => { expect(drawn(parts.shop).triangles).toBeLessThan(4000); expect(drawn(parts.bridge).triangles).toBeLessThan(4000); expect(drawn(parts.ring).triangles).toBeLessThan(40000); });
});

describe('the cloth of an awning', () => {
  /** metres that the strips stand apart at their seams, at the worst place */
  const slit = (at: ArrayLike<number>, normal: ArrayLike<number>): number => {
    const seen = new Map<string, [number, number]>(); let worst = 0;
    for (let i = 0; i < at.length / 3; i++) { const up = normal[i * 4 + 1]!; if (Math.abs(up) < 64) continue; const key = [Math.sign(up), at[i * 3]!.toFixed(3), at[i * 3 + 2]!.toFixed(3)].join(), y = at[i * 3 + 1]!, [lo, hi] = seen.get(key) ?? [y, y], next: [number, number] = [Math.min(lo, y), Math.max(hi, y)]; seen.set(key, next); worst = Math.max(worst, next[1] - next[0]); }
    return worst;
  };
  const g = drawn((s) => awning(s, { wide: 3.4, out: 1.2, drop: .4 })).build(), at = Array.from(g.getAttribute('position').array), n = Array.from(g.getAttribute('normal').array);
  it('is closed at every seam', () => expect(slit(at, n)).toBeLessThan(.001));
  it('would be caught with one strip hung a centimetre lower, as it once was', () => { const torn = at.slice(); for (let i = 0; i < 24; i++) torn[i * 3 + 1]! -= .01; expect(slit(torn, n)).toBeGreaterThan(.009); });
});

describe('wall corners', () => {
  it('keeps the normal, local picture and rain distances when turning a wall', () => {
    const s = new Shape();
    s.at([4, 6, 8], 90, () => s.quad([0, 0, 0], [2, 0, 0], [2, 3, 0], [0, 3, 0], { scan: 'plain' }, { u0: 7, v0: 11 }));
    const g = s.build();
    expect([...g.attributes.position!.array]).toEqual([4, 6, 8, 4, 6, 6, 4, 9, 6, 4, 9, 8]);
    expect([...g.attributes.normal!.array]).toEqual([127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0]);
    expect([...g.attributes.uv!.array]).toEqual([7, 11, 9, 11, 9, 14, 7, 14]);
    expect([...g.attributes.aRun!.array]).toEqual([3, 0, 3, 0, 0, 3, 0, 3]);
  });
  it('uses the four hand-placed corners when the picture is tilted', () => {
    const s = new Shape();
    s.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], { scan: 'plain', turn: true }, { uv: [[0, 2], [4, 3], [5, 7], [1, 6]] });
    expect([...s.build().attributes.uv!.array]).toEqual([2, 0, 3, 4, 7, 5, 6, 1]);
  });
});

describe('painting over', () => {
  it('keeps the size of the scan in metres, and leaves alone what was there before', () => {
    const s = new Shape(), wall = (scan: string): void => s.quad([0, 0, 0], [3, 0, 0], [3, 3, 0], [0, 3, 0], { scan, tint: [1, 1, 1] }); wall('roof-tin'); const from = s.points; wall('roof-tin');
    s.repaint(from, (scan, t) => scan === 'roof-tin' ? { scan: 'metal-sheet', tint: [t[0] * 1.5, t[1], t[2]] } : null);
    const plain = new Shape(); plain.quad([0, 0, 0], [3, 0, 0], [3, 3, 0], [0, 3, 0], { scan: 'metal-sheet', tint: [1.5, 1, 1] });
    const [a, b] = [s.build(), plain.build()]; for (const name of ['uv', 'aTint']) { const [all, want] = [a, b].map((g) => Array.from(g.getAttribute(name).array)); all!.slice(want!.length).forEach((v, i) => expect(v).toBeCloseTo(want![i]!, 4)); expect(all!.slice(0, want!.length)).not.toEqual(want); }
  });
});

describe('walls', () => {
  it('leave the opening open', () => {
    const area = (s: Shape): number => { const g = s.build(), p = g.getAttribute('position'), at = g.getIndex()!; let sum = 0; for (let i = 0; i < at.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => at.getX(i + k)); if (Math.abs(p.getZ(a)) + Math.abs(p.getZ(b)) + Math.abs(p.getZ(c)) < 1e-6) sum += Math.abs((p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a))) / 2; } return sum; };
    expect(area(drawn((s) => wallWith(s, [-2, 0, 2, 3], [[-.5, 0, .5, 2]], { scan: 'plain' })))).toBeCloseTo(10, 3);
  });
});

describe('neon', () => {
  it('only wears words of the sign list', () => { const known = new Set(SIGNS.map((w) => w.text)); for (const w of words.words) expect(known.has(w.text), w.text).toBe(true); });
  it('traces great letters as closed rings, openings and all, from the same list', () => {
    const known = new Set(words.words.flatMap((w) => [...w.text]));
    for (const [char, rings] of Object.entries(outline)) { expect(known.has(char), char).toBe(true); for (const ring of rings) { const [a, b] = [ring[0], ring[ring.length - 1]]; expect(Math.hypot(a[0] - b[0], a[1] - b[1]), char).toBeLessThan(.01); } }
    // (押 has its four windows, and the bold 麵 once lost its small ones)
    expect(outline['押'].length).toBeGreaterThanOrEqual(5); expect(outline['麵'].length).toBeGreaterThanOrEqual(8);
  });
  it('refuses a character nobody has bent', () => expect(() => neonSign(new Shape(), '龘', { size: 1, colour: [1, 0, 0] })).toThrow('has not been bent'));
});

describe('the test street', () => {
  // a mirror leaves out everything that wears the mirroring material: with walls in it, the street mirrored sky through them
  it('keeps the wet ground apart from all that it mirrors', () => { for (const place of [lane, gorge]) { const wet = new Shape(); place(new Shape(), wet); const box = wet.build().boundingBox!; expect(wet.triangles).toBeGreaterThan(0); expect(box.min.y).toBe(0); expect(box.max.y).toBe(0); } });
  it('has crooked walls: neighbours stand out by different amounts, and the list of solids knows of it', () => {
    const juts = GORGE_BOXES.filter(([low]) => low[1] > 3 && low[1] < 40).map(([low, high]) => high[0] <= 0 ? high[0] : -low[0]); expect(new Set(juts.map((x) => x.toFixed(1))).size).toBeGreaterThan(20);
  });
  it('leaves its camera and the way up the street free of boxes', () => { const [x, y] = GORGE_SPOT.eye; for (let z = GORGE_SPOT.eye[2]; z > -60; z -= .5) for (const [low, high] of GORGE_BOXES) expect(low[0] < x && x < high[0] && low[1] < y && y < high[1] && low[2] < z && z < high[2]).toBe(false); });
});

describe('steam', () => {
  const pink = { at: [0, 2.4, .3], colour: [1, .1, .6], power: 18, reach: 6, kind: 'sign' } as const, warm = { at: [0, 2, 0], colour: [1, .7, .4], power: 34, reach: 7.5, kind: 'room' } as const;
  it('is warm by the pot and pink over the shaded lamp', () => { const [r, g] = litBy([pink, warm], [0, 1.2, .2]), [R, G] = litBy([pink, warm], [0, 3.1, .2]); expect(g / r).toBeGreaterThan(.4); expect(G / R).toBeLessThan(.25); });
  it('would be cream all the way up if the lamp had no shade', () => { const [R, G] = litBy([pink, { ...warm, kind: 'lamp' }], [0, 3.1, .2]); expect(G / R).toBeGreaterThan(.3); });
});
describe('a part with a broken size', () => {
  it('is told at once and by its place, and a sound one goes in', () => {
    const paint = { scan: 'plain' } as const; expect(() => drawn((s) => s.box([0, 0, 0], [0 / 0, 1, 1], paint))).toThrow(/point without a place/); expect(() => drawn((s) => s.tube([[0, 0, 0], [0, undefined as unknown as number, 0]], .1, paint))).toThrow(/plain/);
    expect(drawn((s) => s.box([0, 0, 0], [1, 1, 1], paint)).points).toBeGreaterThan(7);
  });
});

describe('a shape that has been built', () => {
  const some = (s: Shape): void => { door(s, { open: true }); s.box([0, 0, 0], [1, 2, .3], { scan: 'plain', tint: [.3, .7, 1.4], wet: .4, glow: .5 }, { bevel: .03 }); s.repaint(4, () => ({ tint: [.9, .5, .2], grime: .3 })); };
  const all = (s: Shape): string[] => { const g = s.build(); return [...Object.entries(g.attributes).map(([k, a]) => `${k} ${a.array.constructor.name} ${[...a.array].join()}`), `index ${g.index!.array.constructor.name} ${[...g.index!.array].join()}`]; };
  it('gives the same mesh a second time, in arrays of its own', () => { const s = drawn(some), g = s.build(), h = s.build(); expect(all(s)).toEqual(all(drawn(some))); for (const k of Object.keys(g.attributes)) expect(h.attributes[k]!.array, k).not.toBe(g.attributes[k]!.array); });
  it('can be drawn on, painted over and read, as if it never had been', () => {
    const more = (s: Shape): void => { s.tube([[0, 0, 0], [0, 1, 0], [1, 2, 0]], .05, { scan: 'plain' }); s.tri(0, 1, 2); s.repaint(2, (_, t) => ({ tint: [t[0], t[1] / 2, t[2]] })); }, s = drawn(some), t = drawn(some), corners = (q: Shape): number[] => { const out: number[] = []; q.each((a, b, c) => out.push(...[...a, ...b, ...c].map(Math.fround))); return out; };
    s.build(); expect([s.points, s.triangles]).toEqual([t.points, t.triangles]); expect(corners(s)).toEqual(corners(t)); more(s); more(t); expect([s.points, s.triangles]).toEqual([t.points, t.triangles]); expect(all(s)).toEqual(all(t));
  });
  it('no longer keeps the lists it was drawn in', () => { const s = drawn(some); s.build(); const lists = Object.entries(s).filter(([k, v]) => Array.isArray(v) && v.length && !['lamps', 'panes', 'boards', 'bills'].includes(k)).map(([k]) => k); expect(lists).toEqual([]); });
});

// 23 December: a shut street asked for two characters nobody had bent, twice; its look threw, and nothing was published for half an hour
it('has tubes for every character that a file hanging neon signs names', () => {
  const quiet = ['src/districts/dragon-gate/complaints.ts'] /* (its other words are painted) */, bent = new Set(Object.keys(neon)), lacks: string[] = [];
  for (const name of readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((q) => q.endsWith('.ts'))) {
    const file = join('src', name), text = readFileSync(file, 'utf8'); if (quiet.includes(file) || !/hangSign|neonSign/.test(text)) continue;
    for (const [, word] of text.matchAll(/['"`]([^'"`\n]*)['"`]/g)) for (const c of word!) if (/\p{Script=Han}/u.test(c) && !bent.has(c)) lacks.push(`${file}: ${c}`);
  }
  expect(lacks, 'add the word to src/look/parts/words.json and run tools/look/neon.py').toEqual([]);
});
