// The fight as a page starts it (src/duel/one.ts), on a roof as wide and as long as the cable car's: it can begin again, it ends, no blow of hers
// takes him over the edge, and what a scene waits for is said.
import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { DuelBot, type Style } from '../../src/duel/bots';
import { OneOnOne, roofOf, type OneEvent } from '../../src/duel/one';
import { M } from '../../src/metrics';
import { CABLE_CAR } from '../../src/move/cars';
import { Deck } from '../../src/move/deck';
import type { Ride } from '../../src/core/rides';

const { hx, hz } = CABLE_CAR, HIGH = 40;
async function roof(style: Style | null, seed = 1) {
  const phys = await Physics.create(), spawn = { x: 0, y: HIGH + M.bodySkin, z: 4 };
  const place = new Place(phys, { solids: [{ tone: 'floor', x: 0, y: HIGH - 0.5, z: 0, hx, hy: 0.5, hz }], anchors: [], updrafts: [], labels: [], spawn });
  const pose = { x: 0, y: HIGH, z: 0, yaw: 0, rot: { x: 0, y: 0, z: 0, w: 1 } }, car = { pose, prev: pose }, deck = new Deck({ cars: [car], spec: { car: { hx, hz } } } as unknown as Ride, 0, 0, hx, hz);
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav: deck, level: 1, seed }), log: (OneEvent & { t: number })[] = [], floor = new Object3D();
  const one = new OneOnOne(fight, 'first', roofOf(deck, floor, 0), (e) => log.push({ ...e, t: fight.time })), bot = style ? new DuelBot(fight, one.foe, style, seed) : null; if (bot) bot.home = () => ({ x: 0, z: 0 });
  const out = { rim: Infinity, off: 0, fell: 0, driven: [] as number[] };
  let was = { ...hero.pos }, hurt = -9;
  fight.on((e) => { if (e.type === 'hurt') { hurt = fight.time; was = { ...hero.pos }; } });
  const run = (secs: number) => { for (let i = 0; i < secs * 60 && !one.over; i++) {
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick({ move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } as never, { yaw: 0, pitch: 0 }); one.tick();
    if (i % 10 === 0) one.draw(1 / 6);
    const p = hero.pos; out.rim = Math.min(out.rim, hx - Math.abs(p.x), hz - Math.abs(p.z)); if (p.y < HIGH - 0.3) out.off++;
    // (as the mission's page does: whoever steps off the roof is put back on it)
    if (p.y < HIGH - 1.5) { out.fell++; hero.teleport(spawn, Math.PI); }
    if (hurt > 0 && fight.time - hurt > 0.5) { out.driven.push(Math.hypot(p.x - was.x, p.z - was.z)); hurt = -9; }
  } };
  return { one, fight, hero, log, run, out, floor };
}

