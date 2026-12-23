// The rare of the Kite Roofs in the air: his round, what catches him, what does not, and how he ends.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import places from '../../pages/city/places.json';
import { kind, NEST, RARE, ROUND, SIX, SixOClock, type Rise } from '../../src/districts/kite-roofs/six';
import { ridgeSofts, ridgeSolids } from '../../src/districts/kite-roofs/ridge';
import { softsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import type { Foe } from '../../src/foes/foe';
import { GridNav } from '../../src/foes/nav';
import { builtCity, type Packed } from '../../src/page/city-file';
import { undress } from '../../src/zone/city/undress';
import { yard, type Yard } from '../foes/yard';

const WINDS: readonly Rise[] = [{ x: 14, z: 0, top: 75 }, { x: 0, z: -16, top: 78 }], LIES = { x: 5, y: 50.02, z: 5 };
async function flying(): Promise<{ y: Yard; f: Foe; six: SixOClock }> { const y = await yard({ level: 17 }); let six!: SixOClock; const f = y.fight.spawn('cleaver_boy', 17, { x: 8, y: 50, z: -8 }, { own: { ...kind, mind: (a, b) => (six = new SixOClock(a, b, WINDS, LIES)) } }); return { y, f, six }; }
/** the hero hangs in the air there for one moment */
const hangs = (y: Yard, f: Foe, dx: number, dy: number): void => { y.hero.teleport({ x: f.pos.x + dx, y: f.pos.y + dy, z: f.pos.z }, 0); (y.hero as { grounded: boolean }).grounded = false; };

it('goes round by himself from wind to wind, with nobody after him', async () => {
  const { y, f, six } = await flying(); let high = 0, low = 99; const seen = new Set<string>(); y.run(6); for (let i = 0; i < 30; i++) { y.run(1); high = Math.max(high, f.pos.y); if (i > 6) low = Math.min(low, f.pos.y); seen.add(six.phase); }
  expect(high).toBeGreaterThan(76); expect(high).toBeLessThan(80); expect(low).toBeGreaterThan(65); expect([...seen].sort()).toEqual(['rises', 'sails']); expect(six.canopy).toBeGreaterThan(.95); expect(f.hp).toBe(f.maxHp);
});
it('nothing gets him on his roof, and from there he steps off at once', async () => {
  const { y, f, six } = await flying(); y.run(.2); f.hit({ amount: 9999, poise: 9, knock: 5, heavy: true, dx: 0, dz: 1 } as never); expect(f.maxHp - f.hp).toBeLessThan(2); expect(six.phase).not.toBe('stands');
});
it('is caught by a touch in the air, three times with a pause between them, and then lies in his net and is beaten once', async () => {
  const { y, f, six } = await flying(); y.run(9); let won = 0; y.fight.on((e) => { if (e.type === 'kill' && e.foe === f) won++; });
  hangs(y, f, 1, -.5); y.run(.05); expect(six.caught).toBe(1); hangs(y, f, 1, -.5); y.run(.05); expect(six.caught, 'not twice at once').toBe(1); expect(won).toBe(0);
  for (const n of [2, 3]) { y.hero.teleport({ x: 0, y: 50, z: 0 }, 0); y.run(SIX.slips + .3); hangs(y, f, 1, -.5); y.run(.05); expect(six.caught).toBe(n); }
  expect(won).toBe(1); expect(f.yielded).toBe(true); y.run(14); expect(six.phase).toBe('bows'); expect(Math.hypot(f.pos.x - LIES.x, f.pos.y - LIES.y, f.pos.z - LIES.z)).toBeLessThan(.2); expect(won).toBe(1);
});
it('whoever stands under him on a floor has not caught him', async () => { const { y, f, six } = await flying(); y.run(9); y.hero.teleport({ x: 0, y: 50, z: 0 }, 0); y.run(4); expect(six.caught).toBe(0); expect(f.hp).toBe(f.maxHp); });
it('drops with the canopy shut when somebody comes close from behind or above, and opens it again', async () => {
  const { y, f, six } = await flying(); y.run(9); const from = f.pos.y; hangs(y, f, 5, 1); y.run(.04); expect(six.phase).toBe('drops'); y.hero.teleport({ x: 0, y: 50, z: 0 }, 0); y.run(.45); expect(six.canopy).toBeLessThan(.4); let low = from; for (let i = 0; i < 15; i++) { y.run(.1); low = Math.min(low, f.pos.y); } expect(from - low).toBeGreaterThan(7); expect(from - low).toBeLessThan(13); expect(six.phase).not.toBe('drops'); expect(f.pos.y).toBeGreaterThan(51);
});

it.runIf(process.env.KITE_CITY)('flies his whole round between all that stands there, and gets down into his net from anywhere on it', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(process.env.KITE_CITY!)).toString()) as Packed; undress(file); const boxes = [...builtCity(file, places as never).geo.solids.filter((b) => b.x > 125 && b.x < 235 && b.z > -262 && b.z < -60 && b.y + b.hy > 300), ...solidsOf(), ...bodies(), ...softsOf(), ...ridgeSolids(), ...ridgeSofts()], rare = RARE;
  const y = await yard({ level: 17, boxes }); let six!: SixOClock; const f = y.fight.spawn('cleaver_boy', 17, rare.spots.rim!, { own: { ...kind, mind: (a, b) => (six = new SixOClock(a, b)) }, nav: new GridNav(y.fight.phys, rare.roof!) }), tops = new Set<number>(), log: string[] = []; let low = 999, was = ''; y.hero.teleport({ x: 171.5, y: 395.2, z: -150 }, 0);
  for (let t = 0; t < 110; t += .25) { y.run(.25); if (six.phase !== 'stands') low = Math.min(low, f.pos.y); ROUND.forEach((r, i) => { if (six.phase === 'sails' && Math.hypot(r.x - f.pos.x, r.z - f.pos.z) < 3 && f.pos.y > r.top - 2) tops.add(i); }); if (six.phase !== was) log.push(`${t} ${(was = six.phase)} ${f.pos.x.toFixed(0)} ${f.pos.y.toFixed(0)} ${f.pos.z.toFixed(0)}`); }
  if (process.env.KITE_LOG) console.log(log.join('\n')); expect([...tops].sort(), log.join('\n')).toEqual([0, 1, 2, 3, 4]); expect(low, log.join('\n')).toBeGreaterThan(398);
  // (beaten, he goes straight there: through nothing that stands)
  for (const r of ROUND) for (const k of [0, .3, .6, .9]) { const p = { x: r.x + (NEST.x - r.x) * k, y: r.top + (NEST.y - r.top) * k, z: r.z + (NEST.z - r.z) * k }; expect([r.x, k, boxes.some((b) => !b.rot && Math.abs(p.x - b.x) < b.hx && Math.abs(p.y + 1 - b.y) < b.hy && Math.abs(p.z - b.z) < b.hz)]).toEqual([r.x, k, false]); }
}, 120_000);
