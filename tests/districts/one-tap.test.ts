// One Tap in The Well (src/districts/the-well/event.ts), with the real fight on a bare floor: the two queues, the gang, the peace, and what stays of it.
import * as THREE from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { event, OneTap, TAP_RULES, WHO } from '../../src/districts/the-well/event';
import { at, placeOf, Queues, ringOf } from '../../src/districts/the-well/queue';
import { bench, CANS, rack, RACK, row, SEAT, SLICE, upBy } from '../../src/districts/the-well/tap-things';
import { indoors } from '../../src/districts/the-well/indoors';
import { AT, on } from '../../src/districts/the-well/where';
import { RUN } from '../../src/districts/the-well/tins';
import { GridNav, type Nav } from '../../src/foes/nav';
import { Shape } from '../../src/look/parts/shape';
import { Mmo } from '../../src/mmo/state';
import { Big } from '../../src/zone/big';
import { Haul } from '../../src/zone/haul';
import { type Base, Open, type Zone } from '../../src/zone/open';
import eventsPart from '../../src/zone/parts/events';
import { street } from '../../src/zone/people';
import { SaveShelf } from '../v3/saves/shelf';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const TAP = at(-65.4, 37.2, 0.05), flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/* (no finished heads here: they come from the page's server) */ for (const role of Object.values(WHO)) delete role.face;
afterEach(() => { street.event = null; street.posts.clear(); });

it('a hundred cans a row are one drawing, that grows shorter from its front', () => {
  for (const side of [0, 1] as const) { const s = new Shape(); row(side)(s); expect(s.build().index!.count % CANS).toBe(0); expect(upBy(side, SLICE - 1)).toBeCloseTo(0); expect(Math.sign(upBy(side, 60))).toBe(side ? 1 : -1); }
});
it('all the hanging tins and slats leave a 2.3 m clinic door and a straight walk into it', () => {
  const {door} = indoors.find(c => c.id === 'rope-burn')!;
  const s = new Shape(); row(0)(s); rack(s);
  s.at(on(SEAT.deg,SEAT.r,0),SEAT.deg+180,() => bench(s));
  let lowest = Infinity;
  s.each((a,b,c) => {
    for (const [x,y,z] of [a,b,c]) {
      const dx = x + AT.x - door.at[0], dz = z + AT.z - door.at[2];
      const side = dx * Math.cos(door.out) - dz * Math.sin(door.out);
      const out = dx * Math.sin(door.out) + dz * Math.cos(door.out);
      if (out > -.1 && out < 3 && Math.abs(side) <= 1.5) lowest = Math.min(lowest,y);
    }
  });
  expect(lowest).toBeGreaterThan(2.3);
  expect(lowest).toBeLessThanOrEqual(RACK.deck);
});
it('nobody stands in anybody else, in the queues or round the tap', () => {
  const apart = (all: { x: number; z: number }[], least: number): void => { for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(flat(a, b)).toBeGreaterThan(least); };
  apart([0, 1].flatMap((side) => Array.from({ length: 8 }, (_, n) => placeOf(side as 0 | 1, n, n).at)), 0.42); apart(Array.from({ length: 16 }, (_, n) => ringOf(n).at), 0.38);
  // both streets by turns, and none of them left over
  const q = new Queues(8); q.begins(); q.closes(); for (let i = 0; i < 60 * 8; i++) q.tick(1 / 60, false, 1, { x: 0, y: 0, z: 0 }, [], TAP); const first = Array.from({ length: 7 }, (_, n) => q.all.find((w) => flat(w.pos, ringOf(n).at) < 0.05)?.side); expect(first).not.toContain(undefined); expect(first.filter((s, i) => i && s === first[i - 1]).length).toBe(0);
});
it('the cans are set down in a run that rises', () => { for (const [i, r] of RUN.entries()) if (i) { expect(r.at).toBeGreaterThan(RUN[i - 1]!.at); expect(r.note).toBeGreaterThanOrEqual(RUN[i - 1]!.note); } expect(RUN.at(-1)!.at).toBeLessThan(TAP_RULES.ends - 5); });

