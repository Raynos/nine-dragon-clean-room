// The fight as a page starts it (src/duel/one.ts), on a roof as wide and as long as the cable car's: it can begin again, it ends, no blow of hers
// takes him over the edge, and what a scene waits for is said.
import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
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
  const one = new OneOnOne(fight, 'first', roofOf(deck, floor, 0), (e) => log.push({ ...e, t: fight.time })), bot = style ? new DuelBot(fight, one.foe, style, seed) : null;
  const out = { rim: Infinity, off: 0, driven: [] as number[] };
  let was = { ...hero.pos }, hurt = -9;
  fight.on((e) => { if (e.type === 'hurt') { hurt = fight.time; was = { ...hero.pos }; } });
  const run = (secs: number) => { for (let i = 0; i < secs * 60 && !one.over; i++) {
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick({ move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } as never, { yaw: 0, pitch: 0 }); one.tick();
    if (i % 10 === 0) one.draw(1 / 6);
    const p = hero.pos; out.rim = Math.min(out.rim, hx - Math.abs(p.x), hz - Math.abs(p.z)); if (p.y < HIGH - 0.3) out.off++;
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
  it('who never tries her left hears it in the turn, and it is not over before he has answered; her first cut then opens his sleeve', async () => {
    const r = await roof('parry'); r.run(110);
    const at = (t: string) => r.log.find((e) => e.type === t)?.t ?? NaN, left = r.log.filter((e) => e.type === 'left');
    expect(left.length).toBe(1); expect(left[0]).toMatchObject({ tried: false }); expect(left[0].t).toBeGreaterThan(at('means')); expect(at('over') - left[0].t).toBeGreaterThan(5);
    expect(r.log.filter((e) => e.type === 'opens').length).toBeLessThanOrEqual(1);
  }, 60000);
});
