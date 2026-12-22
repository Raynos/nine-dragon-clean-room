// Her clips by the one test every clip has to pass (tests/hero/clip-check.ts), and what is true only of her: the left arm stays
// tied behind her back, between blows the point is on the ground, and in the blocks she hardly moves.
import { describe, expect, it } from 'vitest';
import { learn, ZHEN_CLIPS, type ZhenClip } from '../../src/duel/clips';
import { STROKES, type Stroke } from '../../src/duel/zhen';
import { phaseOf } from '../../src/hero/anim/blows';
import { M } from '../../src/metrics';
import { aimOf, jumps, lowest, offMan, Stand, type Frame } from '../hero/clip-check';

learn();
const RADIUS = 0.4;
/** at rest first, then the clip at its own pace, and back to rest */
function play(name: ZhenClip, wind: number, active: number, end: number): { hit: Frame; own: Frame[]; stand: Stand } {
  const s = new Stand(); s.st.tied = true; s.st.clip = { name: 'zhen rest', u: 1 }; s.rest(1);
  const from = s.frames.length - 3;
  let hit: Frame | null = null;
  for (let i = 1; i * M.tick < end; i++) { const t = i * M.tick; s.st.clip = { name, u: phaseOf(t, wind, active, end) }; const f = s.tick(); if (!hit && t >= wind - 1e-6) hit = f; }
  s.st.clip = { name: 'zhen rest', u: 1 };
  for (let i = 0; i < 50; i++) s.tick();
  return { hit: hit!, own: s.frames.slice(from), stand: s };
}
/** her left hand against her hips, in her own front and side */
const tied = (f: Frame): boolean => f.joints.handL.z - f.joints.hips.z < 0.02 && Math.abs(f.joints.handL.x - f.joints.hips.x) < 0.22;

describe('Zhen', () => {
  it.each(Object.keys(STROKES) as Stroke[])('%s passes the clip test', (id) => {
    const a = STROKES[id], { hit, own } = play(`zhen ${id}`, a.wind, 0.09, a.wind + 0.09 + a.recover);
    expect(offMan(hit, RADIUS + 1.25), 'the blade is on him').toBeLessThan(RADIUS + 0.25);
    expect(Math.abs(aimOf(hit)), 'the point is on him').toBeLessThan(20);
    expect(lowest(own), 'the blade over the floor').toBeGreaterThanOrEqual(0);
    expect(Math.max(...own.map((f) => f.slide)), 'a planted foot').toBeLessThan(0.03);
    expect(jumps(own)).toEqual([]);
    expect(own.every(tied), 'her left arm is tied').toBe(true);
  });
  it('between blows the point is on the ground', () => {
    const { own } = play('zhen rest', 0.3, 0.3, 1);
    expect(own.at(-1)!.tip.y).toBeLessThan(0.08); expect(lowest(own)).toBeGreaterThanOrEqual(0);
  });
  it.each(['zhen turns', 'zhen turns left', 'zhen turns right'] as const)('%s: one straight arm, and she hardly moves', (name) => {
    const { hit, own } = play(name, 0.12, 0.2, 0.62), rest = own[0];
    expect(jumps(own)).toEqual([]); expect(own.every(tied)).toBe(true);
    expect(hit.joints.hips.distanceTo(rest.joints.hips)).toBeLessThan(0.1); expect(hit.joints.head.distanceTo(rest.joints.head)).toBeLessThan(0.15);
    expect(hit.joints.handR.distanceTo(hit.joints.chest), 'the arm is out').toBeGreaterThan(0.55);
  });
  it('and it catches an arm that comes loose', () => {
    const { own } = play('zhen across', 0.5, 0.09, 1), f = own[5], loose: Frame = { ...f, joints: { ...f.joints, handL: f.joints.handL.clone().setZ(f.joints.hips.z + 0.3) } };
    expect(tied(f)).toBe(true); expect(tied(loose)).toBe(false);
  });
  it('she has a clip for everything she does', () => { for (const id of Object.keys(STROKES)) expect(ZHEN_CLIPS).toHaveProperty([`zhen ${id}`]); });
});
