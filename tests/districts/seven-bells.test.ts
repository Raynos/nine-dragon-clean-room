// The seven bells of the stairs under Red Door: whoever runs by rings them, their lanterns burn from then on, and when all seven burn they sound once more from the top down.
import { expect, it } from 'vitest';
import { AWAY, DIM, NEAR, Ringing } from '../../src/districts/stair-below-red-door/bells';
import { BELLS, bellPosts, HOMES } from '../../src/districts/stair-below-red-door/galleries';
import { zone } from '../../src/districts/stair-below-red-door/zone';
import { RECIPES } from '../../src/audio/sfx';

const DT = 1 / 60, at = (i: number, off = 0) => { const [x, y, z] = BELLS[i]!.at; return { x: x + off, y: y + .05, z }; };
it('rings each one once as he comes by, and again only after he has been away', () => {
  const r = new Ringing(), heard: number[] = [], rings = (i: number): void => { heard.push(i); };
  for (let k = 0; k < 60; k++) r.tick(DT, at(0, .8), rings); expect(heard).toEqual([0]); expect(r.burns[0]).toBe(true); expect(r.glow[0]).toBeGreaterThan(.3); expect(r.glow[1]).toBeCloseTo(DIM, 3);
  for (let k = 0; k < 60; k++) r.tick(DT, at(0, (NEAR + AWAY) / 2), rings); for (let k = 0; k < 9; k++) r.tick(DT, at(0, .8), rings); expect(heard).toEqual([0]);
  for (let k = 0; k < 9; k++) r.tick(DT, at(0, AWAY + 1), rings); r.tick(DT, at(0, .8), rings); expect(heard).toEqual([0, 0]);
});
it('sounds all of them once more, from the top down, when the last lantern burns', () => {
  const r = new Ringing(), heard: number[] = [], rings = (i: number): void => { heard.push(i); }, far = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < BELLS.length; i++) { r.tick(DT, at(i, .8), rings); r.tick(DT, far, rings); } expect(heard).toEqual([0, 1, 2, 3, 4, 5, 6]); expect(r.done).toBe(true); heard.length = 0;
  for (let k = 0; k < 600; k++) r.tick(DT, far, rings); expect(heard).toEqual([0, 1, 2, 3, 4, 5, 6]);
});
it('hangs them from the top down, each with a note of its own, and the run touches every one', () => {
  expect(BELLS.map((b) => b.at[1])).toEqual([...BELLS.map((b) => b.at[1])].sort((a, b) => b - a)); for (let i = 1; i <= BELLS.length; i++) expect(RECIPES[`stair_bell_${i as 1}`]).toBeDefined();
  const run = zone.jobs.find((j) => j.id === 'stair-below-red-door.bells')!.work!; if (run.kind !== 'run') throw new Error('it is a run'); expect(run.through.length).toBe(BELLS.length + 1);
  run.through.slice(1).forEach((p, i) => { const [x, y, z] = BELLS[i]!.at; expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(NEAR); expect(Math.abs(p.y - y)).toBeLessThan(.2); });
});
it('leaves room beside every bell, and nobody stands in its posts or in the way of the run', () => {
  const run = zone.jobs.find((j) => j.id === 'stair-below-red-door.bells')!.work!, through = run.kind === 'run' ? run.through : [];
  for (const h of HOMES) { for (const p of bellPosts()) if (Math.abs(p.y - 1.5 - h.at.y) < 1) expect(Math.hypot(p.x - h.at.x, p.z - h.at.z), h.id).toBeGreaterThan(.45); for (const q of through) if (Math.abs(q.y - h.at.y) < 1) expect(Math.hypot(q.x - h.at.x, q.z - h.at.z), h.id).toBeGreaterThan(.9); }
});
