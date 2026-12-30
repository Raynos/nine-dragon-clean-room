// What people do with their hands and heads in a street at night, over whatever their legs do. The street's older jobs are in
// town/jobs.ts and stay as they are. A pose never repeats on a short loop: `t` runs on, and two people have two times.
import { Quaternion, Vector3 } from 'three/webgpu';
import { basis } from '../hero/skeleton';
import type { Doll } from '../town/jobs';
import { steadyPole } from './yoke';
import { offEye, PAD } from './compress';
import { inspect, offerTime } from './offer';

/** proud: the cage, the chin up and the eyes on what goes on at the side. over: far across a counter for the thing at the back. leads, led: a woman's left hand and a child's right.
 * pole: two baskets on a shoulder pole. tells, hears: two who talk as they walk, she on his right. eat: at a table, sitting. bowl: the same, standing. umbrella: over the head, in the right hand. fan: the left hand on the hip. behind: the hands clasped behind the back. shades: a hand over the eyes. points: at something on the counter. listen and talk: two who have stopped */
export type Pose = /** seated in a clinic */ 'waits' | 'compress' | /** turns a mandarin towards a buyer */ 'offers' | /** sweeps the ground before the feet from side to side (thing `broom`) */ 'sweeps' | /** a cigarette in the right hand: to the mouth now and then, the head goes back a little after it (thing `smoke`) */ 'smokes' | /** walks behind a loaded cart (things.ts), both hands on its bar */ 'cart' | /** puts a paper on a wall 0.65 m ahead: holds it with the left, strokes it flat with the right, twice, and looks whether it stays */ 'pastes' | /** laughs: throws the head back, a hand on the belly, and bends over it */ 'laughs' | /** both hands on a long iron that points down before him: pushes it out and draws it back (thing `rod`) */ 'rakes' | /** in a quarrel: leans in, one hand on the hip, and tells it to the other's face with a finger */ 'scolds' | /** throws up both hands: who would believe it */ 'flings' | /** as 'scolds', with the left hand, under an umbrella */ 'scolds under' | /** sits and talks: leans on the knees, tells it with a hand, sits back and hears */ 'chats' | /** a sack on the right shoulder, standing or walking */ 'sack' | /** calls out what is on the stall */ 'calls' | /** a price: so many fingers, no, that is the last word */ 'haggles' | /** one hand on the small of an old back, the other for the balance */ 'old' | 'push' | 'cage' | 'crate' | 'pot' | 'wash' | 'eat' | 'bowl' | 'umbrella' | 'talk' | 'listen' | 'phone' | 'up' | 'bag' | 'fold' | 'pockets' | 'rain' | 'strap' | 'proud' | 'over' | 'leads' | 'led' | 'pole' | 'tells' | 'hears' | 'child runs' | 'fan' | 'hip' | 'behind' | 'shades' | 'points' | 'pressed' | 'winds' | 'startled' | 'gasps' | 'stares' | 'grips' | 'shields' | 'flees' | 'plays' | 'sill' | 'cup' | 'rail';

const _r = new Quaternion(), _w = new Quaternion(), _p = new Vector3(), _b = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
/** turns one bone, and all that hangs on it: over 0 is down and forward, and to their left */
function tip(d: Doll, bone: string, down: number, left = 0): void {
  const i = d.rig.id[bone], p = d.rig.parent[i];
  _r.setFromAxisAngle(X, down); if (left) _r.premultiply(_w.setFromAxisAngle(Y, left));
  _w.copy(d.wq[i]).premultiply(_r);
  d.q[i].copy(p < 0 ? _w : _r.copy(d.wq[p]).invert().multiply(_w));
}
/** a pose of somebody else's making, in place of one of these: it bends a solved doll (solve() after every bone that others hang on) */
export type Bend = (doll: Doll, t: number) => void;
/** a hand to that point of the person's own space (x is their left, y up, z ahead), the elbow out and down */
function hand(d: Doll, side: 'L' | 'R', x: number, y: number, z: number, out = 0.5, back = 0.25): void {
  const s = side === 'L' ? 1 : -1;
  d.reach('arm' + side, 'fore' + side, 'hand' + side, _p.set(x, y, z), _b.set(out * s, -1, -back));
}
/** Thumb then middle finger, the two articulated digits of a resident. */
const OPEN = [[0, 0, .07], [0, 1, .15], [2, 0, .14], [2, 1, .29]] as const;
/** Rotation of the palm in body space, with the resting grip opened to a slight cup. */
function openHand(d: Doll, side: 'L' | 'R', facing: Quaternion, cup: number, curl?: number): void {
  const rig = d.rig, id = rig.id;
  const hand = id['hand' + side], fore = id['fore' + side], twist = id['twist' + side];
  const palm = d.q[hand].copy(d.wq[fore]).invert().multiply(facing);
  // Pronation happens along the forearm. Turning only the hand pulled
  // opposite sides of the wrist through each other where the rings blend.
  // Share the shortest axial turn without moving the fingertips or load.
  _r.copy(palm).multiply(_w.copy(rig.localQ[hand]).invert());
  const spin = 2 * Math.atan2(_r.w < 0 ? -_r.y : _r.y, Math.abs(_r.w));
  d.q[fore].multiply(_r.setFromAxisAngle(Y, .22 * spin));
  palm.premultiply(_r.invert());
  d.q[twist].setFromAxisAngle(Y, .44 * spin);
  for (const [f, k, angle] of OPEN) {
    const i = rig.finger(side, f, k);
    const bend = curl && f ? k ? curl : .29 : angle * cup;
    d.q[i].copy(rig.localQ[i]).multiply(_r.setFromAxisAngle(X, -bend));
  }
}
/** The top palm wraps the opposite biceps. The other hand comes up
 * from underneath to support that elbow. Keep the forearms a sleeve
 * thickness apart even as the wearer leans to one side. */
function folded(d: Doll, side: 'L' | 'R', top: boolean): void {
  const { id, m } = d.rig, chest = d.wq[id.chest], s = side === 'L' ? 1 : -1;
  // Shoulder breadth changes with the build. The elbow span depends
  // instead on how far the forearm and fingers can reach across.
  const across = ((top ? .177 : .156) * m.H / 1.75 - m.sw) / m.upper;
  _p.set(s * across, top ? -.53 : -.833, top ? .848 : .554).applyQuaternion(chest);
  d.aim('arm' + side, 'fore' + side, _p.x, _p.y, _p.z);
  _p.set(-s, top ? .073 : -.066, top ? -.275 : .342).applyQuaternion(chest);
  d.aim('fore' + side, 'hand' + side, _p.x, _p.y, _p.z);
  if (top) basis(_p.set(-s, .125, -.255), _b.set(-s * .26, 0, 1), _w);
  else basis(_p.set(-s, .246, .008), _b.set(0, -1, .178), _w);
  openHand(d, side, _w.premultiply(chest), .75, top ? .84 : 1.06);
}
/** Thumb inside, heel of the palm forward, fingers a little back from it. */
function ward(d: Doll, side: 'L' | 'R', across: number, tilt: number, cup: number): void {
  const s = side === 'L' ? 1 : -1;
  _w.setFromAxisAngle(Z, across * s).multiply(_r.setFromAxisAngle(X, tilt)).multiply(_r.setFromAxisAngle(Y, Math.PI + s * .22));
  openHand(d, side, _w, cup);
}
/** All the weight on one leg: the hips go out over it and tilt, the other knee gives, the shoulders tilt back the other way. The foot that carries
 * stays; the idle one goes `step` ahead, a little out, and turns its toes out */
