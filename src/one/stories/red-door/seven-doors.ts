// Seven Doors, on the last flight up to Red Door's terrace (src/one/m3/landing.ts). Tung has unscrewed seven front doors for a debt, and six of his men stand on the stair behind
// them. A blade only sticks in a door: kicked low it tips. The seventh goes up to Mr Fu's, who walks in his sleep, and its bolt is on the outside.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { OWN } from '../../../foes/kinds';
import type { Foe } from '../../../foes/foe';
import type { Hero } from '../../../hero/hero';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import { amid, FLIGHT, LANDING, onRun, RUN } from '../../m3/landing';
import { Doorway } from '../../m3/where';
import { plate } from '../../../look/doors/doors';
import { ROOMS } from '../../../look/parts/panes';
import type { Shape } from '../../../look/parts/shape';
import { BARE, BRASS, cloth, dyed, INOX, p, PALE, PLANK, plain, RED_WOOD, turned, WOOD, worn } from '../../../look/things/make';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import { Band } from '../../../zone/stories/band';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { chair } from '../../../zone/stories/things';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, /** on the flight and the landing under it, and a way to face there: 0 looks down */ on = (x: number, z: number): Vec => RUN.to(x, onRun(z), z), turn = (f: number): number => f + RUN.out;
/** the landing's walls: hers on his left as he comes to the flight, and the one that goes up beside it on his right */ const WALL = -4, SIDE = 1.39;
/** Mr Fu's, in the board wall beside the head of the flight: the middle of his sill, and out from it */
export const HOME = new Doorway(LANDING.to(2, FLIGHT.rise, 4.81), LANDING.out - 0.112); const at = (x: number, z: number, y = 0): Vec => HOME.to(x, y, z);
/** her gap, where she waits, and where he sits on the seventh */
const HERS = on(WALL, 12.9), WAITS = on(-2.95, 13.55), TUNG = on(0, 4.25);
/** somebody at Mr Fu's, facing `f` from his wall */ const by = (x: number, z: number, f: number, sits?: number) => ({ ...at(x, z), facing: f + HOME.out, ...(sits === undefined ? {} : { sits }) }), MISS = [-0.95, 0.95, 0.2] as const;
const WIDE = 0.8, HIGH = 1.78;

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.2, 0.19, 0.18], WHITE: RGB = [0.42, 0.41, 0.39], SHOE: RGB = [0.02, 0.017, 0.015], INK: RGB = [0.028, 0.03, 0.036];
const wears = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.07, sleeve: 1.85, sash: null, belt: null }, trousers: legs, boots: { col: SHOE, top: 1.15, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
/** Tung's men: big, in whatever they came in, a rag round the head or the arms */
const man = (seed: number, age: number, height: number, coat: RGB, more: Partial<Outfit> = {}, params: GangRole['params'] = {}): GangRole => ({ seed, params: { sex: 0, age, height, build: 0.4, muscle: 0.6, skin: 0.42, ...params }, outfit: { ...wears(coat, 0.8, INK, { col: HAIR, style: 'short' }, more), coat: { col: coat, trim: coat.map((v) => v * 0.5) as RGB, hem: 0.82, flare: 0.05, sleeve: more.wraps ? 0.3 : 1.7, sash: null, belt: SHOE } } });
const MEN: readonly GangRole[] = [
  man(3101, 34, 1.84, [0.09, 0.035, 0.02], { wraps: [0.34, 0.3, 0.22] }), man(3122, 27, 1.79, [0.03, 0.06, 0.075], { band: [0.3, 0.05, 0.03] }, { build: 0, skin: 0.36 }), man(3143, 46, 1.82, [0.12, 0.1, 0.06], { hair: { col: GREY, style: 'short', cut: 'brushed' } }, { build: 0.8, skin: 0.5 }),
  man(3164, 38, 1.86, [0.045, 0.05, 0.03], { hair: { col: HAIR, style: 'bald' }, wraps: [0.12, 0.11, 0.1] }, { muscle: 0.9 }), man(3185, 23, 1.78, [0.16, 0.13, 0.09], {}, { build: -0.2, skin: 0.4 }), man(3206, 51, 1.8, [0.05, 0.03, 0.045], { cap: { col: INK, band: [0.1, 0.1, 0.1] } }, { build: 0.6, skin: 0.47 }),
];

// ---------------------------------------------------------------- what lies about
/** A front door, its lower middle at the origin, its face to +z. `n`: whose, 0 to 6; the seventh has its bolt outside */
const PAINT: readonly RGB[] = [[0.24, 0.13, 0.06], [0.05, 0.16, 0.13], [0.26, 0.05, 0.035], [0.05, 0.1, 0.2], [0.24, 0.2, 0.09], [0.13, 0.14, 0.13], [0.07, 0.2, 0.12]], FLAT = [12, 14, 15, 17, 18, 21, 22] as const;
function door(s: Shape, n: number, bolt = n === 6): void {
  const w = WIDE / 2, c = n === 0 ? WOOD : p('wood-planks', PAINT[n].map((v) => v * 4.2) as unknown as RGB, { grime: 0.35, wet: 0.3 }); worn(s, [-w, 0, -0.022], [w, HIGH, 0.022], c, BARE, 0.006);
  for (const side of [1, -1]) for (const [y0, y1] of [[0.14, 0.72], [0.98, HIGH - 0.13]] as const) for (const x of n % 2 ? [0] : [-1, 1]) { const a = n % 2 ? -w + 0.1 : x < 0 ? -w + 0.09 : 0.035, b = n % 2 ? w - 0.1 : x < 0 ? -0.035 : w - 0.09; s.box([a, y0, side > 0 ? 0.02 : -0.036], [b, y1, side > 0 ? 0.036 : -0.02], c, { bevel: 0.01 }); }
  // (a letterbox, its number, a handle, and three screw holes where each hinge was)
  s.box([-0.13, 0.82, 0.022], [0.13, 0.885, 0.032], BRASS, { bevel: 0.004 }); s.box([-0.1, 0.842, 0.032], [0.1, 0.862, 0.034], plain([0.01, 0.01, 0.01])); plate(s, FLAT[n], 0, HIGH - 0.24, 0.037); s.tube([[w - 0.07, 0.9, 0.022], [w - 0.07, 0.9, 0.07], [w - 0.15, 0.9, 0.07]], 0.01, BRASS, 6, true);
  for (const y of [0.25, HIGH - 0.35]) for (let i = 0; i < 3; i++) s.box([-w + 0.014, y + i * 0.045, 0.02], [-w + 0.026, y + 0.012 + i * 0.045, 0.024], plain([0.01, 0.01, 0.01]));
  // (a child's height, marked up its edge in pencil)
  if (n === 3) for (const [i, y] of [0.78, 0.84, 0.91, 0.96, 1.05, 1.13, 1.2].entries()) s.box([w - 0.055, y, 0.0225], [w - 0.012 - (i % 3) * 0.008, y + 0.004, 0.0235], plain([0.05, 0.05, 0.06]));
  if (bolt) { s.box([w - 0.3, 1.2, 0.022], [w - 0.02, 1.29, 0.03], INOX, { bevel: 0.003 }); s.tube([[w - 0.28, 1.245, 0.044], [w + 0.02, 1.245, 0.044]], 0.013, INOX, 8, true); s.tube([[w - 0.2, 1.245, 0.044], [w - 0.2, 1.245, 0.085]], 0.008, INOX, 6, true); for (const x of [w - 0.27, w - 0.09]) s.box([x, 1.215, 0.028], [x + 0.022, 1.275, 0.062], INOX, { bevel: 0.004 }); }
}
/** Someone's gap in the wall: a frame that stands proud of it, and the room behind; its sill's middle at the origin. `down`: how far the street falls under its lower end */
function gap(s: Shape, room: number, lit: number, tint: RGB, down = 0): void {
  const w = WIDE / 2 + 0.02, h = HIGH + 0.03; s.pane({ at: [-w, 0, 0.012], wide: w * 2, tall: h, room, lit, colour: tint });
  for (const a of [-1, 1]) worn(s, [a > 0 ? w : -w - 0.11, -0.04, 0], [a > 0 ? w + 0.11 : -w, h, 0.12], WOOD, BARE, 0.012); worn(s, [-w - 0.17, h, 0], [w + 0.17, h + 0.13, 0.14], WOOD, BARE, 0.012);
  s.box([-w - 0.2, -0.05 - down, 0], [w + 0.2, 0, 0.62], { scan: 'concrete-plain', tint: [0.8, 0.82, 0.85], wet: 0.6, grime: 0.8 }, { bevel: 0.02 });
  // (what is left of the hinges)
  for (const y of [0.25, HIGH - 0.35]) s.box([-w - 0.004, y, 0.03], [-w + 0.01, y + 0.13, 0.1], INOX);
}
/** a jam jar full of screws, and the lunch tin she takes to work */
const jar = (s: Shape): void => { turned(s, [0, 0, 0], [[0.036, 0], [0.04, 0.02], [0.04, 0.085], [0.034, 0.1], [0.034, 0.11], [0, 0.11]], plain([0.3, 0.34, 0.33], { wet: 0.9 }), 14); turned(s, [0, 0.002, 0], [[0.0405, 0.002], [0.0407, 0.06], [0, 0.06]], INOX, 12); };
const tin = (s: Shape): void => { turned(s, [0, 0, 0], [[0.06, 0], [0.065, 0.01], [0.065, 0.14], [0.05, 0.155], [0, 0.155]], INOX, 16); s.tube([[-0.06, 0.12, 0], [-0.05, 0.2, 0], [0.05, 0.2, 0], [0.06, 0.12, 0]], 0.005, INOX, 6); };
const book = (s: Shape): void => { s.box([-0.09, 0, -0.012], [0.09, 0.24, 0.012], dyed([0.05, 0.02, 0.02]), { bevel: 0.003 }); s.box([-0.084, 0.006, -0.008], [0.094, 0.234, 0.008], PALE); };
/** the string across a gap, a saucepan hanging on it */
const string = (s: Shape): void => { s.tube([[-0.46, 0.92, 0.13], [0, 0.86, 0.13], [0.46, 0.92, 0.13]], 0.004, PALE, 5); s.tube([[0.12, 0.866, 0.13], [0.12, 0.78, 0.13]], 0.004, PALE, 5); s.box([0.108, 0.6, 0.122], [0.132, 0.78, 0.138], WOOD, { bevel: 0.004 }); turned(s, [0.12, 0.49, 0.13], [[0.07, 0], [0.085, 0.02], [0.088, 0.1], [0.08, 0.1], [0.07, 0.02], [0, 0.02]], INOX, 16); };
/** a red ribbon from one wrist to the other: from the origin towards +z, one metre */
const ribbon = (s: Shape): void => cloth(s, (u, v) => [0.012 * (v - 0.5) * 2, -Math.sin(u * PI) * 0.12, u], 16, 1, dyed([0.42, 0.025, 0.03]), { wide: 1, tall: 0.03 });

interface Things { doors: THREE.Group[]; hers: THREE.Group; his: THREE.Group; herChair: THREE.Group; hisChair: THREE.Group; string: THREE.Group; ribbon: THREE.Group; line: THREE.Group; tin: THREE.Group; jar: THREE.Group; book: THREE.Group; men: FoeBody[] }
const things = new WeakMap<Tools, Things>();
/** the Fus' door in its hinges, so far open (rad) */
const hangs = (d: THREE.Group, open = 0): void => { const w = WIDE / 2; d.visible = true; const p = at(Math.cos(open) * w - w, 0.07 + Math.sin(open) * w, 0.005); d.position.set(p.x, p.y, p.z); d.rotation.set(0, HOME.out - open, 0); };
/** door `i`, left standing against the wall beside the flight at about `z` (none exactly in another) */
const leans = (d: THREE.Group, z: number, i: number): void => { const s = Math.min(8.5, Math.max(5.3, z)) + (i - 2.5) * 0.09, p = on(SIDE - 0.34 - i * 0.05, s); d.visible = true; d.position.set(p.x, RUN.at.y + onRun(s + 0.4), p.z); d.rotation.set(-0.16, turn(-PI / 2), 0, 'YXZ'); };

/** the seventh, brought: against the boards beside his gap */
const BY = at(1.12, 0.36, 0.005);
const brought = (d: THREE.Group): void => { d.visible = true; d.position.set(BY.x, BY.y, BY.z); d.rotation.set(-0.16, HOME.out, 0, 'YXZ'); };

// ---------------------------------------------------------------- the stair
/** they begin when he is so near (m), and let him go once he is so far down the next flight */
const NEAR = 3.4, EDGE = -FLIGHT.rise - 0.9, DEN = 'seven-doors';
const FOES = 'seven-doors-lenders', GROUPS = [1, 1, 2, 2] as const, STANDS: readonly (readonly [x: number, z: number])[] = [[0.1, 8.4], [-0.6, 7.1], [0.75, 7.2], [0, 5.9], [-0.85, 6.1], [0.9, 6]];
/** his right leg out before him, low, over whatever the rest of him does: `k` 0 to 1 */
function kicks(him: Hero, facing: number, k: number): void {
  const { bones, rig: { id, localPos } } = him;
  for (const [bone, next, ahead, down] of [[id.thighR, id.shinR, 0.85, -0.6], [id.shinR, id.footR, 0.96, -0.3]] as const) {
    const b = bones[bone]; b.updateWorldMatrix(true, false); b.getWorldQuaternion(Q); P.copy(localPos[next]).applyQuaternion(Q).normalize(); R.setFromUnitVectors(P, V.set(Math.sin(facing) * ahead, down, Math.cos(facing) * ahead).normalize());
    Q.premultiply(NO.clone().slerp(R, k)); b.quaternion.copy(b.parent!.getWorldQuaternion(R).invert().multiply(Q)); b.updateMatrixWorld(true);
  }
}
/** a kick is felt from so near (m), opens him for so long, and not again for so long after (s) */
const KICK = { reach: 2.7, opens: 1.9, again: 1.2, up: 1.3, takes: 0.42 } as const;
class Holds {
  private tip = 0; private left = false;
  constructor(readonly foe: Foe, readonly body: FoeBody, private readonly mesh: THREE.Group, private readonly nth: number) { this.mesh.visible = true; }
  get group(): THREE.Object3D { return this.body.body.group; }
  draw(dt: number, him: Vec): void {
    const { foe: f, mesh, body } = this; body.draw(dt, him, ''); const falls = !f.alive;
    if (falls && !this.left) { this.left = true; leans(mesh, RUN.from(f.pos).z, this.nth); } if (this.left) return;
    // (in front of him, held by the letterbox; struck low it tips over to the side and he stands there)
    const open = f.st === 'stagger' || f.st === 'broken' || f.st === 'down' || f.st === 'air'; this.tip += ((open ? 1 : 0) - this.tip) * Math.min(1, dt * (open ? 14 : 5));
    const hand = body.body.sockets.gripL.getWorldPosition(P), sin = Math.sin(f.facing), cos = Math.cos(f.facing), out = Math.min(0.85, Math.max(0.42, (hand.x - f.pos.x) * sin + (hand.z - f.pos.z) * cos + 0.08)), t = this.tip;
    mesh.position.set(f.pos.x + sin * out + cos * 0.42 * t, f.pos.y + 0.09 + 0.05 * t, f.pos.z + cos * out - sin * 0.42 * t); mesh.rotation.set(0.1 + 0.3 * t, f.facing, -0.75 * t, 'YXZ');
  }
}
const P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), NO = new THREE.Quaternion();
function stair(t: Tools): Act {
  const { fight, game } = t.o, it = things.get(t)!, holds: (Holds | null)[] = MEN.map(() => null), kicked = new Map<Foe, number>(); let clock = 0, wound = 0, quiet = 0, ended = false, foot = Infinity, gone = false;
  const offers = MEN.map((_, i) => ({ id: `kick ${i}`, at: { x: 0, y: 0, z: 0 } as Vec, reach: KICK.reach, word: 'Kick it low', always: true, press: () => kick(i) }));
  const band = new Band(t, {
    foes: FOES, den: DEN, groups: GROUPS, near: NEAR, out: (h) => RUN.from(h).y < EDGE, fell: (_, f) => game.sound('door', f.pos),
    sends(i, as) {
      const [x, z] = STANDS[i], f = fight.spawn('cleaver_boy', shownLevel(t.quest), { ...on(x, z), y: RUN.at.y + onRun(z) + 0.1 }, { own: { ...OWN.shield, name: 'Tung’s man' }, facing: RUN.out, ...as }), h = new Holds(f, it.men[i].takes(f), it.doors[i], i); holds[i] = h; offers[i].at = f.pos;
      game.wears(f, { get group() { return h.group; }, draw: (dt, him) => h.draw(dt, him) }); return f;
    },
  });
  const kick = (i: number): void => { const f = band.men[i]; if (!f?.alive) return; foot = 0; const h = game.hero; h.facing = Math.atan2(f.pos.x - h.pos.x, f.pos.z - h.pos.z); f.wake(); f.reel(KICK.opens, true); kicked.set(f, clock); game.sound('door', f.pos); game.sound('hit_armor', f.pos); game.cam.kick(0, 0.012); };
  t.scene('stair');
  return {
    tick(dt) {
      /* (mission 3 begins on this very flight: they are not in its way) */ if (amid(t.o)) { if (!gone) band.end(); gone = true; return; } gone = false; clock += dt; band.tick();
      // (whose door it is, is screamed from below the first time he winds up to split one)
      wound = game.hand.isHeld('attack') && band.near < 5 ? wound + dt : 0; if (wound > 0.35) t.cue('winds-up-a-heavy-blow');
      quiet = band.left.length ? 0 : quiet + dt; if (quiet > 0.8 && !ended) { ended = true; t.scene('tung'); t.cue('nobody-left-in-front'); t.done(); }
    },
    offers: () => offers.filter((_, i) => { const f = band.men[i]; return !!f?.alive && f.awake && f.st !== 'stagger' && f.st !== 'broken' && Math.abs(f.pos.y - game.hero.pos.y) < KICK.up && clock - (kicked.get(f) ?? -9) > KICK.opens + KICK.again; }),
    to: () => band.to ?? TUNG, count: () => band.count,
    draw(dt) { if ((foot += dt) < KICK.takes) kicks(game.him, game.hero.facing, Math.sin((foot / KICK.takes) ** 0.6 * PI)); },
    end() { band.end(); for (const [i, f] of band.men.entries()) if (f?.alive) it.doors[i].visible = false; },
  };
}

