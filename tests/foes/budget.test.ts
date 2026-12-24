// What a man in a fight costs to draw. Close to the lens a guard has more triangles than a townsperson (his gear is real
// shapes: plates, pouches, straps, a helmet); from 12 m on he has fewer than one, and ten of them stand in one fight.
import { describe, expect, it } from 'vitest';
import type { Mesh } from 'three/webgpu';
import { BRAKE, CREW, GUNNERS, HO, SERGEANT, SHIELDS } from '../../src/foes/clips/crew';
import { DOCKERS } from '../../src/foes/clips/dockers';
import { SPEARS } from '../../src/foes/clips/gatemen';
import { FENCERS, KNIFERS } from '../../src/foes/clips/hired';
import { BREAKERS, DROPPERS, GRENADES, SLINGERS, TORCHES } from '../../src/foes/clips/lampless';
import { SENIORS, STUDENTS } from '../../src/foes/clips/students';
import { FAR, farForm } from '../../src/hero/far';
import { GANG, type GangRole } from '../../src/hero/gang';
import { create, type Hero } from '../../src/hero/hero';

const made = (r: GangRole): Hero => create(r.params, r.seed, 'npc', { outfit: r.outfit });
const lens = (away: number) => ({ isPerspectiveCamera: true, fov: 60, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, away, 1] } });
/** (what it counts of the renderer: src/hero/sight.ts) */ const RENDERER = { info: { render: { drawCalls: 0 } } };
const drawn = (b: Hero, away: number): number => (b.meshes as Mesh[]).reduce((n, m) => { (m.onBeforeRender as (...a: unknown[]) => void)(RENDERER, null, lens(away)); return n + Math.min(m.geometry.index!.count, m.geometry.drawRange.count) / 3; }, 0);

describe('what a man in a fight costs', () => {
  it('a guard: 22,500 triangles close by, 15,000 from 12 m on', () => {
    for (const [name, role] of [...CREW.map((r, i) => [`guard ${i}`, r] as const), ['the man at the brake', BRAKE] as const, ['Ho', HO] as const, ['the sergeant', SERGEANT] as const, ...SHIELDS.map((r, i) => [`shield ${i}`, r] as const), ...GUNNERS.map((r, i) => [`gunner ${i}`, r] as const)]) {
      const b = made(role), far = farForm(b);
      expect(b.triangles, `${name}, near`).toBeLessThanOrEqual(22500);
      expect(far, `${name}, far`).toBeLessThanOrEqual(15000);
    }
  });

  it('the grenade man with his tins on: no more than a guard', () => {
    for (const r of GRENADES) { const b = create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings }), far = farForm(b); expect(b.triangles).toBeLessThanOrEqual(22500); expect(far).toBeLessThanOrEqual(15000); }
  });

  it('one of the gang: 11,000 from 12 m on', () => {
    for (const kind of ['cleaver_boy', 'runner'] as const) for (const role of GANG[kind]) expect(farForm(made(role)), kind).toBeLessThanOrEqual(11000);
  });

  it('a docker with his sack and his hook, a spear man in his plates, a hired blade, a student, the people without light: no more than a townsperson near by', () => {
    for (const r of [...DOCKERS, ...SPEARS, ...FENCERS, ...KNIFERS, ...STUDENTS, ...SENIORS, ...DROPPERS, ...SLINGERS, ...BREAKERS, ...TORCHES]) { const b = create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings }), far = farForm(b); expect(b.triangles).toBeLessThanOrEqual(15000); expect(far).toBeLessThanOrEqual(11000); }
  });

  it('is drawn whole near by, coarse far away, and does not flicker between the two', () => {
    const b = made(CREW[0]), whole = b.triangles, far = farForm(b);
    expect(drawn(b, 3)).toBe(whole);
    expect(drawn(b, FAR.at + 0.5)).toBe(far);
    expect(drawn(b, (FAR.at + FAR.back) / 2)).toBe(far);
    expect(drawn(b, FAR.back - 0.5)).toBe(whole);
    expect(drawn(b, (FAR.at + FAR.back) / 2)).toBe(whole);
  });
});
