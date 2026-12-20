import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { LOOKS, LOOK_IDS, type LookId } from '../../src/town/looks';
import { armRoom, cut, mannerOf } from '../../src/town/clothes';
import type { Live } from '../../src/town/crowd';
import { eyesOf, partner } from '../../src/town/eye-line';
import { swatches } from '../../src/town/stitching';
import { support } from '../../src/town/support';

function person(id: LookId, phone: boolean) {
  const spec = LOOKS[id],
    { seed, age, sex } = spec;
  const outfit = cut(seed, age, { ...spec, work: id });
  const h = create({ age, sex, ...('height' in spec ? { height: spec.height, ...spec.more } : {}) }, seed, phone ? 'npcPhone' : 'npc', {
    outfit,
    oneBody: true,
  });
  h.anim.street = mannerOf(seed, age);
  h.anim.armOut = armRoom(outfit);
  return h;
}

describe('Residents near the camera', () => {
  it('keeps all seven trades inside the shared skin, head and cloth passes', () => {
    expect(swatches()).toBe(swatches());
    const size = swatches().image;
    expect(size.width * size.height).toBeLessThanOrEqual(256 * 256);
    for (const id of LOOK_IDS)
      for (const phone of [false, true]) {
        const h = person(id, phone);
        expect(h.triangles, id).toBeLessThanOrEqual(phone ? 10_000 : 14_000);
        expect(h.meshes.length, id).toBeLessThanOrEqual(3);
        for (const mesh of h.meshes) {
          const p = (mesh as import('three/webgpu').Mesh).geometry.attributes.position;
          expect(p.array.every(Number.isFinite), id).toBe(true);
        }
      }
  });
  it('retains the passenger’s dye, silhouette and face proportions across the two portrait tiers', () => {
    const base = cut(6598, 65, { hat: false });
    for (const screen of ['phone', 'desktop'] as const) {
      const { tier, outfit } = support('tenant', 6598, 65, screen, screen === 'phone' ? 'npcPhone' : 'npc');
      expect(tier).toBe(screen === 'phone' ? 'npc' : 'heroPhone');
      expect(outfit.coat).toEqual(base.coat);
      expect(outfit.hair.style).toBe(base.hair.style);
      const actor = create({ age: 65, sex: 1 }, 6598, tier, { outfit, oneBody: true });
      expect(actor.triangles).toBeLessThan(screen === 'phone' ? 14_000 : 25_000);
      // The deepest wall of the concha must clear the skull.
      for (const side of [-1, 1]) expect(actor.marks!.sdf(side * 0.068, 0.037, -0.01)).toBeGreaterThan(0);
    }
  });
  it('aims both ways for a conversation and keeps an explicit stare', () => {
    const at = (z: number, facing: number) => ({ pos: { x: 0, y: 0, z }, facing, who: { kind: 'shop' } }) as unknown as Live;
    const a = at(0, 0),
      b = at(1.4, Math.PI),
      c = at(-0.5, Math.PI),
      party = [a, b, c];
    expect(partner(a, a, party)).toBe(b);
    expect(partner(b, a, party)).toBe(a);
    expect(partner(a, a, [a])).toBeNull();
    a.stare = 1;
    expect(partner(a, b, party)).toBeNull();
    a.stare = 0;
    a.job = 'sit';
    expect(eyesOf(a, null).y).toBeCloseTo(1.15);
  });
  it.each(['shop', 'granny', 'porter'] as const)('keeps a seated %s looking across the table through a nod', id => {
    const h = person(id, id === 'porter'),
      target = { x: 0.21, y: 0, z: 1.22 };
    const st: HeroState = { mode: 'sit', seat: 0.42, grounded: true, pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, listen: 1 };
    let misses = 0,
      tilt = 0;
    for (let i = 0; i < 125; i++) {
      h.update(1 / 30, st);
      const l = h.bones[h.rig.id.eyeL].matrixWorld.elements,
        r = h.bones[h.rig.id.eyeR].matrixWorld.elements;
      if (i === 22) {
        target.y = (l[13] + r[13]) / 2;
        st.lookAt = st.gaze = target;
      }
      if (i < 55) continue;
      const x = target.x - (l[12] + r[12]) / 2,
        y = target.y - (l[13] + r[13]) / 2,
        z = target.z - (l[14] + r[14]) / 2;
      const dot = (x * l[8] + y * l[9] + z * l[10]) / Math.hypot(x, y, z);
      misses += Math.acos(Math.min(1, dot));
      tilt += Math.abs(h.anim.S.wq[h.rig.id.head].x);
    }
    expect(target.y).toBeLessThan(1.35);
    expect(misses / 70).toBeLessThan(0.06);
    expect(tilt / 70).toBeLessThan(0.13);
  });
});
