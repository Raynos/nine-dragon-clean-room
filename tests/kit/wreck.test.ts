// M1, step 8: the wreck of a market (src/kit/wreck.ts, src/kit/sergeant.ts).
import { describe, expect, it } from 'vitest';
import { play } from '../../src/kit/bout';
import { bouts } from '../../src/kit/bouts/wreck';
import type { Awning } from '../../src/kit/brought';
import { sergeantOf } from '../../src/kit/sergeant';
import { HALL } from '../../src/kit/wreck-hall';
import { WRECK, Wreck, type Broke } from '../../src/kit/wreck';

const [room] = bouts;
async function go(how: string, seed = 1, secs = 200) {
  const by: Broke[] = [], parts: [string, number][] = [], roofed = new Set<object>(), laid = new Set<object>(); let hooked = false, under = 0, told = false, most = 0, lay = 0, blocked = 0;
  const r = await play(room, { how, seed, secs, each: (_s, g, t) => {
    if (!told) { told = true; g.on((e) => { if (e.type === 'breaks') by.push(e.by); }); g.brought.onFell((e) => { if (e.how === 'down') under = Math.max(under, g.up.filter((f) => (g.brought.get(e.id) as unknown as { covers(p: object): boolean }).covers(f.pos)).length); }); }
    if (parts.at(-1)?.[0] !== g.part) parts.push([g.part, t]);
    const c = g.boss && sergeantOf(g.boss); if (c) { hooked ||= c.hooked > 0; blocked = c.blocked; if (g.boss!.st === 'down') lay += 1 / 60; }
    most = Math.max(most, g.up.length);
    for (const a of g.brought.all as Awning[]) for (const f of a.under.keys()) { roofed.add(f); if (f.st === 'down') laid.add(f); }
  } });
  return { ...r, g: r.game, by, parts, hooked, under, most, lay, blocked, roofed, laid };
}
const at = (r: Awaited<ReturnType<typeof go>>, part: string): number => r.parts.find(([p]) => p === part)?.[1] ?? NaN;

describe('the wreck of a market (M1)', () => {
  it('is won, whatever the seed: four, the sergeant, eleven stalls, and his back to the pillar', { timeout: 300_000 }, async () => {
    for (const seed of [1, 2, 3, 4]) {
      const r = await go('well', seed); expect(r.g.ended, `seed ${seed}, in ${r.g.part}`).toBe('done');
      expect(r.g.broken).toBe(WRECK.stalls); expect(r.by).toHaveLength(WRECK.stalls - WRECK.fell); expect(r.g.sent).toBe(4); expect(r.hooked).toBe(true);
      expect(r.parts.map(([p]) => p)).toEqual(['lies', 'guards', 'sergeant', 'boots', 'pillar']); expect(r.g.forty).toHaveLength(WRECK.men);
      expect(Math.hypot(r.hero.pos.x - HALL.pillar.at.x, r.hero.pos.z - HALL.pillar.at.z)).toBeLessThan(0.6); expect(r.t).toBeLessThan(130);
    }
  });
  it('lets a striped roof down on two of them, and it knocks over whoever stands under it', { timeout: 200_000 }, async () => {
    const all = await Promise.all([1, 2, 3, 4].map((s) => go('well', s))); expect(Math.max(...all.map((r) => r.under))).toBeGreaterThan(1);
    for (const r of all) expect(r.laid.size).toBe(r.roofed.size);
  });
  it('lets him get up with half his health', async () => { const r = await go('idle', 1, 5); expect(r.fight.fighter.hp / r.fight.fighter.maxHp).toBeCloseTo(WRECK.hurt, 2); });
  it('can be won without the hook, and it comes to eleven all the same', { timeout: 200_000 }, async () => { const r = await go('plain', 2); expect(r.g.ended).toBe('done'); expect(r.g.broken).toBe(WRECK.stalls); expect(r.hooked).toBe(false); });
  it('waits for him: he lies there until something is pressed, and is lost if he only stands', { timeout: 200_000 }, async () => {
    expect(await go('idle', 1, 14).then((r) => r.g.part)).toBe('guards'); const idle = await go('idle', 1, 9); expect(idle.g.part).toBe('lies'); expect(idle.g.ended).toBeNull(); expect(idle.fight.fighter.floored).not.toBeNull(); expect(idle.g.offer?.press).toBe('jump');
    const stands = await go('stands'); expect(stands.g.ended).toBe('failed');
  });
  it('lays the sergeant down only after his big one has been blocked', { timeout: 200_000 }, async () => {
    const r = await go('well', 1); expect(r.blocked).toBeGreaterThan(0); expect(r.lay).toBeGreaterThan(2);
    // (whoever never blocks never gets at his legs)
    const none = await go('stands'); expect(none.hooked).toBe(false);
  });
  it('begins again at the sergeant after he was beaten there, with more health and with what was broken', { timeout: 200_000 }, async () => {
    const lost = await go('stands', 1); expect(lost.g.ended).toBe('failed');
    // (beaten by the four he begins at the beginning)
    if (!lost.g.boss) expect(lost.g.again).toBeNull();
    const from = { broken: HALL.stalls.slice(0, 6).map((q) => q.id), roofs: [HALL.roofs[0].id], tries: 1 }; let first = NaN, sent = 0;
    const r = await play({ ...room, begin: (s) => new Wreck(s, HALL, WRECK.hint, from) }, { how: 'well', seed: 2, secs: 120, each: (s, g) => { if (Number.isNaN(first)) { first = s.fight.fighter.hp / s.fight.fighter.maxHp; sent = s.fight.foes.length; } } });
    expect(first).toBeCloseTo(WRECK.hurt + WRECK.more, 2); expect(sent).toBe(0); expect(r.game.ended).toBe('done'); expect(r.game.broken).toBe(WRECK.stalls); expect(r.game.brought.get(HALL.roofs[0].id).state).toBe('down');
    const beaten = await play({ ...room, begin: (s) => new Wreck(s, HALL, WRECK.hint, from) }, { how: 'stands', secs: 120 }); expect(beaten.game.ended).toBe('failed'); expect(beaten.game.again?.tries).toBe(2); expect(beaten.game.again!.broken.length).toBeGreaterThanOrEqual(6);
  });
  it('says nothing more about the sergeant\'s legs once he is down', { timeout: 100_000 }, async () => {
    const { g } = await go('well', 1), k = g as unknown as { known: Set<string>; hints(): void }; k.known.delete('legs'); g.chief!.open = 1; g.chief!.blocked = 2; g.offer = null; k.hints(); expect(g.offer).toBeNull();
  });
  it('says so when a plan has too few stalls', async () => { await expect(play({ ...room, begin: (s) => new Wreck(s, { ...HALL, stalls: HALL.stalls.slice(0, 9) }) }, { secs: 1 })).rejects.toThrow('needs 11'); });
  it('limps, and faster than he walks all the same', { timeout: 100_000 }, async () => { const r = await go('well', 1); expect(r.hero.limp).toBe(1); expect(at(r, 'guards')).toBeGreaterThan(1.5); expect(at(r, 'guards')).toBeLessThan(4); });
});
