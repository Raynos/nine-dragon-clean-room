// The Wrong Hand. One of Zhen's students asks the enemy to teach him, on the deck of planks that hangs beside the village's topmost terrace. Three
// lessons, one fault each. After every one he asks where Tao sleeps, and that night men with lamps go over a roof across the gap, and it is the wrong one.
// Then his cord comes off, or it stays on. (What he does on the last night, in mission 20, belongs to that mission.)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { DECK, RACK } from '../../../districts/hanging-village/deck';
import { SENIORS, STUDENTS } from '../../../foes/clips/students';
import type { Blow, Foe } from '../../../foes/foe';
import { OWN } from '../../../foes/kinds';
import { quits, type Grip, type Mind, type OwnKind } from '../../../foes/mind';
import { GridNav } from '../../../foes/nav';
import type { Paint, Shape } from '../../../look/parts/shape';
import { dyed, plain } from '../../../look/things/make';
import type { Show } from '../../../side/game';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { sack, stool } from '../../../zone/stories/things';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-wrong-hand', F = DECK.y + 0.03, ROOM = 3.7;
/** the deck: `on` metres out over the gap from its middle, `north` metres to the north */
const at = (on: number, north: number): Vec => ({ x: DECK.x + on, y: F, z: DECK.z + north });
/** he looks out over the gap, and back to the rock */ const OUT = PI / 2, IN = -PI / 2;
/** the rules' way ahead is out over the gap: Jun has the evening behind him */ const TURN = -PI / 2;
const WAITS = { ...at(1.1, 0), facing: IN }, HIS = { ...at(-0.6, 0.1), facing: OUT };
/** before the rack, his back to whoever asks; and the stool by the outer rail */
const BY_RACK = { x: RACK[0], y: F, z: RACK[2] - 0.62, facing: 0 }, STOOL = at(3.3, 1.7), SITS = { x: STOOL.x - 0.36, y: F, z: STOOL.z, facing: IN, sits: 0.42 };

// ---------------------------------------------------------------- who
const [JUN] = STUDENTS, HAIR = JUN!.outfit.hair, { params, seed } = JUN!;
const ROLES: Readonly<Record<string, Role>> = {
  jun: { ...JUN!, seed },
  // (the cord is off: the same jacket, and nothing round his arm)
  'jun-untied': { seed, params, outfit: JUN!.outfit },
  'jun-senior': { ...SENIORS[1]!, seed, params, outfit: { ...SENIORS[1]!.outfit, hair: HAIR } },
  'student-2': { ...STUDENTS[1]!, seed: 9921 }, 'student-3': { ...STUDENTS[2]!, seed: 9932 }, 'student-4': { ...STUDENTS[0]!, seed: 9943, params: { ...STUDENTS[0]!.params, height: 1.66, skin: 0.44 }, outfit: { ...STUDENTS[0]!.outfit, hair: { ...HAIR, style: 'bun' } } },
  'student-5': { ...STUDENTS[1]!, seed: 9954, params: { ...STUDENTS[1]!.params, height: 1.71 } }, 'student-6': { ...STUDENTS[2]!, seed: 9965, params: { ...STUDENTS[2]!.params, height: 1.75, build: -0.1 } },
};
/** five who walk behind him */ const BEHIND = ['student-2', 'student-3', 'student-4', 'student-5', 'student-6'] as const;

/** With his own hand, and no lesson: everything Tao has is allowed. At the third cut that comes at him he is inside it, and stops with the point against the hat */
class LeftHand implements Mind {
  private readonly own: Mind; private last_: unknown = null; private cuts = 0;
  constructor(private readonly f: Foe, b: Grip) { this.own = OWN.student!.mind!(f, b); }
  get look() { return this.own.look; }
  fight(): boolean { return this.own.fight?.() ?? false; }
  blow(b: Blow) {
    const { f } = this, { act } = f.fight.fighter; if (act !== this.last_ || !act) { this.last_ = act; this.cuts++; }
    if (this.cuts >= 3) { f.fight.emit({ type: 'clang' }); quits(f); return { amount: 0, poise: 0, knock: 0, blocked: true }; }
    return { amount: b.amount * 0.25, poise: b.poise * 0.5, knock: 1 };
  }
  last(): boolean { quits(this.f); return true; }
  out(): void { this.own.out?.(); }
}
const LEFT: OwnKind = { ...OWN.student!, name: 'Jun', mind: (f, b) => new LeftHand(f, b), attacks: OWN.student!.attacks.map((a) => ({ ...a, mul: a.mul * 0.4 })) };

