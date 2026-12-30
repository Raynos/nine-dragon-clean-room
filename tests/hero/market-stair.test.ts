import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { Flow } from '../../src/hero/anim/flow';
import { Pose } from '../../src/hero/anim/pose';
import { HIM } from '../../src/hero/him';
import { onTreads, RAYS } from '../../src/hero/treads';
import { M } from '../../src/metrics';
import { box, Hands, yard } from '../move/hands';

// The open flight under the Night Market sign, world metres. Eighteen
// risers, seventeen treads, from Dragon Gate to the first landing. Judge contacts
// against the stone, independently of both the capsule and the foot solver.
const start = 13.6, run = .24, end = 17.68, z = 90.8;
const steps = Array.from({ length: 17 }, (_, i) =>
  box(start + (i + .5) * run, 250 - (i + 1) / 6 - .25, z, run / 2, .25, 1.4));
const landing = [box(start - 3, 249.75, z, 3, .25, 1.4), box(end + 3, 246.75, z, 3, .25, 1.4)];
const top = (x: number) => 250 - Math.max(0, Math.min(18, Math.floor((x - start) / run) + 1)) / 6;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

async function walk(up: boolean, pace: number, ticks: number) {
  const sign = up ? -1 : 1;
  const h = new Hands(await yard([...steps, ...landing]),
    { x: up ? 19 : 12.28, y: (up ? 247 : 250) + M.bodySkin, z }, undefined, sign * Math.PI / 2);
  const b = create(HIM.params, HIM.seed, 'npcPhone'), t = onTreads(b, h.place.phys, () => true);
  const { id, restPos } = b.rig;
  const at = (n: number) => b.bones[n].matrixWorld.elements.slice(12, 15);
  const lean: number[] = [], gaps: number[] = [], bent: number[] = [], hips: number[] = [], attack: number[] = [];
  for (let i = -30; i < 220; i += ticks) {
    if (i >= 0) h.stick(sign * pace, 0);
    for (let n = 0; n < ticks; n++) h.tick();
    const { pos, vel, grounded, facing } = h.hero;
    b.update(ticks * M.tick, { pos: { ...pos, y: pos.y - M.bodySkin }, vel, grounded, facing, mode: 'move', armed: true, travelling: true });
    expect(t.rays).toBeLessThanOrEqual(RAYS);
    if (sign * (pos.x - (up ? start : end)) > 0) break;
    if (pos.x < start || pos.x > end) continue;
    const pelvis = at(id.hips), chest = at(id.chest);
    lean.push(Math.atan2(sign * (chest[0] - pelvis[0]), chest[1] - pelvis[1]) * 180 / Math.PI);
    hips.push(pelvis[1] - top(pos.x));
    for (const sd of ['L', 'R'] as const) {
      if (!b.anim.feet[sd].planted) continue;
      const toe = at(id[`toe${sd}`]), knee = at(id[`shin${sd}`]);
      const thigh = at(id[`thigh${sd}`]).map((v, k) => v - knee[k]), shin = at(id[`foot${sd}`]).map((v, k) => v - knee[k]);
      const angle = Math.acos(thigh.reduce((a, v, k) => a + v * shin[k], 0) / Math.hypot(...thigh) / Math.hypot(...shin));
      bent.push(180 - angle * 180 / Math.PI);
      if (b.anim.feet[sd].stance === 0) {
        const foot = at(id[`foot${sd}`]), rest = restPos[id[`toe${sd}`]].clone().sub(restPos[id[`foot${sd}`]]);
        const strike = Math.atan2(foot[1] - toe[1], Math.hypot(foot[0] - toe[0], foot[2] - toe[2]));
        attack.push((strike - Math.atan2(-rest.y, Math.hypot(rest.x, rest.z))) * 180 / Math.PI);
      }
      gaps.push(Math.abs(toe[1] - restPos[id[`toe${sd}`]].y - top(toe[0])));
    }
  }
  expect(hips.length).toBeGreaterThan(12);
  expect(gaps.length).toBeGreaterThan(7);
  return { lean: mean(lean), hips: mean(hips), attack: mean(attack), bent: bent.sort((a, b) => a - b)[Math.floor(.9 * bent.length)], gap: mean(gaps), worst: Math.max(...gaps) };
}

it.each([[1, .35], [2, .35], [1, 1], [2, 1]])(
  'carries his weight over the uphill foot and brakes on descent, ticks %i, stick %f', async (ticks, pace) => {
    const up = await walk(true, pace, ticks), down = await walk(false, pace, ticks);
    const note = JSON.stringify({ up, down, pace });
    expect(up.lean - down.lean, note).toBeGreaterThan(8);
    // Angle between the sole and the ground in the first contact pose.
    // Measured healthy adults average ~12° more toe-down on descent
    // than ascent (PLOS ONE, doi.org/10.1371/journal.pone.0293691).
    expect(down.attack - up.attack, note).toBeGreaterThan(6);
    expect(down.hips, note).toBeGreaterThan(.77);
    expect(down.bent, note).toBeLessThan(112);
    expect(Math.max(up.gap, down.gap), note).toBeLessThan(.04);
    expect(Math.max(up.worst, down.worst), note).toBeLessThan(.22);
  });

it('keeps the same stone when the last swing frame cleared a high riser', () => {
  // The old boot was high enough to delay the plant. It still reached
  // its target in the next draw. Carrying the swing through a second
  // frame then kicked that planted boot across the next riser.
  const b = create(HIM.params, HIM.seed, 'npcPhone'), flow = new Flow(b.rig), dt = 1 / 30;
  function draw(y: number, z: number, ankleY: number, ankleZ: number, stands: boolean) {
    const p = new Pose();
    p.footR.pos.set(-.1, ankleY, ankleZ);
    flow.lower(p, dt, 0, y, z, 0, { L: false, R: stands }, false, true, null, () => false);
    flow.upper(b.anim.S.localQ, dt);
    return [p.footR.pos.y + y, p.footR.pos.z + z];
  }
  draw(0, 0, .46, .14, false);
  const ankle = draw(.145, .21, .245, .34, true);
  expect(ankle[0]).toBeCloseTo(.39, 3);
  expect(ankle[1]).toBeCloseTo(.55, 3);
  const after = draw(.3, .46, .09, .09, true);
  expect(after[0]).toBeCloseTo(ankle[0], 3);
  expect(after[1]).toBeCloseTo(ankle[1], 3);
});
