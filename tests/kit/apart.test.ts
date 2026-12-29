// K8: a building that comes apart. The rules a mission leans on, and the three grey rooms, each won and each lost.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { APART, Apart, type Happened, type Rider, type SectionSpec } from '../../src/kit/apart';
import { open, play, type Bout } from '../../src/kit/bout';
import { bouts as cliffs, CLIFF, type Cliff } from '../../src/kit/bouts/cliff';
import { bouts as heaps, type Heap } from '../../src/kit/bouts/heap';
import { bouts as houses, COMES, house, House, QUIET } from '../../src/kit/bouts/house';
import type { Dress } from '../../src/foes/plain/body';
import { DRESS } from '../../src/foes/plain/dress';
import { RESIDENTS } from '../../src/kit/apart-view';
import type { Look } from '../../src/actors/mover';
import { M } from '../../src/metrics';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => ({ x, y, z, hx, hy, hz });
/** five tiles in a row, two metres each, the middle one the way on */
const ROW: SectionSpec = { id: 'row', at: { x: 0, y: 0, z: 0 }, axis: 'z', tilt: 0, open: ['x1'], room: { x0: -5, x1: 5, z0: -1, z1: 1 },
  pieces: [0, 1, 2, 3, 4].map((i) => ({ id: `t${i}`, box: box(-4 + 2 * i, -0.1, 0, 1, 0.1, 1), keeps: i === 2 })), loads: [{ id: 'bed', at: { x: -3, y: 0, z: 0 }, hx: 0.5, hy: 0.4, hz: 0.6 }] };
class Man implements Rider {
  grounded = true; hurt = 0; pos: Vec; constructor(x: number) { this.pos = { x, y: 0, z: 0 }; }
  carry(move: (p: Vec) => Vec): void { this.pos = move(this.pos); }
  struck(share: number): void { this.hurt += share; }
}
async function row(spec = ROW, x = 0): Promise<{ a: Apart; man: Man; log: (Happened & { t: number })[]; run: (secs: number, each?: () => void) => void }> {
  const phys = await Physics.create(), a = new Apart(phys, [spec]), man = new Man(x), log: (Happened & { t: number })[] = []; let t = 0;
  a.onHappened((e) => log.push({ ...e, t }));
  return { a, man, log, run: (secs, each) => { for (let i = 0; i < Math.round(secs / M.tick); i++) { t += M.tick; a.moves([man]); phys.step(); a.tick([man]); each?.(); } } };
}

