// The long way down (missions/m11-m15.md, M13, 7 and 8): out of Uncle Shing's window under Kang's umbrella, a hundred and sixty metres of rain in four goes, right across the
// gorge, with eleven red lights behind him (hunt.ts): on to a ledge of the great arch, a street, a bridge, and down to the terrace with Kang's door frame. All of it is the city's
// own but the boards on the arch (where.ts, LANDS). In front of him the New Tower goes dark. All told in the city's metres, except what is at the door frame.
import * as THREE from 'three/webgpu';
import { abs, normalView, positionView, smoothstep, uniform } from 'three/tsl';
import type { Beat, Extra, Game, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import type { Lends } from '../../zone/city/lent';
import { power } from '../../zone/city/now';
import { among } from '../among';
import { flat, once, shot } from '../m2/talks';
import { Cast } from '../m4/cast';
import { FEI, YUN } from '../m4/folk';
import { PUBLIC } from '../m5-folk';
import { farLamp } from '../m7/far-lamp';
import { gives } from '../m7/glide';
import { FRAME } from '../m7/set';
import { FRAMED } from '../m7/where';
import type { Goes } from '../plain';
import type { Standing } from '../standing';
import { HUNT, Hunt } from './hunt';
import { BOARDS, EDGES, FRAME_MARKS, LANDS, LAST } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** what is drawn of them, by the beat: how many red lights, the lamp's light, the line, the shots */
export const SKY = { reds: 0, spot: null as Vec | null, hot: 0, line: null as Vec | null, fires: 0 };
const quiet = (): void => { Object.assign(SKY, { reds: 0, spot: null, hot: 0, line: null, fires: 0 }); };

/** The ledge of the arch: boards on a scaffold that somebody mends it from, in metres of its own middle */
export function ledge(s: Set4): void {
  const { shape } = s, { hx, hz } = BOARDS, STEEL: Paint = { scan: 'metal-flaking', tint: [0.45, 0.4, 0.34], wet: 0.7, grime: 0.7 }; s.floor(-hx, hx, 0, -hz, hz, P.planks, 0.16);
  for (const x of [-hx + 0.2, 0, hx - 0.2]) { shape.tube([[x, -0.16, -hz], [x, -0.16, hz]], 0.06, STEEL, 6); for (const z of [-hz + 0.2, hz - 0.2]) shape.tube([[x, -9, z], [x, z < 0 ? 1.1 : 0, z]], 0.05, STEEL, 6); shape.tube([[x, -8.6, -hz + 0.2], [x, -0.3, hz - 0.2]], 0.035, STEEL, 5); }
  shape.tube([[-hx + 0.2, 1.05, -hz + 0.2], [hx - 0.2, 1.05, -hz + 0.2]], 0.035, STEEL, 6); s.box(-hx, hx, 0, 1.1, -hz, -hz + 0.12, STEEL, { unseen: true }); /* (a low yellow edge says where he jumps) */ shape.box([hx - 0.16, 0, -hz], [hx, 0.1, hz], { scan: 'plain', tint: [0.75, 0.62, 0.2] });
  shape.tube([[-hx + 0.4, 0, -hz + 0.5], [-hx + 0.4, 2.8, -hz + 0.5]], 0.04, STEEL, 6); shape.box([-hx + 0.28, 2.7, -hz + 0.38], [-hx + 0.52, 2.98, -hz + 0.62], { scan: 'plain', tint: [1, 0.36, 0.2], glow: 0.9 }, { bevel: 0.05 });
}
/** a red storm lantern on a pole at each landing the city has itself, told in the city's metres */
export function lamps(s: Set4): void { const { shape } = s, STEEL: Paint = { scan: 'metal-flaking', tint: [0.4, 0.38, 0.35], wet: 0.6, grime: 0.6 }; for (const [x, y, z] of POLES) { shape.tube([[x, y, z], [x, y + 3, z]], 0.045, STEEL, 7); shape.box([x - 0.14, y + 2.9, z - 0.14], [x + 0.14, y + 3.24, z + 0.14], { scan: 'plain', tint: [1, 0.36, 0.2], glow: 0.9 }, { bevel: 0.05 }); } }
const POLES = [[131, 250, -57.6], [112.5, 211, -13], [163, 192, 50]] as const;
export const DOWN_LIGHTS: readonly Lends[] = [...POLES, [LANDS[1]!.x - 3.6, LANDS[1]!.y - 0.2, LANDS[1]!.z - 2.9] as const].map(([x, y, z]): Lends => ({ at: [x, y + 2.7, z], colour: [1, 0.4, 0.24], power: 60 }));
/** and by the door frame */
export const FRAME_LIGHTS: readonly Lends[] = ([[FRAME.x, FRAME.high + 0.1, FRAME.z + 0.7, 34], [0.7, 1.5, 19.7, 22]] as const).map(([x, y, z, strong]): Lends => { const p = FRAMED.to(x, y, z); return { at: [p.x, p.y, p.z], colour: [1, 0.64, 0.38], power: strong }; });

/** The eleven behind him, the lamp of one of them with its light, the line they aim down, and the shots */
class Pack implements Extra {
  private readonly reds: THREE.InstancedMesh; private readonly hulls: THREE.InstancedMesh; private readonly shots: THREE.InstancedMesh; private readonly cone: THREE.Mesh; private readonly line: THREE.Mesh; private readonly strong = uniform(0); private readonly all: THREE.Mesh[]; private readonly made: THREE.Material[];
  private readonly pack = new THREE.Vector3(); private readonly eye = new THREE.Vector3(); private readonly to = new THREE.Vector3(); private readonly m = new THREE.Matrix4(); private readonly back = { x: 0, z: -1 }; private t = 0; private near = false;
  constructor(private readonly city: Game) {
    const glow = (hex: number, much: number): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(hex).multiplyScalar(much), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), light = (r: number, g: number, b: number): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(r, g, b) });
    const beam = glow(0xdfe8ff, 1), aim = glow(0xff3020, 6); aim.opacity = 0.8; beam.opacityNode = abs(normalView.z).pow(2.5).mul(this.strong).mul(smoothstep(1.5, 9, positionView.z.negate())); this.made = [beam, aim, light(7, 0.5, 0.35), new THREE.MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.5 }), light(8, 5, 2)];
    this.reds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), this.made[2], HUNT.reds); this.hulls = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.16, 0.5), this.made[3], HUNT.reds); this.shots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 2.2), this.made[4], 14);
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(HUNT.light.wide, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), beam); this.line = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 1).translate(0, 0, 0.5), aim); this.reds.name = 'the red lights';
    this.all = [this.reds, this.hulls, this.cone, this.line, this.shots]; for (const o of this.all) { o.frustumCulled = false; city.scene.add(o); } city.extras.add(this);
  }
  draw(dt: number): void {
    const { m, to, eye, pack, back, cone, line, shots, city: { hero: { pos: h, vel } } } = this, on = SKY.reds > 0; for (const o of this.all) o.visible = on; if (!on) { this.near = false; return; } this.t += dt; const { t } = this;
    // (behind him is where he comes from)
    const v = Math.hypot(vel.x, vel.z); if (v > 1) { const k = 1 - Math.exp(-dt * 1.2); back.x += (-vel.x / v - back.x) * k; back.z += (-vel.z / v - back.z) * k; } const l = Math.hypot(back.x, back.z) || 1, bx = back.x / l, bz = back.z / l;
    to.set(h.x + bx * HUNT.behind, h.y + 5.5, h.z + bz * HUNT.behind); if (!this.near) { this.near = true; pack.copy(to); } pack.lerp(to, 1 - Math.exp(-dt * 1.7));
    for (let i = 0; i < HUNT.reds; i++) { const up = i < SKY.reds, side = (i - 5) * 2.6 + Math.sin(t * 0.9 + i * 2.1), far = (i % 3) * 2.2, x = pack.x + bz * side + bx * far, y = up ? pack.y + Math.abs(i - 5) * 0.5 + 0.6 * Math.sin(t * 1.3 + i) : -900, z = pack.z - bx * side + bz * far; this.reds.setMatrixAt(i, m.makeTranslation(x, y, z)); this.hulls.setMatrixAt(i, m.makeTranslation(x, y + 0.2, z)); if (i === 5) eye.set(x, y, z); }
    this.reds.instanceMatrix.needsUpdate = this.hulls.instanceMatrix.needsUpdate = true; const { spot, line: aim } = SKY; cone.visible = !!spot; line.visible = !!aim;
    if (spot) { cone.position.copy(eye); to.set(spot.x, spot.y, spot.z); cone.lookAt(to); cone.scale.set(1, 1, eye.distanceTo(to)); this.strong.value = 0.05 + 0.1 * SKY.hot; }
    if (aim) { line.position.copy(eye); to.set(aim.x, aim.y + 1, aim.z); line.lookAt(to); line.scale.set(1, 1, eye.distanceTo(to) + 8); line.updateMatrixWorld(true); }
    shots.visible = SKY.fires > 0; if (SKY.fires > 0) { SKY.fires -= dt; for (let i = 0; i < 14; i++) { const far = ((t * 60 + i * 5) % 40) / 40; m.extractRotation(line.matrixWorld).setPosition(eye.x + (h.x - eye.x) * far * 1.3 + (i % 2 ? 0.4 : -0.4), eye.y + (h.y + 1 - eye.y) * far * 1.3, eye.z + (h.z - eye.z) * far * 1.3); shots.setMatrixAt(i, m); } shots.instanceMatrix.needsUpdate = true; }
  }
  stop(): void { for (const o of this.all) { o.removeFromParent(); o.geometry.dispose(); } for (const x of this.made) x.dispose(); this.city.extras.delete(this); }
}
/** in a test there is no picture, and none of them */
export const pack = once((city: Game): Pack | null => (typeof document === 'undefined' ? null : new Pack(city)));

