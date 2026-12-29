// Everything on the Cart in West Market (src/districts/west-market/event.ts), with the real fight on a bare floor: the cart under his hands, the neighbours, who
// hangs on to it, the door, and what stays of it.
import * as THREE from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { CART, Cart, place, STAGES, stageAt, THINGS, WAY } from '../../src/districts/west-market/cart';
import { bay, bed, boards, cage, doorLamp, frame, HOME, number, wheels } from '../../src/districts/west-market/cart-things';
import { CART_RULES, event, OnTheCart, WHO } from '../../src/districts/west-market/event';
import { outOf } from '../../src/districts/west-market/where';
import { Fight } from '../../src/combat/fight';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Shape } from '../../src/look/parts/shape';
import { Mmo } from '../../src/mmo/state';
import { Big } from '../../src/zone/big';
import { Haul } from '../../src/zone/haul';
import { type Base, Open, type Zone } from '../../src/zone/open';
import eventsPart from '../../src/zone/parts/events';
import { street } from '../../src/zone/people';
import { SaveShelf } from '../v3/saves/shelf';
import { City, Visit } from '../../src/zone/visit';
import { rig } from '../bot';
import { Ring } from '../combat/ring';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/* (no finished heads here: they come from the page's server) */ for (const role of Object.values(WHO)) delete role.face;
afterEach(() => { street.event = street.soon = street.runs = null; street.posts.clear(); });

it('all of the home can be drawn, and lies on the cart', () => {
  expect(HOME.length).toBe(THINGS); for (const draw of [frame, wheels, bed, cage, bay, doorLamp(true), doorLamp(false), boards, number, ...HOME.map((h) => h.draw)]) { const s = new Shape(); draw(s); expect(s.build().index!.count).toBeGreaterThan(10); }
  for (const h of HOME) { expect(Math.abs(h.at[0])).toBeLessThan(0.6); expect(Math.abs(h.at[2])).toBeLessThan(1.2); }
});
it('goes where he pushes it, round corners more slowly than he turns, and never off the road', () => {
  const c = new Cart(), him = { ...c.handles }; let yaw = c.yaw, before = c.yaw; expect(c.stage).toBe(0);
  for (let i = 0; i < 60 * 60 && c.stage < STAGES; i++) { const to = place(c.s + 3, Math.sin(i / 90) * 6), d = Math.atan2(Math.sin(Math.atan2(to.x - him.x, to.z - him.z) - yaw), Math.cos(Math.atan2(to.x - him.x, to.z - him.z) - yaw)); yaw += d * 0.2; him.x += Math.sin(yaw) * 2.4 / 60; him.z += Math.cos(yaw) * 2.4 / 60; c.pushed(him, yaw, 1 / 60); expect(Math.abs(c.q - WAY.q)).toBeLessThanOrEqual(CART.side + 0.001); expect(Math.abs(Math.atan2(Math.sin(c.yaw - before), Math.cos(c.yaw - before)))).toBeLessThan(0.35); before = c.yaw; }
  expect(c.stage).toBe(STAGES); expect(c.rolled).toBeGreaterThan(50); expect(stageAt(STAGES)).toBeCloseTo(WAY.to);
});

