// P7: big falls kill, and what saves him saves him. Every fall here goes through the real controller.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { Catches } from '../../src/move/catches';
import { Fall, healthAfter, hurtBy, landing } from '../../src/move/falls';
import { N } from '../../src/move/numbers';
import { buildClimbYard, type Drop, type LaneId, type Yard } from '../../src/move/yard';
import { box, floor, Hands, yard as bare } from './hands';

let place: Place;
let yard: Yard;
let catches: Catches;
beforeAll(async () => { yard = buildClimbYard(); place = new Place(await Physics.create(), yard.geo); catches = new Catches(place.phys, yard.catches); });

/** in the lane, a step back from the edge, looking out over it */
const over = (d: Drop, lane: LaneId, back = 3) => new Hands(place, { x: d.x[lane], y: d.height + 0.05, z: d.edge - back }, catches, 0);
/** a run and a jump off it, then the stick as `steer` says, until he is held or dead */
function jumpOff(h: Hands, d: Drop, steer: (h: Hands) => void, secs = 16): void {
  h.stick(0, 1);
  h.run(3, () => h.hero.pos.z > d.edge - 0.3);
  h.pad.tap('jump');
  h.stick(0, 0);
  h.run(0.2);
  h.run(secs, () => { steer(h); return h.hero.dead || (h.hero.grounded && h.hero.st === 'move') || h.hero.st === 'swim'; });
}
/** holds him this far out from the wall */
const keep = (h: Hands, d: Drop, out: number) => { const k = (d.edge + out - h.hero.pos.z) * 0.5 - h.hero.vel.z * 0.18; h.stick(0, Math.max(-1, Math.min(1, k))); };

describe('the rule', () => {
  it('is clean to 7 m, hurts to 25 m and kills over it', () => {
    expect([landing(7), landing(7.1), landing(25), landing(25.1)]).toEqual(['clean', 'hurt', 'hurt', 'dead']);
    expect(hurtBy(7.01)).toBeCloseTo(0.05, 2);
    expect(hurtBy(25)).toBeCloseTo(0.4, 5);
    expect(healthAfter(12, 100, 24)).toBe(10); // never the last tenth
    expect(healthAfter(6, 100, 24)).toBe(6); // nor what is less already
  });
  it('counts from the highest point since something held him', () => {
    const f = new Fall(); f.held(10); f.at(12); f.at(3);
    expect(f.drop(3)).toBe(9);
    f.broken(3); expect(f.drop(3)).toBe(0);
    f.held(100); f.broken(0); expect(f.drop(0)).toBe(N.awningLeaves);
  });
  for (const [h, what] of [[24, 'hurt'], [26, 'dead']] as const) it(`${h} m on to bare ground: ${what}, ten times in ten`, async () => {
    const p = await bare([floor(0), box(0, h / 2, 0, 3, h / 2, 3)]);
    for (let i = 0; i < 10; i++) {
      // off a different side, at another pace, each time; no jump, so that the fall is as high as the step
      const a = (i * Math.PI * 2) / 10, m = new Hands(p, { x: 0, y: h + 0.03, z: 0 });
      m.hero.umbrella = false;
      m.stick(Math.sin(a), Math.cos(a));
      if (i % 2) m.pad.press('sprint');
      m.run(8, () => m.hero.dead || (m.hero.pos.y < 1 && m.hero.grounded));
      expect(m.hero.dead, `way ${i}, count ${m.hero.drop.toFixed(2)}`).toBe(what === 'dead');
      if (what === 'hurt') expect(Math.abs(m.hero.vital.hp - (100 - 100 * hurtBy(24)))).toBeLessThan(1.5);
      m.remove();
    }
  });
});

