// Mission 1: in the middle of each fight he runs off the roof, over every edge. He is back on it, clear of the men, the same men with
// the health they had, and the fight can still be won. A bot fights; the run over the edge is by the stick.
import { SpringCamera } from '../../src/actors/camera';
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Beat, Cue, Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { fightOne } from '../../src/duel/beat';
import { five, ten, three } from '../../src/foes/m1';
import type { Foe } from '../../src/foes/foe';
import { BODY_C, M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { cableLine, CABLE_CAR, openingCar, WayBack } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Deck, DeckFight } from '../../src/move/deck';
import { farCar, twoCars } from '../../src/move/gap';
import { gap } from '../../src/move/m1';
import { N } from '../../src/move/numbers';
import { Room } from '../../src/move/room';
import { Ring } from '../combat/ring';
import { box, floor, yard } from './hands';

const { roof: HIGH, hx, hz } = CABLE_CAR;
/** the page ends a fall so far under the roof (pages/one/game.ts) */
const UNDER = 16;
async function car(seed: number) {
  const place = await yard([floor(-250, 900)]), line = cableLine('roof', [{ x: 0, y: 0, z: -600 }, { x: 0, y: 0, z: 600 }], [{ id: 'roof-0', at: { x: 0, y: 0, z: 0 } }]);
  const rides = new Rides(place.phys, [{ ...line, car: openingCar(), sway: undefined, speed: 0 }, farCar()]), deck = new Deck(rides.get('roof')!, 0, HIGH), at = deck.point(0, 0);
  const hero = new Climber(place, { ...at, y: at.y + 0.05 }, 0); hero.umbrella = false; let all: DeckFight;
  const fight: Fight = new Fight({ level: 1, seed, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { rides.tick(hero); all.moved(); way.tick(); } });
  const men = (): Foe[] => fight.foes.filter((f) => f.alive && !f.gone && !f.yielded && !f.line?.held);
  all = new DeckFight(fight, deck); const way = new WayBack(hero, rides.rides), back = new Back(hero, () => ({ at: deck.point(0, 0), facing: 0 })); back.aboard = () => way.find(); way.fight = fight;
  hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Climber['vital'];
  const ring = new Ring(fight), game = { id: 'car', scene: new THREE.Scene(), cam: new SpringCamera(place.phys), hero, fight, deck, rides, drift: { gone: 0, speed: 4, to: 4 }, marks: {}, him: { carries: () => {} }, zhen: undefined, put: (m?: unknown) => { const p = m && typeof m === 'object' ? (m as { at: { x: number; y: number; z: number } }).at : deck.point(0, 0); hero.teleport({ ...p, y: p.y + 0.05 }, 0); }, cue: () => {}, sound: () => {}, wears: () => {} } as unknown as Game;
  ring.run(0.3);
  return { ring, fight, hero, deck, back, men, game, cue: { place: game, game, fresh: true } as unknown as Cue, on: () => toCar(deck.pose, hero.pos), far: () => toCar(rides.get('far')!.cars[0].pose, hero.pos) };
}