// ---------------------------------------------------------------- the seventh door
/** where he may let go of it if they come for him, and where it is brought */
const TO = at(-0.3, 1.1);
/** (and Tung goes: along the terrace and round the corner of the shop) */ const OFF = ([[2.6, 7.6], [4.8, 5.6], [4.8, 1.6]] as const).map(([x, z]) => LANDING.to(x, FLIGHT.rise, z));
function lift(t: Tools): Act {
  const { o } = t, { game } = o, { hero, him } = game, it = things.get(t)!, d = it.doors[6], tung = t.cast.get('tung'), lies: Vec = on(0, 4.7); let has = false, up = 0, gone = 0, corner = 0;
  const walks = (): void => { /* (he has got up from it: it lies flat) */ if (!corner && !has) rests(lies); const p = OFF[corner++]; if (!p) { t.cast.hide('tung'); return; } tung.goes(p.x, p.z, Math.atan2(p.x - tung.pos.x, p.z - tung.pos.z), 1.5); };
  const rests = (at: Vec): void => { t.props.group.add(d); d.scale.setScalar(1); d.visible = true; d.position.set(at.x, at.y + 0.03, at.z); d.rotation.set(-PI / 2 + 0.02, RUN.out, 0, 'YXZ'); };
  const leave = (): void => { if (!has) return; has = false; hero.empty(); game.armed = true; const { x, y, z } = hero.pos; Object.assign(lies, { x, y, z }); rests(lies); };
  // (he sits on it when somebody comes back to the place in the middle of this)
  rests({ ...TUNG, y: TUNG.y + 0.42 }); d.rotation.set(-PI / 2 + 0.46, RUN.out, 0, 'YXZ');
  const offer = { id: 'lift', at: lies, reach: 2.4, word: 'Lift', press: () => { if (hero.take({ id: 'door', kilos: 30, how: 'back', flat: true })) { has = true; up = 0; game.armed = false; game.sound('door', hero.pos); walks(); } } };
  return {
    tick(dt) {
      if (t.quiet) gone += dt; if (gone > 0.5 && t.cast.has('tung') && !tung.walking) walks();
      if (!has) return; up = Math.min(1, up + dt * 2.2); if (hero.dead || game.fight.fighter.down || !hero.people.length || game.fight.fighting) { leave(); return; }
      if (Math.hypot(hero.pos.x - TO.x, hero.pos.z - TO.z) < 1.7 && hero.pos.y > TO.y - 0.4) { has = false; hero.empty(); game.armed = true; t.props.group.add(d); d.scale.setScalar(1); brought(d); game.sound('door', d.position); t.done(); }
    },
    draw() { if (!has) return; const b = him.sockets.back; if (d.parent !== b) { b.add(d); } const s = 1; d.scale.setScalar(s); d.position.set(0, -0.95 * up - 0.4 * (1 - up), -0.1); d.rotation.set(0.1, PI, 0); },
    /* (at once: Tung talks on while he lifts it) */ offers: () => (has ? [] : [offer]), to: () => (has ? TO : lies),
    end() { if (has) { hero.empty(); has = false; game.armed = true; } if (d.parent !== t.props.group) t.props.group.add(d); },
  };
}
/** hold it in the gap while she puts the screws in */
const holds = (t: Tools, id: string, word: string, secs: number, at: Vec, each: (k: number) => void): Act => {
  const offer = { id, at, reach: 2.6, word, hold: secs, press: () => { each(1); t.done(); } }; let k = 0;
  return { tick(dt) { const on = t.o.calm && t.o.near(at, 2.6) && t.o.game.hand.isHeld('interact'); k = on ? Math.min(1, k + dt / secs) : Math.max(0, k - dt * 2); each(k); }, offers: () => [offer], to: () => at };
};