describe('what saves him, from 60, 120 and 250 m', () => {
  for (const i of [0, 1, 2]) {
    const m = [60, 120, 250][i];
    it(`${m} m: nothing does, on bare ground`, () => {
      const h = over(yard.drops[i], 'bare'); h.hero.umbrella = false;
      jumpOff(h, yard.drops[i], () => {});
      expect(h.hero.dead).toBe(true); expect(h.saw('last')).toBe(true);
      h.remove();
    });
    it(`${m} m: the hook, thrown at the last moment`, () => {
      const d = yard.drops[i], h = over(d, 'hooks'); h.hero.umbrella = false;
      jumpOff(h, d, (o) => { keep(o, d, 5); if (o.hero.last && o.hero.hook) o.pad.tap('grapple'); });
      expect(h.saw('last')).toBe(true); expect(h.hero.dead).toBe(false); expect(h.hero.vital.hp).toBe(100); expect(h.hero.pos.y).toBeGreaterThan(9);
      h.remove();
    });
    it(`${m} m: the umbrella, opened at the last moment, on an empty bar`, () => {
      const d = yard.drops[i], h = over(d, 'bare');
      let since = 0;
      h.hero.stamina = 0;
      // (a person needs a third of a second to see it and press)
      jumpOff(h, d, (o) => { o.hero.stamina = Math.min(o.hero.stamina, 1); if (o.hero.last && o.hero.last.t > 0.35 && !since) { since = 1; o.pad.press('jump'); } });
      expect(since).toBe(1); expect(h.hero.dead).toBe(false); expect(h.hero.vital.hp).toBe(100);
      h.remove();
    });
    it(`${m} m: a ledge, caught with a pressed jump`, () => {
      const d = yard.drops[i], h = over(d, 'ledges'); h.hero.umbrella = false;
      jumpOff(h, d, (o) => { keep(o, d, 1.5); const p = o.hero.pos; if (o.hero.drop > d.height - 24 && o.hero.near) o.pad.tap('jump'); void p; if (o.hero.st === 'hang') o.stick(0, -1); });
      expect(h.seen.some((e) => e.type === 'catch' && e.wrench)).toBe(true); expect(h.hero.dead).toBe(false); expect(h.hero.vital.hp).toBeCloseTo(90, 5);
      h.remove();
    });
    it(`${m} m: awnings`, () => {
      const d = yard.drops[i], h = over(d, 'awnings'); h.hero.umbrella = false; h.hero.catches.mend();
      jumpOff(h, d, (o) => keep(o, d, 3.5));
      expect(h.seen.filter((e) => e.type === 'through').length).toBeGreaterThanOrEqual(2); expect(h.hero.dead).toBe(false); expect(h.hero.vital.hp).toBeLessThan(100);
      h.remove();
    });
    it(`${m} m: a net`, () => {
      const d = yard.drops[i], h = over(d, 'net'); h.hero.umbrella = false;
      jumpOff(h, d, (o) => keep(o, d, 8));
      expect(h.hero.dead).toBe(false); expect(h.hero.vital.hp).toBe(100); expect(h.hero.pos.y).toBeGreaterThan(3.9);
      h.remove();
    });
    it(`${m} m: deep water, and he comes out of it by himself`, () => {
      const d = yard.drops[i], h = over(d, 'water'); h.hero.umbrella = false;
      jumpOff(h, d, (o) => keep(o, d, 9));
      expect(h.saw('splash')).toBe(true); expect(h.hero.dead).toBe(false);
      h.stick(0, 0);
      expect(h.run(9, () => h.hero.grounded && h.hero.st === 'move')).toBe(true);
      expect(h.hero.vital.hp).toBe(100);
      h.remove();
    });
  }
  it('not the double jump, the dash or a wall: 7 m down his legs have nothing to push on', () => {
    const d = yard.drops[0], h = over(d, 'bare'); h.hero.umbrella = false;
    jumpOff(h, d, (o) => { if (o.hero.drop > N.legsTo) { o.stick(0, -1); o.pad.tap(o.hero.drop % 2 > 1 ? 'jump' : 'dodge'); } });
    expect(h.saw('airdash')).toBe(false); expect(h.hero.dead).toBe(true);
    h.remove();
  });
  it('water that saves him says so to the end: no mark of death and no last moment as he goes under', () => {
    for (const d of yard.drops) {
      const h = over(d, 'water'), wrong: string[] = []; let sure = false;
      h.hero.onMove = (e) => { if (e.type === 'last' && sure) wrong.push('last'); };
      jumpOff(h, d, (m) => { keep(m, d, 9); const e = m.hero.ending; if (e?.on === 'water') sure = true; else if (sure && e) wrong.push(`${e.what} at ${m.hero.pos.y.toFixed(1)} m`); });
      expect(h.hero.st, `${d.height}`).toBe('swim'); expect(sure).toBe(true); expect(wrong, `${d.height}`).toEqual([]);
    }
  });
  it('he is under for a second after a long fall, and his head comes up again, however little water there is', async () => {
    for (const deep of [2.5, 3, 4, 8]) for (const from of [5, 60, 200]) {
      const p = await bare([floor(0)]), h = new Hands(p, { x: 0, y: deep + from, z: 0 }, { waters: [{ id: 'canal', x0: -30, x1: 30, z0: -30, z1: 30, top: deep, floor: 0 }] }, 0); h.hero.umbrella = false;
      h.run(14, () => h.hero.st === 'swim'); expect(h.hero.st).toBe('swim'); expect(h.hero.plunge!.at.y).toBe(deep);
      // (his hat is 1.75 m over his feet)
      let under = 0; h.run(4, () => { if (h.hero.pos.y + 1.75 < deep) under += M.tick; return under > 0.1 && h.hero.pos.y + 1.55 > deep; });
      const what = `${deep} m of water, from ${from} m: under ${under.toFixed(2)} s, at ${(h.hero.pos.y - deep).toFixed(2)}`;
      if (from > 40) expect(under, what).toBeGreaterThan(0.8); expect(under, what).toBeLessThan(2.2);
      h.run(1.5); expect(h.hero.pos.y, what).toBeGreaterThan(deep - N.swimDeep - 0.2); h.remove();
    }
  });
  it('shallow water is ground', async () => {
    const p = await bare([floor(0), box(0, 20, 0, 3, 20, 3)]);
    const h = new Hands(p, { x: 0, y: 40.03, z: 0 }, { waters: [{ id: 'puddle', x0: -30, x1: 30, z0: 3, z1: 30, top: 1.5, floor: 0 }] }, 0);
    h.hero.umbrella = false; h.stick(0, 1);
    h.run(8, () => h.hero.dead);
    expect(h.hero.dead).toBe(true);
  });
});

