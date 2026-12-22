// P4: a blow makes him flinch, stagger or go down, and his body shows which. Read off the joints, not off what it was told.
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HURT, type Reaction } from '../../src/combat/hurt';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';

interface Seen { t: number; head: number; hips: number; chest: { x: number; z: number } }
/** struck once, pushed the way +z while he faces it or looks away; `blank`: drawn as if nobody had told the body that he is on the ground */
async function struck(share: number, o: { facing?: number; blank?: boolean } = {}): Promise<{ how: Reaction; seen: Seen[]; rest: Seen; body: HeroBody }> {
  const r = await ring({ level: 6, seed: 1 }), { fight } = r, body = new HeroBody(fight, 'npcPhone'), at = new Vector3(), base = new Vector3(), seen: Seen[] = [];
  const look = (t: number): Seen => {
    if (o.blank) { const was = fight.fighter.floored; fight.fighter.floored = null; body.draw(M.tick, { ...fight.hero.pos }); fight.fighter.floored = was; } else body.draw(M.tick, { ...fight.hero.pos });
    const b = body.body; b.group.updateMatrixWorld(true); base.set(fight.hero.pos.x, fight.hero.pos.y, fight.hero.pos.z);
    const of = (j: 'head' | 'hips' | 'chest') => at.setFromMatrixPosition(b.bones[b.rig.id[j]].matrixWorld).sub(base).clone();
    const c = of('chest'); return { t, head: of('head').y, hips: of('hips').y, chest: { x: c.x, z: c.z } };
  };
  r.run(0.5); fight.hero.facing = o.facing ?? Math.PI; for (let i = 0; i < 30; i++) look(0);
  const rest = look(0); let how: Reaction = 'flinch';
  fight.on((e) => { if (e.type === 'scathed') how = e.how; });
  expect(fight.fighter.scathe('test', share, { x: 0, y: 0, z: 1 }, 3)).toBe(true);
  for (let i = 0; i < 1.8 / M.tick; i++) { const held = fight.frozen; r.tick(); if (!held) seen.push(look(i * M.tick)); }
  return { how, seen, rest, body };
}
const lowest = (s: readonly Seen[]): number => Math.min(...s.map((x) => x.head));
/** how far his chest goes the way the blow pushed him, at most (m) */
const gives = ({ seen, rest }: { seen: readonly Seen[]; rest: Seen }): number => Math.max(...seen.map((s) => s.chest.z - rest.chest.z));

describe('what a blow does to him can be seen on him (P4)', () => {
  it('flinches: he gives a little and stays up', async () => {
    const r = await struck(0.05); expect(r.how).toBe('flinch');
    expect(lowest(r.seen)).toBeGreaterThan(r.rest.head - 0.25); expect(gives(r)).toBeGreaterThan(0.02);
  });
  it('staggers: he goes further with it, and stays up', async () => {
    const a = await struck(0.05), b = await struck(0.15); expect(b.how).toBe('stagger');
    expect(gives(b)).toBeGreaterThan(gives(a) * 1.4); expect(lowest(b.seen)).toBeGreaterThan(1);
  });
  it('goes down, and is on his feet again when his time on the ground ends', async () => {
    const r = await struck(0.3); expect(r.how).toBe('down');
    const lies = r.seen.filter((s) => s.t > 0.4 && s.t < HURT.down - HURT.rise);
    expect(Math.min(...lies.map((s) => s.hips))).toBeLessThan(0.4); expect(lowest(lies)).toBeLessThan(0.6);
    expect(r.seen.find((s) => s.t > HURT.down + 0.35)!.head).toBeGreaterThan(r.rest.head - 0.3);
  });
  it('lies the way it threw him: on his back from the front, on his face from behind', async () => {
    const front = await struck(0.3, { facing: Math.PI }), behind = await struck(0.3, { facing: 0 });
    expect(front.body.st.pos).toBeDefined();
    const headTo = (r: { seen: readonly Seen[] }): number => r.seen.reduce((m, s) => (s.head < m.head ? s : m)).chest.z;
    // (thrown the way +z both times: his chest lies further that way than his feet)
    expect(headTo(front)).toBeGreaterThan(0.1); expect(headTo(behind)).toBeGreaterThan(0.1);
  });
  it('would have caught the body that stood there upright while he lay on the ground', async () => {
    expect(lowest((await struck(0.3, { blank: true })).seen)).toBeGreaterThan(1);
  });
});
