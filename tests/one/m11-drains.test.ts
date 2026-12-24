// The way down of The Count (src/one/m11): its place has a floor for every foot, and the iron door's nine metres, where the number is the clock.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { BOTTOM, DOOR, RINGS } from '../../src/drains/ground';
import { laid, PERCHES, SHELVES, STAIR } from '../../src/drains/look';
import { GridNav } from '../../src/foes/nav';
import { open, type Bout } from '../../src/kit/bout';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/hall/paints';
import { M } from '../../src/metrics';
import { COUNT, DoorFight } from '../../src/one/m11/door';
import { THIEVES } from '../../src/one/m11/line';
import { V } from '../../src/one/m11/river';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** what is solid in it, in its own metres; and the box round all of it, for whoever walks there */
const built = (() => { const set = new Set4(new Shape()); laid(set); const box = { min: { x: 1e9, y: 1e9, z: 1e9 }, max: { x: -1e9, y: -1e9, z: -1e9 } }; for (const { x, y, z, hx, hy, hz } of set.solids) for (const [k, v, h] of [['x', x, hx], ['y', y, hy], ['z', z, hz]] as const) { box.min[k] = Math.min(box.min[k], v - h); box.max[k] = Math.max(box.max[k], v + h); } return { solids: set.solids, box }; })();
async function foot(seed: number) {
  const parts = built, room = { id: 'door', level: 11, yard: () => ({ solids: parts.solids, spawn: V(54.5, BOTTOM + 0.05, 50.5), facing: -Math.PI / 2 }) } as unknown as Bout, s = await open(room, seed); return { s, parts, hand: new Hand(), look: { yaw: 0, pitch: 0 } };
}
/** He stops what he sees, cuts who is near, and goes where he fights best: `aside`: out into the shaft, beside their way; else he stands in the middle of it */
async function plays(seed: number, how: { aside: boolean; stops: number }, secs = 240) {
  const { s, hand, look } = await foot(seed), { fight, hero } = s, clicks: number[] = [], f = new DoorFight(fight, { click: (n) => clicks.push(n) }), seen = new WeakMap<object, number>(); let t = 0, cut = 0, held = 0, pressed: object | null = null, k = seed * 7;
  for (; t < secs && !f.over && !fight.fighter.down && fight.fighter.alive; t += M.tick) {
    const h = hero.pos, foe = f.men.filter((m) => m.open).sort((a, b) => flat(a.pos, h) - flat(b.pos, h))[0], post = how.aside ? V(56.5, BOTTOM, 48.6) : V(56, BOTTOM, 50.5); hand.move.x = hand.move.y = 0; cut -= M.tick;
    const blow = fight.director.tells.filter((b) => !b.struck && !b.cancelled && !b.attack.feint && b.foe.open && flat(b.foe.pos, h) < 6).find((b) => { let at = seen.get(b); if (at === undefined) seen.set(b, (at = fight.time + 0.2)); return fight.time >= at; }), left = blow ? blow.strikeAt - fight.time : 9;
    const goes = (p: { x: number; z: number }): void => { look.yaw = Math.atan2(h.x - p.x, h.z - p.z); hand.move.y = 1; };
    if (left < 0.24) { look.yaw = Math.atan2(h.x - blow!.foe.pos.x, h.z - blow!.foe.pos.z); if (left < 0.18 && pressed !== blow) { pressed = blow!; if ((k = (k * 16807) % 2147483647) / 2147483647 < how.stops) hand.tap('parry'); } }
    else if (foe && flat(foe.pos, h) < 2.4) { look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); if (cut <= 0 && left > 0.6) { hand.tap('attack'); cut = 0.32; } }
    else if (f.blocks) goes(f.blocks.pos); else if (flat(h, post) > 0.6) goes(post);
    hand.now += M.tick; fight.tick(hand, look); f.tick(M.tick); if (f.blocks) held += M.tick;
  }
  const out = { n: f.n, t, held, clicks, alive: fight.fighter.alive && !fight.fighter.down }; f.stop(); return out;
}

describe('the drains of The Count', () => {
  it('have a floor for every foot in the box the page is given', async () => {
    const { s, parts } = await foot(1), nav = new GridNav(s.place.phys, parts.box); for (const at of [...THIEVES.dark, ...SHELVES.map((p) => p.foot), ...PERCHES.map((p) => p.at), V(56, BOTTOM, 50.5), V(49.5, BOTTOM, 46.6), V(68.6, STAIR.y, STAIR.z)]) expect(nav.nearest(at, 0.9), JSON.stringify(at)).toBeTruthy(); expect(RINGS).toHaveLength(4);
    // (a dropper sits on her pipe and never walks on it: it only has to carry her)
    for (const { at } of SHELVES) expect(parts.solids.some((b) => Math.abs(b.y + b.hy - at.y) < 0.02 && Math.abs(b.x - at.x) < b.hx && Math.abs(b.z - at.z) < b.hz), JSON.stringify(at)).toBe(true);
  });
  it('count everybody through when nobody is in their way, one click for each, and stop at one short', async () => {
    const { s } = await foot(1), clicks: number[] = [], f = new DoorFight(s.fight, { click: (n) => clicks.push(n) }); (f as unknown as { wait: number }).wait = 1e9; let t = 0; for (; t < 200 && !f.over; t += M.tick) f.tick(M.tick);
    expect(f.n).toBe(COUNT.short); expect(clicks).toEqual(Array.from({ length: COUNT.short - COUNT.from - COUNT.first }, (_, i) => COUNT.from + COUNT.first + 1 + i)); expect(t).toBeGreaterThan(50); expect(t).toBeLessThan(100);
  });
  it('is held up by a thief in the nine metres, and goes on when he is gone', async () => {
    const { s } = await foot(1), f = new DoorFight(s.fight); (f as unknown as { wait: number }).wait = 1e9; const man = { alive: true, gone: false, yielded: false, pos: V(57, BOTTOM, DOOR.z) }; for (let t = 0; t < 6; t += M.tick) f.tick(M.tick); f.men.push(man as never); for (let t = 0; t < 3; t += M.tick) f.tick(M.tick); const n = f.n; for (let t = 0; t < 5; t += M.tick) f.tick(M.tick); expect(f.blocks).toBe(man); expect(f.n).toBe(n);
    f.men.length = 0; for (let t = 0; t < 5; t += M.tick) f.tick(M.tick); expect(f.n).toBeGreaterThan(n + 5);
  });
  it('is won beside their way by who stops seven blows in ten and goes for whoever stands in it, and takes longer than with nobody there', async () => {
    for (const seed of [1, 2]) { const r = await plays(seed, { aside: true, stops: 0.7 }); expect(r.n, `seed ${seed}, ${r.t} s`).toBe(COUNT.short); expect(r.alive).toBe(true); expect(r.held).toBeGreaterThan(3); }
  }, 200000);
});