async function scene(o: { film?: boolean; shelf?: SaveShelf; crossing?: boolean } = {}) {
  const s = o.shelf ?? new SaveShelf(), visit = new Visit(new City(s), s), a = place(WAY.from, 0), b = place(WAY.to, 0), mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  // (a hero who can take something in his hands, as the page's can: the cart is a load like any other)
  const floor = await rig([{ x: mid.x, y: a.y - 0.52, z: mid.z, hx: 80, hy: 0.5, hz: 80 }]), nav = new GridNav(floor.phys, { min: { x: mid.x - 50, y: a.y - 1.5, z: mid.z - 50 }, max: { x: mid.x + 50, y: a.y + 3, z: mid.z + 50 } });
  const hero = new Carrier(floor, place(40, 0, 0.05)), r = new Ring(new Fight({ level: 5, seed: 7, place: floor, hero, nav })); r.run(0.1); const haul = new Haul(visit, visit.quests.book.get('m3')!), sounds: string[] = [];
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(46, 16 / 9), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: () => false }, wears() {}, sound(id: string) { sounds.push(id); }, put() {} } as unknown as Game;
  const base = { place: 'west-market', inside: true, game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { id: 'west-market', name: 'West Market' }, soon: () => visit.keep() } as unknown as Base; let cart!: OnTheCart, big!: Big, played: Playing | null = null;
  const zone = await Open.begin(base, [{ id: 'one', async begin(z: Zone) { if (o.crossing) z = Object.create(z, { beside: { value: true } }); const plays = z.plays.bind(z); z.plays = (p, then) => { played = p; return o.film === false ? false : plays(p, then); }; cart = await OnTheCart.of(z); big = new Big(z, { ...event, first: 1 }, cart); return { tick: (dt) => { big.tick(dt); }, draw: () => { big.draw(1 / 60); }, end: () => { big.end(); } }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); zone.draw?.(1 / 60); }, go = (secs: number, until?: () => boolean): boolean => { for (let i = 0; i < secs * 60; i++) { tick(); if (until?.()) return true; } return false; };
  const save = visit.file.mine.get(eventsPart), foes = () => r.fight.foes.filter((f) => f.alive && f.den.startsWith('west-market.cart')), kills = (): void => { for (const f of foes()) f.overboard(); }, use = () => zone.playing.use?.() as { word: string; press(): void } | undefined;
  /** along the road as his feet would, at `pace` m a second */
  const pushes = (secs: number, until: () => boolean, pace = 3): boolean => go(secs, () => { if (cart.held) { const at = outOf(hero.pos.x, hero.pos.z), to = place(at.s + pace / 60, WAY.q, 0.05), f = place(at.s + 1, WAY.q); hero.teleport(to, Math.atan2(f.x - to.x, f.z - to.z)); } return until(); });
  const starts = (): void => { expect(go(6, () => big.on)).toBe(true); kills(); go(1); const h = cart.cart.handles; hero.teleport({ ...h, y: h.y + 0.05 }, cart.cart.yaw); go(0.4); };
  return { r, zone, hero, cart, big, go, save, sounds, visit, foes, kills, pushes, starts, use, played: () => played };
}
it('comes with the bed in the road and two men by it; walked past, it is left', async () => {
  const s = await scene(); expect(s.go(6, () => s.big.on)).toBe(true); expect(street.event).toBe('on-the-cart'); expect(s.cart.phase).toBe('sign'); s.go(1); expect(s.foes().length).toBe(2);
  s.hero.teleport({ ...place(WAY.to, 0, 0.05), x: place(WAY.to, 0).x + 40 }, 0); expect(s.go(20, () => !s.big.on)).toBe(true); expect(s.save.been['on-the-cart']?.how).toBe('left'); expect(street.event).toBeNull();
}, 60000);
it('he takes it, lets go of it, and a blow or a leap parts him from it', async () => {
  const s = await scene(); s.starts(); expect(s.use()?.word).toBe('Take the handles'); s.use()!.press(); expect(s.cart.held).toBe(true); expect(street.runs).toBeNull(); s.pushes(2, () => false); expect(street.runs).toBe(s.cart.cart); expect(s.cart.cart.s).toBeGreaterThan(WAY.from + 3); expect(flat(s.hero.pos, s.cart.cart.pos)).toBeLessThan(CART.reach + 0.3);
  expect(s.use()?.word).toBe('Let go'); s.use()!.press(); expect(s.cart.held).toBe(false); expect(street.runs).toBeNull(); const was = s.cart.cart.s; s.go(1); expect(s.cart.cart.s).toBe(was); s.use()!.press(); expect(s.cart.held).toBe(true); s.r.fight.fighter.hp -= 5; s.go(0.1); expect(s.cart.held).toBe(false);
}, 60000);
/** up the street: whoever comes is beaten, whoever holds the cart is pulled off */
async function home(film: boolean, shelf?: SaveShelf) {
  const s = await scene({ film, shelf }); s.starts(); s.use()!.press(); let men = 0, pulled = 0;
  expect(s.pushes(200, () => { const w = s.use()?.word; if (w === 'Pull him off the cart') { pulled++; s.use()!.press(); } const n = s.foes().filter((f) => f.awake).length; if (n) { men += n; for (const f of s.foes()) if (f.awake) f.overboard(); } if (!s.cart.held && s.use()?.word === 'Take the handles') s.use()!.press(); return s.cart.phase === 'film'; })).toBe(true); return { ...s, men, pulled };
}
it('at every second stage somebody helps, three times one hangs on to it, and at the door it is won', async () => {
  const s = await home(true); expect(s.pulled).toBe(3); expect(s.men).toBeGreaterThanOrEqual(5); expect(s.cart.cart.left).toBeGreaterThanOrEqual(CART_RULES.least); expect(s.played()?.film).toBe(true); const eyes = new Set<string>(); for (let i = 0; i < 9; i++) { const l = s.played()!.lens!(1)!; expect(l.fov).toBeLessThan(75); eyes.add(l.eye.y.toFixed(0)); s.go(1); } expect(eyes.size).toBeGreaterThanOrEqual(2);
  expect(s.go(3, () => !s.big.on)).toBe(true); expect(s.save.been['on-the-cart']).toMatchObject({ how: 'won', won: 1 }); expect(s.visit.earner.person.xp).toBeGreaterThan(0); expect(s.r.fight.fighter).toBeDefined(); expect(s.cart.held).toBe(false); expect(street.runs).toBeNull();
}, 120000);
it('goes the same way without the film, and when it is passed over', async () => {
  const s = await home(false); expect(s.go(14, () => !s.big.on)).toBe(true); expect(s.save.been['on-the-cart']?.how).toBe('won'); const t = await home(true); t.go(1); t.played()!.skip!(); t.go(0.2); expect(t.big.on).toBe(false); expect(t.save.been['on-the-cart']?.how).toBe('won');
}, 150000);
it('left to them, one thing after the other flies off until there is no home on it', async () => {
  const s = await scene(); s.starts(); s.use()!.press(); expect(s.pushes(60, () => s.use()?.word === 'Pull him off the cart')).toBe(true); const was = s.cart.cart.left, at = s.cart.cart.s; for (const f of s.foes()) if (f.awake) f.overboard();
  expect(s.go(60, () => { s.r.fight.fighter.hp = 100; for (const f of s.foes()) if (f.awake) f.overboard(); return !s.big.on; })).toBe(true); expect(was).toBeGreaterThan(9); expect(s.cart.cart.s).toBeCloseTo(at, 0); expect(s.cart.cart.left).toBeLessThan(CART_RULES.least); expect(s.save.been['on-the-cart']?.how).toBe('lost'); s.zone.end(); expect(s.foes().length).toBe(0);
}, 90000);

it('a page closed during a grab restores the right landing, remaining cargo and attacker without another opening fight', async () => {
  const shelf = new SaveShelf(), s = await scene({ shelf });
  s.starts(); s.use()!.press();
  expect(s.pushes(60, () => s.use()?.word === 'Pull him off the cart')).toBe(true);
  expect(s.go(10, () => {
    for (const f of s.foes()) if (f.awake) f.overboard();
    return s.cart.cart.left < THINGS;
  })).toBe(true);
  expect(s.visit.keep()).toBe('kept');
  const closed = shelf.copy(), landing = s.cart.cart.stage, left = s.cart.cart.left;
  s.zone.end();
  const back = await scene({ shelf: closed });
  back.hero.teleport(place(stageAt(landing) - CART.reach, WAY.q, 0.05), 0);
  expect(back.go(0.5, () => back.big.on)).toBe(true);
  expect(back.cart.phase).toBe('goes'); expect(back.cart.cart.stage).toBe(landing);
  expect(back.cart.cart.s).toBeCloseTo(stageAt(landing)); expect(back.cart.cart.left).toBe(left);
  expect(back.cart.held).toBe(false); expect(street.runs).toBeNull();
  expect(back.go(10, () => back.use()?.word === 'Pull him off the cart')).toBe(true);
  expect(back.foes().map(f => f.kind.id)).toEqual(['docker']);
  back.use()!.press(); back.kills(); back.go(0.5);
  expect(back.use()?.word).toBe('Take the handles');
  expect(back.save.been['on-the-cart']).toBeUndefined();
  back.zone.end();
}, 90000);

it('a missed warning spends only played time away, with no reroll on returning to the street', async () => {
  const shelf = new SaveShelf(), s = await scene({ shelf, crossing: true });
  expect(s.go(6, () => s.big.on)).toBe(true);
  s.zone.end(); expect(s.save.been['on-the-cart']).toBeUndefined();
  const away = shelf.visit(); away.earner.person.played += CART_RULES.gone.s + 1; away.keep();
  const back = await scene({ shelf }); back.go(0.25);
  expect(back.big.on).toBe(false); expect(back.save.been['on-the-cart']).toMatchObject({ how: 'left', won: 0 });
  expect(back.foes()).toHaveLength(0); back.zone.end();
}, 60000);

it('stepping straight back across a boundary never replaces the full warning with the short grace period', async () => {
  const shelf = new SaveShelf(), s = await scene({ shelf, crossing: true });
  expect(s.go(6, () => s.big.on)).toBe(true);
  const deadline = s.cart.save().due!;
  s.zone.end();
  const back = await scene({ shelf }); back.go(0.3);
  expect(back.cart.phase).toBe('sign');
  expect(back.cart.save().due).toBeCloseTo(deadline, 1);
  back.zone.end();
}, 60000);

it('the bed is home at the first frame of its film, even if the page closes before the award', async () => {
  const shelf = new SaveShelf(), s = await home(true, shelf);
  expect(s.visit.keep()).toBe('kept');
  const closed = shelf.copy(); s.zone.end();
  const back = await scene({ shelf: closed }); back.go(0.3);
  expect(back.save.been['on-the-cart']).toMatchObject({ how: 'won', won: 1 });
  const coins = back.visit.earner.person.coins;
  back.zone.end();
  const again = await scene({ shelf: closed }); again.go(0.3);
  expect(again.visit.earner.person.coins).toBe(coins); expect(again.save.been['on-the-cart']?.won).toBe(1);
  again.zone.end();
}, 90000);
