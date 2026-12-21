import { Vector3 } from 'three/webgpu';
import type { HeroState } from '../state';
import type { Pose, Solver } from './pose';
import { ACTIONS } from './clips';
import { clamp, lerp, ss } from '../rng';

type Action = NonNullable<HeroState['action']>;
type Load = NonNullable<HeroState['opponent']>;
const at = new Vector3(),
  along = new Vector3(),
  edge = new Vector3(),
  handle = new Vector3();

/** Attack data stays on its own clock. Start the visible release in the last
 * fraction of the tell so the leading edge arrives on the damage frame. */
export function release(a: Action, f: Load): number {
  if (a.name === 'aim' && f.burstTime !== undefined) return f.burstTime;
  if (!f.attack || a.name === 'aim' || a.name === 'whistle' || a.name === 'halt') return a.t;
  const contact = ACTIONS[a.name].strike;
  if (contact < 1 || contact > 1.2) return a.t;
  if (a.t >= 1) return lerp(contact, 2, a.t - 1);
  const part = clamp(0.118 / Math.max(0.01, f.wind), 0.061, 0.31);
  return a.t <= 1 - part ? a.t / (1 - part) : lerp(1, contact, (a.t - 1 + part) / part);
}

function grip(S: Solver, p: Pose, tmp: Pose, side: 'L' | 'R', w: number) {
  const h = S.hold(tmp, side, at, along.normalize(), edge.normalize());
  h.pole.copy(S.dirFromChest(h.pole.set(side === 'L' ? 0.7 : -0.7, -0.5, -0.43)));
  h.curl = 1;
  h.thumb = 0.93;
  h.spread = 0;
  p.hand(side).lerp(h, w);
}

// The arm solver clamps each wrist separately. Before that happens, slide the
// whole weapon back into the intersection of the two reach spheres. A short
// alternating projection keeps both palms around the same physical shaft.
const correction = new Vector3();
function settle(p: Pose, S: Solver) {
  const limit = S.upper + S.fore - 0.014;
  for (let i = 0; i < 4; i++) {
    let moved = false;
    for (const side of ['L', 'R'] as const) {
      correction.subVectors(S.wp[side === 'L' ? S.rig.id.armL : S.rig.id.armR], p.hand(side).pos);
      const d = correction.lengthSq();
      if (d > limit * limit) {
        correction.multiplyScalar(1 - limit / Math.sqrt(d));
        p.handR.pos.add(correction);
        p.handL.pos.add(correction);
        moved = true;
      }
    }
    if (!moved) break;
  }
}

/** Weapon constraints on top of the authored spine and footwork. The two palms
 * of the general share a shaft. A shield always hangs from the left fist and
 * a grenadier throws with that hand while the right retains the submachine gun. */
