// Half a House. Mr and Mrs Tong live on two sides of a painted line, and every word goes by way of whoever stands there. He carries their messages, joins the
// lamp wire at the edge of the bridge while each of them pulls at one end, and sees what is under the mat. The room is the district's (home.ts); what is here is
// what moves or changes in it: the line, the mat, the fourth chair, the kettle and her lamp. Nobody fights.
import * as THREE from 'three/webgpu';
import type { Lens } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { HIS, inRoom, INSIDE, LINE } from '../../../districts/goodnight-bridge/home';
import { DECK, MID, NET } from '../../../districts/goodnight-bridge/where';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import type { Shape } from '../../../look/parts/shape';
import { can, CHINA, dyed, p, plain, WOOD } from '../../../look/things/make';
import { bed } from '../../../zone/stories/bed';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { chair } from '../../../zone/stories/things';

const PI = Math.PI, ID = 'half-a-house', HIM = 'mr-tong', HER = 'mrs-tong';

// ---------------------------------------------------------------- who
const INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair']): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null });

// ---------------------------------------------------------------- the room: what of it changes
/** the runner over the line, from the middle of the room to his side, and how wide it is */
const MAT = { x: -0.75, wide: 1.15, z0: -0.12, z1: LINE.now + 0.5 } as const, CHAIR = { x: 1.15 } as const, KETTLE = { x: 0.35 } as const;
/** a line across the floor, `z` metres from the middle of the room; `k`: how much of the black is left */
const line = (z: number, k: number, x0: number = INSIDE.x0, x1: number = INSIDE.x1) => (s: Shape): void => { s.box([x0, 0.003, z - 0.025], [x1, 0.006 + k * 0.002, z + 0.025], plain([0.3 - k * 0.285, 0.21 - k * 0.195, 0.14 - k * 0.125], { wet: k * 0.5 }), { skip: 'y' }); };
interface Things { side: Side; line: THREE.Group; thirteenth: THREE.Group; dark: THREE.Group; old: THREE.Group; flat: THREE.Group; turned: THREE.Group; twelfth: THREE.Group; chair: THREE.Group; kettle: THREE.Group; cups: THREE.Group; tin: THREE.Group; lamp: THREE.Group; wires: THREE.Group[]; ends: THREE.Group[]; spark: THREE.Group; lies: ReturnType<typeof bed> }
const things = new WeakMap<Tools, Things>();

