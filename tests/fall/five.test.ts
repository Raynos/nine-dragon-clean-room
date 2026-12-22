// The five shapes from the skeleton's own numbers: each is let through, stands, and comes down when what holds it is taken away.
// Beside them, the same shapes broken one way at a time: each must be refused, and for the right reason.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { settle, solve, type Graph } from '../../src/fall/graph';
import { tips } from '../../src/fall/steady';
import { compile, forGame, type Rule } from '../../src/plan/compile';
import { five } from '../../src/plan/five';
import { data, shown } from '../../src/plan/height';
import type { Plan } from '../../src/plan/plan';
import { solids } from '../../src/plan/solids';
import { why } from './plans';

const made = new Map<string, Graph>(), graph = (n: keyof typeof five): Graph => made.get(n) ?? made.set(n, forGame(five[n]())).get(n)!;
const mask = (g: Graph, gone: number[]): Uint8Array => { const m = new Uint8Array(g.pieces.length); for (const i of gone) m[i] = 1; return m; };
const pick = (g: Graph, re: RegExp): number[] => g.pieces.flatMap((p, i) => re.test(p.id) ? [i] : []);
/** takes pieces away and follows the fall to its end: how much of each owner still stands, 0 to 1 */
const without = (g: Graph, gone: number[]): ((owner: string) => number) => { const f = settle(g, mask(g, gone), { tips }); return (o) => { const ids = g.owners.get(o)!; return ids.filter((i) => f.state.stands[i]).length / ids.length; }; };

