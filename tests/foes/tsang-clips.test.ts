// Tsang's body (foes/clips/tsang.ts) against his rules (foes/bosses/tsang.ts): every glove is at the end of his arm when it
// hits and not before, the other one is by his chin, the left foot leads, and he is up again at nine.
import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { PUNCHES, TSANG } from '../../src/foes/bosses/tsang';
import { COUNTED, tsangBlow } from '../../src/foes/clips/tsang';
import type { Foe } from '../../src/foes/foe';
import { GANG } from '../../src/hero/gang';
import { M } from '../../src/metrics';
import { FoeBody } from '../../src/yard/bodies';

const zero = () => ({ x: 0, y: 0, z: 0 });
function him() {
  const foe = { kind: { id: 'tsang' }, id: 0, pos: zero(), vel: zero(), facing: 0, grounded: true, st: 'fight', stT: 0, awake: true, struck: null, act: null as unknown, wade: 1, rank: 'elite', hurtAt: -9, line: null, mind: { look: { stance: 'guard', k: 1 }, down: 0 }, fight: { time: 0, fighter: { act: null }, hero: { pos: { x: 0, y: 0, z: 1.6 } } } };
  const b = new FoeBody(foe as unknown as Foe, 'npc', { ...GANG.red_pole[0], params: { ...GANG.red_pole[0].params, height: 1.76 } }), { rig, group, bones } = b.body;
  const at = (n: string) => new Vector3().setFromMatrixPosition(bones[rig.id[n]].matrixWorld), draw = (t: number) => { foe.fight.time = t; b.draw(M.tick, foe.fight.hero.pos, ''); group.updateMatrixWorld(true); };
  for (let i = -90; i < 0; i++) draw(i * M.tick);
  return { foe, at, draw };
}
const ARM = { jab: 'L', cross: 'R', body: 'L', spring: 'R', rise: 'R' } as const;

it.each(Object.keys(PUNCHES) as (keyof typeof PUNCHES)[])('%s: out when it hits, the other glove at home', (id) => {
  const { foe, at, draw } = him(), a = PUNCHES[id], arm = ARM[id], reach: number[] = []; expect(tsangBlow(id)).toBeTruthy(); expect(at('footL').z).toBeGreaterThan(at('footR').z + 0.08);
  for (let i = 0; i * M.tick < a.wind + 0.05; i++) {
    const t = i * M.tick; foe.act = { a, t: t - a.wind, tell: { t0: 0, strikeAt: a.wind, struck: t >= a.wind } }; foe.st = 'attack'; draw(t);
    reach.push(at(`hand${arm}`).z - at('hips').z);
    if (Math.abs(t - a.wind) < M.tick / 2) { const other = at(`hand${arm === 'L' ? 'R' : 'L'}`), head = at('head'); expect(other.distanceTo(head)).toBeLessThan(0.36); expect(reach.at(-1)).toBeGreaterThan(id === 'rise' ? 0.4 : 0.45); }
  }
  // (three quarters of the warning in, the glove is still far from there)
  const hit = Math.round(a.wind / M.tick); expect(reach[Math.round(hit * 0.75)]).toBeLessThan(reach[hit] - 0.2);
});

it('lies until he begins to get up, and stands when the count is over', () => {
  expect(COUNTED.of).toBe(TSANG.count); const { foe, at, draw } = him(), high: number[] = [];
  for (let i = 0; i * M.tick < COUNTED.of; i++) { foe.mind.down = COUNTED.of - i * M.tick; draw(i * M.tick); high.push(at('head').y); }
  const when = (t: number) => high[Math.round(t / M.tick)]; expect(when(2)).toBeLessThan(0.4); expect(when(COUNTED.of - COUNTED.gets - 0.1)).toBeLessThan(0.4); expect(high.at(-1)).toBeGreaterThan(1.3);
});

it.each(['lean', 'corner'])('%s: his gloves lie on the top rope, 1.25 m over the canvas', (stance) => {
  const { foe, at, draw } = him(); foe.mind.look.stance = stance; for (let i = 0; i < 60; i++) draw(i * M.tick);
  for (const n of ['handL', 'handR']) { expect(at(n).y).toBeGreaterThan(1.24); expect(at(n).y).toBeLessThan(1.4); expect(Math.abs(at(n).x)).toBeGreaterThan(0.3); }
});
