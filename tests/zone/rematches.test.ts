// The ring in Dragon Gate Square: who stands in it and when, and the fights of those who come, in the dry and on firm ground, with the rules they had in their missions.
import { describe, expect, it, vi } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { Pole, wuKind } from '../../src/zone/rematches/foreman-wu';
import { next, opens, ROSTER } from '../../src/zone/rematches/roster';
import { Rain, rainKind } from '../../src/one/m4/rain';
import { kingKind, kingOf, KING, type Ground, type Under } from '../../src/rides/king';
import { WU } from '../../src/one/m5-wu';
import { readFileSync } from 'node:fs';
import { ring } from '../combat/ring';

vi.mock('../../src/yard/parts', () => ({ partsOf: () => Promise.resolve(undefined) }));
const upTo = (n: number) => (id: string): boolean => Number(id.slice(1)) <= n;
describe('who stands in the ring', () => {
  it('opens with the hats, shuts for the storm, and opens again after the ending', () => { expect([14, 15, 18, 19, 20].map((n) => opens(upTo(n)))).toEqual([false, true, true, false, true]); });
  it('has one at a time: whoever has not been beaten there, in order, then whoever\'s turn was longest ago', () => {
    const ids = ROSTER.map((c) => c.id), done = upTo(15), there = ROSTER.filter((c) => c.after === 'm15').map((c) => c.id); expect(next(done, {}, 0, 1800)?.id).toBe(ids[0]); expect(next(done, { [there[0]!]: 10 }, 20, 1800)?.id).toBe(there[1]);
    const all = Object.fromEntries(there.map((id, i) => [id, 100 - i])); expect(next(done, all, 200, 1800)).toBeNull(); expect(next(done, all, 5000, 1800)?.id).toBe(there.at(-1)); expect(next(upTo(14), {}, 0, 1800)).toBeNull();
  });
  it('says why in the chapter\'s own words', () => { const chapter = readFileSync('docs/research/v2-for-real/story-v2/bosses-and-zone.md', 'utf8').split('## Rematches in Dragon Gate Square')[1]!.split('\n---')[0]!.replace(/\s*\|\s*\n\|\s*\|\s*\|\s*/g, ' ').replace(/\s+/g, ' '); for (const { why } of ROSTER) expect(chapter, why).toContain(why.replace(/\.$/, '')); });
});

const at = { x: 0, y: 50, z: 0 };
/** a cut by script, as the fight's own: what the mind makes of it is what counts */
const cut = (r: Awaited<ReturnType<typeof ring>>, foe: Foe, amount = 40): number => { const was = foe.hp, d = Math.hypot(foe.pos.x - r.hero.pos.x, foe.pos.z - r.hero.pos.z) || 1; r.fight.emit({ type: 'swing' } as never); foe.hit({ weapon: 'jian', move: 'x', amount, poise: 5, knock: 0, dx: (foe.pos.x - r.hero.pos.x) / d, dz: (foe.pos.z - r.hero.pos.z) / d, heavy: false } as never); return was - foe.hp; };
const blows = (r: Awaited<ReturnType<typeof ring>>): number => r.log.filter((e) => e.type === 'hurt').length;

describe('Foreman Wu without her hall', () => {
  it('lets nothing past the pole, is open after her push, and is done with the sixth cut', async () => {
    const r = await ring({ at: { x: 0, y: 50, z: 3.5 } }), foe = r.fight.spawn('cleaver_boy', 15, at, { committed: true, own: wuKind(false) }), mind = foe.mind as unknown as Pole; foe.wake(); r.run(0.3); expect(cut(r, foe)).toBe(0); expect(mind.taken).toBe(0);
    for (let k = 1; k <= WU.takes; k++) { r.fighter.hp = r.fighter.maxHp; expect(r.run(20, () => mind.open), `she pushes, ${k}`).toBe(true); cut(r, foe); expect(mind.taken).toBe(k); expect(mind.pole).toBeCloseTo(WU.pole - WU.foot * k); if (k < WU.takes) { expect(foe.yielded).toBe(false); expect(cut(r, foe), 'one cut for each push').toBe(0); } }
    r.run(0.2); expect(foe.yielded && foe.alive).toBe(true);
  });
  it('hurts whoever only stands there', async () => { const r = await ring({ at: { x: 0, y: 50, z: 3.5 } }), foe = r.fight.spawn('cleaver_boy', 15, at, { committed: true, own: wuKind(false) }); foe.wake(); r.run(12); expect(blows(r)).toBeGreaterThan(1); });
});
describe('Madam Rain in the dry', () => {
  const made = async () => { const r = await ring({ at: { x: 0, y: 50, z: 3 } }), lamps: boolean[] = []; let mind!: Rain; const foe = r.fight.spawn('cleaver_boy', 15, at, { committed: true, own: rainKind((f, b) => (mind = new Rain(f, b, { lamps: (on) => { lamps.push(on); }, stage() {}, listened() {} }, { at, round: 4.5 })), () => false) }); foe.wake(); return { r, foe, mind, lamps }; };
  it('goes through all three parts by the blade, puts no lamp out, and is held and not killed', async () => {
    const { r, foe, mind, lamps } = await made(), seen = new Set<number>(); for (let k = 0; k < 60 && !foe.yielded; k++) { r.fighter.hp = r.fighter.maxHp; r.run(2.2); cut(r, foe); r.run(0.05); seen.add(mind.stage); } expect([foe.yielded, foe.alive]).toEqual([true, true]); expect([...seen]).toEqual([0, 1, 2]); expect(lamps).toEqual([]);
  });
  it('hears a second cut that comes too soon', async () => { const { r, foe } = await made(); r.run(2); expect(cut(r, foe)).toBeGreaterThan(20); r.run(0.3); /* (every cut takes 1 at the least) */ expect(cut(r, foe)).toBeLessThanOrEqual(1); });
  it('hurts whoever only stands there', async () => { const { r } = await made(); r.run(15); expect(blows(r)).toBeGreaterThan(1); });
});
describe('the Rail King on firm ground', () => {
  const made = async () => { const r = await ring({ at: { x: 0, y: 50, z: 4 } }), share = (): number => foe.hp / foe.maxHp, ground = (): Ground => { const part = share() <= KING.least.second + 0.004 ? 'third' : share() <= KING.least.first + 0.004 ? 'second' : 'first'; return { part, withBeams: false, twice: part === 'third', high: 0, firm: true }; }; const foe: Foe = r.fight.spawn('red_pole', 15, at, { committed: true, own: kingKind(15, { due: () => null } as unknown as Under, ground) }); foe.wake(); return { r, foe }; };
  it('comes to him, swings, is spent after it, and in the end goes on his knee', async () => {
    const { r, foe } = await made(), king = kingOf(foe)!; let turns = 0; for (let k = 0; k < 40 && !foe.yielded; k++) { r.fighter.hp = r.fighter.maxHp; if (!r.run(15, () => king.spent > 0.5)) break; turns++; for (let i = 0; i < 4; i++) { cut(r, foe, foe.maxHp * 0.06); r.run(0.15); } } expect(turns).toBeGreaterThan(3); expect([foe.yielded, foe.alive]).toEqual([true, true]);
  });
  it('hurts whoever only stands there', async () => { const { r } = await made(); r.run(15); expect(blows(r)).toBeGreaterThan(1); });
});
