// The Golden Carp Boys as bodies: each fits a townsperson's budget and draws in four, the fish is on their backs in gold,
// what they hold is a long thing or a short one, and a blow, a fall and a getting up put the body where a player reads them.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CARP, GANG, type GangKind } from '../../src/hero/gang';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

const make = (kind: GangKind, n = 0, tier: 'npc' | 'npcPhone' = 'npc'): Hero => { const r = GANG[kind][n]; return create(r.params, r.seed, tier, { outfit: r.outfit, oneBody: true }); };
const state = (carry: HeroState['carry']): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, carry });
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
const run = (h: Hero, st: HeroState, seconds: number, each?: (t: number) => void): void => { for (let i = 0; i < seconds * 60; i++) { each?.(i / 60); h.update(1 / 60, st); } };
/** the points of this colour, or of a little darker shade of it (the fish has scales), that are on the back: how many, and from where to where (m) */
const onBack = (h: Hero, c: readonly number[], below: number) => {
  let n = 0, lo = Infinity, hi = -Infinity, wide = 0;
  for (const m of h.meshes as any[]) {
    const col = m.geometry?.getAttribute('color'), pos = m.geometry?.getAttribute('position'), nrm = m.geometry?.getAttribute('normal');
    if (!col || m.name === 'cloth') continue;
    for (let i = 0; i < col.count; i++) {
      const r = [col.getX(i) / c[0], col.getY(i) / c[1], col.getZ(i) / c[2]], k = Math.max(...r);
      if (k > 1.01 || k < 0.66 || k - Math.min(...r) > 0.03 || nrm.getZ(i) > -0.35 || pos.getY(i) > below) continue;
      n++; lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); wide = Math.max(wide, Math.abs(pos.getX(i)));
    }
  }
  return { n, lo, hi, wide };
};

describe('the Golden Carp Boys', () => {
  it('fit a townsperson\'s budget on both tiers, in four draws or fewer', () => {
    for (const kind of Object.keys(GANG) as GangKind[]) GANG[kind].forEach((_, n) => {
      for (const tier of ['npc', 'npcPhone'] as const) {
        const h = make(kind, n, tier);
        expect(h.triangles, `${kind} ${n} ${tier}`).toBeLessThanOrEqual(15000);
        expect(h.meshes.length, `${kind} ${n} ${tier} draws`).toBeLessThanOrEqual(4);
        expect(h.meshes.map((m) => m.name)).not.toContain('gear');
      }
    });
  });

  it('wear the fish in gold on a red or orange back, and no two of a kind are the same man', () => {
    for (const kind of Object.keys(GANG) as GangKind[]) {
      const seeds = new Set(GANG[kind].map((r) => r.seed));
      expect(seeds.size).toBe(GANG[kind].length);
      for (let n = 0; n < GANG[kind].length; n++) {
        const h = make(kind, n), H = h.rig.m.H, coat = GANG[kind][n].outfit.coat!.col;
        expect([CARP.orange, CARP.red]).toContain(coat);
        // (below the collar: a cap's band is gold too)
        const gold = onBack(h, CARP.gold, H * 0.84);
        expect(gold.n, `${kind} ${n} gold points`).toBeGreaterThan(120);
        expect(gold.hi, `${kind} ${n} top`).toBeGreaterThan(H * 0.7);
        // big enough to be seen from across a yard: more than a hand and a half across
        expect(gold.wide * 2, `${kind} ${n} width`).toBeGreaterThan(0.2);
      }
    }
  });

  it('are told apart by outline: the shooter is taller, in a long coat, with a long gun', () => {
    const c = make('cleaver_boy'), s = make('toll_shooter');
    expect(s.rig.m.H).toBeGreaterThan(c.rig.m.H + 0.04);
    const reach = (h: Hero) => { let far = 0; for (const m of h.meshes as any[]) if (m.name === 'skin') { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i), p.getZ(i))); } return far; };
    // (in the pose they are built in, what is in the hand sticks out of the body: a gun much further than a chopper)
    expect(reach(s)).toBeGreaterThan(reach(c) + 0.3);
  });

  it('lift the chopper over the head as the blow comes, and bring it down in front', () => {
    const h = make('cleaver_boy'), st = state('chopper');
    run(h, st, 0.5);
    run(h, st, 0.65, (t) => { st.action = { name: 'chop', t: Math.min(1, t / 0.65) }; });
    expect(at(h, 'handR').y).toBeGreaterThan(at(h, 'head').y);
    run(h, st, 0.2, (t) => { st.action = { name: 'chop', t: 1 + t }; });
    expect(at(h, 'handR').y).toBeLessThan(at(h, 'chest').y);
    expect(at(h, 'handR').z).toBeGreaterThan(0.1);
  });

  it('bring the gun to the shoulder to shoot, both hands on it', () => {
    const h = make('toll_shooter'), st = state('long');
    run(h, st, 0.5);
    const low = at(h, 'handR').y;
    st.hookTarget = { x: 0, y: 1.2, z: 12 };
    run(h, st, 0.95, (t) => { st.action = { name: 'aim', t: Math.min(1, t / 0.95) }; });
    const r = at(h, 'handR'), l = at(h, 'handL');
    expect(r.y).toBeGreaterThan(low + 0.12);
    // the left hand is further down the barrel, toward what he aims at
    expect(l.z).toBeGreaterThan(r.z + 0.15);
    expect(Math.abs(l.y - r.y)).toBeLessThan(0.25);
  });

  it('fall on their backs, lie flat, and get up again when told', () => {
    const h = make('cleaver_boy'), st = state('chopper');
    run(h, st, 0.5);
    const stood = at(h, 'head').y;
    st.mode = 'down';
    run(h, st, 1, (t) => { st.down = { t, up: 2 }; });
    expect(at(h, 'head').y).toBeLessThan(0.45);
    expect(at(h, 'hips').y).toBeLessThan(0.4);
    // over backwards: the head ends behind the feet
    expect(at(h, 'head').z).toBeLessThan(-0.3);
    run(h, st, 1.5, (t) => { st.down = { t: 1 + t, up: 2 }; });
    st.mode = 'move'; st.down = null;
    run(h, st, 0.8);
    expect(at(h, 'head').y).toBeGreaterThan(stood - 0.08);
  });

  it('light up as one when the fight says so, through what every mesh carries', () => {
    const h = make('toll_shooter');
    h.lit.setRGB(0.4, 0.2, 0.1);
    for (const m of h.meshes) expect(m.userData.lit).toBe(h.lit);
  });
});
