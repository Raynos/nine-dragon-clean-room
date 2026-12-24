// What every head of a district does whoever he is (src/zone/world-boss.ts): the word, the talk, the fight, a defeat, the win and what it pays, and the way back.
import { Group } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import type { Foe } from '../../src/foes/foe';
import type { Offer, Running, Zone } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { City, HEAD_BACK, Visit } from '../../src/zone/visit';
import { worldBoss, type Asked } from '../../src/zone/world-boss';
import { ring } from '../combat/ring';

vi.mock('../../src/yard/parts', () => ({ partsOf: () => Promise.resolve(undefined) }));
const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function place(o: { visit?: Visit; greets?: true; open?: boolean; closed?: true; ring?: number; z?: number } = {}) {
  const s = shelf(), visit = o.visit ?? new Visit(new City(s), s), r = await ring({ at: { x: 0, y: 50, z: o.z ?? 6 } }), asked: Asked[] = [], talks: string[] = []; let offers: readonly Offer[] = [], marks = 0, prizes = 0, given = 0, now: { p: Playing; then?: (h: 'done' | 'lost') => void } | null = null; const again = new Set<Foe>(), put: unknown[] = [], ends: string[] = [], notes: string[] = [];
  const zone = {
    mmo: { note: (n: { text: string }) => { notes.push(n.text); } },
    fight: r.fight, visit, haul: { level: 5, again, prize: () => { prizes++; }, gives: () => { given++; } }, offers: (all: readonly Offer[]) => { offers = all; }, marks: (all: readonly unknown[]) => { marks = all.length; },
    near: (at: { x: number; z: number }, d: number) => Math.hypot(at.x - r.hero.pos.x, at.z - r.hero.pos.z) <= d, plays: (p: Playing, then?: (h: 'done' | 'lost') => void) => { if (now) return false; now = { p, then }; return true; },
    game: { hero: r.hero, light: {}, wears() {}, talk: (id: string) => { talks.push(id); return { hands: 'none', tick: () => 'done', stop() {} }; }, put: (m: unknown) => { put.push(m); }, marks: { him: { at: { x: 0, y: 50, z: 0 }, facing: 0 }, 'him-in': { at: { x: 0, y: 50, z: 6 }, facing: 0 } } },
  } as unknown as Zone;
  const part = worldBoss({ id: 'him', name: 'Him', learns: { slash: 'Turn it aside.', shove: 'Step back.' }, body: {} as never, level: () => 5, ...(o.greets ? { greets: o.greets } : {}), ...(o.closed ? { closed: o.closed } : {}), ...(o.ring ? { ring: o.ring } : {}), ...(o.open === undefined ? {} : { open: () => o.open! }), stands: (a) => { asked.push(a); return { foe: r.fight.spawn('cleaver_boy', a.level, { ...a.mark.at }, { committed: true, nav: a.nav }), wears: { group: new Group(), draw() {} }, end: () => { ends.push('end'); } }; } });
  const run = part.begin(zone) as Running | undefined; await Promise.resolve(); await Promise.resolve();
  const ticks = async (secs: number): Promise<void> => { for (let t = 0; t < secs; t += 1 / 20) { run?.tick?.(1 / 20); const n = now; if (n && n.p.tick(1 / 20) !== 'on') { now = null; n.p.stop(); n.then?.('done'); } if (t < 0.2) await Promise.resolve(); } };
  return { r, visit, asked, talks, run, ticks, put, again, ends, notes, get word() { return offers[0]?.word; }, press: () => { offers[0]!.press(); }, get marks() { return marks; }, get prizes() { return prizes; }, get given() { return given; }, get plays() { return !!now; }, get rises() { return now?.p.rises; }, get lens() { return !!now?.p.lens; } };
}
type There = Awaited<ReturnType<typeof place>>;
const wins = (t: There): void => { t.visit.beatHead('him'); t.asked[t.asked.length - 1]!.beaten(); };
describe('a page opened again in the middle of his fight', () => {
  it('puts him outside at once, before he is there; whoever stands outside stays', async () => {
    const inside = await place({ ring: 5, z: 4 }); expect([inside.put.length, inside.asked.length]).toEqual([1, 0]);
    const outside = await place({ ring: 5, z: 6 }); expect(outside.put.length).toBe(0);
  });
});
describe('a head of a district', () => {
  let t: There; beforeEach(async () => { t = await place(); await t.ticks(1); });
  it('waits until he is spoken to, and then it is about it', async () => {
    expect([t.word, t.marks, t.asked.length]).toEqual(['Talk to Him', 1, 1]); const foe = t.r.fight.foes[0]!; t.r.run(2); expect(foe.awake && foe.act).toBeFalsy(); t.press(); expect(t.lens, 'a talk has its lens, or the hero stands before whoever speaks').toBe(true); await t.ticks(0.2); expect(t.talks).toEqual(['him/before']); expect(foe.awake).toBe(true); expect(t.word).toBeUndefined(); expect(t.plays).toBe(true);
  });
  it('takes no blow before that, and nobody who strikes there is in a fight with him', () => {
    const foe = t.r.fight.foes[0]!, full = foe.hp; expect(foe.open).toBe(false); foe.hit({ weapon: 'jian', move: 'x', amount: 500, poise: 50, knock: 0, dx: 0, dz: 1, heavy: true } as never); t.r.run(.5); expect([foe.hp, foe.awake]).toEqual([full, false]);
    t.press(); return t.ticks(0.2).then(() => { expect(foe.open).toBe(true); });
  });
  it('beats him: he gets up at the way in, and is met with the other word by somebody a little kinder', async () => {
    t.press(); await t.ticks(0.2); t.r.fight.remove(t.r.fight.foes[0]!); await t.ticks(0.2); expect(t.put.length).toBe(1); expect(t.asked.map((a) => a.tries)).toEqual([0, 1]); expect(t.word).toBe('Fight Him'); expect(t.ends.length).toBe(1); t.press(); await t.ticks(0.2); expect(t.talks).toEqual(['him/before', 'him/again']);
  });
  it('says itself where its loser gets up, or the page sets him down in the next district and this one forgets that he was beaten', async () => {
    t.press(); await t.ticks(0.2); expect(t.rises).toEqual({ at: { x: 0, y: 50, z: 6 }, facing: 0 });
  });
  it('tells him from the first defeat on what cost him most', async () => {
    const loses = async (...by: readonly (readonly [string, number])[]): Promise<void> => { t.press(); await t.ticks(0.2); const foe = t.r.fight.foes[0]!; for (const [id, amount] of by) t.r.fight.emit({ type: 'hurt', tell: { foe, attack: { id } }, amount } as never); t.r.fight.remove(foe); await t.ticks(0.2); };
    expect(t.notes).toEqual([]); await loses(['slash', 5], ['shove', 3]); expect(t.notes).toEqual(['Turn it aside.']); await loses(['shove', 6]); expect(t.notes).toEqual(['Turn it aside.', 'Step back.']); await loses(['a blow without a word', 90]); expect(t.notes.length).toBe(2);
  });
  it('is beaten: once a sure piece and his last word, then nothing until half an hour is over and nobody looks', async () => {
    t.press(); await t.ticks(0.2); const xp = t.visit.earner.person.xp; wins(t); expect([t.prizes, t.given, t.marks]).toEqual([1, 1, 0]); expect(t.visit.earner.person.xp).toBeGreaterThan(xp); await t.ticks(3); expect(t.talks).toEqual(['him/before', 'him/after']);
    t.visit.earner.person.played += HEAD_BACK; await t.ticks(1); expect(t.asked.length).toBe(1); t.r.hero.teleport({ x: 80, y: 50, z: 0 }); await t.ticks(1); expect(t.asked.length).toBe(2); expect(t.word).toBe('Fight Him'); expect(t.again.size).toBe(1);
    t.press(); await t.ticks(0.2); expect(t.talks.length).toBe(2); expect(t.plays).toBe(true); wins(t); await t.ticks(3); expect([t.prizes, t.given]).toEqual([1, 2]); expect(t.talks.length).toBe(2);
  });
  it('says his word to a winner too, if it fits one; and is not there while the story has not come so far', async () => {
    const s = shelf(), visit = new Visit(new City(s), s); visit.won.heads.push('him'); const g = await place({ visit, greets: true }); await g.ticks(1); expect(g.word).toBe('Fight Him'); g.press(); await g.ticks(0.2); expect(g.talks).toEqual(['him/again']); expect((await place({ open: false })).run).toBeUndefined(); const c = await place({ closed: true }); await c.ticks(1); expect([c.word, c.marks, c.asked.length]).toEqual([undefined, 0, 0]);
  });
});