// ---------------------------------------------------------------- what lies about
const PALE: Paint = { scan: 'wood-dark', tint: [2.3, 1.75, 1.15], wet: 0.12, grime: 0.3 }, ROPE = dyed([0.28, 0.035, 0.022]);
/** a sword of wood: its grip at the origin, its point up */
function wooden(s: Shape): void { s.tube([[0, -0.13, 0], [0, 0.1, 0]], 0.017, plain([0.1, 0.05, 0.03]), 8, true); s.box([-0.014, 0.1, -0.04], [0.014, 0.125, 0.04], PALE, { bevel: 0.005 }); s.tube([[0, 0.12, 0], [0, 0.5, 0.004], [0, 0.82, 0.014]], 0.0155, PALE, 7, true); }
const loops = (s: Shape, n: number, r: number, y: number, flat = 1): void => { for (let k = 0; k < n; k++) s.tube(Array.from({ length: 13 }, (_, i): [number, number, number] => { const a = (i / 12) * PI * 2; return [Math.cos(a + k) * r * (1 + k * 0.09), y + k * 0.012 * flat, Math.sin(a + k) * r * (1 + k * 0.05)]; }), 0.0085, ROPE, 5); };
/** as it fell; and tied round the rack's bar, two loops of one size and two ends of one length */
const fallen = (s: Shape): void => { loops(s, 4, 0.13, 0.012); s.tube([[0.13, 0.012, 0], [0.3, 0.012, 0.08], [0.36, 0.012, 0.24], [0.27, 0.012, 0.36]], 0.0085, ROPE, 5); };
function knot(s: Shape): void {
  for (let k = 0; k < 4; k++) s.tube(Array.from({ length: 11 }, (_, i): [number, number, number] => { const a = (i / 10) * PI * 2; return [-0.026 + k * 0.0175, Math.cos(a) * 0.056, Math.sin(a) * 0.05]; }), 0.0085, ROPE, 5);
  for (const e of [-1, 1]) { s.tube(Array.from({ length: 11 }, (_, i): [number, number, number] => { const a = (i / 10) * PI * 2; return [e * (0.05 - Math.cos(a) * 0.05), -0.052 - Math.sin(a) * 0.022, -0.058]; }), 0.0085, ROPE, 5); s.tube([[e * 0.01, -0.06, -0.058], [e * 0.022, -0.15, -0.062], [e * 0.02, -0.24, -0.058]], 0.0085, ROPE, 5); }
  s.box([-0.02, -0.066, -0.075], [0.02, -0.036, -0.045], ROPE, { bevel: 0.01 });
}

/** Men with lamps on a roof across the gap: they come up, look into every corner, and find nobody. Seen from the deck, and nobody speaks of it */
class Looking {
  readonly group = new THREE.Group(); private t = 0; private readonly all: THREE.Mesh[] = []; private readonly glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5.2, 3.1, 1.2) });
  constructor(private readonly roof: Vec, private readonly half: readonly [number, number]) { const g = new THREE.SphereGeometry(0.085, 8, 6); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(g, this.glow); this.all.push(m); this.group.add(m); } }
  /** for a quarter of a minute they are all over it, then they go down again one by one */
  draw(dt: number): void {
    this.t += dt; const { roof, half } = this; for (const [i, m] of this.all.entries()) { const t = this.t - i * 0.5, a = t * (0.5 + (i % 3) * 0.13) + i * 2.4; m.visible = t > 0 && this.t < 22 + i * 1.1; m.position.set(roof.x + Math.sin(a) * half[0] * (0.35 + (i % 4) * 0.2), roof.y + 1 + Math.abs(Math.sin(t * 5 + i)) * 0.05, roof.z + Math.cos(a * 0.8 + i) * half[1] * (0.4 + (i % 3) * 0.27)); }
  }
  stop(): void { this.group.removeFromParent(); this.all[0]!.geometry.dispose(); this.glow.dispose(); }
}
/** the roofs, one for each lie: neither is the one he sleeps on */
const ROOFS: Readonly<Record<string, readonly [Vec, readonly [number, number]]>> = { grip: [{ x: -160.4, y: 355.8, z: -140.4 }, [2.6, 3]], watches: [{ x: -159.5, y: 342.9, z: -151.3 }, [5, 4.6]] };

