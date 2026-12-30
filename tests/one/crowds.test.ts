import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
// (what they are cut from needs workers; who stands where does not)
const views: unknown[] = vi.hoisted(() => []);
vi.mock('../../src/crowd/view', () => ({ CrowdView: class { group = new THREE.Group(); constructor() { views.push(this); } async make(): Promise<void> {} drew: unknown[] = []; draw(_a: number, _b: number, _c: unknown, who: Iterable<unknown>): void { this.drew = [...who]; } stop() { this.drew = []; } } }));
const { inWay, marketCrowd, passengers } = await import('../../src/one/crowds');

const stage = () => ({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), hero: { pos: { x: 0, y: 0.05, z: 3.4 } } }), T = 1 / 60;
describe('the passengers', () => {
  it.each([20,30,60,120])('hears the actual gestures from the two shoulders in a moving car at %i Hz', async hz => {
    const g = stage(), dt = 1/hz;
    const heard: Array<{ name: string; x: number; y: number; z: number }> = [];
    let offset = 80;
    const p = await passengers({ ...g,
      cityOf: v => ({ x: v.x - 9, y: v.y + 249, z: v.z + offset }),
      sound(name, at) { if (name.startsWith('cabin-')) heard.push({ name, ...at! }); },
    });
    function wait(line: string, seconds: number) {
      for (let n = 0; n < Math.round(seconds*hz); n++) {
        offset -= dt;
        p.aisle.hear(line, dt, 0, g.hero.pos);
        p.tick(dt);
      }
    }
    wait('evening', 5);
    expect(heard).toEqual([]);
    wait('evening', 3);
    wait('fit', 2);
    expect(heard.map(x => x.name)).toEqual(['cabin-shift']);
    wait('other', 5);
    expect(heard.map(x => x.name)).toEqual(['cabin-shift', 'cabin-strap', 'cabin-lapel']);
    for (const x of heard) {
      expect(x.y).toBeGreaterThan(250.13);
      expect(x.y).toBeLessThan(250.57);
      expect(x.x > -9).toBe(x.name !== 'cabin-lapel');
    }
    expect(heard[1]!.z).toBeCloseTo(80-10-.50-1.7, 0);
    expect(heard[2]!.z).toBeCloseTo(80-10-1.64-2, 0);
    p.stop();
  });

  it('never queues clothing behind a cut or plays it on a skipped inspection', async () => {
    const g = stage(), heard: string[] = [];
    const p = await passengers({ ...g, sound: name => heard.push(name) });
    for (const line of ['evening', 'fit', 'other']) {
      p.aisle.hear(line, .15, 0, g.hero.pos);
      p.tick(.15);
    }
    p.back(true);
    for (let j=0; j<175; j++) {
      p.aisle.hear('other', .05, 0, g.hero.pos);
      p.tick(.05);
    }
    expect(heard.filter(id => id.startsWith('cabin-'))).toEqual([]);
    p.stop();
  });

  it('trades a private smile at the joke and loses it at the name, leaving the bird keeper time to look up', async () => {
    for (const hz of [24, 60, 90]) {
      const g = stage(), p = await passengers(g);
      const advance = (line: string, seconds: number) => {
        for (let i = 0; i < Math.round(hz * seconds); i++) { p.aisle.hear(line, 1 / hz, 0, g.hero.pos); p.tick(1 / hz); }
      };
      const [keeper, porter, buyer] = [p.people[0]!, p.people[6]!, p.people[7]!];
      advance('fit', .37);
      expect(porter.expression?.smileL ?? 0).toBe(0);
      advance('fit', .93);
      expect(porter.expression?.smileL).toBeGreaterThan(.25);
      expect(buyer.expression?.smileR).toBeGreaterThan(.16);
      advance('other', .88);
      expect(porter.expression?.smileL ?? 0).toBe(0);
      expect(keeper.gaze).toBe(p.aisle.canary);
      expect(keeper.expression?.smile).toBeGreaterThan(.1);
      advance('other', 1.21);
      expect(keeper.expression?.smile ?? 0).toBe(0);
      expect(buyer.expression?.browSad).toBeGreaterThan(.19);
      expect(porter.expression?.jaw).toBeGreaterThan(.025);
      advance('other', 6);
      expect(porter.expression).toBeNull();
      p.back(true);
      for (const rider of p.people) expect(rider.expression).toBeNull();
      p.stop();
    }
  });

  it('tracks the moving bucket with staggered eye and head turns, then gives the hatch cue', async () => {
    const g = stage(), p = await passengers(g);
    const next = (line: string, count: number, spoken = 0) => {
      for (let i = 0; i < count; i++) { p.aisle.hear(line, T, spoken, g.hero.pos); p.tick(T); }
    };
    next('evening', 60);
    const porter = p.people[6]!, shopper = p.people[7]!, jacket = porter.wears!;
    expect(porter.look).not.toBe(shopper.look);
    expect(porter.look?.x).toBe(shopper.pos.x);
    expect(jacket.coat).not.toEqual(shopper.wears!.coat);
    const child = p.people.find(q => q.who.kind === 'child')!;
    const adult = p.people.find(q => q.pos.z === child.look?.z)!;
    expect(adult.look?.z).toBe(child.pos.z);
    expect(adult.look?.y).toBeLessThan(child.look!.y);
    let leads = false;
    for (let i = 0; i < 85; i++) {
      next('evening', 1, .7);
      leads ||= porter.gaze === p.aisle.pail && porter.look !== porter.gaze;
    }
    expect(leads).toBe(true);
    p.aisle.pail.set(.25, 1.18, 2.33);
    expect(porter.look).toBe(p.aisle.pail);
    expect(shopper.look).toBe(p.aisle.pail);
    next('fit', 60);
    expect(porter.look).not.toBe(shopper.look);
    expect(p.people.some(q => q.pose === 'talk')).toBe(true);
    next('other', 60);
    expect(p.people.some(q => q.pose === 'talk')).toBe(false);
    expect(porter.look).toBe(p.aisle.chief);
    next('other', 100);
    expect(porter.look?.z).toBe(g.hero.pos.z);
    const actor = { x: .4, y: 1.65, z: 1.3 };
    p.watch(actor); p.tick(T);
    expect(p.people.every(q => q.look === actor && !q.gaze)).toBe(true);
    p.watch(null); p.back(true);
    expect(p.people.every(q => !q.gaze)).toBe(true);
    expect(p.people[6]!.wears).toBe(jacket);
    expect(p.people[0]!.look?.y).toBeGreaterThan(2.5);
  });
  it('leave a clear way from his seat to the hatch within two seconds, and nobody stands in anybody', async () => {
    const p = await passengers(stage()); p.back(); for (let i = 0; i < 120; i++) p.tick(T);
    for (const a of p.people) { if (a.pos.z < 3.4 && a.pos.z > -4.8) expect(Math.abs(a.pos.x)).toBeGreaterThan(0.95); for (const b of p.people) if (a !== b) expect(Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)).toBeGreaterThan(0.45); expect(Math.hypot(a.vel.x, a.vel.z)).toBe(0); }
  });
  it('keep clear of the guards, the sergeant and Ho, before and after', async () => {
    const p = await passengers(stage()), theirs = [[1.95, 0], [-1.95, 0], [0, 1.9], [1.15, 2.3], [-1.15, 0.9], [0, 3.4]], clear = (): void => { for (const a of p.people) for (const [x, z] of theirs) expect(Math.hypot(a.pos.x - x, a.pos.z - z)).toBeGreaterThan(0.6); };
    clear(); p.back(true); clear();
  });
  it('are not before the lens: not behind his seat, and not where the talk is filmed from', async () => {
    const p = await passengers(stage()), out = (): void => { for (const a of p.people) { if (a.pos.z > 4.5) expect(Math.abs(a.pos.x)).toBeGreaterThan(1.6); for (const [x, z] of [[0.72, 4.15], [0.8, 3.05], [0.62, 2]]) expect(Math.hypot(a.pos.x - x, a.pos.z - z)).toBeGreaterThan(0.7); } };
    out(); p.back(true); out();
  });
});
describe('whoever stands before the lens', () => {
  const him = { x: 0, y: 0.05, z: -3 }, ON = { x: 0, y: 0, z: 0 };
  it('is left out between it and him, and close by it, and nobody else is', () => {
    const eye = { x: 1.4, y: 1.8, z: -3 }; expect(inWay(eye, him, { ...ON, x: 0.7, z: -3.1 })).toBe(true); expect(inWay(eye, him, { ...ON, x: 1.6, z: -3.7 })).toBe(true);
    expect(inWay(eye, him, { ...ON, x: -0.9, z: -3 })).toBe(false); expect(inWay(eye, him, { ...ON, x: 1.6, z: -4.6 })).toBe(false);
    // (at the edge he does not flicker: once out he stays out a little longer)
    const edge = { ...ON, x: 0.7, z: -3.6 }; expect(inWay(eye, him, edge)).toBe(false); expect(inWay(eye, him, edge, true)).toBe(true);
  });
  it('is nobody on the way from the seat to the hatch, and in the talk they are all there', async () => {
    const g = stage(), p = await passengers(g), drew = (): number => { p.draw(T); return (views.at(-1) as { drew: unknown[] }).drew.length; }; g.camera.position.set(0.2, 1.9, -2.6); expect(drew()).toBe(p.people.length);
    p.back(true); for (let z = 3.4; z > -4.4; z -= 0.4) { g.hero.pos.z = z; g.camera.position.set(0, 1.9, z + 2.8); expect(drew(), `at ${z.toFixed(1)}`).toBeGreaterThan(p.people.length - 3); }
    g.hero.pos.z = -3; g.camera.position.set(1.45, 1.8, -2.6); expect(drew()).toBeLessThan(p.people.length);
  });
});
describe('the market', () => {
  it('has nobody right before his own lens, and everybody in a scene', async () => {
    const g = { ...stage(), filmed: false }, m = await marketCrowd(g), drew = (): unknown[] => { m.draw(T); return (views.at(-2) as { drew: unknown[] }).drew; }, one = m.people[0]!;
    g.hero.pos = { x: one.pos.x + 2.5, y: one.pos.y, z: one.pos.z }; g.camera.position.set(one.pos.x - .5, one.pos.y + 1.7, one.pos.z); expect(drew()).not.toContain(one); g.filmed = true; expect(drew()).toContain(one);
    g.filmed = false; g.camera.position.set(one.pos.x + 5.5, one.pos.y + 1.7, one.pos.z); expect(drew()).toContain(one);
  });
});
describe('the forty', () => {
  it('stand where they are put, walk as fast as their places move, and are there once those stop', async () => {
    const m = await marketCrowd(stage()), at = (z: number) => Array.from({ length: 40 }, (_, i) => ({ x: 14 + (i % 3) * 0.78, y: 0, z: z + Math.floor(i / 3) * 0.95, facing: 0 })), view = (): number => { m.draw(T); return 0; };
    expect(m.forty.there).toBe(false); m.forty.stands(at(9)); expect(m.forty.there).toBe(true);
    for (let i = 0; i < 60; i++) { m.forty.stands(at(9 - i * 0.02)); m.tick(T); } expect(m.forty.there).toBe(false);
    for (let i = 0; i < 12; i++) m.tick(T); expect(m.forty.there).toBe(true); view(); m.forty.gone(); expect(m.forty.there).toBe(false);
  });
  it('come down by themselves, too, in ranks', async () => { const m = await marketCrowd(stage()); m.forty.come({ x: 0, y: 0, z: 0 }, 0); for (let i = 0; i < 7 * 60; i++) m.tick(T); expect(m.forty.there).toBe(true); });
});