describe('the last moment', () => {
  it('comes in 20 deadly falls out of 20, and leaves him time', () => {
    const rows: string[] = [];
    for (let i = 0; i < 20; i++) {
      const d = yard.drops[i % 3], h = over(d, 'bare', 5 + (i % 4)); h.hero.umbrella = false;
      const a = (i * 2.4) % 6.28; let began = 0;
      h.stick(0, 1); if (i % 3 === 0) h.pad.press('sprint');
      h.run(3, () => h.hero.pos.z > d.edge - 0.2); if (i % 2) h.pad.tap('jump');
      h.run(1, () => Math.abs(h.hero.pos.y - d.height) > 0.4);
      h.run(16, () => { h.stick(-Math.abs(Math.sin(a)) * 0.6, 0.4 + Math.cos(a) * 0.4); if (i % 5 === 4 && h.hero.drop > 12) h.pad.tap('dodge'); if (h.hero.last && !began) began = h.real; return h.hero.dead; });
      expect(h.hero.dead, `fall ${i}: ${h.hero.st} ${JSON.stringify(h.hero.pos)}`).toBe(true); expect(began, `fall ${i}`).toBeGreaterThan(0);
      rows.push((h.real - began).toFixed(2)); expect(h.real - began, `fall ${i}`).toBeGreaterThan(1.4);
      h.remove();
    }
    if (process.env.SAY) console.log('seconds of it:', rows.join(' '));
  });
  it('comes after a drop that is only just deadly, too', async () => {
    const p = await bare([floor(0), box(0, 13.25, 0, 3, 13.25, 3)]), h = new Hands(p, { x: 0, y: 26.53, z: 0 });
    h.hero.umbrella = false; h.stick(0, -1);
    h.run(8, () => h.hero.dead);
    expect(h.saw('last')).toBe(true); expect(h.hero.dead).toBe(true);
  });
  it('does not come when the fall only hurts', async () => {
    const p = await bare([floor(0), box(0, 12, 0, 3, 12, 3)]), h = new Hands(p, { x: 0, y: 24.03, z: 0 });
    h.stick(0, -1); h.run(8, () => h.hero.pos.y < 1 && h.hero.grounded);
    expect(h.saw('last')).toBe(false); expect(h.hero.dead).toBe(false);
  });
  it('easy saves him by itself, with an umbrella or without', () => {
    for (const umbrella of [true, false]) {
      const d = yard.drops[1], h = over(d, umbrella ? 'bare' : 'hooks'); h.hero.umbrella = umbrella; h.hero.easy = true;
      jumpOff(h, d, (o) => keep(o, d, 5));
      expect(h.hero.dead, `umbrella ${umbrella}`).toBe(false);
      h.remove();
    }
  });
});