export function oppose(p: Pose, tmp: Pose, S: Solver, f: Load, a: Action | null, armed: number, k: number, t: number, run: number, aim: Vector3) {
  const ch = f.style,
    clock = a?.t ?? 0,
    name = a?.name;
  if (k < 0.01 || (a && !f.attack && name !== 'broken' && name !== 'stagger')) return;
  const stage = a && f.attack ? ss(0, 0.19, clock) * ss(2, 1.78, clock) : 0;
  const hold = stage * ss(0, 0.74, clock),
    out = ss(0.86, 1.013, clock),
    back = ss(1.62, 1.119, clock);
  const hit = out * back;
  const w = k * (name === 'broken' || name === 'stagger' ? 0 : 1);
  const s = S.rig.m.H / 1.75;
  const bounce = Math.sin(t * 2.64 + S.rig.m.H * 11),
    ready = armed * (1 - stage) * w;
  if (ch === 'shield') {
    const shove = name === 'shove';
    const bash = shove ? hit : 0;
    const clear = shove ? 0 : stage;
    p.chest.y += 0.18 * ready + 0.13 * hold * (shove ? 1 : 0);
    p.hips.y -= 0.023 * s * ready;
    S.trunk(p);
    // Let the free corner turn out on a cut, then square up for a drive.
    S.fromChest(
      0.31 - 0.107 * armed + 0.19 * clear - 0.147 * bash,
      -0.142 + 0.076 * armed + 0.04 * bash + 0.01 * bounce,
      0.219 + 0.106 * armed - 0.108 * clear + 0.184 * bash,
      at
    );
    along.set(0.026 + 0.12 * clear, 1, 0.066 - 0.24 * bash);
    edge.set(0.19 + 0.96 * clear - 0.21 * bash, -0.07, 1);
    grip(S, p, tmp, 'L', k);
    if (shove || !a) {
      S.fromChest(-0.308 - 0.077 * hold, -0.204 - 0.158 * (1 - armed) - 0.025 * run, 0.185 - 0.08 * hold, at);
      along.set(-0.34 - 0.46 * hold, 0.59 * armed - 0.52 * (1 - armed), 0.74 - 0.58 * hold);
      edge.set(-0.8, -0.46, 0.61);
      grip(S, p, tmp, 'R', w);
    }
    return;
  }
  if (ch === 'pitch' && f.attack === 'grenade') {
    // The left elbow leads the ball. Roll the pelvis through and open the
    // fingers on the instant the independent projectile is released.
    const wind = hold * (1 - out);
    p.chest.y = lerp(p.chest.y, 0.79 * wind - 0.61 * hit, stage);
    p.hipsRot.y = lerp(p.hipsRot.y, 0.346 * wind - 0.36 * hit, stage);
    p.chest.x = lerp(p.chest.x, -0.24 * wind + 0.34 * hit, stage);
    p.chest.z = lerp(p.chest.z, 0.113 * wind - 0.085 * hit, stage);
    p.head.y = lerp(p.head.y, -0.58 * wind + 0.33 * hit, stage);
    S.trunk(p);
    S.fromChest(-0.269, -0.211 - 0.075 * hit, 0.219, at);
    along.set(-0.36, -0.63, 0.85);
    edge.set(0.18, -0.8, -0.35);
    grip(S, p, tmp, 'R', stage * w);
    S.fromChest(
      0.29 + 0.142 * wind - 0.22 * hit,
      0.023 + 0.33 * wind + 0.325 * hit - 0.28 * ss(1.095, 1.5, clock),
      0.285 - 0.419 * wind + 0.254 * hit,
      at
    );
    along.set(0.2, 1, 0.53 * hit);
    edge.set(-0.68, 0.12, 0.85);
    grip(S, p, tmp, 'L', stage * w);
    p.handL.curl = lerp(p.handL.curl, 1 - 0.93 * ss(0.975, 1.025, clock), stage);
    p.handL.spread = 0.47 * hit;
    return;
  }
  if (ch === 'gun' || ch === 'pitch') {
    if (!w || (a && name !== 'aim' && name !== 'club')) return;
    S.trunk(p);
    const spacing = 0.307 * s;
    S.handlePoint(p, 'R', spacing, at);
    along
      .copy(at)
      .sub(S.handlePoint(p, 'R', 0, handle))
      .normalize();
    edge.set(0.34, -0.88, 0.14);
    grip(S, p, tmp, 'L', w);
    settle(p, S);
    return;
  }
  if (ch === 'general') {
    // Sweep, thrust and vertical cleave have separate leading edges. The pole
    // is a rigid instrument and never turns into two independent swords.
    const thrust = name === 'thrust',
      cut = name === 'cleave',
      attack = !!a && !!f.attack;
    const draw = attack ? hold * (1 - out) : 0,
      follow = attack ? hit : 0;
    p.hips.y -= s * ((0.048 + 0.033 * f.phase) * ready + 0.018 * draw);
    p.chest.x += 0.112 * f.phase * ready;
    p.head.x -= 0.081 * f.phase * ready;
    p.chest.y -= 0.172 * ready;
    S.trunk(p);
    S.fromChest(
      -0.237 - 0.132 * draw + 0.175 * follow,
      -0.198 + 0.04 * bounce * ready + (cut ? 0.41 : 0.072) * draw + 0.036 * follow,
      0.193 - 0.071 * draw + 0.187 * follow,
      handle
    );
    along
      .set(
        0.73 + (cut ? -0.57 : 0.2) * draw - (thrust ? 0.76 : 1.4) * follow,
        0.706 + (cut ? 0.43 : -0.59) * draw - 0.677 * follow,
        0.315 - (cut ? 0.88 : 0.63) * draw + 0.711 * follow
      )
      .normalize();
    if (thrust) along.lerp(edge.set(0.64, 0.46, 0.65).normalize(), draw).normalize();
    edge.set(-0.14, -0.92, 0.571).normalize();
    at.copy(handle);
    grip(S, p, tmp, 'R', w);
    at.copy(handle).addScaledVector(along, 0.46 * s);
    grip(S, p, tmp, 'L', w);
    if (w > 0.85) settle(p, S);
    return;
  }
  if (ch === 'porter' && name === 'whistle') {
    S.trunk(p);
    S.fromChest(-0.31, -0.31, 0.115, at);
    along.set(-0.25, -0.84, 0.32);
    edge.set(-0.34, -0.37, -0.84);
    grip(S, p, tmp, 'R', stage * w);
    S.fromChest(0.026, 0.212, 0.184, at);
    along.set(0, 0.21, 1);
    edge.set(-0.42, 0.48, -0.1);
    grip(S, p, tmp, 'L', stage * w);
    p.handL.curl = 0.28;
    p.handL.spread = 0.14;
    return;
  }
  if (ch === 'hawk' && f.attack === 'hawk_rifle') {
    // Sight and recoil are on his shoulder mount. Keep the sabre away from
    // the muzzle instead of sighting down the blade.
    const recoil = ss(1, 1.083, clock) * ss(1.46, 1.08, clock);
    p.chest.z -= 0.08 * hold;
    p.chest.x -= 0.088 * recoil;
    S.trunk(p);
    S.fromChest(-0.274, -0.28, 0.145, at);
    along.set(-0.4, -0.711, -0.6);
    edge.set(-0.43, -0.74, 0.74);
    grip(S, p, tmp, 'R', stage * w);
    S.fromChest(0.074, 0.102 - 0.046 * recoil, 0.374, at);
    along.copy(aim);
    edge.set(0.312, -0.76, 0.41);
    grip(S, p, tmp, 'L', stage * w);
    return;
  }
  if (ch === 'hawk' || ch === 'han') {
    const hawk = ch === 'hawk';
    const gate = armed * w;
    const crouch = (hawk ? 0.079 : 0.039) + f.phase * 0.014;
    p.hips.y -= crouch * s * ready;
    p.chest.x += (hawk ? 0.172 : 0.091) * ready + 0.049 * hold;
    p.chest.z += (hawk ? -0.155 - 0.035 * f.phase : 0.09 + 0.08 * f.phase) * ready;
    p.chest.y += (hawk ? 0.31 : 0.24) * ready;
    p.head.x -= (hawk ? 0.148 : 0.092) * ready;
    if (!a || stage < 1) {
      S.trunk(p);
      if (hawk) {
        S.fromChest(-0.31, -0.232 + 0.016 * bounce, 0.074, at);
        along.set(-0.59, -0.25 + 0.162 * run, -0.783);
        edge.set(-0.81, -0.54, 0.26);
      } else {
        S.fromChest(-0.303 - 0.032 * f.phase, -0.191 + 0.022 * bounce + 0.194 * f.phase, 0.231, at);
        along.set(-0.436 + 0.63 * f.phase, 0.87, 0.287 + 0.15 * run - 0.62 * f.phase);
        edge.set(-0.34, -0.52, 0.91);
      }
      grip(S, p, tmp, 'R', ready);
      const guard = S.arm(tmp, 'L', hawk ? 0.913 : 0.892, hawk ? 0.537 : 0.45, hawk ? 0.73 : 1.34, 0.45);
      guard.curl = hawk ? 0.32 : 0.51;
      guard.spread = hawk ? 0.54 : 0.29;
      p.handL.lerp(guard, ready);
    }
    if (hawk) p.chest.z -= 0.046 * gate * run;
  }
}
