// Whoever is far off is drawn, once, as the same person as near by (src/crowd/specks.ts)
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { AFAR, CrowdView, SPECK, type Live } from '../../src/crowd/view';
import { Specks, speckGeometry } from '../../src/crowd/specks';
import { nightDye, nightRoster } from '../../src/crowd/wardrobe';
import { Crowd } from '../../src/town/crowd';
import { lookOf } from '../../src/town/looks';
import type { TownPlan } from '../../src/town/plan';
import { people, LONG } from './street';

const dye = { coat: [.1, .2, .3], trim: [0, 0, 0], legs: [.4, .5, .6] } as const, eye = { x: 0, y: 1.6, z: 0 };
const data = (m: THREE.Mesh, name: string, i: number): number[] => { const a = m.geometry.getAttribute(name); return [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)]; };
const lens = (): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(46, 1.7, .1, 900); c.position.set(0, 1.6, 0); c.rotation.y = Math.PI; c.updateMatrixWorld(true); return c; };
const view = async (far: boolean): Promise<CrowdView> => { const v = new CrowdView(new THREE.Scene(), lens(), { bodies: 0, roster: nightRoster(24).filter((o) => o.look === lookOf('shop')).slice(0, 1), most: 8, dye: nightDye, night: true, far }); await v.make(); return v; };
const one = (id: string, z: number, more: Partial<Live> = {}): Live => ({ who: { id, role: 'watcher', voice: 'shop', seed: 5, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: z, idle: true, act: null, job: null, ...more });

it('has fifty-two triangles, and stands where it is put, in its own colours', () => {
  expect(speckGeometry().attributes.position.count / 3).toBe(52);
  const s = new Specks(2), at = { x: 1, y: 2, z: 3, facing: .5, pace: 0, beat: 0, tall: 1, dye: dye as never }; s.begin(0); s.add(at, 0); s.add({ ...at, seat: .45, brolly: [1, 0, 0] }, 0); s.add(at, 0); s.end();
  expect(s.count).toBe(2); expect(data(s.mesh, 'iAt', 0)).toEqual([1, 2, 3, .5]); expect(data(s.mesh, 'iCoat', 0)[0]).toBeCloseTo(.1); expect(data(s.mesh, 'iAt', 1)[1]).toBeCloseTo(1.7); expect(data(s.mesh, 'iLegs', 1)[3]).toBe(1);
});
it('draws whoever is small as a speck and nobody twice; without `far` nobody beyond the old limit', async () => {
  const near = one('near', SPECK * .4), small = one('small', SPECK * 2.2), out = one('out', AFAR + 5), v = await view(true); v.draw(1 / 60, 1, eye, [near, small, out]); expect(v.seen).toMatchObject({ figures: 1, specks: 1 });
  const old = await view(false); old.draw(1 / 60, 1, eye, [near, small, out]); expect(old.seen).toMatchObject({ figures: 1, specks: 0 });
});
it('leaves the tiny ones where they were given last, sends only what is new, and draws whoever else is small beside them', async () => {
  const v = await view(true), a = one('a', SPECK * 2), b = one('b', SPECK * 2.5), c = one('c', SPECK * 1.5), mesh = v.group.getObjectByName('specks') as THREE.Mesh, buf = (mesh.geometry.getAttribute('iAt') as unknown as THREE.InterleavedBufferAttribute).data as unknown as { updateRanges: { start: number; count: number }[] };
  const sent = (): number[] => buf.updateRanges.splice(0).flatMap((r) => [r.start / 20, r.count / 20]);
  v.draw(1 / 60, 1, eye, [], null, () => [a, b]); expect(v.seen).toMatchObject({ specks: 2 }); expect(sent()).toEqual([0, 2]);
  v.draw(1 / 60, 1, eye, [], null, () => null); expect(v.seen).toMatchObject({ specks: 2 }); expect(sent(), 'nothing is new').toEqual([]);
  v.draw(1 / 60, 1, eye, [c], null, () => null); expect(v.seen).toMatchObject({ specks: 3 }); expect(data(mesh, 'iAt', 2)[2]).toBeCloseTo(SPECK * 1.5); expect(data(mesh, 'iAt', 0)[2]).toBeCloseTo(SPECK * 2); expect(sent()).toEqual([2, 1]);
  v.draw(1 / 60, 1, eye, [], null, () => null); expect(v.seen).toMatchObject({ specks: 2 });
  v.draw(1 / 60, 1, eye, [], null, () => [b]); v.draw(1 / 60, 1, eye, [c], null, () => null); expect(v.seen).toMatchObject({ specks: 2 }); expect(sent(), 'a picture that was never drawn: all of it goes').toEqual([0, 2]);
});
it('lets whoever walks go on between two times, and whoever comes in then stands where they are', () => {
  const s = new Specks(4), walker = (z: number) => ({ x: 0, y: 0, z, facing: Math.PI / 2, pace: 1.2, beat: 0, tall: 1, dye: dye as never }), { since } = s as unknown as { since: { value: number } }, x = (i: number): number => data(s.mesh, 'iAt', i)[0]! + 1.2 * since.value;
  s.begin(10); s.add(walker(1), 10); s.keeps(); s.end(); expect(x(0)).toBeCloseTo(0); s.again(10.05); s.add({ ...walker(2), x: 5 }, 10.05); s.end(); expect(x(0)).toBeCloseTo(.06); expect(x(1)).toBeCloseTo(5); expect(data(s.mesh, 'iHow', 1)[0]).toBeCloseTo(data(s.mesh, 'iHow', 0)[0]!);
  s.begin(10.1); s.add({ ...walker(1), x: .12 }, 10.1); s.end(); expect(x(0), 'no step back').toBeCloseTo(.12);
});
it('gives the tiny ones every third time, at once when somebody wakes, and each sleeper to one side only', () => {
  const crowd = new Crowd(), hero = { x: 0, y: 0, z: 0 }, w = { hero, vel: hero, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }; crowd.add({ residents: people(120) } as unknown as TownPlan); hero.z = -9 * LONG; crowd.tick(1 / 60, w);
  const from = { x: 0, y: 0, z: -LONG / 2 }, far0 = [...crowd.dozing(from, 9 * LONG)].map((a) => a.far).sort((a, b) => a - b), look = { at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, from.z, 1], zoom: 1, small: (far0[59]! + far0[60]!) / 2 }, tiny = (): string[] | null => { const l = crowd.tiny(from, 9 * LONG, () => true, look); return l && [...l].map((a) => a.who.id); };
  const far = tiny()!, near = [...crowd.dozing(from, 9 * LONG, () => true, look)].map((a) => a.who.id); expect(far.length).toBeGreaterThan(5); expect(near.length).toBeGreaterThan(5); expect(new Set([...far, ...near]).size).toBe(far.length + near.length); expect(far.length + near.length).toBe(120);
  expect([tiny(), tiny()]).toEqual([null, null]); expect(tiny()).toEqual(far); hero.z = 0; for (let i = 0; i < 30; i++) crowd.tick(1 / 60, w); expect(crowd.size).toBeGreaterThan(0); expect(tiny(), 'somebody woke').not.toBeNull();
});
it('goes on from the same spot when somebody falls asleep behind him, and is asked only for whoever is in the picture', () => {
  const crowd = new Crowd(), hero = { x: 0, y: 0, z: 0 }, w = { hero, vel: hero, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }; crowd.add({ residents: people(400) } as unknown as TownPlan);
  for (let i = 0; i < 300; i++) crowd.tick(1 / 60, w); /* (whoever steps out of his way beside him is never that far off at once) */ const was = new Map([...crowd.awake].filter((a) => a.far > 22).map((a) => [a.who.id, { ...a.pos }])); expect(was.size).toBeGreaterThan(5);
  hero.z = -4 * LONG; crowd.tick(1 / 60, w); let gap = 0; for (const a of crowd.dozing(hero, 9 * LONG)) { const p = was.get(a.who.id); if (p) gap = Math.max(gap, Math.hypot(a.pos.x - p.x, a.pos.z - p.z)); }
  expect(gap).toBeLessThan(.25); expect([...crowd.dozing(hero, 9 * LONG, () => false)]).toHaveLength(0);
});
it('lets whoever walks farther off go on evenly between their thoughts, also when the pictures are slow', () => {
  for (const rate of [60, 20]) {
    const crowd = new Crowd(), hero = { x: 0, y: 0, z: 0 }, w = { hero, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }; crowd.add({ residents: people(400) } as unknown as TownPlan);
    for (let i = 0; i < 10 * rate; i++) crowd.tick(1 / rate, w);
    const was = new Map<string, { x: number; z: number }>(), steps: number[] = []; let turns = 0;
    for (let i = 0; i < 8 * rate; i++) {
      crowd.tick(1 / rate, w); if (i > rate) turns = Math.max(turns, crowd.thought);
      for (const a of crowd.awake) { const p = was.get(a.who.id), pace = Math.hypot(a.vel.x, a.vel.z); if (p && a.doing === 'walk' && a.far > 22 && pace > .6 && Math.abs(pace - a.who.pace) < .1) steps.push(Math.hypot(a.pos.x - p.x, a.pos.z - p.z) * rate / pace); was.set(a.who.id, { x: a.pos.x, z: a.pos.z }); }
    }
    steps.sort((a, b) => a - b); expect(steps.length).toBeGreaterThan(200); const at = (k: number): number => steps[Math.floor(steps.length * k)]!;
    expect(at(.03), `${rate} pictures a second: nobody stops`).toBeGreaterThan(.6); expect(at(.97), `${rate} pictures a second: nobody jumps`).toBeLessThan(1.5); expect(turns, 'they take turns').toBeLessThan(crowd.size * .7);
  }
});
it('looks sleepers up in their day by turns, and nobody jerks for it', () => {
  const crowd = new Crowd(), hero = { x: 0, y: 0, z: -9 * LONG }, w = { hero, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }; crowd.add({ residents: people(400) } as unknown as TownPlan); crowd.tick(1 / 60, w);
  const from = { x: 0, y: 0, z: -LONG / 2 }, look = { at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, from.z, 1], zoom: 1 }, was = new Map<string, { x: number; z: number }>(), steps: number[] = []; let turns = 0, all = 0;
  for (let i = 0; i < 400; i++) {
    crowd.tick(1 / 60, w);
    for (const a of crowd.dozing(from, 9 * LONG, () => true, look)) { const p = was.get(a.who.id); if (i > 4) { all++; if ((a as unknown as { turn: boolean }).turn) turns++; } if (p && a.doing === 'walk') steps.push(Math.hypot(a.pos.x - p.x, a.pos.z - p.z) * 60 / a.who.pace); was.set(a.who.id, { x: a.pos.x, z: a.pos.z }); }
  }
  steps.sort((a, b) => a - b); expect(steps.length).toBeGreaterThan(5000); expect(steps[Math.floor(steps.length * .01)]!).toBeGreaterThan(.9); expect(steps[Math.floor(steps.length * .99)]!).toBeLessThan(1.1); expect(steps.at(-1)!).toBeLessThan(6); expect(turns / all).toBeCloseTo(.25, 1);
});
it('leaves out whoever is far off in the dark, the darker the nearer, and nobody in the light', () => {
  const far = (lit: number | undefined, z: number): number => { const crowd = new Crowd(), hero = { x: 0, y: 0, z: -900 }, who = { ...people(400).find((r) => !r.walks.length)!, ...(lit !== undefined && { lit }) }; who.stops = [{ ...who.stops[0]!, spot: { ...who.stops[0]!.spot, x: 0, y: 0, z } }]; crowd.add({ residents: [who] } as unknown as TownPlan); crowd.tick(1 / 60, { hero, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }); return [...crowd.dozing({ x: 0, y: 0, z: 0 }, 200)].length; };
  expect([far(0, 44), far(0, 47), far(.3, 53), far(.3, 57), far(.6, 199), far(undefined, 199), far(1, 201)]).toEqual([1, 0, 1, 0, 1, 1, 0]);
});
