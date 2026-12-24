// The riverside of The Count (src/one/m11): the pit fought in its own walls by somebody who comes up its steps for air, the flame that shows the way, and the
// bath of bad air that ends at the rim.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Air as Flame } from '../../src/drains/air';
import { GridNav } from '../../src/foes/nav';
import type { Foe } from '../../src/foes/foe';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/hall/paints';
import { M } from '../../src/metrics';
import { PIT, PitFight } from '../../src/one/m11/pit';
import { PLACES } from '../../src/one/m11/queue';
import { BATH, HOOKS, RIVER, river, riverAir, V } from '../../src/one/m11/river';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), { hatch } = RIVER;
/** what is solid in it, in its own metres; and the box round all of it, for whoever walks there */
const built = (() => { const set = new Set4(new Shape()); river(set); const box = { min: { x: 1e9, y: 1e9, z: 1e9 }, max: { x: -1e9, y: -1e9, z: -1e9 } }; for (const { x, y, z, hx, hy, hz } of set.solids) for (const [k, v, h] of [['x', x, hx], ['y', y, hy], ['z', z, hz]] as const) { box.min[k] = Math.min(box.min[k], v - h); box.max[k] = Math.max(box.max[k], v + h); } return { solids: set.solids, box }; })();
async function down(seed: number) {
  const room = { id: 'pit', level: 11, yard: () => ({ solids: built.solids, anchors: HOOKS, spawn: V(1.2, 0.05, -14.4), facing: Math.PI }) } as unknown as Bout;
  const s = await open(room, seed), hand = new Hand(), look = { yaw: 0, pitch: 0 }, f = new PitFight(s.fight, 11); return { s, hand, look, f };
}
/** He cuts, stops what he sees coming a fifth of a second after it begins, and goes up the steps when his breath runs low. `mask`: takes one when he can; `up`: comes up at all */
async function plays(seed: number, how: { mask: boolean; up: boolean; /** so many of the blows he stops; the rest he takes */ stops?: number }, secs = 300) {
  const { s, hand, look, f } = await down(seed), { fight, hero } = s, rng = new Rng(`pit ${seed}`), seen = new WeakMap<object, number>(); let pressed: object | null = null, airing = false, cut = 0, ups = 0, masks = 0, won = false, t = 0; f.air.onEvent((e) => { if (e.type === 'took') masks++; if (e.type === 'gasps') ups++; });
  const to = (x: number, z: number): void => { const h = hero.pos; hand.move.x = 0; hand.move.y = 1; look.yaw = Math.atan2(h.x - x, h.z - z); };
  for (; t < secs && !won && !fight.fighter.down && fight.fighter.alive; t += M.tick) {
    const h = hero.pos, rim = h.y > -0.6, foe = f.up.filter((x) => x.open).sort((a: Foe, b: Foe) => flat(a.pos, h) - flat(b.pos, h))[0]; hand.move.x = hand.move.y = 0; cut -= M.tick;
    const blow = fight.director.tells.filter((b) => !b.struck && !b.cancelled && !b.attack.feint && b.foe.open && flat(b.foe.pos, h) < 5).find((b) => { let at = seen.get(b); if (at === undefined) seen.set(b, (at = fight.time + 0.2)); return fight.time >= at; }), left = blow ? blow.strikeAt - fight.time : 9;
    if (how.up && f.air.mask <= 0 && (f.air.left < 4)) airing = true; if (airing && rim && f.air.left > 9.8) airing = false;
    if (airing) { if (rim) { if (h.z < -14.9) to(5.2, -14.4); } else if (h.x < 4.7 && h.z > -19.4) to(3.6, -20.2); else if (Math.abs(h.x - 5.2) > 0.4 && h.z < -19.2) to(5.2, -20); else to(5.2, -14.4); if (left < 0.25 && !rim) hand.tap('dodge'); }
    else if (rim || h.y > -2.8) to(5.2, -20.5);
    else if (how.mask && f.air.face && f.air.mask < 6) hand.tap('interact');
    else if (f.free) { if (flat(h, hatch) > 1.2) to(hatch.x, hatch.z); else hand.press('interact'); }
    else if (left < 0.24) { look.yaw = Math.atan2(h.x - blow!.foe.pos.x, h.z - blow!.foe.pos.z); if (left < 0.18 && pressed !== blow) { pressed = blow!; if (rng.next() < (how.stops ?? 1)) hand.tap('parry'); } }
    else { if (foe) { look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); const d = flat(foe.pos, h); if (d > 2) hand.move.y = 1; if (d < 2.4 && cut <= 0 && left > 0.7) { hand.tap('attack'); cut = 0.32; } } }
    hand.now += M.tick; fight.tick(hand, look); if (f.tick(hand)) won = true;
  }
  return { won, t, ups, masks, left: f.left, hp: fight.fighter.hp / fight.fighter.maxHp };
}

