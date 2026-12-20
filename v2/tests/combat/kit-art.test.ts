import { expect, it } from 'vitest';
import { Vector3, type SkinnedMesh } from 'three/webgpu';
import { VARIANTS, droneVariant, type VariantId } from '../../src/foes/variants';
import { GANG, type GangKind } from '../../src/hero/gang';
import { create } from '../../src/hero/hero';
import { AdversaryKit } from '../../src/hero/adversary';
import { idleState, type HeroActionName } from '../../src/hero/state';
import { ACTIONS } from '../../src/hero/anim/clips';
import { release } from '../../src/hero/anim/opponent';

const tiers = ['npc', 'npcPhone'] as const;
function make(kind: GangKind, tier: (typeof tiers)[number], member = 0) {
  const r = GANG[kind][member],
    kit = new AdversaryKit(kind);
  const h = create(r.params, r.seed, tier, { oneBody: true, outfit: r.outfit, fittings: w => kit.prepare(w) });
  const mesh = h.meshes.find(m => m.name === 'skin') as SkinnedMesh;
  kit.attach(mesh.geometry);
  return { h, kit, g: mesh.geometry };
}

it.each(tiers)('lends and returns every encounter kit within the same body and draw budget on %s', tier => {
  for (const kind of Object.keys(GANG) as GangKind[]) {
    const jobs = (Object.keys(VARIANTS) as VariantId[]).filter(v => !droneVariant(v) && VARIANTS[v].kind === kind);
    for (let member = 0; member < GANG[kind].length; member++) {
      const { h, kit, g } = make(kind, tier, member),
        index = g.index!;
      expect(h.triangles, kind).toBeLessThanOrEqual(15000);
      expect(h.meshes.length, kind).toBeLessThanOrEqual(4);
      const bare = Math.min(g.drawRange.count, index.count);
      const original = index.array.slice(0, bare);
      const slots = new Set<number>();
      for (const job of jobs) {
        kit.wear(job);
        const last = g.drawRange.count;
        expect(last, job).toBeGreaterThan(bare);
        expect(last, job).toBeLessThanOrEqual(index.count);
        expect(last % 3).toBe(0);
        const tail = index.array.slice(bare, last);
        const top = Math.max(...tail);
        expect(top, job).toBeLessThan(g.attributes.position.count);
        expect(slots.has(top), job).toBe(false);
        slots.add(top);
        kit.wear(null);
        expect(g.drawRange.count).toBe(bare);
        kit.wear(job);
        expect(index.array.slice(bare, last)).toEqual(tail);
      }
      kit.wear(null);
      expect(index.array.slice(0, bare)).toEqual(original);
    }
  }
});

it('exposes the change in Han’s headband and drops the grenade on release', () => {
  for (const kind of ['red_pole', 'visor_gunner'] as const) {
    const { g, kit } = make(kind, 'npcPhone');
    const first = kind === 'red_pole' ? 'han_unbound' : 'grenadier';
    kit.wear(first);
    const steady = g.drawRange.count;
    kit.wear(kind === 'red_pole' ? 'han' : 'throwing');
    expect(g.drawRange.count).toBeGreaterThan(steady);
    kit.wear(first);
    expect(g.drawRange.count).toBe(steady);
  }
});

it.each(tiers)('keeps the support palm on the shaft through wind-up, contact and recoil on %s', tier => {
  for (const kind of ['visor_gunner', 'toll_shooter', 'lookout', 'red_mask'] as const) {
    const { h } = make(kind, tier);
    const st = idleState(),
      staff = kind === 'red_mask';
    st.armed = true;
    st.carry = 'long';
    st.hookTarget = { x: 0, y: 1.35, z: 8 };
    st.opponent = { style: staff ? 'general' : 'gun', attack: '', wind: 1, phase: 0 };
    const dt = tier === 'npcPhone' ? 1 / 30 : 1 / 60;
    for (let i = 0; i < 1.6 / dt; i++) h.anim.update(dt, st);
    const point = (side: 'L' | 'R', len: number) => {
      const socket = h.sockets[side === 'R' ? 'gripR' : 'gripL'],
        joint = h.rig.id[side === 'R' ? 'handR' : 'handL'];
      return new Vector3(0, len, 0)
        .applyQuaternion(socket.quaternion)
        .add(socket.position)
        .applyQuaternion(h.anim.S.wq[joint])
        .add(h.anim.S.wp[joint]);
    };
    const attacks: HeroActionName[] = staff ? ['sweep', 'thrust', 'cleave'] : ['aim', 'club'];
    for (const name of attacks) {
      let worst = 0;
      st.opponent.attack = name;
      for (let step = 0; step <= 60; step++) {
        st.action = { name, t: step / 30 };
        h.anim.update(dt, st);
        worst = Math.max(worst, point('R', ((staff ? 0.46 : 0.307) * h.rig.m.H) / 1.75).distanceTo(point('L', 0)));
      }
      expect(worst, kind + ' ' + name).toBeLessThan(0.024);
    }
  }
});

it('lands the leading edge on the last frame of every length of melee tell', () => {
  for (const wind of [0.32, 0.69, 1.2, 1.75]) {
    for (const name of ['chop', 'club', 'sweep', 'thrust', 'shove', 'slam', 'cleave'] as const) {
      const at = (t: number) => release({ name, t }, { style: 'other', wind, attack: name, phase: 0 });
      expect(at(0)).toBe(0);
      expect(at(0.5)).toBeLessThan(1);
      expect(at(1)).toBeCloseTo(ACTIONS[name].strike);
      expect(at(2)).toBe(2);
    }
  }
});
