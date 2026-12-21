// Sitting and cowering: what the town's people do when they are not walking. A seated body is on its seat at the height
// it is told, feet flat, hands on its thighs, its cloth on the seat and not through it. A cowering one is down on its
// heels with its arms over its head. Both are reached from standing in 0.45 s and left in 0.45 s, and both come round
// again every 2 s, to the bone, so the town can bake a 2 s loop of either. (All but the eyes and their lids: those dart
// and blink when they will, as anybody's do.)
import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { create, type Hero } from '../../src/hero/hero';
import { idleState, type HeroState } from '../../src/hero/state';
import { CAST } from '../../src/hero/cast';
import { SIT_STEP } from '../../tools/hero/driver';

const DT = 1 / 60;
const WHO = ['grandpa', 'girl', 'seven', 'ma', 'courier'];
const make = (who: string): Hero => { const r = CAST[who]; return create(r.params, r.seed, 'npc', { outfit: r.outfit }); };
const run = (h: Hero, st: HeroState, seconds: number): void => { for (let i = 0; i < Math.round(seconds * 60); i++) h.update(DT, st); };
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
const bones = (h: Hero): Matrix4[] => { h.group.updateMatrixWorld(true); return h.bones.filter((_b, i) => !/^(eye|lid)/.test(h.rig.names[i])).map((b) => b.matrixWorld.clone()); };
/** the most any bone has moved or turned between two poses: metres, and the largest change in a matrix's turning part */
const apart = (a: Matrix4[], b: Matrix4[]) => {
  let move = 0, turn = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i].elements, y = b[i].elements;
    move = Math.max(move, Math.hypot(x[12] - y[12], x[13] - y[13], x[14] - y[14]));
    for (let k = 0; k < 11; k++) if (k % 4 !== 3) turn = Math.max(turn, Math.abs(x[k] - y[k]));
  }
  return { move, turn };
};
const seated = (seat?: number): HeroState => ({ ...idleState(), mode: 'sit', seat });
const cowering = (): HeroState => ({ ...idleState(), mode: 'cower' });