describe('the riverside', () => {
  it('has good air on the rim, and none on the floor of the pit', () => {
    expect(0 + 1.55).toBeGreaterThan(BATH); expect(RIVER.pit.floor + 1.55).toBeLessThan(BATH); const shut = new Flame(riverAir(false)), at = (y: number) => shut.at(V(0, y + 1.25, -20)).bad;
    expect(shut.at(V(1, 1.25, -14.3)).bad).toBeLessThan(0.08); expect(at(-1.5)).toBeGreaterThan(0.08); expect(at(-3)).toBeGreaterThan(0.5); expect(new Flame(riverAir(true)).at(V(0, -1.75, -20)).bad).toBe(0);
  });
  it('blows the flame back up the road from the pit, and away from the hole in the kerb', () => {
    const air = new Flame(riverAir(false)); expect(air.at(V(3, 1.25, -6)).z).toBeGreaterThan(0.4); expect(air.at(V(RIVER.grate.x - 0.4, 1.1, RIVER.grate.z)).x).toBeLessThan(-0.3);
  });
  it('sets everybody of the queue on the road, in rows, with his way beside them free', () => { for (const p of PLACES) { expect(Math.abs(p.at.x)).toBeLessThan(RIVER.hx); expect(p.at.x).toBeLessThan(-2.5); expect(p.at.z).toBeGreaterThan(RIVER.pit.z1 + 1); expect(p.at.z).toBeLessThan(RIVER.door); } });
  it('lets feet find the floor of the pit and its steps in the box the page is given', async () => {
    const room = { id: 'pit', level: 11, yard: () => ({ solids: built.solids, spawn: V(0, 0.05, -14.4), facing: 0 }) } as unknown as Bout, { place } = (await open(room, 1)), nav = new GridNav(place.phys, built.box);
    for (const at of [hatch, V(-5, -3, -27), V(3, -3, -17), V(5.2, -1.5, -17), RIVER.au, V(0, 0, -14.5)]) expect(nav.nearest(at, 0.9), JSON.stringify(at)).toBeTruthy();
  });
  it('is won by who comes up for air, with masks and without, and then the hatch opens', async () => {
    for (const mask of [true, false]) { const r = await plays(3, { mask, up: true }); expect(r.won, `mask ${mask}, ${r.left} left`).toBe(true); expect(mask ? r.masks : r.ups).toBeGreaterThan(0); }
  });
  it('punishes who stays down on his one breath: with three blows in ten missed he never wins so, and mostly wins if he comes up', async () => {
    const won = { up: 0, stays: 0 }; for (const seed of [1, 2, 3, 4]) { if ((await plays(seed, { mask: false, up: true, stops: 0.7 })).won) won.up++; if ((await plays(seed, { mask: false, up: false, stops: 0.7 })).won) won.stays++; }
    expect(won.stays).toBe(0); expect(won.up).toBeGreaterThan(1);
  });
  it('lets nobody follow him up, and leaves nobody behind', async () => {
    const { s, hand, look, f } = await down(1); s.hero.teleport(V(1.2, 0.05, -14.4), Math.PI); for (let t = 0; t < 12; t += M.tick) { hand.now += M.tick; s.fight.tick(hand, look); f.tick(hand); for (const m of f.up) expect(m.pos.y).toBeLessThan(-2); }
    expect(f.left).toBe(PIT.men); f.stop(); expect(s.fight.foes.filter((x) => !x.gone)).toHaveLength(0);
  });
});
