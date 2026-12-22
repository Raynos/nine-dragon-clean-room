// Luk's body (foes/clips/luk.ts) against his rules (foes/bosses/luk.ts): his knees say what his mind says, the pole stays in
// both his hands and out of the floor, and one turn is one turn.
import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { BLOWS, dip, LUK } from '../../src/foes/bosses/luk';
import { lukBlow, MIDDLE, turned } from '../../src/foes/clips/luk';
import type { Foe } from '../../src/foes/foe';
import { GANG } from '../../src/hero/gang';
import { M } from '../../src/metrics';
import { FoeBody } from '../../src/yard/bodies';

type Id = keyof typeof BLOWS;
/** one blow of his from standing: at each tick how far into the warning, the height of his hips, his left palm's way from the pole, how far the worse wrist is folded (degrees), the lower end of the pole (2.4 m) */
function plays(id: Id, side: 1 | -1): { u: number; hips: number; off: number; bent: number; low: number }[] {
  const a = BLOWS[id], part = id === 'cans' ? 1 : id === 'hammer' || id === 'hook' ? 2 : 3, look = { stance: part === 1 ? 'cans' : part === 2 ? 'can' : 'bare', k: 0, side }, zero = () => ({ x: 0, y: 0, z: 0 });
  const foe = { kind: { id: 'luk' }, id: 0, pos: zero(), vel: zero(), facing: 0, grounded: true, st: 'fight', stT: 0, awake: true, struck: null, act: null as unknown, wade: 1, rank: 'elite', hurtAt: -9, line: null, mind: { look, part, shift: 0 }, fight: { time: 0, fighter: { act: null }, hero: { pos: { x: 0, y: 0, z: 2.2 } } } };
  const mid = MIDDLE[part === 1 || id === 'yoke' ? 'across' : part === 2 ? 'shoulder' : 'held'], b = new FoeBody(foe as unknown as Foe, 'npc', GANG.red_pole[0]), { rig, group, sockets, bones } = b.body, at = (n: string) => new Vector3().setFromMatrixPosition(bones[rig.id[n]].matrixWorld), out: ReturnType<typeof plays> = [];
  for (let i = -60; i <= Math.round((a.wind + 0.1) / M.tick); i++) {
    const t = i * M.tick; foe.fight.time = t;
    if (i >= 0) { foe.act = { a, t: t - a.wind, tell: { t0: 0, strikeAt: a.wind, struck: t >= a.wind } }; foe.st = 'attack'; look.k = t < a.wind ? dip(t / a.wind) : 1; }
    b.draw(M.tick, foe.fight.hero.pos, ''); group.updateMatrixWorld(true); if (i < 0) continue;
    const grip = new Vector3().setFromMatrixPosition(sockets.gripR.matrixWorld), dir = new Vector3(0, 1, 0).transformDirection(sockets.gripR.matrixWorld), h = new Vector3().setFromMatrixPosition(sockets.gripL.matrixWorld).sub(grip), along = h.dot(dir);
    const bent = Math.max(...(['L', 'R'] as const).map((s) => new Vector3().setFromMatrixPosition(bones[rig.finger(s, 2, 0)].matrixWorld).sub(at('hand' + s)).angleTo(at('hand' + s).sub(at('fore' + s))) * 180 / Math.PI));
    out.push({ u: t / a.wind, hips: at('hips').y, off: h.addScaledVector(dir, -along).length(), bent, low: Math.min(...[-1.2, 1.2].map((k) => grip.y + dir.y * (mid * b.body.body.s + k))) });
  }
  return out;
}

it.each([['cans', 1], ['hammer', 1], ['hammer', -1], ['hook', 1], ['hook', -1], ['bare', 1], ['yoke', 1]] as const)('%s (%i): two dips anybody can see, the pole in both hands and over the floor', (id, side) => {
  expect(lukBlow(id, side)).toBeTruthy();
  const all = plays(id, side), at = (u: number) => all.find((x) => x.u >= u)!, { first, up } = LUK.dips;
  // (at his deepest he is a hand and a half lower than between the two dips and than before them)
  expect(at(up).hips - at(first).hips).toBeGreaterThan(0.13); expect(at(0.1).hips - at(first).hips).toBeGreaterThan(0.1); expect(at(up).hips - at(0.99).hips).toBeGreaterThan(0.13);
  // (it was 8 cm beside it once, and his wrists folded back on his arms, and nothing here said so)
  expect(Math.max(...all.filter((x) => x.u > 0.25).map((x) => x.off))).toBeLessThan(0.1); expect(Math.max(...all.filter((x) => x.u > 0.1).map((x) => x.bent))).toBeLessThan(105);
  expect(Math.min(...all.map((x) => x.low))).toBeGreaterThan(-0.05);
});
it('one turn is one turn, against it first', () => {
  for (const c of ['luk_round', 'luk_yoke']) { expect(turned(c, 0.8)).toBeLessThan(-0.4); expect(turned(c, 3)).toBeCloseTo(2 * Math.PI, 3); for (let u = 0.82; u < 3; u += 0.02) expect(turned(c, u)).toBeGreaterThanOrEqual(turned(c, u - 0.02) - 1e-9); }
  expect(turned('luk_hammer_l', 2)).toBe(0);
});