const FIGHTS: [string, Beat, number, number][] = [['three', three, 6, 150], ['five', five, 16, 220], ['five, before they come over', five, 3, 0], ['ten', ten, 7, 240], ['duel', fightOne, 6, 0], ['gap', gap, 2, 0], ['gap, over there', gap, 2, 0]];
describe('he runs off the roof in the middle of a fight', () => {
  it.each(FIGHTS)('%s: back on the roof, clear of the same men, and it can be won', async (name, beat, after, wins) => {
    for (const [i, [x, z]] of ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).entries()) {
      const c = await car(i + 1), p = await beat(c.cue); let s = 'on';
      const tick = (): void => {
        c.ring.tick(); if (!p.duel && !c.hero.dead && !c.hero.grounded && !c.hero.hook && c.hero.pos.y < c.deck.point(0, 0).y - UNDER) c.hero.die(c.hero.drop);
        c.back.tick(M.tick / c.hero.pace); s = p.tick(M.tick);
      };
      const whole = (): void => { if (!c.hero.dead) c.fight.fighter.hp = c.fight.fighter.maxHp; };
      for (let t = 0; t < after; t += M.tick) { whole(); tick(); }
      if (name === 'gap, over there') { const q = twoCars(c.game).far.point(0, 0); c.hero.teleport({ ...q, y: q.y + 0.05 }, 0); for (let t = 0; t < 1; t += M.tick) { whole(); tick(); } }
      expect(c.men().length).toBeGreaterThan(0);
      // off over the edge, by the stick, whatever they do to him on the way
      let off = 0; c.ring.look.yaw = Math.PI; c.ring.hand.press('sprint'); for (; off < 15 && c.on().y > HIGH - 1.5; off += M.tick) { whole(); Object.assign(c.ring.hand.move, { x: -x, y: z }); tick(); }
      c.ring.hand.release('sprint'); if (process.env.SAY) console.log(`${name} over ${x} ${z}: off after ${off.toFixed(1)} s, at`, c.on(), c.hero.st);
      expect(c.on().y).toBeLessThan(HIGH - 1); Object.assign(c.ring.hand.move, { x: 0, y: 0 });
      const were = c.men().map((f) => [f, f.hp] as const); let gone = 0; const deaths = c.back.deaths;
      const said = new Set<Foe>();
      for (; gone < 12 && !(p.duel ? c.hero.grounded : c.back.deaths > deaths && !c.hero.dead); gone += M.tick) { tick(); if (process.env.SAY) for (const [f] of were) if (!said.has(f) && (f.st === 'air' || f.line?.held)) { said.add(f); const q = toCar(c.deck.pose, f.pos); console.log(`  ${gone.toFixed(2)} s: a man in the air at ${q.x.toFixed(1)} ${q.y.toFixed(1)} ${q.z.toFixed(1)}, he goes ${f.vel.x.toFixed(1)} ${f.vel.z.toFixed(1)}, was ${f.st}`); } }
      const own = Math.abs(c.on().x) < hx, l = own ? c.on() : c.far(), near = Math.min(...c.men().map((f) => Math.hypot(f.pos.x - c.hero.pos.x, f.pos.z - c.hero.pos.z))), hp = c.fight.fighter.hp, home = were.filter(([f]) => !c.men().includes(f)).length, other = were.filter(([f, h]) => f.hp !== h).length;
      // the first blow that begins after he is back
      const t0 = c.fight.time; let blow = Infinity; for (let t = 0; t < 4; t += M.tick) { tick(); for (const f of c.men()) if (f.act && f.act.tell.t0 > t0) blow = Math.min(blow, f.act.tell.t0 - t0); }
      const awake = c.men().filter((f) => f.awake).length, there = own ? c.on() : c.far();
      if (process.env.SAY) console.log(`${name} over ${x} ${z}: back ${gone.toFixed(1)} s after, on ${own ? 'his own' : 'the far'} car at ${l.x.toFixed(1)} ${l.y.toFixed(2)} ${l.z.toFixed(1)}, nearest man ${near.toFixed(1)} m, first blow begins ${blow.toFixed(2)} s; men ${were.length}, missing ${home}, other health ${other}, awake after ${awake}/${c.men().length}, his health ${hp}`);
      if (process.env.SAY) for (const [f, h] of were) if (!c.men().includes(f)) { const q = toCar(c.deck.pose, f.pos); console.log(`  not among them: ${f.st} alive ${f.alive} gone ${f.gone} yielded ${f.yielded} hangs ${!!f.line?.held} climbs ${f.line?.climbs} at ${q.x.toFixed(1)} ${q.y.toFixed(1)} ${q.z.toFixed(1)}; health ${h} to ${f.hp}`); }
      expect(l.y).toBeGreaterThan(HIGH - 0.05); expect(there.y).toBeGreaterThan(HIGH - 0.3); expect(Math.abs(l.x)).toBeLessThan(0.1); expect(hz - Math.abs(l.z)).toBeGreaterThan(2.9); expect(gone).toBeLessThan(3.2);
      expect(home).toBe(0); expect(other).toBe(0); expect(blow).toBeGreaterThan(1.4); expect(hp).toBeGreaterThan(0);
      expect(own).toBe(name !== 'gap, over there'); expect(s).toBe('on');
      if (wins && i === 0) {
        // (the bot fights and cannot climb: who is shoved on to the small platform at the car's end goes up by the stick and jump, as a player does)
        const bot = c.ring.play(); let ups = 0;
        for (let t = 0; t < wins && s === 'on'; t += M.tick) {
          const under = !!c.fight.foes.length && c.on().y < 1.5 && c.on().z < -7 && !c.hero.dead && (c.hero.grounded || c.hero.st === 'hang');
          if (under && c.ring.bot) { c.ring.bot = null; ups++; } else if (!c.ring.bot && c.hero.grounded && c.on().y > HIGH - 0.1) c.ring.bot = bot;
          if (!c.ring.bot) { c.ring.look.yaw = Math.PI; Object.assign(c.ring.hand.move, { x: 0, y: 1 }); if (Math.round(t * 60) % 30 === 0) c.ring.hand.tap('jump'); }
          whole(); tick();
        }
        if (process.env.SAY) console.log(`  ${name}: ${s}, up from the platform ${ups} times`); expect(s).toBe('done');
      }
      p.stop();
    }
    expect(hx).toBe(2.6);
  }, 240_000);
});