/** the people on the bridge he comes down on, by its two rails: their screen has just told them about him */
const WATCH = [[109.6, -10.6, 1.4], [110.6, -12.2, 1.1], [112.2, -8.6, 2.3], [114.8, -7.6, 2.8], [117.4, -15.4, 0.1], [119.8, -16.6, -0.2], [121.6, -14.6, -0.9], [116.2, -7.9, 3.1]] as const;
export function watching(city: Game): void { const c = Cast.in(city); if (c.has('m13 watch 0')) return; WATCH.forEach(([x, z, facing], i) => { const w = c.put(`m13 watch ${i}`, { ...PUBLIC[i % PUBLIC.length]!, seed: 1360 + i }, { x, y: LANDS[3]!.y, z, facing }); w.looks = () => (flat(city.hero.pos, w.pos) < 16 ? city.hero.pos : null); }); }
export const gone = (city: Game): void => { Cast.in(city).clear('m13 watch'); };

/** where he begins each go, and begins it again: each time looking at the next. (The first landing lies along the bridge, not off its edge: there he looks between the two, so that he sees its mark, and straight on is over the edge) */
export const starts = (i: number): Mark => { const { x, y, z } = LANDS[i]!, to = LANDS[i + 1] ?? FRAMED.to(FRAME.x, 0, FRAME.z), next = Math.atan2(to.x - x, to.z - z), out = Math.atan2(EDGES[0]!.x - x, EDGES[0]!.z - z); return { at: V(x, y + 0.05, z), facing: i ? next : out + (next - out) * 0.75 }; };
/** how it goes just now: whoever plays it by keys asks (tests/one/m13-hands.ts) */
export interface Flight { readonly hunt: Hunt; readonly on: number; readonly again: number; readonly to: Vec }
let way: Flight | null = null; export const flight = (): Flight | null => way;
type Seen = Vec & { readonly sees: true };
/** s he may stand on something else on the way before he is set back */ const LOST = 5;
/** on his third go a mast stands before the bridge (117.5, -50), and he slid down it: first out over the street, and then along it */ const ROUND = { on: 3, by: { x: 111, y: 240, z: -56 } } as const;
/** Four goes. Whoever falls, or is shot down, begins again at the last landing he stood on */
export const glide = (city: Game, /** the place there is made */ comes: (at: Vec) => Promise<void>): Beat => () => {
  const { hero, fight } = city, { fighter, phys } = fight; hero.umbrella = true; pack(city); quiet(); SKY.reds = HUNT.reds; watching(city);
  let on = 1, air = 0, open = 0, shut = false, clear = false, again = 0, lost = 0, /** the edge he has been led to, and from there on it is the next lamp */ led = 0, word: (() => void) | null = null, asked = false, night = 0, dark = false; const door = FRAMED.to(FRAME.x, 0, FRAME.z + 2);
  const hunt = new Hunt((what) => { if (what === 'found') city.sound('dry_fire', hero.pos); if (what === 'hit' || what === 'missed') { SKY.fires = 0.5; city.sound('hit_metal', hero.pos); if (what === 'hit') city.cam.shake?.(0.25); } });
  const says = (id: string): void => { word?.(); word = city.says(`m13/glide.${id}`); }, begins = (i: number): void => { hero.fold(); city.put(starts(i)); city.cam.pitch = /* (the first lies 69 m below, and only 60 m off) */ i ? -0.36 : -0.62; air = open = lost = led = 0; shut = clear = false; hunt.loses(HUNT.calm); if (LANDS[i + 1]) void comes(LANDS[i + 1]!); }, back = (): void => { again++; begins(on - 1); };
  begins(0); void comes(LANDS[2]!);
  /** (whoever has something over him, nobody sees from above) */ const under = (p: Vec): boolean => { const hit = phys.cast(p.x, p.y + 2.2, p.z, 0, 1, 0, 16); return !!hit; };
  const stands = (): number => (hero.grounded ? LANDS.findIndex((l) => Math.abs(hero.pos.y - l.y) < 1.8 && flat(hero.pos, l) < l.r) : -1);
  /** on foot he is led to the edge he jumps from, in the air to the next lamp */
  const next = (): Vec => { if (on > LAST) return door; const l = LANDS[on - 1]!; const e = EDGES[on - 1]!; return (led < on || /* (he has walked away from it again) */ flat(hero.pos, e) > 4) && hero.grounded && Math.abs(hero.pos.y - l.y) < 1.8 && flat(hero.pos, l) < l.r + 4 ? e : /* (he flies there: the arrow showed the way on foot) */ { ...(on === ROUND.on && !clear ? ROUND.by : LANDS[on]!), sees: true } as Seen; };
  const playing = {
    hunt, get again() { return again; }, get on() { return on; }, hands: 'walk' as const, get to() { return next(); },
    get todo() { return on > LAST ? { text: 'Go to the door frame', at: { ...door, y: door.y + 1.8 } } : { text: hero.st === 'glide' ? 'Steer for the next lamp' : 'Jump, and open the umbrella', at: { x: LANDS[on]!.x, y: LANDS[on]!.y + 3, z: LANDS[on]!.z } }; },
    /** (before he leaps, not when he is already falling: at every edge, for the four lie minutes apart) */
    get prompt() { return air > 0.25 ? { press: 'jump' as const, text: 'Hold: the umbrella' } : on <= LAST && hero.grounded && stands() === on - 1 ? { press: 'jump' as const, text: 'Jump, and hold: the umbrella' } : null; },
    tick(dt: number) {
      const { pos, vel } = hero, gliding = hero.st === 'glide', at = stands(); air = hero.grounded || gliding ? 0 : air + dt; if (led < on && on <= LAST && flat(pos, EDGES[on - 1]!) < 2 && Math.abs(pos.y - EDGES[on - 1]!.y) < 1.8) led = on; if (at >= on) { on = at + 1; hunt.loses(0.8); if (LANDS[on]) void comes(LANDS[on]!); }
      if (on === ROUND.on && (pos.x < ROUND.by.x + 3 || pos.z > ROUND.by.z + 14)) clear = true;
      // (as in mission 7: it carries him level at first, then goes down with him as steeply as the next landing asks for)
      if (gliding && on <= LAST) { const l = LANDS[on]!, { down, on: ahead } = gives(pos.y - l.y, flat(pos, l), (open += dt)); vel.y = -down; if (ahead < 1) { vel.x *= ahead ** 0.12; vel.z *= ahead ** 0.12; } if (!shut && open > 0.5 && down > 5) { shut = true; city.sound('umbrella_close', pos); } } else if (!gliding) { open = 0; shut = false; }
      if (on <= LAST) { const cost = hunt.tick(dt, { pos, vel, grounded: hero.grounded, under: !!hunt.spot && under(pos) }); if (cost) fighter.hp = Math.max(0.01 * fighter.maxHp, fighter.hp - cost * fighter.maxHp); if (cost && fighter.hp <= 0.011 * fighter.maxHp) { fighter.hp = fighter.maxHp * 0.6; back(); } } else hunt.loses();
      SKY.spot = hunt.spot; SKY.hot = hunt.hot; SKY.line = hunt.aim?.at ?? null; SKY.reds = on > LAST ? 0 : HUNT.reds;
      if (on >= 2 && !asked) { asked = true; says('asked'); } if (on >= LAST) { if (!night) says('goodnight'); if (!dark) { dark = true; power('new-tower', false, 9); } const was = night; night += dt; if (was < 3 && night >= 3) says('all'); }
      const other = /* (or he hangs by his hands somewhere on the way, and nothing says how he gets off) */ (hero.grounded || hero.st === 'hang') && on <= LAST && at < 0 && flat(pos, LANDS[on - 1]!) > LANDS[on - 1]!.r + 4; lost = other ? lost + dt : 0; if ((on <= LAST && pos.y < LANDS[on]!.y - 7) || (on > LAST && pos.y < LANDS[LAST]!.y - 8) || hero.dead || lost > LOST) { if (on > LAST) { hero.fold(); city.put(starts(LAST)); } else back(); } return on > LAST && hero.grounded && flat(pos, door) < 2 ? 'done' : 'on';
    },
    skip() { hero.fold(); if (on < LAST) begins(on++); else { on = LAST + 1; const { at, facing } = FRAME_MARKS.door!; city.put({ at: FRAMED.to(at.x, at.y, at.z), facing: facing + FRAMED.out }); } },
    stop() { way = null; word?.(); hero.umbrella = false; hero.fold(); quiet(); if (dark) power('new-tower', true, 4); },
  } satisfies Goes & Record<string, unknown>;
  way = playing; return playing as unknown as Playing;
};