describe('fight one, as a page starts it', () => {
  it('begins, ends, and begins again from the first of it', async () => {
    const r = await roof('front'); r.run(100);
    expect(r.one.over).toBe(true); expect(r.one.on).toBe(false); expect(r.log.at(-1)!.type).toBe('over');
    const body = r.one.body, first = r.one.foe; r.one.again();
    expect(r.one.on).toBe(true); expect(r.one.body).toBe(body); expect(r.one.foe).not.toBe(first); expect(r.fight.foes.includes(first)).toBe(false);
    expect(r.one.her.shown).toBe(0); expect(r.one.her.phase).toBe('waits');
    r.one.end(); expect(r.fight.foes.length).toBe(0); expect(r.floor.children.length).toBe(0);
  }, 60000);
  it.each([1, 2, 3])('no blow of hers takes him over the edge, and each drives him a step (%i)', async (seed) => {
    const r = await roof('front', seed); r.run(100);
    expect(r.out.off).toBe(0); expect(r.out.driven.length).toBeGreaterThan(4);
    const steps = [...r.out.driven].sort((a, b) => a - b); console.info('driven', steps.map((s) => s.toFixed(2)).join(' '), 'rim', r.out.rim.toFixed(2));
    // (at the edge too: along it)
    expect(steps[steps.length >> 1]).toBeGreaterThan(0.3); expect(steps.filter((d) => d < 0.1).length / steps.length).toBeLessThan(0.15);
    expect(r.out.rim).toBeGreaterThan(0.2);
  }, 60000);
  it.each([1, 2, 3])('he is never kept at the edge: struck down she waits till he is up, and she steps back when she has said her piece (%i)', async (seed) => {
    for (const style of ['front', 'person'] as const) {
      const r = await roof(style, seed); let down = 0, row = 0, most = 0, early = 0, up = -9, held = 0, longest = 0;
      r.fight.on((e) => { if (e.type !== 'hurt') return; const p = r.hero.pos, rim = Math.min(hx - Math.abs(p.x), hz - Math.abs(p.z)); if (e.how === 'down') down++; row = rim < 0.9 ? row + 1 : 0; most = Math.max(most, row); if (r.fight.time - up < 0.7) early++; });
      for (let i = 0; i < 950 && !r.one.over; i++) {
        const was = !!r.fight.fighter.floored, d0 = r.fight.hero.pos; r.run(0.1); if (was && !r.fight.fighter.floored) up = r.fight.time;
        const rim = Math.min(hx - Math.abs(d0.x), hz - Math.abs(d0.z)), near = Math.hypot(r.one.foe.pos.x - d0.x, r.one.foe.pos.z - d0.z) < 2.6; held = rim < 0.9 && near ? held + 0.1 : 0; longest = Math.max(longest, held);
      }
      console.info('edge', style, seed, { down, most, early, longest: +longest.toFixed(1), fell: r.out.fell });
      expect(early).toBe(0); expect(longest).toBeLessThan(8);
    }
  }, 120000);
  it('the corner of the roof is no place to stand: who stops with his middle outside it steps in, from every side', async () => {
    for (const [x, z] of [[hx + 0.25, 1], [-hx - 0.25, -2], [0.5, hz + 0.25], [hx + 0.2, hz + 0.05]] as const) {
      const r = await roof(null); r.hero.teleport({ x, y: HIGH + 0.05, z }, 0); r.run(0.1); const spare = () => Math.min(hx - Math.abs(r.hero.pos.x), hz - Math.abs(r.hero.pos.z)), at = spare(); r.run(1.4);
      console.info('corner', x, z, 'from', at.toFixed(2), 'to', spare().toFixed(2), 'high', (r.hero.pos.y - HIGH).toFixed(2)); expect(spare()).toBeGreaterThan(0.05); expect(r.hero.pos.y).toBeGreaterThan(HIGH - 0.05);
    }
  }, 60000);
  it.each([1, 2])('who keeps away from her is not left alone: she is there within four seconds (%i)', async (seed) => {
    const r = await roof('person', seed); let far = 0, longest = 0;
    for (let i = 0; i < 950 && !r.one.over; i++) { r.run(0.1); if (r.one.her.phase !== 'comes') { far = 0; continue; } const a = r.one.foe.pos, b = r.hero.pos; far = Math.hypot(a.x - b.x, a.z - b.z) > 3.4 ? far + 0.1 : 0; longest = Math.max(longest, far); }
    console.info('kept away', seed, longest.toFixed(1), 'fell', r.out.fell); expect(longest).toBeLessThan(4);
  }, 60000);
  it.each([['parry', 1], ['middling', 1], ['middling', 2], ['late', 1]] as const)('they do not fight it out on one spot: she goes round him (%s %i)', async (style, seed) => {
    const r = await roof(style, seed), f = r.one.foe, h = r.hero.pos; let x0 = 9, z0 = 9, a0 = 0, still = 0, most = 0;
    for (let i = 0; i < 1000 && !r.one.over; i++) {
      r.run(0.1); const x = (h.x + f.pos.x) / 2, z = (h.z + f.pos.z) / 2, a = Math.atan2(h.x - f.pos.x, h.z - f.pos.z);
      if (Math.hypot(x - x0, z - z0) > 2.5 || Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))) > 1) { x0 = x; z0 = z; a0 = a; still = 0; } else most = Math.max(most, (still += 0.1));
    }
    console.info('one spot', style, seed, most.toFixed(1)); expect(most).toBeLessThan(18); expect(r.out.off).toBe(0);
  }, 60000);
  it('who has nothing left to lose goes down with every blow, and she lets him get up', async () => {
    const r = await roof('front', 2), { fighter } = r.fight; let early = 0, up = -9, lying = false, least = 1;
    r.fight.on((e) => { if (e.type === 'hurt' && (fighter.floored && fighter.floored.t > 0.05 || r.fight.time - up < 0.7)) early++; });
    for (let i = 0; i < 6000 && !r.one.over; i++) { r.run(1 / 60); if (lying && !fighter.floored) up = r.fight.time; lying = !!fighter.floored; least = Math.min(least, fighter.hp / fighter.maxHp); }
    console.info('nothing left', { fell: r.one.fell, early, least: +least.toFixed(2), over: r.fight.time.toFixed(0) }); expect(r.one.fell).toBeGreaterThan(1); expect(early).toBe(0); expect(least).toBeGreaterThanOrEqual(0.1);
  }, 60000);
  it('who never tries her left hears it in the turn, and it is not over before he has answered; her first cut then opens his sleeve', async () => {
    const r = await roof('parry'); r.run(110);
    const at = (t: string) => r.log.find((e) => e.type === t)?.t ?? NaN, left = r.log.filter((e) => e.type === 'left');
    expect(left.length).toBe(1); expect(left[0]).toMatchObject({ tried: false }); expect(left[0].t).toBeGreaterThan(at('means')); expect(at('over') - left[0].t).toBeGreaterThan(5);
    expect(r.log.filter((e) => e.type === 'opens').length).toBeLessThanOrEqual(1);
  }, 60000);
  // (she is the picture. When the lens followed her walk round him, and did not go before it, he stood before her for 7 % of the fight and 1.5 s together)
  it.each([['middling', 1, 16 / 9], ['late', 1, 390 / 844]] as const)('he hardly ever hides her from the lens (%s %i, %f)', async (style, seed, aspect) => {
    const r = await roof(style, seed), f = r.one.foe, tick = r.one.tick.bind(r.one), cam = new SpringCamera(r.fight.phys), framing = Object.assign(new Framing(cam, r.fight), { duel: true }), h = r.hero.pos; let n = 0, hid = 0, row = 0, most = 0;
    r.one.tick = () => {
      tick(); framing.update(M.tick, h, aspect); cam.update(M.tick, framing.hangs(h, M.tick), aspect); n++;
      const e = cam.eye, x = h.x - e.x, z = h.z - e.z, a = f.pos.x - e.x, b = f.pos.z - e.z, d = Math.hypot(x, z), off = Math.atan2(x * b - z * a, x * a + z * b);
      if (d < Math.hypot(a, b) && Math.abs(off) * d < 0.28) { hid++; most = Math.max(most, ++row); } else row = 0;
    };
    r.run(100); console.info('hidden', style, aspect.toFixed(1), (100 * hid / n).toFixed(1), '%, longest', (most / 60).toFixed(2)); expect(hid / n).toBeLessThan(0.025); expect(most / 60).toBeLessThan(1);
  }, 60000);
});