describe('he falls from a fixed roof in the middle of a fight', () => {
  it.each([[1, 0], [-1, 0], [0, 1], [0, -1]])('over %d %d: back near where he left, the men leave him room, and none is lost', async (x, z) => {
    const place = await yard([floor(-60, 200), box(0, -1, 0, 9, 1, 9)]), at = { x: 0, y: 0.05, z: 0 }, hero = new Climber(place, at, 0); hero.umbrella = false;
    const on = (p: { x: number; y: number; z: number }): boolean => Math.abs(p.x) < 8.6 && Math.abs(p.z) < 8.6, keep = (v: number): number => Math.max(-8.4, Math.min(8.4, v)), nav = { nearest: (p: { x: number; y: number; z: number }) => ({ x: keep(p.x), y: 0, z: keep(p.z) }), path: (_: unknown, to: { x: number; y: number; z: number }) => [{ x: keep(to.x), y: 0, z: keep(to.z) }], lineClear: on };
    const fight = new Fight({ level: 1, seed: 2, hero, place, nav: nav as never }), back = new Back(hero, () => ({ at, facing: 0 })), ring = new Ring(fight); back.fight = fight;
    hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Climber['vital'];
    ring.run(0.3); const men = [-2, 2].map((d) => { const f = fight.spawn('cleaver_boy', 1, { x: d + z * 0.1, y: 0.05, z: d }, { committed: true }); f.wake(); return f; });
    const tick = (): void => { if (!hero.dead) fight.fighter.hp = fight.fighter.maxHp; ring.tick(); if (!hero.dead && !hero.grounded && hero.pos.y < -9) hero.die(hero.drop); back.tick(M.tick / hero.pace); };
    for (let t = 0; t < 3; t += M.tick) tick();
    ring.look.yaw = Math.PI; ring.hand.press('sprint'); let t = 0; for (; t < 12 && hero.pos.y > -1.5; t += M.tick) { Object.assign(ring.hand.move, { x: -x, y: z }); tick(); } expect(hero.pos.y).toBeLessThan(-1); ring.hand.release('sprint'); Object.assign(ring.hand.move, { x: 0, y: 0 });
    const left = { ...back.left.at }, hp = men.map((f) => f.hp); let struck = false;
    for (t = 0; t < 6 && !(back.deaths && !hero.dead); t += M.tick) { tick(); if (hero.dead && !struck) { struck = true; fight.fighter.hp = 0; fight.fighter.alive = false; } }
    // (a blow that reaches him while he lies there: he is back all the same)
    expect(struck).toBe(true); expect(fight.fighter.down).toBe(false);
    const near = Math.min(...men.map((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z))), off = Math.hypot(hero.pos.x - left.x, hero.pos.z - left.z), t0 = fight.time; let blow = Infinity, step = 0;
    for (t = 0; t < 4; t += M.tick) { tick(); if (t < 0.6) step = Math.max(step, Math.min(...men.map((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z))) - near); for (const f of men) if (f.act && f.act.tell.t0 > t0) blow = Math.min(blow, f.act.tell.t0 - t0); }
    if (process.env.SAY) console.log(`fixed roof over ${x} ${z}: ${off.toFixed(1)} m from where he left, nearest man ${near.toFixed(1)} m, they step back ${step.toFixed(1)} m, first blow begins ${blow.toFixed(2)} s, men ${men.map((f) => f.alive)}`);
    expect(hero.grounded).toBe(true); expect(hero.pos.y).toBeGreaterThan(-0.1); expect(off).toBeLessThan(N.backWithin); expect(blow).toBeGreaterThan(1.4); expect(men.every((f) => f.alive)).toBe(true); expect(men.map((f) => f.hp)).toEqual(hp); if (near < 2.5) expect(step).toBeGreaterThan(0.5);
  }, 60_000);
});

