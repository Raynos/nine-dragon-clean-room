// What the street's people do with their hands (src/crowd/poses.ts), the ones a market needs most: the hands are where the
// thing, the knee or the mouth is, and nobody's foot leaves the floor or goes through it.
import { expect, it } from 'vitest';
import { bend, carry, gait, stance, type Pose } from '../../src/crowd/poses';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import type { HeroState } from '../../src/hero/state';
import { Doll } from '../../src/town/jobs';

type P = { x: number; y: number; z: number };
/** `secs` of that pose, after a second to get into it: where a bone is at each tick, in their own space */
function does(pose: Pose, { v = 0, sits = false, secs = 11 } = {}): ((bone: string) => P)[] {
  const p = resolveParams({ height: 1.68, sex: 0, age: 40 } as Parameters<typeof resolveParams>[0], 5), rig = buildRig(p, 0.02, false), anim = new Animator(rig, sockets(rig), 5, 1), doll = new Doll(rig), dt = 1 / 30, out: ((bone: string) => P)[] = [];
  const st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: v }, grounded: true, mode: sits ? 'sit' : 'move' };
  for (let t = -1; t < secs; t += dt) {
    st.pos.z += v * dt; anim.update(dt, st, null); doll.set(anim.S.localQ, anim.S.hipsPos); doll.solve();
    if (!sits) { if (v > 0.4) gait(doll, 0.4); else stance(doll, 0.4, t + 5, pose); } carry(doll, 0.4, t + 5, pose); doll.solve(); bend(doll, pose, t + 20); doll.solve();
    if (t >= 0) { const at = doll.wp.map(({ x, y, z }) => ({ x, y, z })); out.push((b) => at[rig.id[b]]); }
  }
  return out;
}
const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

it('chats: sits, the hands on the thighs or up with the words, never through them', () => {
  const all = does('chats', { sits: true }); let up = 0;
  for (const at of all) for (const s of ['L', 'R']) { const h = at(`hand${s}`), k = at(`shin${s}`); expect(h.y).toBeGreaterThan(Math.min(k.y, at('hips').y) + 0.03); if (h.y > at('chest').y) up++; }
  expect(up / all.length).toBeGreaterThan(0.08); expect(up / all.length).toBeLessThan(0.6);
});
it.each([0, 1.1])('sack: the right hand is up at the shoulder, at %f m/s', (v) => { for (const at of does('sack', { v, secs: 3 })) { expect(at('handR').y).toBeGreaterThan(at('armR').y); expect(far(at('handR'), at('armR'))).toBeLessThan(0.4); expect(at('handL').y).toBeLessThan(at('chest').y); } });
it('calls: the hand is beside the mouth, and later it shows', () => { const all = does('calls'); expect(Math.min(...all.map((at) => far(at('handR'), at('head'))))).toBeLessThan(0.24); expect(Math.max(...all.map((at) => at('handR').z))).toBeGreaterThan(0.4); });
it('haggles: no hand goes through the other', () => { const all = does('haggles'); expect(Math.min(...all.map((at) => far(at('handL'), at('handR'))))).toBeGreaterThan(0.07); });
it.each(['calls', 'haggles', 'sack', 'old'] as const)('%s: both feet on the floor', (pose) => { for (const at of does(pose, { secs: 5 })) for (const s of ['L', 'R']) { const y = at(`foot${s}`).y; expect(y).toBeGreaterThan(0.05); expect(y).toBeLessThan(0.14); } });
it('pastes: the hands are on the wall before them most of the time, and never through it', () => {
  const all = does('pastes'), z = all.flatMap((at) => [at('handL').z, at('handR').z]); expect(Math.max(...z)).toBeLessThan(0.58); expect(z.filter((v) => v > 0.42).length / z.length).toBeGreaterThan(0.55);
  const y = all.map((at) => at('handR').y); expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.2); for (const at of all) for (const s of ['L', 'R']) expect(at(`foot${s}`).y).toBeLessThan(0.16);
});

it('works out only the bones that changed, and gets what all of them give: turned, bent at the joints, moved by the hips, in any order', () => {
  const rig = buildRig(resolveParams({ height: 1.68, sex: 0, age: 40 } as Parameters<typeof resolveParams>[0], 5), 0.02, false), doll = new Doll(rig), n = rig.names.length; let k = 11;
  const dice = (): number => { k = (Math.imul(k, 1103515245) + 12345) >>> 0; return (k >>> 8) / 2 ** 24; }; doll.set(rig.localQ, rig.localPos[0]!);
  for (let turn = 0; turn < 3000; turn++) {
    for (let j = Math.floor(dice() * 3); j > 0; j--) doll.q[Math.floor(dice() * n)]!.set(dice() - 0.5, dice() - 0.5, dice() - 0.5, dice() + 0.1).normalize();
    if (dice() < 0.1) doll.hips.x += dice() - 0.5; if (dice() < 0.2) doll.arm(dice() < 0.5 ? 'L' : 'R', [dice(), -1, dice()], [dice(), -1, dice()]); if (dice() < 0.05) doll.set(rig.localQ, rig.localPos[0]!);
    doll.solve(); const all = new Doll(rig); all.set(doll.q, doll.hips); all.solve();
    expect(doll.wq.map((q) => q.toArray()), `turn ${turn}`).toEqual(all.wq.map((q) => q.toArray())); expect(doll.wp.map((p) => p.toArray())).toEqual(all.wp.map((p) => p.toArray()));
  }
});