// ---------------------------------------------------------------- the wire, at the edge of the gap beside the house
/** the rules' zero: in the net, where the deck over it is open and the two have room to lie. The way ahead is towards the bridge, whose edge is `UP` over the net */
const UP = NET.down + 0.1, W: Vec = { x: -41.9, y: DECK - UP, z: MID + 10.75 }, /** where each of them holds an end, out under the railing */ HANDS = { x: 0.62, y: UP + 0.04, z: -0.24 } as const, /** where his own hands wait for the two ends */ HIS_HANDS = { x: 0.17, y: 1.36, z: -0.32 } as const;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), WAY = V(0, 0, 0), ACROSS = V(1, 0, 0), E = new THREE.Euler(0, 0, 0, 'YXZ'), B = new THREE.Quaternion();
/** a thin thing one metre long along x, laid from a to b */
function lay(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3): void { WAY.copy(b).sub(a); const long = Math.max(0.01, WAY.length()); g.position.copy(a).add(b).multiplyScalar(0.5); g.scale.set(long, 1, 1); g.quaternion.setFromUnitVectors(ACROSS, WAY.divideScalar(long)); g.visible = true; }
type Body = Tools['o']['game']['him'];
/** that arm straight at a place, from the shoulder; gives back where its hand is then */
function points({ bones, rig: { id } }: Pick<Body, 'bones' | 'rig'>, side: 'L' | 'R', to: Vec): THREE.Vector3 {
  const arm = bones[id[`arm${side}`]], hand = bones[id[`hand${side}`]]; arm.updateWorldMatrix(true, true); const from = arm.getWorldPosition(V(0, 0, 0)), is = hand.getWorldPosition(V(0, 0, 0)).sub(from).normalize(), shall = V(to.x, to.y, to.z).sub(from).normalize();
  const over = arm.parent!.getWorldQuaternion(new THREE.Quaternion()), turn = new THREE.Quaternion().setFromUnitVectors(is, shall); arm.quaternion.premultiply(over.clone().invert().multiply(turn).multiply(over)); arm.updateWorldMatrix(false, true); return hand.getWorldPosition(V(0, 0, 0));
}
/** on their fronts, feet to the street, arms out over the gorge, and turned a little to him in the middle; `k`: on which side. (The rules have them standing along the edge) */
function prone(t: Tools, who: string, k: number): THREE.Vector3 {
  const end = at(k * HANDS.x, HANDS.y, HANDS.z), rest = V(end.x, end.y, end.z); if (!t.cast.made(who)) return rest; const { body } = t.cast.get(who), { group, bones, rig: { id } } = body; if (!group.visible) return rest;
  const feet = at(k * 1.4, UP + 0.2, -2.35); group.position.set(feet.x, feet.y, feet.z); group.quaternion.setFromEuler(E.set(PI / 2 - 0.04, -k * 0.26, 0, 'YXZ'));
  for (const [bone, by] of [[id.armL, -2.5], [id.armR, -2.5], [id.neck, -0.45], [id.head, -0.3]] as const) bones[bone].quaternion.premultiply(B.setFromAxisAngle(ACROSS, by));
  // (his right arm is the one towards the middle, and her left)
  group.updateMatrixWorld(true); const inner = (['L', 'R'] as const).map((s) => ({ s, x: bones[id[`arm${s}`]].getWorldPosition(V(0, 0, 0)).x * k })).sort((a, b) => a.x - b.x)[0].s; return points(body, inner, end);
}
const at = (x: number, y: number, z: number): Vec => ({ x: W.x + x, y: W.y + y, z: W.z + z });
const lens = (eye: Vec, to: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z)) }, fov, near: 0.08, hero: true });
/** he stands in the net, his face to the edge */
const body = (): HeroState => ({ pos: at(0, 0, 0.1), facing: PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: at(0, 1.5, -0.8) });
/** out by the door, along the street to the steps in the railing, down them, and back in the net */
const OUT: readonly Vec[] = [inRoom(-0.7, -1.6), inRoom(-0.7, -4.2), { x: -40.2, y: DECK, z: MID + 2.4 }, { x: -39, y: DECK, z: MID + 9.2 }, { x: -39, y: DECK - UP, z: MID + 11.5 }, at(1.2, 0, 0.7)];
function wire(t: Tools): Act { const it = things.get(t)!, act = it.side.act(); return { ...act, end() { act.end?.(); for (const g of [...it.wires, ...it.ends, it.spark]) g.visible = false; } }; }

// ---------------------------------------------------------------- who stands where, and what lies there
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'tongs'), ended = (t: Tools): boolean => t.o.visit.quests.done('m20');
const stand = (t: Tools, who: string, x: number, z: number, facing: number, sits?: number): void => { t.cast.put(who, { ...inRoom(x, z), facing, ...(sits !== undefined && { sits }) }); };
function room(t: Tools, step: string | null): void {
  const it = things.get(t)!, { quests } = t.o.visit, late = quests.late(ID), over = quests.done(ID), told = over && chosen(t) === 'told', kept = over && chosen(t) === 'kept', none = over && ended(t), open = step === 'tongs' || step === 'chair' || step === 'told';
  it.line.visible = !none; it.lamp.visible = over || open; it.kettle.visible = (over || open) && !none; it.cups.visible = step === 'chair';
  // (the mat lies flat until the wind has had it, and again when he has been told that it is a good one)
  it.turned.visible = step === 'tongs' || step === 'chair'; it.old.visible = open || (told && !none); it.flat.visible = !open && !told && !none; it.twelfth.visible = it.thirteenth.visible = it.tin.visible = told && !none; it.dark.visible = late; HIS.lit = !late;
  // the fourth chair is hers until she lends it: then it stands across the line
  const lent = kept && !none, q = lent ? inRoom(CHAIR.x, LINE.now) : inRoom(2.45, 0.42); it.chair.visible = true; it.chair.position.set(q.x, q.y, q.z); it.chair.rotation.y = lent ? -PI / 2 : -0.6;
  // too late: side by side in the dark, on the same side of the line, and it is his
  if (late) { stand(t, HIM, 0.1, 2.3, PI); stand(t, HER, 0.72, 2.3, PI); return; }
  // (at the wire the game has them both, out at the edge)
  if (step === 'wire') { t.cast.hide(HIM, HER); return; }
  if (step === 'tongs') { stand(t, HER, -0.95, -1.95, -PI / 2); stand(t, HIM, -0.05, LINE.now + 0.35, -PI / 2 - 0.5); return; }
  if (step === 'told') { stand(t, HER, -0.2, LINE.now - 0.28, 0.25); stand(t, HIM, 0.55, LINE.now + 0.55, PI + 0.5); return; }
  if (step === 'chair') { stand(t, HER, 0.45, 0.75, 0.1); stand(t, HIM, 0.3, LINE.now + 0.5, PI); return; }
  if (none) { stand(t, HIM, 0.9, 0.9, -PI / 2); stand(t, HER, 0.95, -0.2, -PI / 2 + 0.4); return; }
  if (kept) { stand(t, HER, -0.6, -1.3, -PI / 2); stand(t, HIM, CHAIR.x, LINE.now, -PI / 2, 0.46); return; }
  stand(t, HER, 0.75, 0.75, 0.15); stand(t, HIM, 0.55, LINE.now + 0.5, PI);
}

