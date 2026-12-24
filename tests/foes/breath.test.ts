// Whoever has just been set down (the page opened, a travel stop, set free, up again after a defeat) gets a breath: a gang of the street beside him doesn't notice him for ten seconds of play, until he walks
// towards it or strikes. A mission's men don't wait. And where the missions leave him no gang stands on top of him (24 December 2026: mission 8 left him in Temple Street, beaten after 26 s).
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { BREATH, type DenFoe } from '../../src/foes/dens';
import { OWN } from '../../src/foes/kinds';
import { CARDS, settle } from '../../src/zone/city/district';
import type { Ground } from '../../src/zone/grounds';
import { ring } from '../combat/ring';

settle(() => true); beforeAll(() => { vi.spyOn(console, 'warn').mockImplementation(() => undefined); }); afterAll(() => { vi.restoreAllMocks(); });
/** he stands inside a gang's ground, 6 m from its first man */
async function beside(street: boolean) {
  const r = await ring({ level: 6 }); r.fight.dens.add({ id: 'd', name: 'x', level: 6, ...(street && { street: true }), box: { min: { x: -9, y: 48, z: -14 }, max: { x: 9, y: 54, z: 9 } }, foes: ['docker', 'baton'].map((id, i): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id]!, at: { x: i * 2, y: 50.05, z: -6 } })) } as never);
  return { r, awake: () => r.fight.foes.some((f) => f.awake) };
}
it('lets him be for ten seconds, and then no longer', async () => {
  const { r, awake } = await beside(true); r.fight.dens.breathes(); r.run(BREATH.secs - 1); expect(r.fight.foes.length).toBe(2); expect(awake()).toBe(false); r.run(3); expect(awake()).toBe(true);
});
it('notices him as soon as he walks towards it, and not when he walks away', async () => {
  const a = await beside(true); a.r.fight.dens.breathes(); a.r.run(1); a.r.hero.pos.z += 2.6; a.r.run(2); expect(a.awake()).toBe(false); a.r.hero.pos.z -= 5.2; a.r.run(1); expect(a.awake()).toBe(true);
});
it('notices him when one of them has been struck', async () => { const { r, awake } = await beside(true); r.fight.dens.breathes(); r.run(1); r.fight.foes[0]!.wake(); r.run(.5); expect(r.fight.foes.every((f) => f.awake)).toBe(true); expect(awake()).toBe(true); });
it('sees them walk in from the edge, not beside him, when he opened the page on their ground and stays there', async () => {
  const { r } = await beside(true); r.fight.dens.breathes(true); r.run(BREATH.back - .5); expect(r.fight.foes.length).toBe(0); expect(r.run(14, () => r.fight.foes.length === 2)).toBe(true);
  for (const f of r.fight.foes) expect(Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)).toBeGreaterThan(4.4); expect(r.run(12, () => r.fight.foes.some((f) => f.awake))).toBe(true);
});
it('finds nobody there who opened the page on their ground, and they are back once he has left it', async () => {
  const { r, awake } = await beside(true); r.fight.dens.breathes(); r.run(.05); expect(r.fight.foes.length).toBe(2); r.fight.dens.breathes(true); r.run(BREATH.secs + 5); expect(r.fight.foes.length).toBe(0); expect(awake()).toBe(false);
  r.hero.teleport({ x: 0, y: 50, z: 25 }); r.run(1); r.hero.teleport({ x: 0, y: 50, z: 10 }); r.run(1); expect(r.fight.foes.length).toBe(2);
});
it('makes no difference to the men of a mission, and none to whoever walked there himself', async () => {
  const a = await beside(false); a.r.fight.dens.breathes(); a.r.run(1.5); expect(a.awake()).toBe(true); const b = await beside(true); b.r.run(1.5); expect(b.awake()).toBe(true);
});

/** Mission 17 ends on the last lawn itself, where the fight was: the lawn patrol isn't back before he has left it */ const THERE = ['m17'];
/** where each mission leaves him: from the saves of a player who came through all of them by keys (24 December 2026) */
const LEFT: Readonly<Record<string, readonly [x: number, y: number, z: number]>> = {
  m1: [2, 226, 94], m2: [2.7, 226, 94.6], m3: [169.8, 192.4, 48.8], m4: [169.8, 192.7, 47.2], m5: [157.9, 223, 25.5], m6: [171.9, 192, 60.9], m7: [173.5, 192, 61.9], /* (it left him at -147.2, 39.8, among the coffin thieves: now 28 m on, src/one/m8/where.ts, AFTER) */ m8: [-127.4, 110.1, 18.9], m9: [-86.2, 110, -18.2], m10: [-72.7, 65, 76.8],
  m11: [-64, 7.2, -93], m12: [-75.4, 7.2, -37.4], m13: [11.3, 335.1, -125.9], m14: [6.3, 336.7, -122.7], m15: [-163.5, 325, -50], m16: [197.5, 410.4, -149.4], m17: [238.8, 422, -46.1], m18: [57.5, 250, 143.4], m19: [-186.4, 400.1, -170.4], m20: [179.9, 420.9, -171.3],
};
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), out = (p: Vec, { min, max }: { min: Vec; max: Vec }): number => Math.hypot(Math.max(min.x - p.x, 0, p.x - max.x), Math.max(min.y - p.y, 0, p.y - max.y), Math.max(min.z - p.z, 0, p.z - max.z));
/** m from a place to the nearest ground of a gang, and to the nearest man of one */
async function nearest(p: Vec): Promise<{ id: string; ground: number; man: number }[]> {
  const all: { id: string; ground: number; man: number }[] = []; for (const get of Object.values(zones)) { const made = await get(), zone = made.zone ?? made.zoneNow?.(); for (const c of zone?.camps ?? []) { const ground = out(p, c.box); if (ground < 30) all.push({ id: c.id, ground, man: Math.min(...c.bands.flat().map(({ at }) => Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z))) }); } } return all.sort((a, b) => a.ground - b.ground);
}
it('no mission leaves him, and no travel stop sets him down, on a gang\'s own ground', async () => {
  const bad: string[] = [], tell = async (name: string, p: Vec): Promise<void> => { for (const { id, ground, man } of await nearest(p)) if (ground < 1 && !THERE.includes(name)) bad.push(`${name}: in the ground of ${id}, ${man.toFixed(1)} m from its nearest man`); };
  for (const [m, [x, y, z]] of Object.entries(LEFT)) await tell(m, { x, y, z }); for (const c of CARDS.filter((q) => q.open)) for (const s of Object.keys(c.stops ?? {})) { const at = c.spots[s]?.at; if (at) await tell(`${c.id}/${s}`, at); }
  expect(bad).toEqual([]);
});
