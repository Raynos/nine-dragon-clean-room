// The wash house where men fight for money: he gets everywhere on foot, the men come out of both passages, and an ordinary player of his level can win there,
// or fall and keep half of his purse.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { ground } from '../../src/dungeons/wash-house';
import { build } from '../../src/dungeons/wash-house/look';
import { ARENA, BASIN, BETS, FIRST, ROOM, SPOTS, v } from '../../src/dungeons/wash-house/where';
import { GridNav } from '../../src/foes/nav';
import { ARENAS, Bout, WAVES } from '../../src/life/arena';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import arenaPart from '../../src/zone/parts/arena';
import personPart from '../../src/zone/parts/person';
import { yard } from '../foes/yard';

/** (the ring of the tests lies so high) */ const UP = 50;
const parts = build(), data = ARENAS.get(ARENA.id)!, lifted = <T extends { y: number }>(p: T): T => ({ ...p, y: p.y + UP }), FLOOR = { home: lifted(ARENA.floor.home), doors: ARENA.floor.doors.map(lifted) };
/** (the ring's own floor goes on outside the walls, and the wash house's doesn't: rock round the passages) */
const ROCK = ([[-14, -5.8, 15.4], [-3, 3, 15.4], [5.8, 14, 15.4], [-14, 14, 18.4]] as const).map(([a, b, z]) => ({ x: (a + b) / 2, y: 2, z: (z + 24) / 2, hx: (b - a) / 2, hy: 2, hz: (24 - z) / 2, tone: 'wall' as const }));
async function bout(level: number, seed: number) {
  const r = await yard({ level, boxes: [...parts.ground.solids, ...ROCK].map(lifted), at: FLOOR.home, seed }), e = new Earner(personPart.fresh()), saved = arenaPart.fresh(); e.person.level = level; r.field.exits.push(...ARENA.exits!.map(lifted));
  const b = new Bout(data, r.fight, FLOOR, saved, e, new Clock({ t: seed * 86400, seed: 1 })); r.play(ORDINARY, seed, { hook: true, heavy: true, ranged: false }); return { r, b, e };
}
describe('the wash house', () => {
  it('has a way on foot to the door, the table, both passages and behind both basins', async () => {
    const { r } = await bout(6, 1), nav = new GridNav(r.fight.phys, { min: lifted(parts.box.min), max: lifted(parts.box.max) }), flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
    for (const p of [SPOTS.door.at, SPOTS.table.at, ARENA.floor.home, ...ARENA.floor.doors, v(-7.3, 0.05, 8), v(7.3, 0.05, 8)]) { const end = nav.path(lifted(SPOTS.start.at), lifted(p))?.at(-1); expect(end ? flat(end, p) < 1.2 : null, JSON.stringify(p)).toBe(true); }
    for (const s of ground.people!.stands) expect(Math.abs(s.at.x) < ROOM.half - 0.3 && (Math.abs(s.at.x) > BASIN.out + 0.3 || s.at.z < 2)).toBe(true);
    expect(new Set([...FIRST, ...BETS].map((q) => q.join())).size).toBe(FIRST.length + WAVES * 2);
  }, 30_000);
  it('can be won by an ordinary player of level 11, in a few minutes', async () => {
    const all: string[] = []; let won = 0;
    for (const [level, seeds] of [[6, [1]], [11, [1, 2, 3]]] as const) for (const seed of seeds) {
      const { r, b } = await bout(level, seed); r.run(240, () => { b.tick(1 / 60); return b.state === 'over' || (b.wave >= WAVES && b.leave()); }); if (level === 11 && b.end?.how === 'won') won++; all.push(`level ${level}/${seed}: ${b.end?.how ?? 'still at it'} after ${b.wave}, ${b.end?.coins ?? b.purse.coins} coins, ${Math.round(r.fight.time)} s, hp ${Math.round(r.fighter.hp)}, he at ${r.hero.pos.x.toFixed(1)},${r.hero.pos.z.toFixed(1)}; ${r.fight.foes.filter((f) => f.alive && !f.yielded).map((f) => `${f.kind.id} ${f.st} ${f.pos.x.toFixed(1)},${(f.pos.y - UP).toFixed(1)},${f.pos.z.toFixed(1)}`).join(' ')}`);
    }
    expect(won, all.join('\n')).toBeGreaterThan(1);
  }, 110_000);
});