export const story: Story = {
  untried: true, quest: ID, giver: HER,
  roles: {
    [HER]: { seed: 9107, params: { sex: 1, age: 60, height: 1.55, build: 0.25, muscle: 0, skin: 0.41, headScale: 1.04, face: { fat: 0.3, jawWidth: -0.1, brow: -0.3, cheek: 0.2, noseLen: -0.1 } }, outfit: wears([0.13, 0.05, 0.06], 0.6, 1.6, { col: [0.2, 0.19, 0.18], style: 'bun' }) },
    [HIM]: { seed: 9128, params: { sex: 0, age: 62, height: 1.69, build: -0.35, muscle: -0.2, skin: 0.44, headScale: 1.03, face: { fat: -0.3, jawWidth: 0, brow: 0.2, cheek: -0.2, noseLen: 0.2 } }, outfit: wears([0.055, 0.075, 0.1], 0.5, 1.85, { col: [0.3, 0.29, 0.28], style: 'short', cut: 'parted' }) },
  },
  places: { 'tongs-line': inRoom(0.65, LINE.now), 'bridge-lamp-wire': at(0, 0, 0.4), 'tongs-mat': inRoom(MAT.x, 1) },
  stands: {
    [`${ID}/messages`]: { at: inRoom(-0.55, 1.3), facing: PI / 2 }, [`${ID}/mat`]: { at: inRoom(-1.35, 1.2), facing: PI / 2 - 0.4 },
    [`${ID}/told`]: { at: inRoom(-1.4, 0.9), facing: PI / 2 - 0.3 }, [`${ID}/chair`]: { at: inRoom(-1, 1.3), facing: PI / 2 },
  },
  follows: ['told', 'chair'], acts: { wire }, ways: { giver: [OUT[1], OUT[0]], wire: OUT, tongs: [...OUT].reverse() },
  async begin(t) {
    const { props } = t, add = (draw: (s: Shape) => void, x = 0, z = 0): THREE.Group => props.add(draw, inRoom(x, z)), RED = dyed([0.2, 0.045, 0.04], { grime: 0.5 }), EDGE = dyed([0.32, 0.24, 0.1], { grime: 0.4 }), BLACK = plain([0.025, 0.022, 0.02], { wet: 0.3 }), GLOW = plain([1, 0.62, 0.24], { glow: 1 }), IRON = p('metal-flaking', [0.42, 0.46, 0.44], { grime: 0.5 });
    const a = MAT.x - MAT.wide / 2, b = MAT.x + MAT.wide / 2, mat = (s: Shape, from: number): void => { s.box([a, 0.008, from], [b, 0.02, MAT.z1], RED, { bevel: 0.004 }); for (const u of [a + 0.05, b - 0.08]) s.box([u, 0.018, from], [u + 0.03, 0.022, MAT.z1], EDGE); };
    const it = {
      line: add(line(LINE.now, 1)), twelfth: add(line(LINE.now - LINE.hand, 1)), thirteenth: add(line(LINE.now - 2 * LINE.hand, 1)),
      old: add((s) => { for (let i = 0; i < 11; i++) line(LINE.first + i * LINE.hand, 0.12 + i * 0.065, a + 0.03, b - 0.03)(s); }),
      // (turned over, the part above the old lines lies folded on the rest)
      flat: add((s) => mat(s, MAT.z0)), turned: add((s) => { mat(s, LINE.now - 0.08); s.box([a, 0.022, LINE.now - 0.02], [b, 0.05, MAT.z1 - 0.12], EDGE, { bevel: 0.012 }); s.tube([[a, 0.034, LINE.now - 0.06], [b, 0.034, LINE.now - 0.06]], 0.026, RED, 8); }),
      chair: add((s) => chair(s)),
      kettle: add((s) => { s.box([-0.13, 0.006, -0.13], [0.13, 0.05, 0.13], IRON, { bevel: 0.008 }); can(s, [0, 0.05, 0], 0.1, 0.15, IRON, 14); can(s, [0, 0.2, 0], 0.05, 0.025, BLACK, 10); s.tube([[0.09, 0.12, 0], [0.17, 0.17, 0]], 0.014, IRON, 6); s.tube([[-0.07, 0.2, 0], [-0.05, 0.3, 0], [0.05, 0.3, 0], [0.07, 0.2, 0]], 0.009, BLACK, 6); }, KETTLE.x, LINE.now),
      cups: add((s) => { for (const u of [-0.06, 0.06]) can(s, [u, 0.73, 0], 0.034, 0.07, CHINA, 12); }, 1.4, -0.4),
      // (each has painted: a tin on her side of the line, and one on his)
      tin: add((s) => { for (const [x, z] of [[0, 0], [0.16, 0.68]] as const) { can(s, [x, 0.005, z], 0.075, 0.13, IRON, 14); can(s, [x, 0.132, z], 0.066, 0.004, BLACK, 14); s.tube([[x + 0.02, 0.13, z], [x + 0.12, 0.22, z + 0.02]], 0.008, WOOD, 6); } }, 1.9, LINE.now - 0.3),
      // hers, lit; and over his, what one sees of a lamp that is out (home.ts, HIS)
      lamp: add((s) => can(s, [0, 2, 0], 0.052, 0.09, GLOW, 12), 1.76, -0.55), dark: add((s) => can(s, [0, 2.17, 0], 0.052, 0.13, BLACK, 12), 1.5, 2.3),
      wires: Array.from({ length: 4 }, () => props.add((s) => s.tube([[-0.5, 0, 0], [0.5, 0, 0]], 0.017, BLACK, 7))), ends: [0, 1].map(() => props.add((s) => s.box([-0.035, -0.011, -0.011], [0.035, 0.011, 0.011], plain([0.86, 0.4, 0.16], { glow: 0.12, metal: 1 })))), spark: props.add((s) => s.box([-0.05, -0.05, -0.05], [0.05, 0.05, 0.05], GLOW)),
      lies: bed(t.o, 'bridge-bed', inRoom(2.6, -1.6)),
    };
    it.ends.forEach((g, i) => { g.name = `end of the wire ${i}`; });
    const side = await Side.make(t, {
      game: `${ID}/wire`, at: W, press: 'Take the two ends', rises: (q) => (Math.abs(q) > 2 ? UP : 0), pins: { lens: () => lens(at(1.9, 1.75, 1.75), at(-0.15, 1.25, -0.75), 52), body },
      shows(show, { world }) {
        const holds = [prone(t, HIM, -1), prone(t, HER, 1)]; const l = show.lines[1]?.to, r = show.lines[3]?.to; if (!l || !r) return; const { him } = t.o.game; if (him?.bones) for (const s of ['L', 'R'] as const) { const x = him.bones[him.rig.id[`arm${s}`]].getWorldPosition(V(0, 0, 0)).x < W.x ? -1 : 1; points(him, s, at(x * HIS_HANDS.x, HIS_HANDS.y, HIS_HANDS.z)); }
        for (const [i, tip] of [l, r].entries()) { /* (out before the edge, where he can get at them) */ const end = world.call(side, tip), e = V(end.x, end.y - 0.1, end.z + 0.36), h = holds[i], sag = h.clone().add(e).multiplyScalar(0.5); sag.y -= 0.1; lay(it.wires[i * 2], h, sag); lay(it.wires[i * 2 + 1], sag, e); it.ends[i].position.copy(e); it.ends[i].visible = true; }
        it.spark.visible = Math.hypot(l.x - r.x, l.y - r.y, l.z - r.z) < 0.06; it.spark.position.copy(it.ends[0].position);
      },
    });
    things.set(t, { ...it, side });
  },
  sets(t, step) { room(t, step); },
  after(t, fresh) {
    // (the last talk is only just over: what comes a week later is for the next time he looks in)
    const it = things.get(t)!, none = ended(t), near = inRoom(0, 0); let said = fresh;
    return { tick() { if (said || !t.o.near(near, 4.2)) return; said = true; t.scene(none ? 'after-the-ending' : 'week-later'); t.cue(none ? 'sits-down' : 'passing-by'); }, offers: () => it.lies(), to: () => null };
  },
  end(t) { HIS.lit = true; things.get(t)?.side.stop(); },
};