async function place(o: { deg?: number; film?: boolean; shelf?: SaveShelf; crossing?: boolean } = {}) {
  const s = o.shelf ?? new SaveShelf(), visit = new Visit(new City(s), s), start = at(o.deg ?? -10, 36, 0.05);
  const r = await ring({ level: 5, boxes: [{ x: TAP.x, y: TAP.y - 0.5, z: TAP.z, hx: 45, hy: 0.5, hz: 45 }], at: start }), { hero } = r, haul = new Haul(visit, visit.quests.book.get('m3')!), sounds: string[] = [], holds = { on: false }; (r.fight as { nav: Nav }).nav = new GridNav(r.fight.place.phys, { min: { x: TAP.x - 32, y: TAP.y - 1.5, z: TAP.z - 32 }, max: { x: TAP.x + 32, y: TAP.y + 3, z: TAP.z + 32 } });
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(46, 16 / 9), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: () => holds.on }, wears() {}, sound(id: string) { sounds.push(id); }, put() {} } as unknown as Game;
  const base = { place: 'the-well', inside: true, game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { id: 'the-well', name: 'The Well' }, soon: () => visit.keep() } as unknown as Base; let tap!: OneTap, big!: Big, played: Playing | null = null;
  const zone = await Open.begin(base, [{ id: 'one', async begin(z: Zone) { if (o.crossing) z = Object.create(z, { beside: { value: true } }); const plays = z.plays.bind(z); z.plays = (p, then) => { played = p; return o.film === false ? false : plays(p, then); }; tap = await OneTap.of(z, () => { big.mends(); }); big = new Big(z, { ...event, level: 1, first: 1 }, tap); return { tick: (dt) => { big.tick(dt); }, draw: () => { big.draw(0); }, end: () => { big.end(); } }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); zone.draw?.(1 / 60); }, go = (secs: number, until?: () => boolean): boolean => { for (let i = 0; i < secs * 60; i++) { tick(); if (until?.()) return true; } return false; };
  const save = visit.file.mine.get(eventsPart), foes = () => r.fight.foes.filter((f) => f.alive && f.den.startsWith('the-well.one-tap')), kills = (): void => { for (const f of foes()) f.overboard(); };
  return { r, holds, zone, hero, tap, big, go, save, sounds, visit, foes, kills, scene:game.scene, played: () => played, use: () => zone.playing.use?.() as { word: string; press(): void } | undefined };
}
it('comes, waits for him, and he turns the water on', async () => {
  const s = await place(); expect(s.go(6, () => s.big.on)).toBe(true); expect(street.event).toBe('one-tap'); expect(s.tap.phase).toBe('sign'); s.hero.teleport(at(-65.4, 36.2, 0.05), 0); s.go(0.4); expect(s.use()?.word).toBe('Turn on the tap'); s.use()!.press(); s.go(3); expect(s.tap.phase).toBe('runs'); expect(s.tap.filled).toBeGreaterThan(1);
  s.go(4); expect(s.foes().length).toBe(3); s.zone.end(); expect(s.save.been['one-tap']?.how).toBe('lost'); expect(street.event).toBeNull(); expect(s.foes().length).toBe(0);
}, 60000);
it('walked past, it is left, and comes again later', async () => { const s = await place(); s.go(6, () => s.big.on); s.hero.teleport({ ...TAP, x: TAP.x + 44, z: TAP.z + 44 }, 0); expect(s.go(20, () => !s.big.on)).toBe(true); expect(s.save.been['one-tap']?.how).toBe('left'); }, 60000);

/** from the sign to the sixtieth can: whoever comes is beaten as soon as he is there */
async function toPeace(film: boolean) { const s = await place({ film }); s.go(6, () => s.big.on); s.hero.teleport(at(-65.4, 35.6, 0.05), 0); s.go(0.3); s.use()!.press(); let men = 0; expect(s.go(150, () => { const n = s.foes().length; if (n) { men += n; s.kills(); } return s.tap.phase === 'film'; })).toBe(true); return { ...s, men }; }
it('at the sixtieth can two streets become one, he is paid, and the water runs on to the last', async () => {
  const s = await toPeace(true); expect(s.men).toBeGreaterThanOrEqual(9); expect(s.played()?.film).toBe(true); const eyes: string[] = []; for (let i = 0; i < 9; i++) { const l = s.played()!.lens!(1)!; expect(l.fov).toBeLessThan(75); eyes.push(`${l.eye.x.toFixed(0)} ${l.eye.z.toFixed(0)}`); s.go(1); } expect(new Set(eyes).size).toBeGreaterThanOrEqual(3);
  expect(s.go(3, () => !s.big.on)).toBe(true); expect(s.save.been['one-tap']).toMatchObject({ how: 'won', won: 1 }); expect(s.visit.earner.person.xp).toBeGreaterThan(0); expect(s.go(60, () => s.tap.filled >= TAP_RULES.all)).toBe(true); expect(s.tap.phase).toBe('home');
}, 120000);
it('goes the same way without the film, and when it is passed over', async () => {
  const s = await toPeace(false); expect(s.go(12, () => !s.big.on)).toBe(true); expect(s.save.been['one-tap']?.how).toBe('won');
  const t = await toPeace(true); t.go(1); t.played()!.skip!(); t.go(0.2); expect(t.big.on).toBe(false); expect(t.save.been['one-tap']?.how).toBe('won');
}, 120000);
it('he can be pulled off the tap in the middle of a fight, and the water runs again', async () => {
  const s = await place(); s.go(6, () => s.big.on); s.hero.teleport(at(-65.4, 35.6, 0.05), 0); s.go(0.3); s.use()!.press(); const lock = () => s.foes().find((f) => f.den.endsWith('.1'));
  expect(s.go(60, () => { for (const f of s.foes()) if (!f.den.endsWith('.1')) f.overboard(); return s.use()?.word === 'Pull him off the tap'; })).toBe(true); expect(lock()!.awake).toBe(false); const was = s.tap.filled; s.use()!.press(); expect(lock()!.awake).toBe(true); s.go(0.5); lock()?.overboard(); s.go(2); expect(s.tap.filled).toBeGreaterThan(was + 1); expect(s.use()?.word).toBeUndefined();
}, 60000);
it('a man with a padlock shuts it if nobody stops him, and the padlock can be broken', async () => {
  const s = await place(); s.go(6, () => s.big.on); s.hero.teleport(at(-65.4, 35.6, 0.05), 0); s.go(0.3); s.use()!.press();
  // (all others are beaten; he isn't)
  const t = s.tap as unknown as { locks: { k: number } | null; sends(men: string[], lock: boolean): string }; let late = '';
  // (two more come just before it shuts: they go home with the others, though he stands there)
  expect(s.go(90, () => { for (const f of s.foes()) if (!f.den.endsWith('.1') && f.den !== late) f.overboard(); if (!late && (t.locks?.k ?? 0) > 13) late = t.sends(['cleaver', 'runner'], false); return !s.big.on; })).toBe(true); expect(s.foes().filter((f) => f.den === late).length).toBe(2); expect(s.save.been['one-tap']?.how).toBe('lost'); s.go(2); expect(s.foes().some((f) => f.awake)).toBe(false); const was = s.visit.earner.person.coins; s.go(9); expect(s.zone.playing.prompt?.text).toBe('Break the padlock'); s.holds.on = true; s.go(3); s.holds.on = false; s.go(3); expect(s.foes().filter((f) => f.awake).length).toBe(2); s.kills(); s.go(3); expect(s.save.been['one-tap']?.how).toBe('won'); expect(s.visit.earner.person.coins).toBeGreaterThan(was);
}, 120000);

it('closing on the padlock keeps the filled cans, the unanswered lock and its elapsed time', async () => {
  const shelf = new SaveShelf(), s = await place({ shelf });
  expect(s.go(6, () => s.big.on)).toBe(true);
  s.hero.teleport(at(-65.4, 35.6, 0.05), 0); s.go(0.3); s.use()!.press();
  const lock = s.tap as unknown as { locks: { k: number } | null };
  expect(s.go(60, () => {
    for (const f of s.foes()) if (!f.den.endsWith('.1')) f.overboard();
    return (lock.locks?.k ?? 0) >= 7;
  })).toBe(true);
  expect(s.visit.keep()).toBe('kept');
  const filled = Math.floor(s.tap.filled), closed = shelf.copy();
  s.zone.end();
  const back = await place({ shelf: closed, deg: -65.4 });
  expect(back.go(0.5, () => back.big.on)).toBe(true);
  expect(back.tap.phase).toBe('runs'); expect(Math.floor(back.tap.filled)).toBe(filled);
  expect(back.go(12, () => back.use()?.word === 'Pull him off the tap')).toBe(true);
  expect(back.foes().map(f => f.kind.id)).toEqual(['docker']);
  expect(back.go(8, () => !back.big.on)).toBe(true);
  expect(back.save.been['one-tap']).toMatchObject({ how: 'lost', won: 0 });
  back.zone.end();
}, 90000);

it('one can brings the existing toll yard back on return without a second wave or a revived guard', async () => {
  const shelf = new SaveShelf(), id = 'the-well.toll';
  const yard = async () => {
    const s = await place({ shelf, crossing:true }), { dens } = s.r.fight;
    dens.add({ id, name:'Toll men', passive:true, once:true, level:4,
      box:{ min:{x:TAP.x-18,y:TAP.y-1,z:TAP.z-25}, max:{x:TAP.x+5,y:TAP.y+4,z:TAP.z+8} },
      foes:[{ kind:'cleaver_boy', at:at(-80,37.4,.05), facing:0 }] });
    return s;
  };
  const first = await yard();
  expect(first.go(6,()=>first.big.on)).toBe(true);
  const bucket = first.scene.getObjectByName('one-tap/sling')!;
  expect(bucket.visible).toBe(true);
  expect(bucket.position.y-AT.y).toBeCloseTo(RACK.deck);
  first.hero.teleport(at(-65.4,35.6,.05),0); first.go(.3);
  expect(first.r.fight.dens.of(id)[0]?.awake).toBe(false);
  first.use()!.press();
  expect(first.go(3,()=>first.tap.filled>=1)).toBe(true);
  expect(first.tap.save()).toMatchObject({ progress:1,load:'yard',threats:[] });
  expect(bucket.position.y-AT.y).toBeCloseTo(.472,1);
  const cord = first.scene.getObjectByName('one-tap/cord')!;
  expect(cord.position.y-cord.scale.y).toBeCloseTo(bucket.position.y+.42);
  first.zone.end();
  expect(first.scene.getObjectByName('one-tap/rack')).toBeUndefined();
  const back = await yard(); back.hero.teleport(at(-65.4,35.6,.05),0);
  expect(back.go(1,()=>back.r.fight.dens.of(id)[0]?.awake===true)).toBe(true);
  expect(back.scene.getObjectByName('one-tap/sling')!.position.y).toBeCloseTo(bucket.position.y,1);
  expect(back.foes()).toHaveLength(0);
  back.r.fight.dens.of(id)[0]!.overboard();
  expect(back.go(3,()=>back.tap.save().load==='can')).toBe(true);
  back.zone.end();
  const done = await yard(); done.hero.teleport(at(-65.4,35.6,.05),0); done.go(.6);
  expect(done.r.fight.dens.of(id)[0]?.awake).toBe(false);
  expect(done.foes()).toHaveLength(0);
  done.zone.end();
},90000);

it('the original offer deadline survives a quick round trip between the two streets', async () => {
  const shelf = new SaveShelf(), s = await place({ shelf, crossing: true });
  expect(s.go(6, () => s.big.on)).toBe(true);
  const deadline = s.tap.save().due!;
  s.zone.end();
  const back = await place({ shelf }); back.go(0.3);
  expect(back.tap.phase).toBe('sign'); expect(back.tap.save().due).toBeCloseTo(deadline, 1);
  back.zone.end();
}, 60000);

it('a quick step across the district line keeps the same two queues and a single first payment', async () => {
  const shelf = new SaveShelf(), s = await place({ shelf, crossing: true });
  s.go(6, () => s.big.on); s.hero.teleport(at(-65.4, 35.6, 0.05), 0); s.go(0.3); s.use()!.press();
  s.go(12, () => { s.kills(); return s.tap.filled >= 6; });
  const cans = Math.floor(s.tap.filled);
  s.zone.end(); expect(s.save.been['one-tap']).toBeUndefined();
  const back = await place({ shelf, deg: -65.4 }); back.go(0.3);
  expect(back.tap.phase).toBe('runs'); expect(Math.floor(back.tap.filled)).toBe(cans);
  expect(back.foes()).toHaveLength(0);
  expect(back.go(145, () => { back.kills(); return back.tap.phase === 'film'; })).toBe(true);
  expect(back.visit.keep()).toBe('kept');
  const closed = shelf.copy(); back.zone.end();
  const paid = await place({ shelf: closed }); paid.go(0.3);
  expect(paid.save.been['one-tap']).toMatchObject({ how: 'won', won: 1 });
  const coins = paid.visit.earner.person.coins;
  paid.zone.end();
  const again = await place({ shelf: closed }); again.go(0.3);
  expect(again.visit.earner.person.coins).toBe(coins); expect(again.save.been['one-tap']?.won).toBe(1);
  again.zone.end();
}, 120000);