export const story: Story = {
  inside: true, rests: ['red-door.tower'], quest: 'seven-doors', giver: 'gallery-neighbour', apart: ['a-place-in-the-queue'], kept: 'She’ll be back when the stairs are clear',
  roles: {
    'gallery-neighbour': { face: 'neighbour', seed: 3011, params: { height: 1.58, build: 0.15, muscle: 0, sex: 1, age: 50, skin: 0.42, face: { jawWidth: -0.6, fat: 0.6, brow: -0.6, browTilt: -0.3, eyeSize: 0.3, lips: 0.3, chin: -0.4 } }, outfit: wears([0.13, 0.055, 0.06], 0.62, INK, { col: [0.13, 0.125, 0.12], style: 'long', cut: 'parted' }, { scarf: { col: [0.05, 0.12, 0.11], tail: 0.15 } }) },
    tung: { face: 'tung', seed: 3032, params: { height: 1.7, build: 0.5, muscle: 0, sex: 0, age: 45, skin: 0.38 }, outfit: wears([0.055, 0.05, 0.062], 0.44, INK, { col: HAIR, style: 'short', cut: 'brushed' }, { scarf: { col: [0.2, 0.15, 0.06], tail: 0.2 } }) },
    'miss-fu': { face: 'miss-fu', seed: 3053, params: { height: 1.61, build: -0.35, muscle: 0, sex: 1, age: 38, skin: 0.36, face: { jawWidth: -0.5, fat: -0.2, brow: -0.6, eyeSize: 0.3, lips: 0.2, chin: -0.2 } }, outfit: wears([0.045, 0.085, 0.12], 0.4, INK, { col: HAIR, style: 'long' }) },
    'mr-fu': { face: 'mr-fu', seed: 3074, params: { height: 1.66, build: -0.6, muscle: -0.3, sex: 0, age: 76, skin: 0.4 }, outfit: { ...wears([0.075, 0.08, 0.095], 0.78, [0.26, 0.3, 0.34], { col: WHITE, style: 'short' }), boots: { col: [0.12, 0.08, 0.06], top: 1.9, sole: 0.012 } } },
  },
  places: { 'gallery-neighbour': WAITS, 'fu-daughter': at(MISS[0], MISS[1]), 'fu-door': TO },
  stands: { 'seven-doors/ask': { at: on(-1.4, 13.55), facing: turn(-PI / 2) }, 'seven-doors/fu': { at: at(-0.4, 2.3, 0.02), facing: HOME.out + PI } },
  follows: ['goodnight'],
  async begin(t) {
    const { props, o } = t, face = turn(PI / 2), out = HOME.out, it: Things = {
      doors: PAINT.map((_, n) => props.add((s) => door(s, n))), hers: props.add((s) => gap(s, ROOMS.corridor, 0.8, [1, 0.8, 0.6]), HERS, face), his: props.add((s) => gap(s, ROOMS.bedroom, 0.95, [1, 0.8, 0.6]), HOME.at, out),
      herChair: props.add(chair, on(WALL + 0.33, 12.9), face), hisChair: props.add((s) => chair(s, WOOD), at(0, 0.36), out), string: props.add(string, HOME.at, out), ribbon: props.add(ribbon),
      line: props.add((s) => { s.tube([[0, 0, -0.5], [0, -0.03, 0], [0, 0, 0.5]], 0.004, PALE, 5); cloth(s, (u, v) => [0.004, -0.03 - v * 0.42, -0.02 + u * 0.05 + Math.sin(v * 5) * 0.012], 3, 14, dyed([0.42, 0.025, 0.03]), { wide: 0.05, tall: 0.42 }); s.box([-0.008, -0.07, -0.01], [0.012, 0.01, 0.01], PLANK); }, at(-0.1, 0.3, 1.95), out - PI / 2),
      tin: props.add(tin), jar: props.add(jar), book: props.add(book), men: [],
    }; things.set(t, it);
    if (!o.visit.quests.past('seven-doors', 'stair') && !o.visit.quests.late('seven-doors')) for (const role of MEN) {
      const b = new FoeBody({ kind: OWN.shield, id: 0, struck: null } as unknown as Foe, 'npc', role, await partsOf(role)); (o.game.light as { edge?: { on(o: THREE.Object3D): void } }).edge?.on(b.body.group);
      // (no slab: he has a door)
      for (const c of [...b.body.group.children]) if ((c as THREE.Mesh).geometry instanceof THREE.BoxGeometry) c.visible = false; await props.fighter(b.body.group); it.men.push(b);
    }
    const miss = t.cast.get('miss-fu').body, tung = t.cast.get('tung').body; miss.sockets.gripL.add(it.tin); it.tin.rotation.x = PI; tung.sockets.gripL.add(it.jar); tung.sockets.gripR.add(it.book);
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, id = 'seven-doors', past = (s: string): boolean => quests.past(id, s) && (quests.on(id) || quests.done(id)), done = quests.done(id), waits = (quests.open(t.quest) || quests.on(id)) && !(step === null && amid(o)), chose = quests.chose(id, 'bolt');
    const looks = [...o.visit.streets.at('fu-door'), ...o.visit.streets.at('door-gallery')], late = quests.late(id);
    // her gap, with a chair across it until the six doors are back
    it.hers.visible = waits || done; const back = past('stair') || done; it.herChair.visible = waits && !back;
    for (const [i, d] of it.doors.entries()) if (i < 6) d.visible = false; if (it.hers.visible && back) { const d = it.doors[0]; const p = on(WALL + 0.07, 12.9); d.visible = true; d.position.set(p.x, p.y + 0.005, p.z); d.rotation.set(0, turn(PI / 2), 0); }
    if ((waits && !back)) cast.put('gallery-neighbour', { ...WAITS, facing: turn(PI / 2) }); else cast.hide('gallery-neighbour');
    // the Fus
    const fus = waits || done, hung = past('hang') || done, d = it.doors[6]; it.his.visible = fus; it.string.visible = waits && !past('hang'); it.hisChair.visible = waits && !hung || step === 'ribbon';
    it.ribbon.visible = false; it.line.visible = done && chose === 'open' && looks.includes('ribbon-on-the-line');
    if (step === 'door') { const u = cast.put('tung', { ...on(0, 4.41), facing: RUN.out }); u.looks = () => o.game.hero.pos; } else if (step === 'stair') cast.put('tung', { ...TUNG, facing: RUN.out, sits: 0.44 }); else cast.hide('tung'); it.jar.visible = it.book.visible = true; it.tin.visible = true;
    const home = step === 'door' || step === 'fu' || step === 'hang' || step === 'bolt' || step === 'goodnight' || step === 'ribbon';
    if (home) cast.put('miss-fu', step === 'hang' ? by(-0.8, 0.85, 2.51) : step === 'bolt' ? by(-0.75, 0.8, 0.35) : step === 'goodnight' ? by(-0.7, 0.6, PI / 2 + 0.3) : step === 'ribbon' ? by(-0.85, 0.8, PI / 2 + 0.25) : by(...MISS)); else if (done && chose === 'open') cast.put('miss-fu', by(-0.85, 0.7, 0)); else cast.hide('miss-fu');
    if ((home || (waits && step === null)) && !hung) cast.put('mr-fu', by(0, 0.36, 0, 0.46)); else if (step === 'ribbon' || (done && chose === 'open')) cast.put('mr-fu', by(0, 0.55, 0)); else cast.hide('mr-fu');
    if (hung) { t.props.group.add(d); hangs(d, step === 'ribbon' || (done && chose === 'open') ? 1.9 : step === 'bolt' ? 0.5 : 0); } else if (past('door')) { t.props.group.add(d); d.scale.setScalar(1); brought(d); } else if (step === 'stair') { const p = on(0, 4.55); d.visible = true; d.position.set(p.x, p.y + 0.42, p.z); d.rotation.set(-PI / 2 + 0.46, RUN.out, 0, 'YXZ'); } else if (step !== 'door') d.visible = false;
    if (step === null || late) t.scene(null);
  },
  /* (she and her gap are not in the way of mission 3 when it begins here) */ before(t) { let was = amid(t.o); return { tick() { const now = amid(t.o); if (now !== was) { was = now; story.sets(t, null); } } }; },
  acts: {
    stair, door: lift,
    hang: (t) => { const d = things.get(t)!.doors[6], from = new THREE.Vector3(BY.x, BY.y, BY.z); return holds(t, 'hang', 'Hang the door', 3, TO, (k) => { if (k <= 0) { brought(d); return; } const s = Math.min(1, k * 3), e = s * s * (3 - 2 * s); hangs(d, 0.9 * (1 - e)); d.position.lerpVectors(from, P.copy(d.position), e); d.rotation.set(-0.16 * (1 - e), HOME.out + (d.rotation.y - HOME.out) * e, 0, 'YXZ'); things.get(t)!.string.visible = things.get(t)!.hisChair.visible = false; if (t.cast.has('mr-fu')) t.cast.hide('mr-fu'); }); },
    ribbon: (t) => {
      const it = things.get(t)!, a = new THREE.Vector3(), b = new THREE.Vector3(); t.scene('ribbon'); let tied = 0, held = false; const act = holds(t, 'ribbon', 'Hold still', 3, TO, (k) => { tied = k; if (k > 0.05) t.cue('ties-the-ribbon'); });
      // (it is over when the last word is said)
      const offer = { id: 'ribbon', at: TO, reach: 2.6, word: 'Hold still', hold: 3, press: () => { held = true; tied = 1; } };
      return { ...act, tick(dt) { if (!held) act.tick!(dt); else if (t.quiet) t.done(); }, offers: () => (held ? [] : [offer]), draw() { const r = it.ribbon; r.visible = tied > 0.3; if (!r.visible) return; t.cast.get('mr-fu').body.sockets.gripL.getWorldPosition(a); t.cast.get('miss-fu').body.sockets.gripR.getWorldPosition(b); r.position.copy(a); r.lookAt(b); r.scale.z = a.distanceTo(b); } };
    },
  },
  end(t) { t.o.game.hero.empty(); things.delete(t); },
};