/** as the students stand: the sword up before the face, the tied arm behind */ const REST = 'student_rising';
interface Things { sword: THREE.Group; cord: THREE.Group; tied: THREE.Group; seat: THREE.Group; load: THREE.Group; sides: Readonly<Record<string, Side>>; body: FoeBody; nav: GridNav | null; looking: Looking | null }
const things = new WeakMap<Tools, Things>(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

/** his sword, as the rules hold it: out to the side he is about to go to, shaking while he grips too hard, on the planks when it was tapped loose; and his eyes on his own hand */
function shows(t: Tools, show: Show, side: Side): void {
  const { sword } = things.get(t)!, [line] = show.lines, jun = t.cast.get('jun'); sword.visible = !!line; if (!line) return;
  const white = show.things.some((x) => x.glow), from = side.world(line.from), to = side.world(line.to), n = performance.now() / 1000, shake = white ? Math.sin(n * 57) * 0.012 : 0;
  // (in his hand, wherever the body has it now; the rules know only about where that is)
  A.set(from.x, from.y, from.z); if (line.from.y > 0.3) { const grip = jun.body.sockets.gripR; grip.updateWorldMatrix(true, false); grip.getWorldPosition(C); jun.st.stance = REST; } B.set(to.x, to.y, to.z).sub(A).normalize(); if (line.from.y > 0.3) A.copy(C); sword.quaternion.copy(Q.setFromUnitVectors(UP, B)); sword.position.copy(A).add(B.multiplyScalar(0.1)); sword.position.x += shake; sword.position.z -= shake;
  const eyes = show.lines.length > 1 && show.lines[1]!.from.y > 1.4; jun.looks = () => (eyes ? { x: to.x, y: to.y - 1.5, z: to.z } : t.o.game.hero.pos);
}
const lesson = (step: 'waits' | 'grip' | 'watches') => (t: Tools): Act => {
  const it = things.get(t)!, act = it.sides[step]!.act(), roof = ROOFS[step]; if (roof) { it.looking = new Looking(...roof); t.props.group.add(it.looking.group); }
  return { ...act, draw(dt) { act.draw?.(dt); it.looking?.draw(dt); }, end() { act.end?.(); it.looking?.stop(); it.looking = null; it.sword.visible = false; t.cast.get('jun').st.stance = null; } };
};
function bout(t: Tools): Act {
  const it = things.get(t)!, act = it.sides.bout!.act(); t.cast.hide('jun'); return { ...act, end() { act.end?.(); it.nav = null; } };
}

/** where they come along: over the topmost gallery, past the terrace, and on to the deck */
const LANE = [{ x: -174.95, z: -152 }, { x: -174.95, z: -137.4 }, { x: at(-2.4, 0).x, z: DECK.z }] as const;
/** a week later. Untied: with sacks, on the terrace before the deck. Trained: he comes with five behind him, and doesn't turn his head */
function after(t: Tools, fresh: boolean): Act {
  const left = t.o.visit.quests.chose(ID, 'hand') === 'left', { cast, o } = t, it = things.get(t)!; let said = false, leg = -1, wait = 0;
  if (fresh) return { offers: () => [] };
  const who = left ? ['jun-untied'] : ['jun-senior', ...BEHIND];
  return {
    offers: () => [],
    tick(dt) {
      if (left) { const s = cast.get('jun-untied'); if (!said && o.calm && cast.far('jun-untied') < 5) { said = true; t.scene('week-later'); t.cue('passing-by'); } if (!s.walking && (wait += dt) > (leg < 0 ? 2 : 6)) { wait = 0; leg = leg === 0 ? 1 : 0; const to = leg === 0 ? LANE[1] : LANE[0]; s.goes(to.x, to.z, leg === 0 ? OUT : 0, 0.95); } return; }
      if (leg < 0) { if (!o.near(LANE[1] as unknown as Vec, 9) && !o.near(at(0, 0), 9)) return; leg = 0; for (const [i, w] of who.entries()) { const s = cast.get(w); s.goes(LANE[0].x, LANE[1].z - i * 1.1, 0, 1.5); s.looks = null; } }
      if (!said && cast.far('jun-senior') < 6) { said = true; t.scene('week-later'); t.cue('passing-by'); }
      // (each turns on to the deck where the one before him did, and takes his place there)
      for (const [i, w] of who.entries()) { const s = cast.get(w); if (s.walking) continue; if (s.pos.x < DECK.x - DECK.half) { if (Math.abs(s.pos.z - LANE[1].z) > 0.2) s.goes(LANE[1].x, LANE[1].z, OUT, 1.5); else { const p = place(i); s.goes(p.x, p.z, OUT, 1.5); } } else s.st.stance = i ? REST : null; }
    },
    draw() { if (left && cast.has('jun-untied')) loads(it, cast.get('jun-untied').body); },
    end() { for (const w of who) cast.get(w).st.stance = null; },
  };
}
/** two rows of students and him before them */
const place = (i: number): Vec => (i ? at(-1.6 + Math.floor((i - 1) / 2) * 1.5, ((i - 1) % 2 ? 1 : -1) * 1.3) : at(2.7, 0));
/** a sack on his left shoulder: the hand that is his */
function loads(it: Things, body: { sockets: { head: THREE.Object3D }; group: THREE.Group }): void { const { load } = it; body.sockets.head.getWorldPosition(A); const y = body.group.rotation.y; load.visible = true; load.position.set(A.x + Math.cos(y) * 0.23, A.y - 0.3, A.z - Math.sin(y) * 0.23); load.rotation.set(0.12, y + PI / 2, 0); }

export const story: Story = {
  quest: ID, giver: 'jun', roles: ROLES, early: { /* (he stands: the stool belongs to the story) */ at: { x: SITS.x, y: F, z: SITS.z, facing: IN }, says: 'I’ve a lesson now. Come back another evening.' }, places: { 'dusk-training-roof': at(0, 0), /** where he sits as he puts his question */ 'jun-on-the-roof': { x: SITS.x, y: F, z: SITS.z } },
  stands: {
    [`${ID}/first`]: { at: HIS, facing: OUT }, [`${ID}/beds`]: { at: { x: BY_RACK.x - 1.05, y: F, z: BY_RACK.z - 0.95 }, facing: 0.8 }, [`${ID}/warm`]: { at: HIS, facing: OUT },
    [`${ID}/trial`]: { at: { x: STOOL.x - 1.9, y: F, z: STOOL.z - 0.25 }, facing: OUT }, [`${ID}/right`]: { at: HIS, facing: OUT },
  },
  acts: { waits: lesson('waits'), grip: lesson('grip'), watches: lesson('watches'), bout },
  async begin(t) {
    const { props, o } = t, who = { id: 'jun', dress: 'student' }, zero = at(0, 0), common = { at: zero, turn: TURN, near: 3.2, leaves: 12, shows: (show: Show, side: Side) => shows(t, show, side) }, over = !!o.visit.quests.done(ID);
    const body = new FoeBody({ kind: LEFT, id: 0, struck: null } as unknown as Foe, 'npc', ROLES['jun-untied'], await partsOf(ROLES['jun-untied']!)); if (!over) { (o.game.light as { edge?: { on(x: THREE.Object3D): void } }).edge?.on(body.body.group); await props.fighter(body.body.group); }
    const it = { sword: props.add(wooden), cord: props.add(fallen, at(0.9, 0.5)), tied: props.add(knot, { x: RACK[0] + 0.51, y: RACK[1], z: RACK[2] }), seat: props.add((s) => stool(s), STOOL), load: props.add(sack), sides: {}, body, nav: null, looking: null } as Things; things.set(t, it);
    it.sides = {
      waits: await Side.make(t, { game: 'jun-moves-too-soon', data: { who, room: ROOM }, ...common }), grip: await Side.make(t, { game: 'jun-grips-too-hard', data: { who, room: ROOM }, ...common }), watches: await Side.make(t, { game: 'jun-watches-his-hand', data: { who, room: ROOM }, ...common }),
      bout: await Side.make(t, { game: 'juns-left-hand-bout', data: { room: ROOM, foes: [{ kind: 'student', at: [0, -1.9] }] }, at: zero, turn: TURN, near: 5, leaves: 14,
        sends(f, as) { it.nav ??= new GridNav(o.fight.phys, { min: { ...at(-3.8, -3.8), y: F - 0.4 }, max: { ...at(3.8, 3.8), y: F + 1.8 } }); const foe = o.fight.spawn('cleaver_boy', shownLevel(t.quest), f.at, { own: LEFT, facing: IN, ...as, nav: it.nav }), b = it.body.takes(foe); o.game.wears(foe, { group: b.body.group, draw: (dt, him) => b.draw(dt, him, '') }); return foe; } }),
    };
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, done = quests.done(ID), left = quests.chose(ID, 'hand') === 'left', late = quests.late(ID); cast.hide(...Object.keys(ROLES)); it.sword.visible = it.load.visible = false;
    it.seat.visible = !late; it.cord.visible = left && (done || step === 'bout'); it.tied.visible = late;
    if (done) { if (left) { const s = cast.put('jun-untied', { ...LANE[0], y: F, facing: 0 }); s.bears = 'sack'; } else for (const [i, w] of ['jun-senior', ...BEHIND].entries()) { const s = cast.put(w, { x: LANE[0].x, z: LANE[0].z - 0.4 + (5 - i) * 0.55, y: F, facing: 0 }); s.looks = null; } return; }
    if (late || (step === null && !quests.open(t.quest)) || step === 'bout') return;
    const s = cast.put('jun', step === 'beds' ? BY_RACK : step === 'hand' ? SITS : WAITS); s.bears = null; s.st.stance = null; s.looks = step === 'beds' || step === 'right' ? null : () => (cast.far('jun') < 7 ? o.game.hero.pos : null); if (step === 'right') s.looks = () => ({ x: at(-4.2, 0).x, y: F + 0.2, z: DECK.z + 1.4 });
  },
  after,
  end(t) { const it = things.get(t); if (!it) return; for (const s of Object.values(it.sides)) s.stop(); it.looking?.stop(); },
};