function lean(d: Doll, side: 'L' | 'R', by: number, step = 0): void {
  const { id } = d.rig, s = side === 'L' ? 1 : -1, was = (['L', 'R'] as const).map((k) => ({ k, at: d.wp[id['foot' + k]].clone(), q: d.wq[id['foot' + k]].clone() }));
  d.hips.x += 0.072 * s * by; d.hips.y -= 0.016 * by; d.q[id.hips].premultiply(_w.setFromAxisAngle(Z, 0.12 * s * by)); d.solve();
  for (const bone of ['spine', 'chest']) { const i = id[bone]; _w.copy(d.wq[i]).premultiply(_r.setFromAxisAngle(Z, -0.1 * s * by)); d.q[i].copy(_r.copy(d.wq[d.rig.parent[i]]).invert().multiply(_w)); d.solve(); }
  for (const { k, at, q } of was) {
    if (k !== side) { at.z += step * by; at.x -= 0.05 * s * by; q.premultiply(_w.setFromAxisAngle(Y, -0.38 * s * by)); }
    d.reach('thigh' + k, 'shin' + k, 'foot' + k, at, _b.set(k === side ? 0 : 0.25 * -s, 0, 1)); const f = id['foot' + k]; d.q[f].copy(_r.copy(d.wq[d.rig.parent[f]]).invert().multiply(q)); d.solve();
  }
}
/** both feet to places of their own (x to their left, y up, z ahead), the toes so far down: for whoever braces against something */
function feet(d: Doll, at: Readonly<Record<'L' | 'R', readonly [x: number, y: number, z: number, down: number]>>): void {
  const { id } = d.rig;
  for (const k of ['L', 'R'] as const) {
    const [x, y, z, down] = at[k], f = id['foot' + k], q = d.wq[f].clone().premultiply(_w.setFromAxisAngle(X, down)), rest = d.rig.restPos[f].y;
    d.reach('thigh' + k, 'shin' + k, 'foot' + k, _p.set(x, rest + y, z).clone(), _b.set(0.1 * (k === 'L' ? 1 : -1), 0, 1)); d.q[f].copy(_r.copy(d.wq[d.rig.parent[f]]).invert().multiply(q)); d.solve();
  }
}
/** turns one bone sideways, and all that hangs on it: over 0 is down to their right */
function roll(d: Doll, bone: string, by: number): void {
  const i = d.rig.id[bone], p = d.rig.parent[i]; _w.copy(d.wq[i]).premultiply(_r.setFromAxisAngle(Z, by)); d.q[i].copy(p < 0 ? _w : _r.copy(d.wq[p]).invert().multiply(_w));
}
/** Whoever stands has their weight on one leg, and now and then changes it; between the two they stand on both for a moment. Before carry().
 * Some poses have a stance of their own */
const STANDS: ReadonlySet<Pose> = new Set<Pose>(['pot', 'listen', 'up', 'fold', 'eat', 'waits', 'compress', 'wash', 'push', 'over', 'points', 'pressed', 'winds', 'startled', 'grips', 'shields', 'plays', 'sill', 'chats', 'sack', 'scolds', 'flings', 'scolds under', 'rakes', 'laughs', 'pastes', 'sweeps', 'smokes']);
export function stance(d: Doll, habit: number, t: number, pose: Pose | Bend | null): void {
  if (typeof pose === 'function' || (pose && STANDS.has(pose))) return;
  const w = Math.max(-1, Math.min(1, 2.6 * Math.sin(t * (0.19 + 0.1 * habit) + habit * 40))), much = 0.7 + 0.45 * ((habit * 5.1) % 1);
  if (Math.abs(w) > 0.02) lean(d, w > 0 ? 'L' : 'R', Math.abs(w) * much, 0.05 + 0.1 * ((habit * 11.7) % 1));
}
/** Nobody stands like a tailor's dummy: one shoulder is lower, the back a little round, the head pushed forward and to one side; and now and then
 * something catches the eye. `habit`: 0 to 1, whose it is. It comes before the pose, so that hands still end up where they should */
export function carry(d: Doll, habit: number, t: number, pose: Pose | Bend | null): void {
  // (an open hand looks stiff, and twice its size: fingers at rest are half closed)
  const shut = 0.5 + 0.3 * ((habit * 9.1) % 1);
  for (const k of ['L', 'R'] as const) { for (const [f, j, by] of [[2, 0, shut], [2, 1, shut * 1.5], [0, 0, 0.4], [0, 1, 0.3]] as const) d.q[d.rig.finger(k, f, j)].multiply(_r.setFromAxisAngle(X, -by)); d.q[d.rig.finger(k, 0, 0)].multiply(_r.setFromAxisAngle(Z, k === 'L' ? 0.36 : -0.36)); }
  if (pose === 'up') return;
  const side = habit < 0.5 ? 1 : -1, much = 0.4 + 0.6 * ((habit * 7.3) % 1), heavy = pose === 'bag' ? -1.6 : pose === 'umbrella' ? 0.6 : side, sits = pose === 'eat' || pose === 'plays' || pose === 'chats' || pose === 'waits' || pose === 'compress';
  if (!sits) { roll(d, 'spine', 0.035 * heavy * much); tip(d, 'chest', 0.035 + 0.06 * ((habit * 3.7) % 1)); d.solve(); }
  roll(d, 'clavL', -0.11 * heavy * much - 0.09); roll(d, 'clavR', -0.11 * heavy * much + 0.09); d.solve();
  // (a look aside lasts a second or two, and no two people's come together)
  const u = t * (0.11 + 0.07 * habit) + habit * 9, aside = Math.max(0, Math.sin(u * 2.1) * Math.sin(u * 0.83 + 1) - 0.25) * 1.2 * (Math.sin(u * 0.47) > 0 ? 1 : -1);
  tip(d, 'neck', 0.07 * much); d.solve(); tip(d, 'head', -0.04 * much, sits ? 0.4 * aside : 0.75 * aside); d.solve(); roll(d, 'head', 0.06 * side * much); d.solve();
}
/** The walk of the old, `old` 0 to 1 (body.ts: from 58 years on): the feet further apart and hardly off the floor, the knees never straight, the
 * weight brought over each foot before the other leaves, the eyes on the ground ahead. The back is bent already (animator.ts, stoop) */
function aged(d: Doll, old: number, over: number, ahead: number, feet: readonly { k: 'L' | 'R'; at: Vector3; q: Quaternion }[], tall: number): void {
  d.hips.x += 0.03 * old * over; d.hips.y -= 0.035 * old * tall; roll(d, 'hips', -0.06 * old * over); d.solve();
  for (const { k, at, q } of feet) {
    const s = k === 'L' ? 1 : -1, rest = d.rig.restPos[d.rig.id['foot' + k]].y, low = q.clone().slerp(d.rig.restQ[d.rig.id['foot' + k]], 0.55 * old);
    at.x += 0.025 * s * old; at.y = rest + (at.y - rest) * (1 - 0.5 * old); q.copy(low);
  }
  tip(d, 'neck', 0.05 * old, 0.1 * old * ahead); d.solve();
}
/** A walk that is seen from the front and from behind: each foot keeps to its own side (the hero's runs along a line, which in a coat looks like
 * crossed legs), the steps are a little shorter, the hips go over the leg that carries, and the shoulders turn against them. After the first solve */