/** Yun and Fei by the door frame, in its metres */
export const waiting = (game: Game): { yun: Standing; fei: Standing } => { const c = Cast.in(game), put = (id: string, role: typeof YUN, x: number, z: number, facing: number): Standing => { const was = c.has(id); if (was) return was; const w = c.put(id, role, { x, z, facing }); w.looks = () => game.hero.pos; return w; }; return { /* (beside the door, not in the rubble left of it) */ yun: put('yun', YUN, FRAME.x + 2.95, FRAME.z + 1.1, -0.4), fei: put('fei', FEI, FRAME.x + 1.1, FRAME.z + 0.75, 0.4) }; };
/** Ten past nine: her phone, and one window far off lights up */
export const TEN = { do: 1.4, never: 7, lit: 11, over: 13.5 } as const;
const bo = once((game: Game) => farLamp(game));
export const tenPast: Beat = ({ game, fresh }) => {
  if (fresh) game.put('door'); const { yun, fei } = waiting(game), lamp = bo(game); let t = 0, n = 0, left = false, word: (() => void) | null = null; fei.looks = () => yun.pos; yun.looks = () => fei.pos;
  return { hands: 'walk', to: game.marks.door!.at, skip() { left = true; }, tick(dt) { t += dt; if (n < 1 && t > TEN.do) { n = 1; word = game.says('m13/ten-past.do'); } if (n < 2 && t > TEN.never) { n = 2; word?.(); word = game.says('m13/ten-past.never'); } if (n < 3 && t > TEN.lit) { n = 3; lamp?.on(); } return left || t > TEN.over ? 'done' : 'on'; }, lens: () => (t > TEN.lit - 1 ? shot(V(1.4, 1.75, 21.4), V(-9, 4, 50), 40) : null), stop() { word?.(); lamp?.on(); yun.looks = fei.looks = () => game.hero.pos; } } as Playing;
};
/** Bo's window goes with the story */
export const farOff = (game: Game): void => { bo(game)?.stop(); };
/** Morning: nine thousand soup bowls in crates. They'd believe a knock */
export const oneWay: Beat = ({ game }) => { game.put('door'); return among(game, 'm13/one-way', waiting(game), 'fei'); };
/** the crates along the terrace, with bowls in the open ones, in the frame's metres */
export function crates(s: Set4): void {
  const { shape } = s, WOOD: Paint = { scan: 'wood-planks', tint: [0.72, 0.55, 0.36], grime: 0.3 }, BONE: Paint = { scan: 'plain', tint: [0.85, 0.83, 0.77], wet: 0.6 }, GOLD: Paint = { scan: 'plain', tint: [0.75, 0.52, 0.18], metal: 1, wet: 0.5 };
  for (const [x, z, many] of [[-4.2, 21.2, 4], [-4.3, 22.4, 5], [-4.1, 23.6, 3], [-4.2, 24.8, 4], [4.2, 20.4, 5], [4.3, 21.6, 3]] as const) {
    for (let i = 0; i < many; i++) { const y = i * 0.66, a = x + 0.05 * Math.sin(i * 7 + z), b = z + 0.04 * Math.cos(i * 5 + x); shape.box([a - 0.55, y, b - 0.5], [a + 0.55, y + 0.62, b + 0.5], WOOD, { bevel: 0.02 }); for (const k of [-0.51, 0.49]) shape.box([a - 0.58, y + 0.08, b + k], [a + 0.58, y + 0.18, b + k + 0.03], { ...WOOD, tint: [0.5, 0.36, 0.22] }); } s.box(x - 0.6, x + 0.6, 0, many * 0.66, z - 0.55, z + 0.55, WOOD, { unseen: true });
    for (let i = 0; i < 6; i++) { const u = x - 0.34 + (i % 3) * 0.34, v = z - 0.2 + (i > 2 ? 0.4 : 0), y = many * 0.66 - 0.04; shape.tube([[u, y, v], [u, y + 0.09, v]], 0.13, BONE, 14, true); shape.tube([[u, y + 0.09, v], [u, y + 0.1, v]], 0.135, GOLD, 14, true); }
  }
}