describe('sitting', () => {
  it('places both palms on a bowl in world space, allowing for hand size and facing', () => {
    for (const who of ['seven', 'courier', 'ma']) {
      const h = make(who), st = seated(.5);
      st.pos = { x: -1, y: 250, z: 2 };
      st.facing = Math.PI / 2;
      st.contact = {
        weight: 1, lean: .31, bow: .08, curl: .48,
        left: { x: -.54, y: 250.85, z: 1.88, palm: { fingers: [1, 0, 0], back: [0, 0, -1] } },
        right: { x: -.54, y: 250.85, z: 2.12, palm: { fingers: [1, 0, 0], back: [0, 0, 1] } },
      };
      run(h, st, 1);
      h.group.updateMatrixWorld(true);
      for (const side of ['L', 'R'] as const) {
        const grip = h.sockets[`grip${side}`].getWorldPosition(new Vector3());
        const target = side === 'L' ? st.contact.left! : st.contact.right!;
        expect(grip.distanceTo(new Vector3(target.x, target.y, target.z)), who).toBeLessThan(.002);
        const hand = h.bones[h.rig.id[`hand${side}`]].matrixWorld;
        expect(new Vector3(0, 1, 0).transformDirection(hand).x).toBeGreaterThan(.99);
        expect(new Vector3(0, 0, 1).transformDirection(hand).z * (side === 'L' ? -1 : 1)).toBeGreaterThan(.99);
      }
    }
  });

  it('is on the seat at the height it is given, over the place it is given, thighs out in front and near level', () => {
    for (const who of WHO) for (const seat of [undefined, 0.4, 0.52]) {
      const h = make(who), st = seated(seat), s = h.rig.m.H / 1.75, y = seat ?? 0.46;
      run(h, st, 1);
      const hipL = at(h, 'thighL'), hipR = at(h, 'thighR'), kneeL = at(h, 'shinL'), kneeR = at(h, 'shinR'), hips = at(h, 'hips');
      for (const hip of [hipL, hipR]) { expect(hip.y, `${who} ${y} hip`).toBeGreaterThan(y + 0.05 * s); expect(hip.y, `${who} ${y} hip`).toBeLessThan(y + 0.13 * s); }
      expect(Math.abs(hips.x), `${who} ${y} over its place`).toBeLessThan(0.02);
      expect(Math.abs(0.5 * (hipL.z + hipR.z)), `${who} ${y} over its place`).toBeLessThan(0.06);
      for (const [hip, knee] of [[hipL, kneeL], [hipR, kneeR]]) {
        expect(knee.z - hip.z, `${who} ${y} thigh forward`).toBeGreaterThan(0.2 * s);
        // (a seat lower than the knee lifts the knees, a higher one drops them: neither by much on a seat made for people)
        expect(Math.abs(knee.y - hip.y) / knee.distanceTo(hip), `${who} ${y} thigh level`).toBeLessThan(0.5);
      }
    }
  });

  it('has both feet flat on the floor in front of the seat, one drawn back, and a hand on each thigh', () => {
    for (const who of WHO) {
      const h = make(who), st = seated(), s = h.rig.m.H / 1.75;
      const stand = idleState(); run(h, stand, 1);
      const restAnkle = at(h, 'footL').y, restToe = at(h, 'toeL').y;
      const g = make(who); run(g, st, 1);
      for (const sd of ['L', 'R']) {
        const foot = at(g, 'foot' + sd), toe = at(g, 'toe' + sd), hip = at(g, 'thigh' + sd), knee = at(g, 'shin' + sd), hand = at(g, 'hand' + sd);
        expect(Math.abs(foot.y - restAnkle), `${who} ${sd} ankle`).toBeLessThan(0.012);
        expect(Math.abs(toe.y - restToe), `${who} ${sd} toe`).toBeLessThan(0.012);
        expect(foot.z, `${who} ${sd} foot ahead of the seat`).toBeGreaterThan(0.18 * s);
        // (what she carries for her work stands on her knee, her hand on its handle: not at her side, in the seat)
        if (sd === 'R' && g.anim.carry) { expect(hand.y, `${who} carries on the knee`).toBeGreaterThan(knee.y + 0.2 * s); expect(Math.abs(hand.x - knee.x), `${who} carries on the knee`).toBeLessThan(0.12 * s); continue; }
        // the wrist over the thigh: between hip and knee along it, and a hand's thickness from its middle line
        const along = knee.clone().sub(hip), L = along.length(); along.normalize();
        const rel = hand.clone().sub(hip), u = rel.dot(along) / L, off = rel.addScaledVector(along, -u * L);
        expect(u, `${who} ${sd} hand along the thigh`).toBeGreaterThan(0.1); expect(u, `${who} ${sd} hand along the thigh`).toBeLessThan(0.85);
        expect(off.length(), `${who} ${sd} hand on the thigh`).toBeLessThan(0.16 * s);
        expect(off.y, `${who} ${sd} hand on top`).toBeGreaterThan(0.02 * s);
      }
      expect(at(g, 'footL').z - at(g, 'footR').z, `${who} feet not a pair`).toBeGreaterThan(0.05 * s);
      // upright enough to be sitting, not lying back or folded over
      const head = at(g, 'head'), hips = at(g, 'hips');
      expect(Math.abs(head.z - hips.z), `${who} head over the seat`).toBeLessThan(0.2 * s);
      expect(head.y - hips.y, `${who} sits up`).toBeGreaterThan(0.3 * h.rig.m.H);
    }
  });

  it('comes round again every 2 s to the bone, and moves a little in between', () => {
    for (const who of WHO) {
      const h = make(who), st = seated();
      run(h, st, 2);
      const a = bones(h); run(h, st, 1);
      const mid = bones(h); run(h, st, 1);
      const b = bones(h); run(h, st, 4);
      const c = bones(h), d1 = apart(a, b), d2 = apart(a, c), alive = apart(a, mid);
      expect(d1.move, `${who} after 2 s`).toBeLessThan(0.0015); expect(d1.turn, `${who} after 2 s`).toBeLessThan(0.006);
      expect(d2.move, `${who} after 6 s`).toBeLessThan(0.0015); expect(d2.turn, `${who} after 6 s`).toBeLessThan(0.006);
      expect(alive.move, `${who} breathes`).toBeGreaterThan(0.001);
    }
  });

  it('is reached from standing in 0.45 s and left in 0.45 s, on the feet it sat with', () => {
    for (const who of ['grandpa', 'seven']) {
      // (as state.ts says to: it stands a step in front of the seat, and its place moves to the seat as it sits)
      const h = make(who), st = idleState(), step = SIT_STEP * h.rig.m.H / 1.75;
      const move = (to: HeroState['mode'], seconds: number, k0: number) => { st.mode = to; const n = Math.round(seconds * 60); for (let i = 1; i <= n; i++) { const k = Math.min(1, Math.max(0, k0 + (to === 'sit' ? 1 : -1) * i * DT / 0.45)); st.pos.z = step * (1 - k * k * (3 - 2 * k)); h.update(DT, st); } };
      st.pos.z = step; run(h, st, 1);
      const stoodHips = at(h, 'hips').clone();
      move('sit', 0.225, 0);
      const half = at(h, 'hips').y;
      move('sit', 0.225 + 2 * DT, 0.5);
      const down = bones(h), downHips = at(h, 'hips').clone();
      const g = make(who); run(g, seated(), 3);
      expect(half, `${who} half way`).toBeLessThan(stoodHips.y - 0.05); expect(half, `${who} half way`).toBeGreaterThan(downHips.y + 0.05);
      // (the trunk and legs: the arms' breathing is not in step with one that sat from the start)
      expect(Math.abs(downHips.y - at(g, 'hips').y), `${who} down in 0.45 s`).toBeLessThan(0.004);
      run(h, st, 1);
      const feet = [at(h, 'footL').clone(), at(h, 'footR').clone()];
      expect(apart(down, bones(h)).move, `${who} stays down`).toBeLessThan(0.03);
      move('move', 0.45 + 2 * DT, 1);
      expect(at(h, 'hips').distanceTo(stoodHips), `${who} up in 0.45 s`).toBeLessThan(0.03);
      // stood up on the feet it sat with: the one drawn back under it has not moved, the one that was out ahead comes
      // back under it in one short step, and both end flat on the floor
      expect(at(h, 'footR').distanceTo(feet[1]), `${who} right foot`).toBeLessThan(0.05);
      run(h, st, 1);
      expect(at(h, 'footL').distanceTo(feet[0]), `${who} left foot`).toBeLessThan(0.25); expect(at(h, 'footR').distanceTo(feet[1]), `${who} right foot`).toBeLessThan(0.05);
      expect(Math.abs(at(h, 'footL').y - feet[0].y), `${who} left foot down`).toBeLessThan(0.01); expect(Math.abs(at(h, 'footR').y - feet[1].y), `${who} right foot down`).toBeLessThan(0.01);
    }
  });

  it('its skirt and coat lie on the seat, not through it', () => {
    for (const who of ['grandpa', 'girl', 'seven', 'ma', 'courier']) {
      const h = make(who), st = seated(), s = h.rig.m.H / 1.75;
      run(h, st, 2.5);
      let n = 0, low = 0;
      for (const p of h.sim.patches) {
        const P = p.pos;
        for (let i = 0; i < P.length; i += 3) if (P[i + 2] < 0.13 * s - 0.005) { n++; low = Math.max(low, 0.46 - P[i + 1]); }
      }
      if (h.sim.patches.length) expect(n, `${who} has cloth behind the seat's edge`).toBeGreaterThan(0);
      expect(low, `${who} cloth under the seat`).toBeLessThan(0.002);
      st.mode = 'move'; run(h, st, 1.5);
      expect(h.sim.seat, `${who} stood up`).toBeNull();
    }
  });
});

