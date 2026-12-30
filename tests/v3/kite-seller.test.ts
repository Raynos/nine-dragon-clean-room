import { expect, test, vi } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { Game } from '../../pages/one/types';
import { bend } from '../../src/crowd/poses';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { KiteSeller } from '../../src/zone/neighbourhood/dragon-gate/kite-seller';
import type { Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';
import { poseAt, street } from '../../src/zone/people';

function exchange(silk: Silk, both: boolean) {
  const game = { hero: { pos: { x: -12, y: 250, z: 113 } }, sound: vi.fn() };
  const seller = new KiteSeller(game as unknown as Game);
  const p = resolveParams({ height: 1.7, age: 43, sex: 0 } as Parameters<typeof resolveParams>[0], 17);
  const rig = buildRig(p, .02, false), d = new Doll(rig), { id } = rig;
  seller.hang(silk, both);
  let time = 0;
  const at = (t: number) => {
    seller.tick(t - time);
    time = t;
    const post = street.posts.get('dragon-gate/stall-1')!;
    const act = poseAt(post, null);
    d.set(rig.localQ, rig.restPos[id.hips]); d.solve();
    if (typeof act === 'function') act(d, 17);
    else if (act) bend(d, act, 17);
    d.solve();
    const foot = (which: number) => d.wp[which].distanceTo(rig.restPos[which]);
    return {
      l: d.wp[id.handL].clone(), r: d.wp[id.handR].clone(),
      slide: Math.max(foot(id.footL), foot(id.footR)),
      chin: new Vector3(0, 0, 1).applyQuaternion(d.wq[id.head]).y,
      face: { ...post.acting?.face }, post,
    };
  };
  return { at, end: () => seller.clear() };
}

test.each(['red', 'jade'] as const)('the seller gathers, opens a palm to the %s wing then bows in thanks', (silk) => {
  const { at, end } = exchange(silk, false);
  try {
    const waiting = at(.22), lifted = at(.75), nod = at(1.51);
    const up = silk === 'red' ? 'l' : 'r';
    expect(lifted[up].y - waiting[up].y).toBeGreaterThan(.36);
    expect(lifted[up].y - nod[up].y).toBeGreaterThan(.31);
    expect(lifted.l.z).toBeGreaterThan(.15);
    expect(lifted.r.z).toBeGreaterThan(.15);
    expect(nod.chin).toBeLessThan(lifted.chin - .18);
    expect(nod.face.smile).toBeGreaterThan(.55);
    expect(poseAt(nod.post, { pose: 'bag', holds: ['furled'] })).toBe('bag');
  } finally { end(); }
});

test('both feet stay planted through the handoff and the chin rises for the burst', () => {
  const { at, end } = exchange('red', true);
  try {
    let maxStep = 0, slide = 0, last = at(0);
    for (let i = 1; i <= 93; i++) {
      const now = at(i / 30);
      maxStep = Math.max(maxStep, now.l.distanceTo(last.l), now.r.distanceTo(last.r));
      slide = Math.max(slide, now.slide);
      last = now;
    }
    expect(maxStep).toBeLessThan(.123);
    expect(slide).toBeLessThan(.002);
    expect(last.chin).toBeGreaterThan(.14);
    expect(last.l.y).toBeGreaterThan(1.43);
    expect(last.face.wideEyes).toBeGreaterThan(.08);
  } finally { end(); }
});