describe('the edge', () => {
  it('stops him at a walk, a tap or a dodge, and lets him run or jump off', () => {
    const d = yard.drops[0];
    const at = (back: number) => over(d, 'bare', back);
    // a walk
    let h = at(3); h.stick(0, 0.4); h.run(4); expect(h.hero.pos.z).toBeLessThan(d.edge); expect(h.hero.edge).not.toBeNull(); expect(h.hero.pos.z).toBeGreaterThan(d.edge - 0.7); h.remove();
    // a key held from a standstill close to it
    h = at(1.2); h.stick(0, 1); h.run(2); expect(h.hero.pos.z).toBeLessThan(d.edge); h.remove();
    // a dodge
    h = at(3); h.stick(0, 1); h.pad.tap('dodge'); h.run(0.45); h.stick(0, 0); h.run(1); expect(h.hero.pos.z).toBeLessThan(d.edge); expect(h.hero.pos.y).toBeGreaterThan(59); h.remove();
    // a lunge or a shove
    h = at(1.5); h.run(0.6, () => { h.hero.drive(0, 12); return false; }); expect(h.hero.pos.z).toBeLessThan(d.edge); h.remove();
    // a run
    h = at(8); h.stick(0, 1); h.run(2); expect(h.hero.pos.y).toBeLessThan(58); h.remove();
    // a jump, from standing at it
    h = at(3); h.stick(0, 0.4); h.run(3); h.stick(0, 1); h.pad.tap('jump'); h.run(1.5); expect(h.hero.pos.y).toBeLessThan(59); h.remove();
  });
  it('straight at it he stands still; along it he walks on', () => {
    const d = yard.drops[0], h = over(d, 'bare'); h.stick(0, 0.4); h.run(4);
    const x = h.hero.pos.x; h.run(3); expect(Math.abs(h.hero.pos.x - x)).toBeLessThan(0.05);
    h.stick(0.35, 0.2); h.run(2); expect(h.hero.pos.x - x).toBeGreaterThan(1.5); expect(h.hero.pos.y).toBeGreaterThan(59.9);
    h.remove();
  });
  it('does not stop him where the drop would not kill', async () => {
    const p = await bare([floor(0), box(0, 6, 0, 3, 6, 3)]), h = new Hands(p, { x: 0, y: 12.03, z: 0 });
    h.stick(0, -0.4); h.run(4);
    expect(h.hero.pos.y).toBeLessThan(1); expect(h.hero.vital.hp).toBeLessThan(100);
  });
});

describe('dying', () => {
  it('20 deaths: he has his legs again within 3 s, within 10 m of where he left the ground, with nothing lost', () => {
    const d = yard.drops[1], h = over(d, 'bare', 9); h.hero.umbrella = false;
    const back = new Back(h.hero, () => ({ at: yard.geo.spawn, facing: 0 }));
    h.hero.vital.hp = 63;
    const tick = () => { const pace = h.hero.pace; h.tick(); back.tick(M.tick / pace); };
    for (let i = 0; i < 20; i++) {
      const side = (i % 5) - 2;
      // (from where he stands again, at the edge, a push would not take him off it: back, and a run)
      for (let n = 0; n < 70; n++) { h.stick(0, -1); tick(); }
      for (let n = 0; n < 60 * 12 && h.hero.pos.y > d.height - 1; n++) { h.stick(side * 0.12, 1); tick(); }
      const left = { ...back.left.at };
      for (let n = 0; n < 60 * 14 && !h.hero.dead; n++) tick();
      expect(h.hero.dead, `death ${i}`).toBe(true);
      const t0 = h.real;
      h.stick(0, 0);
      for (let n = 0; n < 60 * 5 && h.hero.dead; n++) { h.real += M.tick; back.tick(M.tick); }
      expect(h.real - t0, `death ${i}`).toBeLessThan(3);
      const p = h.hero.pos;
      expect(Math.hypot(p.x - left.x, p.y - left.y, p.z - left.z), `death ${i}`).toBeLessThan(10);
      expect(h.hero.vital.hp).toBe(63);
      expect(h.hero.catches.deadly(p.x, p.y, p.z + 1)).toBe(false);
      // he can walk at once
      for (let n = 0; n < 12; n++) { h.stick(0, -1); tick(); }
      expect(Math.hypot(h.hero.vel.x, h.hero.vel.z)).toBeGreaterThan(3);
    }
    expect(back.deaths).toBe(20);
    h.remove();
  });
  it('brings him back with half his health at least', () => {
    const d = yard.drops[0], h = over(d, 'bare', 6), back = new Back(h.hero, () => ({ at: yard.geo.spawn, facing: 0 }));
    h.hero.vital.hp = 12; h.run(0.3, () => { back.tick(M.tick); return false; });
    h.hero.die();
    for (let n = 0; n < 200 && h.hero.dead; n++) back.tick(M.tick);
    expect(h.hero.vital.hp).toBe(50);
    h.remove();
  });
});