export function gait(d: Doll, habit: number, old = 0): void {
  const { id } = d.rig, tall = d.rig.m.H / 1.7, wide = (0.075 + 0.02 * habit) * tall, feet = (['L', 'R'] as const).map((k) => ({ k, at: d.wp[id['foot' + k]].clone(), q: d.wq[id['foot' + k]].clone() }));
  const ahead = Math.max(-1, Math.min(1, (feet[0].at.z - feet[1].at.z) / (0.7 * tall))), high = feet[0].at.y - feet[1].at.y;
  const over = Math.max(-1, Math.min(1, -high / 0.08)), sway = 0.6 + 0.8 * ((habit * 3.3) % 1);
  d.hips.x += 0.036 * over * sway; d.hips.y -= 0.012; tip(d, 'hips', 0, -0.17 * ahead); d.solve();
  // (the hip of the leg that carries is the higher one, and the shoulder above it the lower)
  roll(d, 'hips', 0.105 * over * sway); d.solve(); roll(d, 'spine', -0.1 * over * sway); d.solve(); roll(d, 'chest', -0.085 * over * sway); d.solve();
  if (old > 0) aged(d, old, over, ahead, feet, tall);
  for (const { k, at, q } of feet) {
    const s = k === 'L' ? 1 : -1, own = (at.x - d.wp[id.hips].x) * s;
    if (own < wide) at.x += s * (wide - own);
    at.z *= 0.9;
    d.reach('thigh' + k, 'shin' + k, 'foot' + k, at, _b.set(0.12 * s, 0, 1)); const f = id['foot' + k]; d.q[f].copy(_r.copy(d.wq[d.rig.parent[f]]).invert().multiply(q)); d.solve();
  }
  tip(d, 'spine', 0.04 + 0.05 * habit, 0.14 * ahead); d.solve(); tip(d, 'chest', 0.02, 0.24 * ahead); d.solve(); tip(d, 'neck', -0.02, -0.2 * ahead); d.solve();
  // (the arms swing from the shoulder against the legs, one more than the other, and the elbow never is straight: bent more in front than behind)
  const wideArm = 0.17 + 0.12 * ((habit * 5.9) % 1), much = (0.75 + 0.6 * ((habit * 2.7) % 1)) * (1 - 0.55 * old);
  for (const k of ['L', 'R'] as const) {
    const go = (k === 'L' ? -ahead : ahead) * much * ((k === 'L') === habit < 0.5 ? 1 : 0.6), fore = 0.32 + 0.45 * Math.max(0, go) + 0.12 * habit;
    d.arm(k, [wideArm, -1, 0.5 * go - 0.06], [-0.1, -1, 0.62 * go + fore]);
  }
  d.solve();
}
const ease = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** 0 to 1 and back within `every` seconds: up between a and b, down between c and e (parts of it) */
const lift = (t: number, every: number, a: number, b: number, c: number, e: number): number => { const u = (t / every) % 1; return ease((u - a) / (b - a)) * (1 - ease((u - c) / (e - c))); };

/** The floor moves: they give in the knees, their weight goes from side to side and the arms fly out for something to hold. `much`: 0 to 1, now */
export function reels(much: () => number, seed = 0): Bend {
  return (d, t) => {
    const k = much(), u = t * 3.1 + seed, over = Math.sin(u) * (0.7 + 0.3 * Math.sin(u * 0.37)), ahead = Math.sin(u * 0.71 + 1);
    d.hips.y -= 0.09 * k; d.hips.x += 0.07 * k * over; d.solve(); roll(d, 'spine', -0.26 * k * over); tip(d, 'spine', 0.12 * k + 0.16 * k * ahead); d.solve(); roll(d, 'chest', -0.12 * k * over); d.solve(); roll(d, 'head', 0.2 * k * over); d.solve();
    for (const [side, w] of [['L', 1], ['R', -1]] as const) { const up = Math.min(1, k * (0.75 + 0.35 * w * over)); d.arm(side, [0.3 + 1.1 * up, -1 + 0.75 * up, 0.25 * k * (1 + ahead)], [0.3 + 0.7 * up, -1 + 0.95 * up, 0.35 + 0.3 * k]); }
    d.solve();
  };
}
/** Rest on the thigh just short of the kneecap, fingers falling over
 * the edge. Follow the leg, whatever the height of this bench. */
function onKnee(d: Doll, side: 'L' | 'R', slide: number): void {
  const { id, m } = d.rig, knee = d.wp[id['shin' + side]], hip = d.wp[id['thigh' + side]];
  const sign = side === 'L' ? 1 : -1, at = .78 + .066 * slide;
  const x = hip.x + at * (knee.x - hip.x), z = hip.z + at * (knee.z - hip.z);
  hand(d, side, x + sign * .008, hip.y + at * (knee.y - hip.y) + .097 * m.H / 1.7, z, .52, .5);
  openHand(d, side, basis(_p.set(-sign * .17, -.085, 1), _b.set(.18 * sign, 1, 0), _w), 1.35);
}