describe('the rules of the fall', () => {
  it('pours dust for two full seconds before anything drops', async () => {
    const r = await row(); r.run(0.1); expect(r.a.warn('t4')).toBe(true); r.run(3);
    const dust = r.log.find((e) => e.type === 'dust')!, goes = r.log.find((e) => e.type === 'goes')!;
    expect(goes.t - dust.t).toBeGreaterThanOrEqual(APART.dust - M.tick * 1.5); expect(goes.t - dust.t).toBeLessThan(APART.dust + 0.1);
  });
  it('does not let the way on go before he has been over it', async () => {
    const r = await row(); r.run(0.1); expect(r.a.warn('t2')).toBe(false); expect(r.a.piece('t2').state).toBe('stands');
    r.man.pos.x = 2; r.run(0.1); expect(r.a.warn('t2')).toBe(true);
  });
  it('would have lost the way on, had it not been marked', async () => {
    const r = await row({ ...ROW, pieces: ROW.pieces.map((p) => ({ ...p, keeps: false })) }); r.run(0.1); r.a.warn('t2'); r.run(2.2);
    expect(r.a.on(r.man.pos)).toBeNull();
  });
  it('folds behind him and never under him', async () => {
    const r = await row(ROW, -4); r.a.trail(['t0', 't1', 't2', 't3', 't4'], 2); let bare = 0;
    r.run(8, () => { r.man.pos.x = Math.min(4, r.man.pos.x + 1.5 * M.tick); if (!r.a.on(r.man.pos)) bare++; });
    expect(bare).toBe(0); expect(r.a.piece('t0').solid).toBe(false); expect(r.a.piece('t2').solid).toBe(false); expect(r.a.piece('t4').state).toBe('stands');
  });
  it('takes whoever stands in it along when it leans, in three to five seconds', async () => {
    const r = await row(ROW, 3), b = r.a.section('row'); r.a.lean('row', { tilt: -0.2, drop: 1, secs: 1 }); let secs = 0;
    r.run(6, () => { if (b.moving) secs += M.tick; });
    expect(secs).toBeGreaterThan(APART.least - 0.1); expect(secs).toBeLessThan(APART.most + 0.1);
    expect(b.local(r.man.pos).x).toBeCloseTo(3, 2); expect(b.local(r.man.pos).y).toBeCloseTo(0, 2); expect(r.man.pos.y).toBeLessThan(-1);
  });
  it('slides its furniture down the slope, over him and out at the open side', async () => {
    const r = await row(ROW, 1); r.a.lean('row', { tilt: -0.3 }); r.run(9);
    expect(r.a.section('row').loads[0].state).toBe('over'); expect(r.man.hurt).toBeCloseTo(APART.share, 5);
    const level = await row(ROW, 1); level.run(9); expect(level.a.section('row').loads[0].state).toBe('stands');
  });
  it('groans when he stands about for forty seconds, and drops a corner he is not on', async () => {
    const r = await row(ROW, -4); r.run(39); expect(r.log.some((e) => e.type === 'groans')).toBe(false); r.run(2);
    expect(r.log.some((e) => e.type === 'groans')).toBe(true); expect(r.a.piece('t0').state).toBe('stands');
    expect(r.a.section('row').pieces.some((p) => p.state === 'dust')).toBe(true);
  });
  it('is built up again for a second try; without that he would have no floor', async () => {
    const ids = ['t0', 't1', 't2', 't3', 't4'], run = async (again: boolean) => {
      const r = await row(ROW, -4); r.a.trail(ids, 1, 0.2); r.run(6, () => { r.man.pos.x = Math.min(4, r.man.pos.x + 3 * M.tick); }); expect(r.a.piece('t1').solid).toBe(false);
      if (again) r.a.mends(ids); r.man.pos.x = -4; r.run(0.05); return r;
    };
    expect((await run(false)).a.on({ x: -4, y: 0, z: 0 })).toBeNull();
    const r = await run(true); expect(r.a.on({ x: -4, y: 0, z: 0 })?.id).toBe('t0'); r.run(6, () => { r.man.pos.x = Math.min(4, r.man.pos.x + 3 * M.tick); }); expect(r.a.piece('t1').solid).toBe(false);
  });
  it('shears off over him, takes nobody along, and is gone', async () => {
    const r = await row({ ...ROW, over: true }, 0), s = r.a.section('row'); r.a.shears('row', 0, 1); r.run(1); expect(s.off.z).toBeGreaterThan(1); expect(r.man.pos).toEqual({ x: 0, y: 0, z: 0 });
    r.run(9); expect(s.lost).toBe(true); expect(s.moving).toBe(false);
  });
  it('drops at once when its ropes give, and is wound up again with him in it', async () => {
    const r = await row(ROW, 0), s = r.a.section('row'); r.a.gives('row', 0.5); r.run(0.4); expect(s.drop).toBeCloseTo(0.5, 5); expect(r.man.pos.y).toBeCloseTo(-0.5, 5);
    r.run(1, () => s.wound(0, 0.6)); expect(s.drop).toBe(0); expect(r.man.pos.y).toBeCloseTo(0, 5);
  });
});

