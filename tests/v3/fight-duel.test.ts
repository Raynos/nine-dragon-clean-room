// On a phone the camera sees both duelists from the side. A bot aiming its
// own look directly at Zhen every tick cannot reproduce a held-up sword.
import { Group, Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { rebind, USUAL } from '../../src/core/keys';
import { press } from '../../src/core/sheet';
import { OneOnOne, roofOf, type OneEvent } from '../../src/duel/one';
import { M } from '../../src/metrics';
import { CABLE_CAR } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { FLOOR, Line, STOPS, X } from '../../src/one/m1/line';
import { WeakCuts } from '../../src/play/weak-cuts';
import { floor, yard } from '../move/hands';

vi.mock('../../src/look/kit/prints', async (real) => ({ ...(await real<object>()), prints: async () => new Group(), carPrints: () => new Group() }));

const DT = M.tick;

async function roof(aspect: number, parry = false) {
  const place = await yard([floor(-250, 900)]), cam = new SpringCamera(place.phys), hand = new Hand();
  const hero = new Climber(place, { x: X + .6, y: FLOOR + CABLE_CAR.roof + .05, z: STOPS.home - .3 }, Math.PI);
  let city: Game;
  const fight = new Fight({ hero, place, seed: 17, level: 1, nav: { nearest: p => p, path: (_, to) => [to], lineClear: () => true },
    aboard: () => !!city.aboard?.(), moved: () => city.moves?.() });
  city = { hero, fight, cam, scene: new Scene(), marks: {}, camera: { aspect } } as unknown as Game;
  const line = new Line(city);
  line.stands('home'); line.on(true);
  const { game, deck } = line, framing = new Framing(cam, fight);
  fight.thumb = aspect !== 16 / 9;
  framing.duel = true;
  cam.yaw = .047; cam.pitch = -.1;
  for (let i = 0; i < 18; i++) fight.tick(hand, cam);
  expect(hero.grounded && deck.on(hero.pos)).toBe(true);
  const events: OneEvent[] = [];
  const one = new OneOnOne(fight, 'first', { ...roofOf(deck, game.scene, -.4), start: () => game.marks.zhen }, e => events.push(e));
  let asked = 0, longest = 0, row = 0, swings = 0, blocks = 0, tells = 0, wounds = 0, first = Infinity, minHp = 100;
  const endings: string[] = [], reasons: string[] = [], hints: (string | undefined)[] = [];
  const box = new WeakCuts(fight), keys = { ...USUAL };
  rebind(keys, 'parry', 'KeyH');
  fight.on(e => {
    if (e.type === 'tell') { tells++; first = Math.min(first, fight.time); }
    if (e.type === 'swing') swings++;
    if (e.type === 'hit' && e.hit.blocked) {
      blocks++;
      reasons.push(e.hit.weak?.word ?? 'Blocked');
      hints.push(box.now?.way && press(box.now.way, fight.thumb ? 'touch' : 'desktop', keys).caps[0]);
    }
    if (e.type === 'hurt') wounds++;
    if (e.type === 'kill') endings.push(e.cause);
  });
  let last = -1;
  for (let i = 0; i < 105 / DT && !one.over && !fight.fighter.down && !hero.dead; i++) {
    const x = one.foe.pos.x - hero.pos.x, z = one.foe.pos.z - hero.pos.z, d = Math.hypot(x, z);
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    hand.now = fight.time;
    hand.move.x = d > 2.6 ? (c * x - s * z) / d : 0;
    hand.move.y = d > 2.6 ? (-s * x - c * z) / d : 0;
    const incoming = one.foe.act?.tell;
    if (parry && incoming && !incoming.struck) {
      if (incoming.strikeAt - fight.time < .15 && hand.now - last > .3) { hand.tap('parry'); last = hand.now; }
    } else if (d <= 2.6 && hand.now - last >= .48) { hand.tap('attack'); last = hand.now; }
    fight.tick(hand, cam);
    one.tick(); box.tick(DT);
    if (fight.director.waiting === one.foe) { asked++; longest = Math.max(longest, ++row); } else row = 0;
    minHp = Math.min(minHp, fight.fighter.hp);
    if (i % 2 === 0) {
      framing.update(2 * DT, hero.pos, aspect);
      cam.update(2 * DT, framing.hangs(hero.pos, 2 * DT), aspect);
    }
  }
  const result = { aspect, parry, swings, blocks, tells, wounds, minHp, endings, first, over: one.over, asks: asked * DT, longest: longest * DT,
    clean: events.filter(e => e.type === 'clean').length, means: events.filter(e => e.type === 'means').length,
    reasons: [...new Set(reasons)], firstTwo: hints.slice(0, 2),
    touches: events.filter(e => e.type === 'touch').length, comes: events.some(e => e.type === 'comes'), lasts: one.her.lasted };
  if (process.env.TRACE) console.info('Zhen', result);
  one.end(); line.stop(); place.phys.world.free();
  return result;
}

it.each([390 / 844, 844 / 390, 16 / 9])('on the actual car, repeated light cuts do not silence Zhen (aspect %f)', async aspect => {
  const r = await roof(aspect);
  expect(r.touches).toBe(3);
  expect(r.comes).toBe(true);
  expect(r.reasons).toContain('Sword guard');
  expect(r.reasons).not.toContain('Blocked');
  expect(r.firstTwo).toEqual([undefined, aspect === 16 / 9 ? 'H' : 'Parry']);
  expect(r.tells).toBeGreaterThan(5);
  expect(r.first).toBeLessThan(12);
  expect(r.wounds).toBeGreaterThan(2);
  expect(r.minHp).toBeGreaterThanOrEqual(10);
  expect(r.over).toBe(true);
  expect(r.lasts).toBeGreaterThan(60);
  expect(r.lasts).toBeLessThan(90);
  expect(r.endings).toEqual(['gave_up']);
}, 60000);

it.each([390 / 844, 16 / 9])('three clean parries earn the change of guard on the car (aspect %f)', async aspect => {
  const r = await roof(aspect, true);
  expect(r.clean).toBeGreaterThanOrEqual(3);
  expect(r.means).toBe(2);
  expect(r.minHp).toBeGreaterThanOrEqual(10);
  expect(r.over).toBe(true);
  expect(r.lasts).toBeGreaterThan(60);
  expect(r.endings).toEqual(['gave_up']);
}, 60000);