it.each([0.9, 1.6, 2.6])('who stands %d m from him as he comes back takes a step away, and strikes only after a second and a half', async (d) => {
  const seen: { step: number; blow: number }[] = [];
  for (const room of [false, true]) {
    const place = await yard([floor(0, 30)]), hero = new Climber(place, { x: 0, y: 0.05, z: 0 }, 0), nav = { nearest: (p: object) => ({ ...p }), path: (_: unknown, to: object) => [{ ...to }], lineClear: () => true };
    const fight = new Fight({ level: 1, seed: 3, hero, place, nav: nav as never }), ring = new Ring(fight), r = new Room(hero); ring.run(0.3);
    const men = [[d, 0], [-d * 0.6, d * 0.8]].map(([x, z]) => { const f = fight.spawn('cleaver_boy', 1, { x, y: 0.05, z }, { committed: true }); f.wake(); return f; }), away = (): number => Math.min(...men.map((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z)));
    // (the worst moment: one of them has his weapon up already)
    expect(ring.run(12, () => { fight.fighter.hp = fight.fighter.maxHp; return men.some((f) => !!f.act); })).toBe(true); men.forEach((f, i) => { const a = i ? 2.2 : 0; f.pos.x = hero.pos.x + Math.cos(a) * d; f.pos.z = hero.pos.z + Math.sin(a) * d; place.phys.teleport(f.cap, f.pos.x, f.pos.y + BODY_C, f.pos.z); });
    const was = away(), t0 = fight.time; if (room) r.starts(); let step = 0, blow = Infinity;
    for (let t = 0; t < 5; t += M.tick) { fight.fighter.hp = fight.fighter.maxHp; ring.tick(); r.tick(fight); if (t < 0.7) step = Math.max(step, away() - was); for (const f of men) if (f.act) blow = Math.min(blow, fight.time - t0); }
    seen.push({ step, blow });
  }
  if (process.env.SAY) console.log('room', d, 'without', seen[0], 'with', seen[1]); expect(seen[0].blow).toBeLessThan(0.1); expect(seen[1].blow).toBeGreaterThan(1.45); expect(seen[1].step).toBeGreaterThan(0.5); expect(seen[1].step).toBeGreaterThan(seen[0].step + 0.2);
}, 60_000);