const go = <G>(room: Bout<any>, how: string, secs: number, seed = 1) => play(room, { how, seed, secs }).then((r) => ({ ...r, g: r.game as unknown as G }));
describe('a house he fights his way down through (M6)', () => {
  it('four sections and fifty metres, with everybody out, whatever the seed', { timeout: 400_000 }, async () => {
    for (const seed of [1, 2, 3]) {
      let foesAt = 0, most = 0, jolts = 0, told = false, now = 0; const parts: [string, number][] = [];
      const r = await play(houses[0], { how: 'well', seed, secs: 260, each: (_s, g, t) => { const k = g as House; now = t; if (!told) { told = true; k.apart.onHappened((e) => { if ((e.type === 'rumbles' || e.type === 'groans') && k.part === 'quiet' && now - parts.at(-1)![1] < 11) jolts++; }); } if (!parts.at(-1) || parts.at(-1)![0] !== k.part) parts.push([k.part, t]); if (k.up.length) { most = Math.max(most, t - foesAt); } else foesAt = t; } }), g = r.game as House;
      expect(g.ended, `seed ${seed}, in ${g.part}`).toBe('done'); expect(g.saved).toBe(18); expect(r.fight.hero.pos.y).toBeLessThan(1); expect((g as unknown as { sent: number }).sent).toBe(8 + 6 + 5);
      expect(g.apart.sections.filter((s) => Math.abs(s.tilt) > 0.03).length).toBe(4);
      expect(g.rescues).toHaveLength(6); expect(Math.max(...g.rescues)).toBeLessThan(5);
      // the order of the story: the block above is gone when he is in the old stair, then the quiet, then the run
      const at = (part: string): number => parts.find(([q]) => q === part)![1];
      expect(parts.slice(-5).map(([q]) => q)).toEqual(['stair', 'seam', 'quiet', 'old', 'out']); expect(g.apart.section('upper').lost).toBe(true);
      expect(jolts, 'nothing shakes in the quiet').toBe(0); expect(at('old') - at('quiet')).toBeCloseTo(QUIET.secs, 1); expect(g.children).toBe(true);
      expect(most, 'one fight').toBeLessThan(60); // (nobody is left standing where no foot can go)
    }
  });
  it('eight come in the open room, six in the dust, five on the stair', () => { for (const [part, n] of [['fight', 8], ['dust', 6], ['stair', 5]] as const) expect(COMES[part].reduce((k, q) => k + q.who.length, 0), part).toBe(n); });
  it('whoever jumps too high over the gap comes down in the old stair, and not on its lid', { timeout: 100_000 }, async () => {
    for (const y of [14.6, 16.3, 19]) {
      let from = 0;
      const r = await play(houses[0], { how: 'idle', secs: 9, each: (s, g, t) => {
        const h = s.fight.hero, { apart } = g as House; if (t < 0.1) apart.shears('upper', 1, 0); if (!apart.section('upper').lost) return;
        if (!from) { from = t; h.teleport({ x: 11, y, z: 22.4 }, 0); (g as unknown as { stop: Vec }).stop = { x: 11, y: 13, z: 20 }; } if (t - from < 1.5) h.vel.z = 5;
      } });
      expect(from).toBeGreaterThan(0); expect(r.fight.hero.pos.y, `from ${y} m`).toBeCloseTo(13, 0); expect(r.fight.hero.pos.z).toBeGreaterThan(23.9);
    }
  });
  it('the live cable throws him clear and lets go, wherever he steps on it; it never holds him till he dies', { timeout: 100_000 }, async () => {
    for (const x of [0, 0.6, 1.2, 1.8, 2.4]) for (const on of [0, 1, -1]) {
      const s = await open(houses[0], 1), k = houses[0].begin(s) as House, bot = houses[0].bot(k, s, 'idle'), h = s.fight.hero, f = s.fight.fighter; let touched = 0; s.fight.on((e) => { if (e.type === 'scathed' && e.what === 'row') touched++; });
      for (let t = 0; t < (on ? 3 : 7); t += M.tick) {
// (it's live before he steps on it: its second of warning is over)
        if (!t) { k.part = 'cable'; k.cable.wake(); } if (t < 1.5 && t + M.tick >= 1.5) { const at = k.inHall(x, 4, 0); h.teleport({ ...at, y: at.y + 0.05 }, 0); }
        // (`on`: he leans on the stick towards the switch, or away from it)
        bot.think(); if (t > 1.5) (bot.hand as unknown as { world(x: number, z: number, look: Look): void }).world(on, 0, bot.look); s.fight.tick(bot.hand, bot.look); k.tick(bot.hand);
      }
      const how = `${x} m along, ${on}`; expect(touched, how).toBeGreaterThan(0); expect(touched, how).toBeLessThan(on ? 3 : 2); expect(f.hp / f.maxHp, how).toBeGreaterThan(0.5);
    }
  });
  it('the hole he fell through is shut behind him on the stair, and the lens stays low until the second lurch', { timeout: 60_000 }, async () => {
    const s = await open(houses[0], 1), k = houses[0].begin(s) as House, bot = houses[0].bot(k, s, 'idle'), up = (): boolean => { const a = k.inHall(-7 + 5.5 * (14 / 6), 4, 0); return s.place.phys.world.castRay(new RAPIER.Ray({ ...a, y: a.y - 1 }, { x: 0, y: 1, z: 0 }), 1.5, true) !== null; };
    const run = (secs: number): void => { for (let t = 0; t < secs; t += M.tick) { bot.think(); s.fight.tick(bot.hand, bot.look); k.tick(bot.hand); } };
    run(0.2); expect(up()).toBe(false); expect(k.stoops.rise).toBe(0); k.part = 'stair'; run(1); expect(up()).toBe(true); expect(k.stoops.rise).toBeLessThan(-0.2); expect(k.stoops.tilt).toBeGreaterThan(0.1);
    (k as unknown as { lurches: number }).lurches = 2; run(6); expect(Math.abs(k.stoops.rise)).toBeLessThan(0.01);
  });
  it('only the stair extends the shield warnings, with the same short shove before and after the last drop', async () => {
    const s = await open(houses[0], 1), k = houses[0].begin(s) as House, sends = (part: House['part'], kind = 'shield') => {
      k.part = part; const had = new Set(s.fight.foes); (k as unknown as { send(kind: string, at: Vec): void }).send(kind, s.hero.pos);
      const one = s.fight.foes.find(f => !had.has(f))!;
      return Object.fromEntries(one.kind.attacks.map(({ id, wind, knock }) => [id, { wind, knock }]));
    };
    const room = sends('fight'), stair = sends('stair');
    expect(room).toEqual({ shove: { wind: 0.75, knock: 11 }, poke: { wind: 0.8, knock: 3 } });
    expect(stair).toEqual({ shove: { wind: 1, knock: 8 }, poke: { wind: 1, knock: 3 } });
    expect(sends('stair', 'sergeant')).toEqual({ shove: stair.shove, ram: { wind: 1.65, knock: 10 } });
    expect(k.apart.on(k.light)?.id).toBe('d-low');
    expect(k.apart.section('stair').local(k.light).z).toBeCloseTo(k.apart.piece('d-i-0').at.z);
  });
  it('stands anywhere in the world, and is played there from the top to the street just as at its zero (M6 in the city)', { timeout: 100_000 }, async () => {
    const o = { x: 106, y: 200, z: 36 }, there: Bout<House> = { ...houses[0], yard: () => { const y = houses[0].yard(); return { ...y, solids: y.solids.map((b) => ({ ...b, x: b.x + o.x, y: b.y + o.y, z: b.z + o.z })), spawn: { x: y.spawn.x + o.x, y: y.spawn.y + o.y, z: y.spawn.z + o.z } }; }, begin: (s) => new House(s, 1, o) };
    const r = await play(there as Bout<any>, { how: 'well', seed: 1, secs: 260 }), g = r.game as House; expect(g.ended).toBe('done'); expect(g.children).toBe(true); expect(g.people.every((p) => p.x > o.x - 20 && p.y > o.y - 2)).toBe(true);
  });
  it('a miss in the run costs health and never the way on', { timeout: 200_000 }, async () => { const r = await go<House>(houses[0], 'stumbles', 300); expect(r.g.falls).toBeGreaterThan(0); expect(r.g.ended).toBe('done'); expect(r.g.saved).toBe(18); });
  it('is lost by whoever stands there, and by whoever sees no dust and stops no blow', { timeout: 200_000 }, async () => {
    for (const how of ['idle', 'blind']) expect((await go<House>(houses[0], how, 120)).g.ended, how).toBe('failed');
  });
  it('always leaves one way on: every floor has one that keeps or goes down with him', () => {
    const [flat, , hall, stair, seam, , old] = house(), way = (s: SectionSpec, id: string) => s.pieces.filter((p) => p.id.startsWith(id)).some((p) => p.keeps || p.sinks);
    for (const id of ['a-', 'b-']) expect(way(flat, id)).toBe(true); for (const f of [0, 1, 2, 3, 4]) expect(way(hall, `c${f}`)).toBe(true);
    expect(stair.pieces.filter((p) => p.id.startsWith('d-i')).every((p) => p.keeps)).toBe(true); expect([...seam.pieces, ...old.pieces].every((p) => p.keeps)).toBe(true);
  });
});
it('nobody who lives there has a weapon in his hands (the fighters they are made from have)', () => { const armed = (d: Dress): boolean => d.gear.some((g) => g.on === 'tool' || g.on === 'off'); expect(RESIDENTS.some(armed)).toBe(false); expect(armed(DRESS.student)).toBe(true); });
describe('inside the heap (M7)', () => {
  it('whoever listens never takes the wrong lane; whoever does not falls, and gets out again', { timeout: 200_000 }, async () => {
    const well = await go<Heap>(heaps[0], 'well', 90), deaf = await go<Heap>(heaps[0], 'deaf', 150);
    expect(well.g.ended).toBe('done'); expect(well.g.wrong).toBe(0);
    expect(deaf.g.ended).toBe('done'); expect(deaf.g.wrong).toBeGreaterThan(0); expect(deaf.t).toBeGreaterThan(well.t);
  });
  it('gives him back every time the drain has him', { timeout: 100_000 }, async () => { const r = await go<Heap>(heaps[0], 'tries', 120); expect(r.g.taken).toBeGreaterThanOrEqual(2); expect(r.g.ended).toBe('done'); });
});
describe('eighty-eight houses (M15)', () => {
  it('are wound back up, and the ratchet keeps whole turns only', { timeout: 100_000 }, async () => {
    let low = 0; const r = await play(cliffs[0], { how: 'well', seed: 1, secs: 60, each: (_s, g) => { low = Math.max(low, (g as Cliff).apart.section('village').drop); } }), g = r.game as Cliff;
    expect(low).toBeCloseTo(CLIFF.drops, 5); expect(g.ended).toBe('done'); expect(g.apart.section('village').drop).toBe(0); expect(g.both).toBe(true);
    const half = await go<Cliff>(cliffs[0], 'lets go', 60); expect(half.g.turns).toBe(0); expect(half.g.ended).toBe('failed');
  });
  it('go over the edge when nobody takes the rope', { timeout: 60_000 }, async () => { expect((await go<Cliff>(cliffs[0], 'idle', 60)).g.ended).toBe('failed'); });
});