describe('the five shapes', () => {
  for (const n of Object.keys(five) as (keyof typeof five)[]) it(`${n}: let through, and every piece stands`, () => {
    expect(why(compile(five[n]()))).toBe(''); const g = graph(n), st = solve(g, new Uint8Array(g.pieces.length)); expect(st.stands.every((v) => v === 1)).toBe(true); expect(settle(g, mask(g, []), { tips }).dead.reduce((a, b) => a + b, 0)).toBe(0);
    for (const p of g.pieces) { expect(p.y - p.hy).toBeGreaterThanOrEqual(-.01); expect(p.y + p.hy).toBeLessThanOrEqual(500.01); }
  });
  it('main tower: falls without its lowest ring, and not for one lost post at the top', () => {
    const g = graph('main tower'), all = without(g, pick(g, /^main 0\/0\//)); for (let j = 0; j < 7; j++) expect(all(`main ${j}`)).toBe(0); expect(all('main rim')).toBe(0);
    const one = without(g, pick(g, /^main 6\/2\/0,5$/)); expect(one('main 0')).toBe(1); expect(one('main 6')).toBeGreaterThan(.95);
  });
  it('great arch: lose one piece of the rib, or one foot, and arch, posts and deck come down', () => {
    const g = graph('great arch'); for (const re of [/^great arch\/9$/, /^great arch\/seat0$/]) { const left = without(g, pick(g, re)); expect(left('great arch')).toBeLessThan(.1); expect(left('arch deck')).toBeLessThan(.6); }
  });
  it('train: one leaning leg gone takes all four, and the rails over the mouth', () => {
    const g = graph('train'), f = settle(g, mask(g, pick(g, /^leaning legs\/leg0\/2$/)), { tips }), up = (re: RegExp): number => pick(g, re).filter((i) => f.state.stands[i]).length;
    expect(up(/^leaning legs\/leg/)).toBe(0); const mid = g.pieces.flatMap((p, i) => p.owner === 'railway' && p.kind === 'deck' && Math.abs(p.x - 2) < 17 ? [i] : []); expect(mid.length).toBeGreaterThan(3); expect(mid.some((i) => f.state.stands[i])).toBe(false);
    expect(up(/^railway\/pier/)).toBeGreaterThan(3);
  });
  it('train: without the tower under them the leaning legs fall too', () => { const g = graph('train'), left = without(g, pick(g, /^main 0\/0\//)); expect(left('leaning legs')).toBe(0); });
  it('Red Door: falls without its ground floor', () => { const g = graph('Red Door'); expect(without(g, pick(g, /^Red Door block\/0\//))('Red Door block')).toBe(0); });
  it('station hall: one lost pier is safe; without its piers the roof falls, and the house on the ground above it', () => {
    const g = graph('station hall'), one = without(g, pick(g, /^station hall\/pier\/1,7$/)); expect(one('house over the hall')).toBe(1);
    const all = without(g, pick(g, /^station hall\/pier\//)); expect(all('house over the hall')).toBe(0); expect(all('station hall')).toBeLessThan(.6);
  });
});

describe('the shapes broken one way at a time', () => {
  const edit = (n: keyof typeof five, f: (p: Plan) => void) => (): Plan => { const p = five[n](); f(p); return p; };
  const bad: Record<string, [Rule, string, () => Plan]> = {
    'an arch on a soft foot': ['earth', 'not on solid rock', edit('great arch', (p) => { p.earth = (x) => [{ is: x < 0 ? 'soil' : 'rock', deep: 100 }]; })],
    'an arch too thin for its length': ['arch', 'to 1, over 60', edit('great arch', (p) => { p.arches![0].deep = 2; })],
    'an arch too narrow': ['arch', 'buckles sideways', edit('great arch', (p) => { p.arches![0].wide = 6; (p.spans[0].piers as { across: number }).across = 6; p.spans[0].wide = 10; p.streets[2].wide = 8; })],
    'an arch too flat': ['arch', 'flatter than', edit('great arch', (p) => { p.arches![0].clear = 135; })],
    'an arch bridge without its arch': ['rest', 'finds nothing under it', edit('great arch', (p) => { p.arches = []; })],
    'an arch of nothing much': ['load', 'the rock at its feet', edit('great arch', (p) => { p.arches![0].solid = .1; })],
    'one leaning leg': ['lean', 'nothing leaning back', edit('train', (p) => { p.rakers![0].legs.length = 1; })],
    'two legs that lean the same way': ['lean', 'nothing leaning back', edit('train', (p) => { p.rakers![0].legs.length = 2; })],
    'legs that lean too far': ['lean', '45 is the most', edit('train', (p) => { for (const l of p.rakers![0].legs) l.head = 204 + 2 + Math.sign(l.head - 206) * -40; })],
    'a leaning leg as thin as a stick': ['post', 'to 1', edit('train', (p) => { p.rakers![0].wide = 1; })],
    'the train without its leaning legs': ['reach', 'no two supports', edit('train', (p) => { p.rakers = []; })],
    'a ring whose walls stop in the air': ['reach', 'past the last foot', edit('main tower', (p) => { p.buildings[0].voids!.push({ bays: [0, 0, 36, 5], from: 0, to: 4, why: 'one foot too few' }); })],
    'an inner street past the edge of its ring': ['air', 'over nothing', edit('main tower', (p) => { p.streets[2].line = p.streets[2].line.map(([x, z]) => [2 + (x - 2) * .8, 4 + (z - 4) * .8]); })],
    'an inner street with a house in it': ['street', 'runs into', edit('main tower', (p) => { p.buildings[3].voids = []; })],
    'a street on the ground through a house': ['street', 'runs into', edit('Red Door', (p) => { p.streets[0].line = [[173, 10, data(-58)], [173, 70, data(-58)]]; })],
    'a hall without its piers': ['reach', 'no two supports', edit('station hall', (p) => { delete p.halls![0].piers; })],
    'a hall too near the ground above': ['hall', 'of rock over it', edit('station hall', (p) => { p.halls![0].high = 59; p.ground = (x, z) => data(x > -64 && x < -42 && z > -169 && z < -51 ? -186 : -170); })],
    'a hall with needles for piers': ['post', 'over 40', edit('station hall', (p) => { p.halls![0].piers!.wide = 1; })],
    'a tower on the roof of a hall': ['ground', 'on ground that takes 500', edit('station hall', (p) => { p.buildings[0].storeys = 45; p.buildings[0].mat = 'walled'; })],
    'two halls with a thin wall between them': ['hall', 'of rock between', edit('station hall', (p) => { p.halls!.push({ ...p.halls![0], id: 'next hall', foot: [-30, -175, 4, -45] }); })],
    'a hall that breaks out of the hill': ['hall', 'breaks out of the hill', edit('station hall', (p) => { p.ground = (x) => data(x > -36 ? -240 : -186); })],
    'a hall cut in soil': ['earth', 'not rock', edit('station hall', (p) => { p.earth = () => [{ is: 'soil', deep: 100 }]; })],
    'a block above the top of the cube': ['cube', 'outside 0 to 500', edit('Red Door', (p) => { p.ground = () => data(230); p.streets = []; delete p.buildings[0].doors; })],
    'a block at a height people count from the start': ['cube', 'outside 0 to 500', edit('Red Door', (p) => { p.ground = () => -58; p.streets = []; delete p.buildings[0].doors; })],
  };
  for (const [name, [rule, says, p]] of Object.entries(bad)) it(name, () => {
    const m = compile(p()), f = m.faults.filter((q) => q.rule === rule); expect(f.map((q) => q.why).join('\n'), why(m)).toContain(says); expect(m.graph.refused).toBe(true); expect(() => forGame(p())).toThrow();
  });
});

describe('one height, and what others read', () => {
  it('data is 0 to 500, screens show -250 to 250, and it is one sum', () => { expect([0, 250, 500].map(shown)).toEqual([-250, 0, 250]); for (const v of [-250, -186, 0, 87.8, 250]) expect(shown(data(v))).toBeCloseTo(v, 9); });
  it('no other file of the plan does that sum itself', () => { for (const f of readdirSync('src/plan', { recursive: true }).map(String)) if (f.endsWith('.ts') && f !== 'height.ts') expect(readFileSync(`src/plan/${f}`, 'utf8').replace(/\/\*.*?\*\/|\/\/.*/g, '').match(/\b250\b/), f).toBe(null); });
  it('nothing in the game or its pages builds a refused plan', () => {
    const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
    for (const f of [...files('src'), ...files('pages')]) if (!f.startsWith('src/plan/') && !f.startsWith('src/fall/')) { const s = readFileSync(f, 'utf8'); if (/from '[^']*plan\/compile'/.test(s)) expect(s, f).not.toMatch(/\bkeep\b/); }
  });
  it('the pieces are solid in the game’s own physics, turned and tilted as drawn', async () => {
    const phys = await Physics.create(), g = graph('great arch'), boxes = solids(g); expect(boxes.length).toBe(g.pieces.length); phys.addStatic(boxes); phys.refreshQueries();
    // straight down onto the deck, then onto the rib beside it where it slants
    const deck = phys.cast(-8, 495, -61, 0, -1, 0, 400)!; expect(495 - deck.t).toBeCloseTo(data(87.8), 1);
    const rib = g.pieces[pick(g, /^great arch\/3$/)[0]], up = 1 / Math.cos(rib.tilt) * rib.hy; expect(rib.tilt).toBeGreaterThan(.3);
    const hit = phys.cast(rib.x, rib.y - 40, rib.z + rib.hz - .2, 0, 1, 0, 80)!; expect(rib.y - 40 + hit.t).toBeCloseTo(rib.y - up, 1);
  });
});