/** bends a solved doll. `t`: seconds of their own */
export function bend(d: Doll, pose: Pose, t: number, habit = 0): void {
  const { rig } = d, s = Math.sin, tall = (rig.m.H + rig.m.sole) / 1.7;
  switch (pose) {
    case 'offers': {
      // Study the skin, present the unbruised side, let the customer
      // judge it. The elbow carries the reach. The wrist rolls last.
      const u = offerTime(t, habit);
      const show = lift(u, 1, .18, .33, .66, .79);
      const turn = lift(u, 1, .27, .39, .54, .71);
      const ask = lift(u, 1, .46, .55, .62, .75);
      const liftUp = .07 * show + .11 * turn;
      tip(d, 'spine', .042 + .063 * show); d.solve();
      tip(d, 'chest', .052 - .062 * turn, .092 * show); d.solve();
      tip(d, 'head', .265 * (1 - show) + .052 * ask, -.14 * (1 - show)); d.solve();
      hand(d, 'R', (-.088 - .055 * show) * tall, (1.08 + liftUp + .012 * s(t * 3.1)) * tall,
        (.25 + .219 * show) * tall, .47);
      const palm = basis(_p.set(.45 - .48 * show, .25 - .23 * show, 1), _b.set(-.29 + .46 * turn, -1, 0), _w);
      openHand(d, 'R', palm, 1);
      // Seat the rind on the palm. Oppose the thumb to the middle
      // and ring fingers and let the little finger fall a little clear.
      const thumb = rig.finger('R', 0, 0);
      basis(_p.set(-.5, .71, -.529), _b.set(-.66, .14, .71), d.q[thumb]);
      basis(_p.set(-.004 + .014 * turn, .97, -.064), _b.set(-.88, .09, .46), _w);
      d.q[rig.finger('R', 0, 1)].copy(d.q[thumb]).invert().multiply(_w);
      for (let k = 0; k < 2; k++) {
        const j = rig.finger('R', 2, k);
        d.q[j].copy(rig.localQ[j]).multiply(_r.setFromAxisAngle(X, k ? -1.06 : -.60));
      }
      // An open hand by the belt lifts with the price.
      hand(d, 'L', (.151 + .035 * ask) * tall, (.95 + .161 * ask) * tall, (.18 + .134 * ask) * tall, .84);
      openHand(d, 'L', basis(_p.set(-.6 + .31 * ask, -.62 + .58 * ask, .72), _b.set(.8, -.27 - .5 * ask, 0), _w), 1.5);
      inspect(d, 1 - lift(u, 1, .154, .206, .755, .829));
      return;
    }
    case 'compress': case 'waits': {
      const shift = offEye(t, habit);
      tip(d, 'spine', .13 + .052 * shift); d.solve();
      tip(d, 'chest', .079 + .014 * s(1.7 * t)); d.solve();
      tip(d, 'neck', pose === 'compress' ? .035 + .09 * shift : .16 - .19 * shift); d.solve();
      tip(d, 'head', -.05 * shift, .07 * s(.54 * t)); d.solve();
      onKnee(d, 'L', .3 * shift);
      if (pose === 'waits') { onKnee(d, 'R', shift); return; }
      // Settle his weight against the towel, then lift it away and
      // see how the fish is doing. Work back from the sore eye so he
      // can still turn his head when somebody enters.
      roll(d, 'head', .08 * (1 - shift)); d.solve();
      const { id, m } = rig, head = d.wq[id.head];
      basis(_p.set(.28 + .23 * shift, 1, .04 + .21 * shift), _b.set(-.22, 0, 1), _w).premultiply(head);
      _p.set(-.013 - .024 * shift, -.006 - .118 * shift, .023 + .153 * shift)
        .multiplyScalar(m.hk).applyQuaternion(head).add(d.wp[id.eyeR]);
      _p.sub(_b.copy(PAD).multiplyScalar(m.hand / .189).applyQuaternion(_w));
      hand(d, 'R', _p.x, _p.y, _p.z, .62, .12);
      openHand(d, 'R', _w, .65);
      inspect(d, shift);
      return;
    }
    case 'eat': case 'bowl': {
      // from the bowl to the mouth, chewing, and now and then a rest
      const sits = pose === 'eat', bite = lift(t, 3.4, 0.12, 0.3, 0.42, 0.62), low = sits ? 0.2 + 0.09 * bite : 0.05 + 0.05 * bite;
      tip(d, 'spine', low); d.solve(); tip(d, 'chest', low * 0.6); d.solve(); tip(d, 'neck', 0.14 + 0.1 * bite); d.solve(); tip(d, 'head', 0.12 + 0.02 * s(t * 9) * (1 - bite), 0.05 * s(t * 0.31)); d.solve();
      const mouth = d.wp[rig.id.head], my = mouth.y + 0.005, mz = mouth.z + 0.15, by = sits ? 0.86 : my - 0.34, bz = sits ? 0.4 : mz + 0.08;
      hand(d, 'L', 0.09, by, bz); hand(d, 'R', -0.07 - 0.05 * bite, by + 0.1 + (my - 0.14 - by - 0.1) * bite, bz - 0.06 + (mz + 0.07 - bz + 0.06) * bite, 0.55);
      return;
    }
    // on a stool: a stretch of telling, both forearms on the thighs and one hand up with the words; then back, the hands in the lap, and a nod
    case 'chats': {
      const tells = lift(t, 11.3, 0.04, 0.12, 0.52, 0.62), word = tells * lift(t, 2.9, 0.05, 0.25, 0.5, 0.75), nod = (1 - tells) * lift(t, 2.3, 0.2, 0.32, 0.36, 0.55), { id } = rig;
      tip(d, 'spine', 0.05 + 0.24 * tells, 0.05 * s(t * 0.6)); d.solve(); tip(d, 'chest', 0.05 + 0.14 * tells, 0.12 * word); d.solve(); tip(d, 'neck', 0.02 - 0.14 * tells); d.solve(); tip(d, 'head', 0.12 * nod - 0.1 * tells + 0.05 * s(t * 5.3) * word, 0.16 * s(t * 0.43)); d.solve();
      const kl = d.wp[id.shinL], kr = d.wp[id.shinR], hip = d.wp[id.hips], at = (k: Vector3, along: number, up: number, x: number): [number, number, number] => [k.x * along + x, hip.y + (k.y - hip.y) * along + up, hip.z + (k.z - hip.z) * along];
      const mix = (a: readonly number[], b: readonly number[], k: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      const lapL = at(kl, 0.62, 0.11, -0.03), lapR = at(kr, 0.62, 0.11, 0.03), l = mix(lapL, at(kl, 1, 0.1, 0), tells), r = mix(mix(lapR, at(kr, 1, 0.1, 0), tells), [kr.x * 0.6 + 0.05 * s(t * 3.7), hip.y + (0.44 + 0.05 * s(t * 4.9)) * tall, kr.z + 0.06], word);
      hand(d, 'L', ...l, 0.6); hand(d, 'R', ...r, 0.6); return;
    }
    // the sack lies between neck and shoulder: all of them leans out from under it, the head too, and the free arm swings wide
    case 'sack': {
      const { id } = rig, apart = d.wp[id.footL].z - d.wp[id.footR].z, step = Math.max(-1, Math.min(1, apart / (0.5 * tall))); if (Math.abs(step) < 0.16) lean(d, 'R', 0.5, 0.06);
      roll(d, 'spine', -0.1); d.solve(); tip(d, 'spine', 0.12); d.solve(); roll(d, 'chest', -0.05); d.solve(); roll(d, 'clavR', -0.16); d.solve(); roll(d, 'neck', -0.16); tip(d, 'neck', 0.06, 0.12); d.solve(); roll(d, 'head', -0.1); d.solve();
      const h = d.wp[id.armR]; hand(d, 'R', h.x - 0.06, h.y + 0.13 * tall, h.z + 0.27 * tall, 0.75, -0.3); d.arm('L', [0.42, -1, 0.1 - 0.4 * step], [0.3, -1, 0.32 - 0.35 * step]); return;
    }
    // a hand beside the mouth and the chest behind it, twice; then that hand shows what he means, and he looks who comes
    case 'calls': {
      const u = t % 9.7, shout = Math.max(ease(u / 0.35) * (1 - ease((u - 1.35) / 0.35)), ease((u - 1.95) / 0.3) * (1 - ease((u - 3.5) / 0.45))), shows = ease((u - 3.9) / 0.5) * (1 - ease((u - 6.1) / 0.6)), beat = s(u * 7.4) * shout;
      tip(d, 'spine', -0.03 - 0.05 * shout + 0.09 * shows); d.solve(); tip(d, 'chest', -0.1 * shout + 0.05 * shows, 0.22 * s(t * 0.37) * shout - 0.14 * shows); d.solve(); tip(d, 'neck', -0.05 * shout); d.solve(); tip(d, 'head', -0.12 * shout + 0.03 * beat + 0.1 * shows, 0.35 * s(t * 0.41) * (1 - shows)); d.solve();
      // Keep the hand up between the two calls. The pause is long
      // enough to take a breath but too short to lower it to the hip.
      const rest = d.wp[rig.id.hips], h = d.wp[rig.id.head];
      const reach = Math.max(shout, ease((u - .91) / .44) * (1 - ease((u - 2.24) / .40)) * .64);
      const idle = 1 - reach - shows, arc = reach * (1 - reach);
      hand(d, 'R',
        (rest.x - .177 * tall) * idle + (h.x - .12 * tall) * reach + (-.2 + .24 * s(u * 1.9)) * shows,
        (rest.y + .021) * idle + (h.y - .108 * tall) * reach + 1.02 * tall * shows,
        (rest.z + .122 * tall) * idle + (h.z + .127 * tall) * reach + .52 * shows + .45 * arc, .84 - .34 * reach, .25 - .66 * reach);
      // Cup the hand beside the mouth. Turn the open palm to the goods
      // on the way down. Keep both wrists outside the apron as he rests.
      basis(_p.set(.34, -.53, .78), _b.set(-.74, -.61, -.06), _w);
      if (reach) _w.slerp(basis(_p.set(.18, .98, -.08), _b.set(-1, .04, .35), _r), reach);
      if (shows) _w.slerp(basis(_p.set(.29, -.14, 1), _b.set(-.12, -1, -.12), _r), shows);
      openHand(d, 'R', _w, 1.25 + .54 * reach);
      hand(d, 'L', rest.x + .214 * tall, rest.y + .033 * shout, rest.z + (.087 + .04 * shows) * tall, 1.2, .7);
      basis(_p.set(-.40, -.81, .59), _b.set(.88, -.18, .48), _w);
      openHand(d, 'L', _w, 1.6);
      return;
    }
    // held up: so much. Then flat across: no. Then both hands open: take it or leave it. And the arms folded until the other one speaks
    case 'haggles': {
      const u = t % 10.4, on = (a: number, b: number): number => ease((u - a) / 0.32) * (1 - ease((u - b) / 0.42)), price = on(0.3, 2.4), no = on(2.7, 4.3), open = on(4.6, 6.3), wait = Math.max(0, 1 - price - no - open);
      tip(d, 'spine', 0.09 * price + 0.03 * no - 0.05 * open); d.solve(); tip(d, 'chest', 0.05 * price, 0.14 * price - 0.1 * no); d.solve(); tip(d, 'neck', 0.06 * price - 0.04 * open); d.solve(); tip(d, 'head', 0.04 * price - 0.06 * open + 0.03 * s(t * 1.1) * wait, 0.24 * s(u * 8.5) * no + 0.1 * s(t * 0.5) * wait); d.solve(); roll(d, 'head', -0.12 * open); d.solve();
      const cut = 0.17 * s(u * 6.2), R = [[-0.15, 1.2 + 0.025 * s(u * 9), 0.37], [-0.08 + cut, 1.02, 0.4], [-0.33, 1.03, 0.3], [0.12, 1.08, 0.21]], L = [[0.19, 0.95, 0.03], [0.19, 0.95, 0.03], [0.33, 1.03, 0.3], [-0.13, 1.13, 0.18]], w = [price, no, open, wait];
      const of = (P: number[][]): [number, number, number] => { const all = w[0] + w[1] + w[2] + w[3], o = [0, 0, 0]; P.forEach((p, i) => { for (let k = 0; k < 3; k++) o[k] += p[k] * w[i] / all; }); return [o[0], o[1] * tall, o[2]]; };
      const l = of(L), r = of(R), near = Math.max(0, 0.18 - Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2])) * (1 - wait); hand(d, 'L', l[0], l[1], l[2], 0.9); hand(d, 'R', r[0], r[1], r[2] + near, 0.9); return;
    }
    // (the arms are the walk's: only one of them goes to the back)
    case 'old': { const y = d.wp[rig.id.hips].y; hand(d, 'L', 0.06, y + 0.1 * tall, d.wp[rig.id.hips].z - 0.15, 1, 1.1); tip(d, 'head', 0.03 * s(t * 0.7), 0.2 * s(t * 0.29)); return; }
    // at a table for four: one hand rests by their tiles, the other takes one from the middle, looks at it and puts it down
    case 'plays': {
      const out = lift(t, 5.2, 0.1, 0.2, 0.24, 0.34), sees = lift(t, 5.2, 0.3, 0.4, 0.56, 0.66);
      tip(d, 'spine', 0.14 + 0.16 * out); d.solve(); tip(d, 'chest', 0.08 + 0.06 * out); d.solve(); tip(d, 'neck', 0.1 + 0.1 * sees); d.solve(); tip(d, 'head', 0.1 + 0.12 * sees, 0.2 * s(t * 0.37) * (1 - sees)); d.solve();
      hand(d, 'L', 0.13, 0.83, 0.38, 0.6); hand(d, 'R', -0.12 + 0.08 * out, 0.83 + 0.1 * sees + 0.03 * out, 0.38 + 0.2 * out - 0.05 * sees, 0.6); return;
    }
    // at an open window: both forearms on the sill, 0.95 m up and from 0 to 0.13 m ahead of them, and all of them leans on it
    case 'sill': {
      const low = Math.max(0, d.wp[rig.id.armL].y - 1.22);
      d.hips.y -= Math.min(0.12, low * 0.5); d.hips.z -= 0.02; d.solve(); tip(d, 'spine', 0.2 + low * 0.7, 0.06 * s(t * 0.4)); d.solve(); tip(d, 'chest', 0.16 + low * 0.4); d.solve(); tip(d, 'neck', -0.14); d.solve(); tip(d, 'head', -0.02, 0.35 * s(t * 0.33)); d.solve();
      hand(d, 'L', -0.06, 1.0, 0.13, 1, -0.2); hand(d, 'R', 0.07, 1.035, 0.09, 1, -0.2); return;
    }
    // a cup before the chest, the other hand under that elbow
    case 'cup': {
      const sip = lift(t, 7, 0.3, 0.42, 0.55, 0.68), up = 0.68 * tall;
      tip(d, 'head', 0.06 - 0.1 * sip, 0.3 * s(t * 0.31)); d.solve(); hand(d, 'R', -0.07, up + 0.02 + 0.2 * tall * sip, 0.27 - 0.06 * sip, 0.45); hand(d, 'L', -0.12, 0.6 * tall, 0.17, 0.6); return;
    }
    // one arm on a rail 1.02 m up and 0.28 m ahead, the weight on that side; the other hand at the hip
    case 'rail':
      tip(d, 'spine', 0.12, -0.12); d.solve(); roll(d, 'spine', -0.06); d.solve(); tip(d, 'head', 0.08, 0.4 * s(t * 0.3)); d.solve();
      hand(d, 'R', -0.16, 1.05, 0.29, 0.8, 0.2); hand(d, 'L', 0.17 * tall, 0.58 * tall, 0.03, 1, 1); return;
    // behind a cart: both hands on its bar, all the weight forward
    case 'push': {
      const heave = 0.5 + 0.5 * s(t * 1.7);
      d.hips.y -= 0.1 * tall; d.hips.z += 0.08 + 0.02 * heave; d.solve(); roll(d, 'hips', -0.07); d.solve();
      feet(d, { L: [0.14, 0, 0.36 * tall, 0], R: [-0.13, 0.05, -0.46 * tall, 0.55] });
      tip(d, 'spine', 0.4 + 0.04 * heave, 0.08); d.solve(); tip(d, 'chest', 0.16, 0.06); d.solve(); roll(d, 'chest', 0.08); d.solve(); tip(d, 'neck', -0.2); d.solve(); tip(d, 'head', -0.14, 0.3); d.solve();
      hand(d, 'L', 0.24, 0.95 * tall, 0.62, 0.7); hand(d, 'R', -0.24, 0.95 * tall, 0.58, 0.7); return;
    }
    case 'proud':
      roll(d, 'spine', 0.07); d.solve(); tip(d, 'spine', -0.05); d.solve(); tip(d, 'chest', -0.05, 0.1); d.solve(); tip(d, 'neck', -0.12, 0.22); d.solve(); tip(d, 'head', -0.12, 0.42 + 0.08 * s(t * 0.4)); d.solve();
      d.arm('L', [0.4, -1, 0.05 + 0.02 * s(t * 1.9)], [0.3, -1, 0.3 + 0.02 * s(t * 1.9)]); hand(d, 'R', -0.03, 0.96 * tall, -0.17, 0.9, 1); return;
    // at the counter, choosing: a gentle lean from the hips (14 degrees), eyes on the goods, one hand near them that turns over this and that, the other on the edge
    case 'over': {
      const u = t % 6.7, pick = ease((u - 0.8) / 0.7) * (1 - ease((u - 4.6) / 0.8)), side = 0.07 * s(t * 0.9) * pick;
      lean(d, 'L', 0.7, 0.14); d.hips.z += 0.03; d.solve(); tip(d, 'spine', 0.13 + 0.03 * pick, 0.06); d.solve(); tip(d, 'chest', 0.09 + 0.02 * pick, 0.06); d.solve(); tip(d, 'neck', 0.16); d.solve(); tip(d, 'head', 0.14 - 0.05 * pick, 0.12 * s(t * 0.4)); d.solve();
      hand(d, 'L', 0.21, 0.93 * tall, 0.3, 0.8); hand(d, 'R', -0.15 + side, (0.98 + 0.05 * pick) * tall, 0.26 + 0.17 * pick, 0.6); return;
    }
    case 'leads': roll(d, 'spine', -0.07); d.solve(); tip(d, 'chest', 0.07, 0.1); d.solve(); tip(d, 'neck', 0.06, 0.2); d.solve(); tip(d, 'head', 0.16, 0.35 + 0.1 * s(t * 0.6)); d.solve(); hand(d, 'L', 0.26, 0.66 * tall, 0.07 + 0.03 * s(t * 3), 0.4); return;
    case 'led': roll(d, 'spine', 0.08); d.solve(); tip(d, 'neck', -0.14, -0.25); d.solve(); tip(d, 'head', -0.2, -0.4 + 0.2 * s(t * 0.5)); d.solve(); hand(d, 'R', -0.21, 0.66, 0.07 + 0.03 * s(t * 3), 0.6); return;
    // the pole lies on the right shoulder and is held in front; the other arm swings wide against its weight
    case 'pole':
      roll(d, 'spine', .09); d.solve(); tip(d, 'spine', .12); d.solve(); tip(d, 'neck', .02, .12); d.solve(); roll(d, 'head', .14); d.solve();
      steadyPole(d); d.arm('L', [.55, -1, .1 + .12 * s(t * 5)], [.5, -1, .25 + .12 * s(t * 5)]); return;
    case 'tells': {
      const say = 0.6 + 0.4 * s(t * 2.1);
      tip(d, 'chest', 0.02, -0.2); d.solve(); tip(d, 'neck', 0, -0.3); d.solve(); tip(d, 'head', 0.03 * s(t * 3.1), -0.45); d.solve(); roll(d, 'head', -0.08); d.solve();
      hand(d, 'R', -0.2, (1.0 + 0.14 * say) * tall, 0.34, 0.7); return;
    }
    case 'hears': tip(d, 'chest', 0.05, 0.15); d.solve(); tip(d, 'neck', 0.04, 0.3); d.solve(); tip(d, 'head', 0.08 + 0.05 * s(t * 1.3), 0.42); d.solve(); roll(d, 'head', 0.12); d.solve(); hand(d, 'L', 0.03, 0.96 * tall, -0.17, 0.7, 1); return;
    // flat out, the head up, the elbows wide
    // flat out: long leaps, the heel behind thrown up, the elbows bent and swung against the legs, the chin up
    // (a grown-up the same way, with less of a leap)
    case 'flees': case 'child runs': {
      const { id } = d.rig, L = d.wp[id.footL], R = d.wp[id.footR], go = Math.max(-1, Math.min(1, (L.z - R.z) / (0.5 * tall))), rest = d.rig.restPos[id.footL].y, far = pose === 'flees' ? 0.8 : 1;
      const foot = (k: 1 | -1, y: number): readonly [number, number, number, number] => [0.06 * k * tall, 1.3 * Math.max(0, y - rest) + (0.05 + (go * k < 0 ? 0.24 : 0.07) * Math.abs(go)) * tall, (go * k > 0 ? 0.36 : 0.44) * far * go * k * tall, go * k < 0 ? -1.15 * go * k : -0.25 * go * k], l = foot(1, L.y), r = foot(-1, R.y);
      d.hips.y += 0.04 * tall * Math.abs(go); d.solve(); feet(d, { L: l, R: r });
      tip(d, 'spine', 0.2, -0.12 * go); d.solve(); tip(d, 'chest', 0.06, -0.16 * go); d.solve(); tip(d, 'neck', -0.16, 0.16 * go); d.solve(); tip(d, 'head', -0.2, 0.12 * go); d.solve();
      d.arm('L', [0.35, -0.8, -0.85 * go - 0.1], [-0.15, 0.25 - 0.45 * go, 0.9]); d.arm('R', [0.35, -0.8, 0.85 * go - 0.1], [-0.15, 0.25 + 0.45 * go, 0.9]); return;
    }
    // something light and dear hangs from the left hand, held a little away from the leg
    case 'cage': d.arm('L', [0.4, -1, 0.05 + 0.02 * s(t * 1.9)], [0.3, -1, 0.3 + 0.02 * s(t * 1.9)]); return;
    // a crate on the forearms, held against the belly: the back leans away from it
    case 'cart': tip(d, 'spine', 0.24); d.solve(); tip(d, 'chest', 0.1); d.solve(); tip(d, 'neck', -0.14); d.solve(); tip(d, 'head', -0.1, 0.18 * s(t * 0.4)); d.solve(); hand(d, 'L', 0.21, 0.97, 0.6, 0.6); hand(d, 'R', -0.21, 0.97, 0.6, 0.6); return;
    case 'crate': tip(d, 'spine', -0.06); d.solve(); tip(d, 'chest', -0.03); d.solve(); tip(d, 'neck', 0.12); d.solve(); hand(d, 'L', 0.2, 0.81 * tall, 0.3, 0.5, 0.6); hand(d, 'R', -0.2, 0.81 * tall, 0.3, 0.5, 0.6); return;
    // back against a wall, as far as it goes: the shoulders up, both hands before the chest, the head drawn in
    case 'pressed': {
      const breath = s(t * 1.7) * 0.012, id = rig.id; d.hips.z -= 0.07; d.hips.y -= 0.02 * tall; d.solve(); tip(d, 'spine', -0.09); d.solve(); tip(d, 'chest', 0.05 + breath); d.solve(); roll(d, 'clavL', 0.16); roll(d, 'clavR', -0.16); d.solve(); tip(d, 'neck', 0.12); d.solve(); tip(d, 'head', -0.1, 0.08 * s(t * 0.5)); d.solve();
      const y = d.wp[id.chest].y; hand(d, 'L', 0.05, y + 0.02 + breath, 0.2, 0.7); hand(d, 'R', -0.03, y - 0.03 + breath, 0.23, 0.7); return;
    }
    // arms thrown up before the face, the palms out, the back away from it, one foot behind
    case 'startled': {
      const shake = 0.012 * s(t * 11); d.hips.z -= 0.05; d.hips.y -= 0.05 * tall; d.solve(); feet(d, { L: [0.12, 0, 0.07, 0], R: [-0.13, 0, -0.13 * tall, 0.1] });
      tip(d, 'spine', -0.16, -0.08); d.solve(); tip(d, 'chest', -0.06, -0.1); d.solve(); roll(d, 'clavL', 0.22); roll(d, 'clavR', -0.22); d.solve(); tip(d, 'neck', 0.1, 0.1); d.solve(); tip(d, 'head', 0.06, 0.14); d.solve();
      // The left arm pushes the danger away. The right shields the temple.
      const h = d.wp[rig.id.head], face = d.wq[rig.id.head];
      _p.set(.198, -.112 + shake, .296).multiplyScalar(rig.m.hk).applyQuaternion(face).add(h);
      hand(d, 'L', _p.x, _p.y, _p.z, .53, -.15);
      ward(d, 'L', .21 - 2 * shake, -.11, .3 + 8 * shake);
      _p.set(-.158, -.04 - shake, .227).multiplyScalar(rig.m.hk).applyQuaternion(face).add(h);
      hand(d, 'R', _p.x, _p.y, _p.z, .67, -.09);
      ward(d, 'R', .48 + 3 * shake, -.18, .45 - 8 * shake);
      return;
    }
    // one hand before the mouth, the other arm across the belly
    case 'gasps': {
      tip(d, 'spine', -0.04); d.solve(); tip(d, 'neck', 0.05); d.solve(); tip(d, 'head', 0.04 + 0.02 * s(t * 0.9), 0.06 * s(t * 0.4)); d.solve();
      // The hand covers the mouth even when looking over a shoulder.
      // Place the knuckles in head space, then solve back to the wrist.
      // Leaving the wrist at the lips sent the fingers through the eyes.
      const { id } = rig, head = d.wq[id.head], knuckle = rig.finger('R', 2, 0);
      const breath = .5 + .5 * s(3.7 * t);
      _w.copy(head).multiply(_r.setFromAxisAngle(Z, -1.05)).multiply(_r.setFromAxisAngle(X, .17));
      _p.set(-.022, -.046 - .003 * breath, .133 + .003 * breath).multiplyScalar(rig.m.hk).applyQuaternion(head).add(d.wp[id.head]);
      _p.sub(_b.copy(rig.localPos[knuckle]).applyQuaternion(_w));
      hand(d, 'R', _p.x, _p.y, _p.z, .64, .07);
      openHand(d, 'R', _w, 1);
      hand(d, 'L', -.08, 1.02 * tall, .19, .8); return;
    }
    // the neck long, the arms forgotten
    case 'stares': tip(d, 'spine', 0.05); d.solve(); tip(d, 'neck', 0.12); d.solve(); tip(d, 'head', -0.12, 0.05 * s(t * 0.5)); d.solve(); d.arm('L', [0.2, -1, 0.04], [0.06, -1, 0.3 + 0.02 * s(t)]); d.arm('R', [0.17, -1, -0.02], [0.05, -1, 0.2]); return;
    // both hands on the edge of the stall, half behind it
    case 'grips': d.hips.y -= 0.035 * tall; d.hips.z -= 0.04; d.solve(); feet(d, { L: [0.14, 0, 0.08, 0], R: [-0.14, 0, -0.16, 0.1] }); tip(d, 'spine', 0.15); d.solve(); tip(d, 'chest', 0.05); d.solve(); roll(d, 'clavL', 0.2); roll(d, 'clavR', -0.2); d.solve(); tip(d, 'neck', -0.06); d.solve(); tip(d, 'head', -0.16, 0.05 * s(t * 0.6)); d.solve(); hand(d, 'L', 0.27, 0.93 * tall, 0.4, 0.9); hand(d, 'R', -0.25, 0.93 * tall, 0.4, 0.9); return;
    // an arm round the child at their left side, the other hand held out against whatever comes
    case 'shields':
      tip(d, 'spine', 0.08, 0.3); d.solve(); roll(d, 'spine', -0.08); d.solve(); tip(d, 'chest', 0.04, 0.15); d.solve(); tip(d, 'neck', 0.02, -0.3); d.solve();
      hand(d, 'L', .3, .78 * tall, .24, .9); hand(d, 'R', -.12, 1.17 * tall, .43 * tall, .68);
      ward(d, 'R', .17, -.14, .45 + .13 * s(3.1 * t)); return;
    // winding a hose: bent a little, hand over hand round a coil that hangs before the belly
    case 'winds': {
      const a = t * 3.1; tip(d, 'spine', 0.24); d.solve(); tip(d, 'chest', 0.14, 0.06 * s(a)); d.solve(); tip(d, 'neck', 0.12); d.solve(); tip(d, 'head', 0.08); d.solve();
      hand(d, 'L', 0.16, 0.92 * tall, 0.36, 0.7); hand(d, 'R', -0.12 + 0.13 * s(a), (0.94 + 0.12 * Math.cos(a)) * tall, 0.38, 0.8); return;
    }
    // bent over what is on the counter: one hand on its edge, the other stirs
    case 'pot':
      lean(d, 'R', 0.7, 0.14); tip(d, 'spine', 0.26); d.solve(); tip(d, 'chest', 0.2); d.solve(); tip(d, 'neck', 0.16); d.solve(); tip(d, 'head', 0.1, 0.12 * s(t * 0.4)); d.solve();
      hand(d, 'L', 0.24, 0.95 * tall, 0.42, 0.8); hand(d, 'R', -0.06 + 0.06 * s(t * 2.6), 1.03 * tall, 0.46 + 0.05 * Math.cos(t * 2.6), 0.7); return;
    // on a low stool over a tub, both hands in it
    case 'wash': {
      const rub = s(t * 5.2) * (0.4 + 0.6 * lift(t, 6.1, 0, 0.1, 0.6, 0.75));
      tip(d, 'spine', 0.42); d.solve(); tip(d, 'chest', 0.28); d.solve(); tip(d, 'neck', 0.08); d.solve(); tip(d, 'head', 0.06, 0.1 * s(t * 0.33)); d.solve();
      hand(d, 'L', 0.09, 0.3, 0.6 + 0.05 * rub, 0.5); hand(d, 'R', -0.07, 0.31, 0.6 - 0.05 * rub, 0.5); return;
    }
    case 'fan': {
      const beat = s(t * 7.5) * (0.35 + 0.65 * lift(t, 7.3, 0, 0.1, 0.7, 0.85));
      tip(d, 'neck', -0.05, 0.1); d.solve(); tip(d, 'head', -0.06, 0.25 * s(t * 0.45)); d.solve(); hand(d, 'R', -0.1 + 0.05 * beat, 1.2 * tall, 0.27, 0.8); hand(d, 'L', 0.185, 0.97 * tall, -0.03, 1.4, 0.7); return;
    }
    // (the wrist against the hip bone, the elbow out)
    case 'hip': roll(d, 'spine', -0.05); d.solve(); tip(d, 'head', 0.02, -0.4 + 0.25 * s(t * 0.37)); d.solve(); hand(d, 'L', 0.185, 0.97 * tall, -0.03, 1.4, 0.7); return;
    case 'behind': tip(d, 'spine', 0.05); d.solve(); tip(d, 'chest', 0.06); d.solve(); tip(d, 'neck', 0.05); d.solve(); tip(d, 'head', -0.06, 0.4 * s(t * 0.33)); d.solve(); hand(d, 'L', 0.03, 0.93 * tall, -0.19, 0.8, 1); hand(d, 'R', -0.02, 0.97 * tall, -0.2, 0.8, 1); return;
    case 'shades': tip(d, 'chest', -0.04); d.solve(); tip(d, 'neck', -0.06, 0.12); d.solve(); tip(d, 'head', -0.04, 0.2 + 0.1 * s(t * 0.4)); d.solve(); { const h = d.wp[rig.id.head]; hand(d, 'R', h.x - 0.07, h.y + 0.1, h.z + 0.12, 1.1, 0.1); } return;
    case 'points': {
      const far = 0.5 + 0.5 * s(t * 1.1);
      lean(d, 'L', 1, 0.16); tip(d, 'spine', 0.2, 0.1); d.solve(); tip(d, 'chest', 0.1, 0.1); d.solve(); tip(d, 'neck', 0.02); d.solve();
      hand(d, 'R', -0.12, (1.08 + 0.03 * far) * tall, 0.58, 0.5); hand(d, 'L', 0.185, 0.97 * tall, -0.02, 1.4, 0.7); return;
    }
    case 'scolds': {
      // (three or four short jabs, then the finger stays up for a moment)
      const u = t % 3.1, on = ease(u / 0.2) * (1 - ease((u - 1.9) / 0.4)), jab = Math.max(0, s(u * 9.5)) * on;
      lean(d, 'L', 0.9, 0.2); tip(d, 'spine', 0.13 + 0.03 * jab, 0.1); d.solve(); tip(d, 'chest', 0.07, 0.12 + 0.06 * jab); d.solve(); tip(d, 'neck', 0.05); d.solve(); tip(d, 'head', -0.14 + 0.07 * jab, -0.16 + 0.05 * s(t * 5.3)); d.solve();
      hand(d, 'R', -0.1, (1.3 - 0.06 * jab) * tall, 0.36 + 0.13 * jab, 0.7); hand(d, 'L', 0.185, 0.97 * tall, -0.03, 1.4, 0.7); return;
    }
    case 'rakes': {
      // (out slowly, back a little quicker, and a rest between two strokes)
      const u = t % 5.2, out = ease(u / 1.7) * (1 - ease((u - 2.1) / 1.3)), go = 0.17 * out - 0.05, side = 0.05 * s(t * 0.37);
      d.hips.y -= 0.05 * tall; d.hips.z += 0.02 + 0.09 * out; d.solve(); feet(d, { L: [0.12, 0, 0.3 * tall, 0], R: [-0.14, 0.02, -0.24 * tall, 0.2 + 0.15 * out] });
      tip(d, 'spine', 0.2 + 0.1 * out, -0.16); d.solve(); tip(d, 'chest', 0.12, -0.1); d.solve(); tip(d, 'neck', 0.05, 0.1); d.solve(); tip(d, 'head', 0.03, 0.14 + side); d.solve();
      hand(d, 'R', -0.17, (1.03 - 0.4 * go) * tall, 0.05 + go, 0.8, 0.8); hand(d, 'L', 0.0 + side, (0.86 - 0.4 * go) * tall, 0.44 + go, 0.5); return;
    }
    case 'sweeps': {
      // (three or four strokes to the left, each a little farther, then a look at what is left; never twice in the same time)
      const go = s(t * 2.3) * (0.55 + 0.45 * s(t * 0.41)), rest = ease((s(t * 0.23) - 0.72) / 0.15), k = go * (1 - rest);
      tip(d, 'spine', 0.2, 0.16 * k); d.solve(); tip(d, 'chest', 0.12, 0.12 * k); d.solve(); tip(d, 'neck', 0.08); d.solve(); tip(d, 'head', 0.12 - 0.2 * rest, 0.1 * k); d.solve();
      hand(d, 'R', -0.12 + 0.07 * k, 1.1 * tall, 0.2, 0.8, 0.6); hand(d, 'L', 0.05 + 0.2 * k, 0.86 * tall, 0.36, 0.6); return;
    }
    case 'smokes': {
      const u = t % 7.3, up = ease((u - 0.4) / 0.7) * (1 - ease((u - 2.3) / 0.8)), out = ease((u - 2.7) / 0.5) * (1 - ease((u - 4.4) / 0.9));
      lean(d, 'L', 0.9, 0.14); tip(d, 'chest', 0.02 - 0.04 * out); d.solve(); tip(d, 'head', 0.03 - 0.17 * out, 0.12 * s(t * 0.31)); d.solve();
      hand(d, 'R', -0.21 + 0.17 * up, (1.02 + 0.47 * up) * tall, 0.17 - 0.02 * up, 1, 0.5); hand(d, 'L', 0.02, 1.07 * tall, 0.17, 1, 0.4); return;
    }
    case 'laughs': {
      // (back with the head, then down over the hand, and the shoulders shake all the time; once in a while he gets his breath)
      const u = t % 4.6, on = ease(u / 0.3) * (1 - ease((u - 3.5) / 0.5)), back = on * (1 - ease((u - 1.1) / 0.6)), bent = on * ease((u - 1.1) / 0.6), shake = 0.035 * on * s(t * 23);
      lean(d, 'R', 0.6, 0.12); tip(d, 'spine', 0.03 - 0.12 * back + 0.24 * bent + shake); d.solve(); tip(d, 'chest', 0.02 - 0.1 * back + 0.16 * bent + shake); d.solve(); tip(d, 'neck', 0.03 - 0.1 * back); d.solve(); tip(d, 'head', -0.05 - 0.3 * back + 0.1 * bent, 0.16 * s(t * 0.9)); d.solve();
      hand(d, 'R', 0.02, (1.02 - 0.05 * bent) * tall, 0.17 + 0.05 * bent, 0.7); hand(d, 'L', 0.24 - 0.05 * bent, (0.95 - 0.2 * bent) * tall, 0.03 + 0.2 * bent, 0.9, 0.5); return;
    }
    case 'scolds under': {
      const u = t % 3.4, on = ease(u / 0.2) * (1 - ease((u - 2.2) / 0.4)), jab = Math.max(0, s(u * 9.1)) * on, open = 1 - on;
      lean(d, 'R', 0.9, 0.18); tip(d, 'spine', 0.1 + 0.03 * jab, -0.08); d.solve(); tip(d, 'chest', 0.06, -0.1 - 0.05 * jab); d.solve(); tip(d, 'neck', 0.05); d.solve(); tip(d, 'head', -0.12 + 0.07 * jab, 0.12 + 0.05 * s(t * 5.1)); d.solve();
      hand(d, 'L', 0.1 + 0.2 * open, (1.3 - 0.06 * jab - 0.24 * open) * tall, 0.36 + 0.13 * jab - 0.06 * open, 0.7); hand(d, 'R', -0.23, 1.12 * tall + 0.008 * s(t * 1.7), 0.2, 0.35); return;
    }
    case 'pastes': {
      const u = t % 7.6, at = 1 - ease((u - 4.6) / 0.6) * (1 - ease((u - 6.8) / 0.7)), k = (u / 2.1) % 1, down = u < 4.2 ? ease(k / 0.62) * (1 - ease((k - 0.68) / 0.3)) : 1;
      lean(d, 'L', 0.5, 0.1); tip(d, 'spine', 0.02 + 0.13 * at); d.solve(); tip(d, 'chest', 0.02 + 0.06 * at); d.solve(); tip(d, 'neck', 0.02); d.solve(); tip(d, 'head', -0.04 - 0.1 * (1 - down) * at, 0.07 * (1 - at)); d.solve();
      hand(d, 'L', 0.13 + 0.06 * (1 - at), (0.96 + 0.36 * at) * tall, 0.2 + 0.3 * at, 0.6); hand(d, 'R', -0.05 - 0.12 * (1 - at), (0.94 + (0.44 - 0.27 * down) * at) * tall, 0.2 + 0.3 * at, 0.7); return;
    }
    case 'flings': {
      const u = t % 2.7, up = ease(u / 0.24) * (1 - ease((u - 1.1) / 0.5)), no = s(t * 7.1) * (1 - up);
      lean(d, 'R', 0.6, 0.12); tip(d, 'spine', 0.05 - 0.1 * up); d.solve(); tip(d, 'chest', 0.04 - 0.08 * up, 0.08 * s(t * 1.3)); d.solve(); tip(d, 'neck', 0.03); d.solve(); tip(d, 'head', -0.05 - 0.12 * up, 0.16 * no); d.solve();
      hand(d, 'R', -0.3 - 0.12 * up, (0.98 + 0.42 * up) * tall, 0.26 - 0.06 * up, 0.8); hand(d, 'L', 0.3 + 0.12 * up, (0.96 + 0.45 * up) * tall, 0.26 - 0.04 * up, 0.8); return;
    }
    case 'umbrella': hand(d, 'R', -0.23, 1.12 * tall + 0.008 * s(t * 1.7), 0.2, 0.35); return;
    case 'talk': {
      // a hand that means it, then both down again; the head goes along
      const say = lift(t, 5.3, 0.05, 0.14, 0.5, 0.66), also = lift(t + 1.1, 8.7, 0.2, 0.3, 0.44, 0.55);
      tip(d, 'head', 0.05 * s(t * 2.3) * say, 0.09 * s(t * 0.9)); d.solve();
      d.arm('R', [0.16, -0.95 + 0.2 * say, 0.1 + 0.45 * say], [-0.12 * say + 0.12 * s(t * 3.1) * say, -1 + 1.15 * say + 0.12 * s(t * 4.7) * say, 0.12 + 0.9 * say]);
      d.arm('L', [0.16, -0.95 + 0.15 * also, 0.08 + 0.3 * also], [0.1 * also, -1 + 0.9 * also, 0.12 + 0.8 * also]);
      return;
    }
    case 'listen': {
      const nod = lift(t, 4.1, 0.1, 0.16, 0.18, 0.26);
      lean(d, 'R', 0.9, 0.08);
      tip(d, 'head', 0.13 * nod, 0.05 * s(t * 0.7)); d.solve();
      hand(d, 'L', 0.03, 0.98 * tall, 0.19); hand(d, 'R', -0.04, 0.95 * tall, 0.22);
      return;
    }
    case 'phone': tip(d, 'neck', 0.2); d.solve(); tip(d, 'head', 0.24 + 0.02 * s(t * 0.6)); d.solve(); hand(d, 'R', -0.06, 1.16 * tall, 0.3); d.arm('L', [0.13, -1, 0.02], [0.03, -1, 0.12]); return;
    case 'up':
      lean(d, 'L', 0.85, 0.07);
      tip(d, 'spine', -0.01); d.solve(); tip(d, 'chest', -0.02); d.solve(); tip(d, 'neck', -0.16); d.solve(); tip(d, 'head', -0.27 - 0.03 * s(t * 0.5), 0.1 * s(t * 0.23)); d.solve();
      // one hand on the sword at her hip, the other forgotten, a little open
      hand(d, 'L', 0.2, 0.96 * tall, 0.06, 1.2); d.arm('R', [0.17, -1, -0.06 + 0.03 * s(t * 0.7)], [0.07, -1, 0.17 + 0.04 * s(t * 0.7)]);
      return;
    case 'bag': d.arm('L', [0.13, -1, 0.02 + 0.05 * s(t * 2)], [0.02, -1, 0.14]); return;
    // one hand on the strap over the chest, the other in the coat
    case 'strap': hand(d, 'R', -0.09, 1.2 * tall + 0.006 * s(t * 1.3), 0.17, 0.3); hand(d, 'L', 0.155, 0.9 * tall, 0.09, 0.25, 1.3); return;
    // both hands deep in the coat, the shoulders up
    case 'pockets': tip(d, 'chest', 0.07); d.solve(); tip(d, 'head', 0.06, 0.12 * s(t * 0.41)); d.solve(); hand(d, 'L', 0.155, 0.9 * tall, 0.09, 0.25, 1.3); hand(d, 'R', -0.155, 0.9 * tall, 0.09, 0.25, 1.3); return;
    // into the rain: bent, the chin in, one hand at the collar
    case 'rain': tip(d, 'spine', 0.1); d.solve(); tip(d, 'chest', 0.1); d.solve(); tip(d, 'neck', 0.12); d.solve(); tip(d, 'head', 0.1 + 0.03 * s(t * 0.8), 0.08 * s(t * 0.5)); d.solve(); hand(d, 'R', -0.02, 1.27 * tall, 0.2, 0.6); return;
    case 'fold':
      lean(d, 'L', 1, 0.1); tip(d, 'head', 0.05, 0.35 * s(t * 0.37)); d.solve();
      folded(d, 'L', habit < .5); folded(d, 'R', habit >= .5); return;
  }
}