describe('cowering', () => {
  it('is down on the heels, small, back rounded, head above the knees and both hands on the head', () => {
    for (const who of WHO) {
      const h = make(who), H = h.rig.m.H, hk = h.rig.m.hk;
      run(h, idleState(), 1);
      const stoodHead = at(h, 'head').y, restAnkle = at(h, 'footL').y;
      const g = make(who); run(g, cowering(), 1);
      const head = at(g, 'head'), hips = at(g, 'hips'), chest = at(g, 'chest');
      expect(head.y, `${who} small`).toBeLessThan(0.58 * stoodHead);
      expect(hips.y, `${who} on the heels`).toBeLessThan(0.24 * H);
      expect(head.z - hips.z, `${who} bent forward`).toBeGreaterThan(0.12 * H);
      expect(chest.y, `${who} back rounded, not flat`).toBeGreaterThan(hips.y + 0.08 * H);
      for (const sd of ['L', 'R']) {
        const knee = at(g, 'shin' + sd), foot = at(g, 'foot' + sd), toe = at(g, 'toe' + sd), hand = at(g, 'hand' + sd);
        expect(head.y, `${who} ${sd} head above the knee`).toBeGreaterThan(knee.y + 0.02 * H);
        expect(foot.y, `${who} ${sd} heel up`).toBeGreaterThan(restAnkle + 0.03 * H);
        expect(toe.y, `${who} ${sd} ball of the foot down`).toBeLessThan(restAnkle);
        if (sd === 'R' && g.anim.carry) continue;
        expect(hand.distanceTo(head), `${who} ${sd} hand on the head`).toBeLessThan(0.2 * hk);
        expect(hand.y, `${who} ${sd} hand over the head`).toBeGreaterThan(head.y);
      }
    }
  });

  it('shakes, comes round again every 2 s, and does not look where it is told', () => {
    for (const who of ['grandpa', 'girl', 'seven']) {
      const h = make(who), st = cowering();
      run(h, st, 2);
      const a = bones(h);
      let shake = 0;
      for (let i = 0; i < 120; i++) { const was = at(h, 'head').clone(); h.update(DT, st); shake = Math.max(shake, at(h, 'head').distanceTo(was)); }
      const b = bones(h), d = apart(a, b);
      expect(d.move, `${who} after 2 s`).toBeLessThan(0.0015); expect(d.turn, `${who} after 2 s`).toBeLessThan(0.006);
      expect(shake, `${who} shakes`).toBeGreaterThan(0.0004); expect(shake, `${who} shakes a little`).toBeLessThan(0.01);
      const g = make(who), sg: HeroState = { ...cowering(), lookAt: { x: 3, y: 1.6, z: 0.5 } };
      run(g, sg, 4);
      const e = apart(b, bones(g));
      expect(e.move, `${who} looks anyway`).toBeLessThan(0.0015); expect(e.turn, `${who} looks anyway`).toBeLessThan(0.006);
    }
  });

  it('is reached from standing in 0.45 s and left in 0.45 s', () => {
    const h = make('seven'), st = idleState();
    run(h, st, 1);
    const stood = at(h, 'head').y;
    st.mode = 'cower'; run(h, st, 0.225);
    const half = at(h, 'head').y;
    run(h, st, 0.225 + 2 * DT);
    const down = at(h, 'head').y;
    const g = make('seven'); run(g, cowering(), 2);
    expect(half).toBeLessThan(stood - 0.1); expect(half).toBeGreaterThan(down + 0.1);
    expect(Math.abs(down - at(g, 'head').y)).toBeLessThan(0.01);
    st.mode = 'move'; run(h, st, 0.45 + 2 * DT);
    expect(Math.abs(at(h, 'head').y - stood)).toBeLessThan(0.02);
  });
});
