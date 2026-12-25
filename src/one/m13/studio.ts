// Up to Uncle Shing, tea with him, and Mrs Fong's last cup (missions/m11-m15.md, M13, 5, 6 and 9): a lift with twelve guards in it, a warm room with rain on the glass, and a
// table for two among the valves. Both are closed places in the free air of the city (where.ts), drawn and solid only while he is in them. His face is the game's general one on
// purpose, until it is decided.
//
//   const room = studioRoom(t, city);   (mission 19 has its last talk in the same room)      const hall = valveRoom(t, city);
//
// Metres, y up. The lift is at +z, his desk in front of the glass at -z.
import * as THREE from 'three/webgpu';
import { abs, color, float, floor, fract, hash, mix, mx_noise_float, normalWorld, positionLocal, positionWorld, smoothstep, step, uniform, vec3 } from 'three/tsl';
import type { Beat, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SHING_BODY } from '../../foes/bosses/shing-body';
import { CREW, HO } from '../../foes/clips/crew';
import type { HeroState } from '../../hero/state';
import { dice } from '../../look/stand/street';
import { M } from '../../metrics';
import { among } from '../among';
import { FONG } from '../folk';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type Shape } from '../../look/hall/paints';
import { hash2 } from '../../core/rng';
import { comesTo } from '../../zone/city/now';
import type { Tools } from '../../zone/stories/story';
import { flat, shot } from '../m2/talks';
import { Cast } from '../m4/cast';
import { MARKS as RING } from '../m14/ring';
import { Closed, type Mover } from '../m19/closed';
import type { Standing } from '../standing';
import { STUDIO_AT, VALVE_AT } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, mark = (x: number, z: number, facing = PI): Mark => ({ at: V(x, 0.02, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more }), GOLD = plain([0.62, 0.4, 0.12], { metal: 1, wet: 0.6 }), CARD = plain([0.85, 0.82, 0.74]);
/** half the room, the lift's cabin, the desk's top, and where things lie on it */
export const ROOM = { hx: 5.6, hz: 5, high: 3.3, lift: { hx: 1.75, z0: 5.2, z1: 8.8 }, sits: V(0, 0, -3.5), desk: { hx: 1.15, z0: -3.05, z1: -2.2, y: 0.77 }, spike: V(-0.72, 0.77, -2.5), sheet: V(0.2, 0.775, -2.62), cards: V(0.78, 0.775, -2.45), phone: V(0.45, 0.77, -2.85), towel: V(5.2, 1.05, 0.6), window: V(2.9, 1.5, -5) } as const;
/** how it stands just now: the lift's doors, the receiver at his ear, in Tao's hand or on its rest, and the red lights outside */
export const STUDIO = { open: 0, call: 0 as 0 | 1 | 2, reds: 0, wheels: 0, cup: 0, pours: false };

export const STUDIO_MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 7), room: mark(0, 3.6), chair: mark(0.35, -1.35), window: mark(ROOM.window.x, -4.1) };
/** what moves in a place hangs in it, and says itself how */ type Moves = (dt: number, game: Game) => void;
const moves = (o: THREE.Object3D, how: Moves): THREE.Object3D => { o.userData.moves = how; return o; };
/** the city by night far under the glass: plain houses, most of their windows lit */
function night(): THREE.Object3D {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), side = step(abs(normalWorld.y), 0.5), along = mix(positionWorld.x, positionWorld.z, step(0.5, abs(normalWorld.x))), u = along.div(2.6), v = positionWorld.y.div(3.2), cell = vec3(floor(u), floor(v), 1), dies = hash(cell.x.mul(37.7).add(cell.y.mul(911.3)).add(float(5000)));
  const pane = step(0.22, fract(u)).mul(step(fract(u), 0.78)).mul(step(0.3, fract(v))).mul(step(fract(v), 0.78)).mul(side); m.colorNode = mix(color(0x1a1c20), color(0x0b0d10), pane); m.emissiveNode = mix(color(0xffb765), color(0xcfe0ff), step(0.75, fract(dies.mul(17)))).mul(pane).mul(step(dies, float(0.6))).mul(0.9);
  const many = 26, all = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, many), at = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < many; i++) { const z = -34 - 120 * hash2(i, 3), w = 12 + 12 * hash2(i, 4), top = -14 + 30 * hash2(i, 5) + (-34 - z) * 0.12; all.setMatrixAt(i, at.compose(new THREE.Vector3((hash2(i, 6) - 0.5) * (60 - z), top - 45, z), q, new THREE.Vector3(w, 90, 10 + 12 * hash2(i, 7)))); }
  all.frustumCulled = false; all.name = 'the city under the glass'; return all;
}
/** a lamp that hangs from the ceiling, and is one of those that burn */
const hangs = (s: Set4, x: number, y: number, z: number, high: number, colour: [number, number, number], power: number): void => { s.shape.tube([[x, y + 0.1, z], [x, high, z]], 0.012, plain([0.05, 0.05, 0.05]), 5); s.lamp([x, y, z], colour, power, 10); };
/** the studio, drawn into `s`; what comes back hangs in it by itself (`moves`) */
export function buildsStudio(s: Set4): THREE.Object3D[] {
  const { shape } = s, r = dice(1306), { hx, hz, high: H, lift, desk, spike, sheet, cards, phone, towel, window: win } = ROOM, WALL: Paint = { scan: 'wood-dark', tint: [0.5, 0.3, 0.17], wet: 0.2, grime: 0.2 }, STEEL: Paint = { scan: 'metal-sheet', tint: [0.6, 0.55, 0.45], grime: 0.3 };
  s.floor(-hx, hx, 0, -hz - 1, hz + 0.2, P.planks); shape.box([-2.6, 0, -4.4], [2.6, 0.014, -0.4], plain([0.34, 0.06, 0.05])); s.box(-hx - 0.3, -hx, 0, H, -hz, hz, WALL); s.box(hx, hx + 0.3, 0, H, -hz, hz, WALL); for (const k of [-1, 1]) s.box(k < 0 ? -hx : lift.hx, k < 0 ? -lift.hx : hx, 0, H, hz, hz + 0.3, WALL); s.box(-lift.hx, lift.hx, 2.5, H, hz, hz + 0.3, WALL); s.box(-lift.hx, lift.hx, 0, 2.5, hz, hz + 0.1, STEEL, { unseen: true, clear: true }); shape.box([-hx, H, -hz], [hx, H + 0.2, hz], plain([0.3, 0.22, 0.14]));
  // the glass wall, its frame, and beyond it the valley
  s.box(-hx, hx, 0, H, -hz - 0.1, -hz, STEEL, { unseen: true, clear: true }); for (const x of [-hx, -3.4, 0, 1.7, 4.1, hx]) shape.box([x - 0.05, 0, -hz - 0.06], [x + 0.05, H, -hz + 0.05], GOLD); for (const y of [0.35, 2.7]) shape.box([-hx, y - 0.04, -hz - 0.05], [hx, y + 0.04, -hz + 0.04], GOLD);
  // the lift
  s.floor(-lift.hx, lift.hx, 0, lift.z0, lift.z1, STEEL); for (const k of [-1, 1]) s.box(k < 0 ? -lift.hx - 0.1 : lift.hx, k < 0 ? -lift.hx : lift.hx + 0.1, 0, 2.6, lift.z0, lift.z1, STEEL); s.box(-lift.hx, lift.hx, 0, 2.6, lift.z1, lift.z1 + 0.1, STEEL); shape.box([-lift.hx, 2.6, lift.z0], [lift.hx, 2.7, lift.z1], STEEL); s.lamp([0, 2.62, 7], [1, 0.86, 0.66], 24, 7); shape.box([-0.5, 2.57, 6.7], [0.5, 2.6, 7.3], plain([1, 0.86, 0.66], { glow: 0.9 }));
  // the desk: a gold lamp, the telephone, the spike with its cards, an arrest sheet, a stack of white cards with a gold edge
  s.box(-desk.hx, desk.hx, 0, desk.y, desk.z0, desk.z1, WALL, { bevel: 0.03 }); shape.box([-desk.hx - 0.04, desk.y - 0.03, desk.z0 - 0.04], [desk.hx + 0.04, desk.y, desk.z1 + 0.04], plain([0.16, 0.08, 0.05], { wet: 0.6 })); shape.tube([[spike.x, desk.y, spike.z], [spike.x, desk.y + 0.62, spike.z]], 0.005, STEEL, 8); shape.box([spike.x - 0.07, desk.y, spike.z - 0.07], [spike.x + 0.07, desk.y + 0.015, spike.z + 0.07], STEEL);
  for (let i = 0; i < 46; i++) { const a = r() * 0.05, b = r() * 0.05; shape.box([spike.x - 0.075 + a, desk.y + 0.03 + i * 0.0105, spike.z - 0.05 + b], [spike.x + 0.055 + a, desk.y + 0.033 + i * 0.0105, spike.z + 0.035 + b], CARD); }
  shape.box([sheet.x - 0.11, desk.y, sheet.z - 0.15], [sheet.x + 0.11, desk.y + 0.004, sheet.z + 0.15], CARD); for (let i = 0; i < 6; i++) shape.box([sheet.x - 0.085, desk.y + 0.004, sheet.z + 0.02 + i * 0.018], [sheet.x + 0.02 + 0.06 * r(), desk.y + 0.0048, sheet.z + 0.025 + i * 0.018], plain([0.05, 0.05, 0.06])); shape.box([sheet.x - 0.05, desk.y + 0.004, sheet.z - 0.12], [sheet.x + 0.05, desk.y + 0.0048, sheet.z - 0.01], plain([0.45, 0.4, 0.36]));
  for (let i = 0; i < 14; i++) { shape.box([cards.x - 0.09, desk.y + i * 0.0045, cards.z - 0.06], [cards.x + 0.09, desk.y + 0.0035 + i * 0.0045, cards.z + 0.06], i % 2 ? GOLD : CARD); } shape.box([cards.x - 0.084, desk.y + 0.062, cards.z - 0.054], [cards.x + 0.084, desk.y + 0.0645, cards.z + 0.054], CARD);
  shape.box([phone.x - 0.1, desk.y, phone.z - 0.09], [phone.x + 0.1, desk.y + 0.07, phone.z + 0.09], plain([0.03, 0.03, 0.03], { wet: 0.8 })); shape.tube([[-0.42, desk.y, -2.85], [-0.42, desk.y + 0.38, -2.85]], 0.012, GOLD, 8); shape.tube([[-0.42, desk.y + 0.34, -2.85], [-0.42, desk.y + 0.44, -2.85]], 0.12, GOLD, 20, true); s.lamp([-0.42, desk.y + 0.42, -2.85], [1, 0.72, 0.36], 9, 6);
  hangs(s, -3.6, 2.6, 0.5, H, [1, 0.72, 0.4], 38); hangs(s, 3.4, 2.6, 1.8, H, [1, 0.72, 0.4], 38); shape.box([-0.3, 0, -3.95], [0.3, 0.44, -3.3], plain([0.2, 0.05, 0.04]), { bevel: 0.05 }); shape.box([-0.32, 0.4, -4.02], [0.32, 1.25, -3.9], plain([0.2, 0.05, 0.04]), { bevel: 0.05 });
  // the warm pipe with a towel on it
  shape.tube([[hx - 0.18, 0, towel.z], [hx - 0.18, 1.1, towel.z], [hx - 0.18, 1.1, towel.z + 1.3], [hx - 0.18, 0, towel.z + 1.3]], 0.04, GOLD, 10); shape.box([hx - 0.25, 0.62, towel.z + 0.35], [hx - 0.11, 1.17, towel.z + 0.85], plain([0.82, 0.78, 0.7]), { bevel: 0.03 });
  const time = uniform(0), rain = new THREE.MeshStandardNodeMaterial({ roughness: 0.05, transparent: true, depthWrite: false }), run = smoothstep(0.25, 0.6, mx_noise_float(vec3(positionLocal.x.mul(16), positionLocal.y.mul(1.4).add(time.mul(1.1)), 2))); rain.colorNode = mix(color(0x0a1016), color(0x9fb4c8), run); rain.opacityNode = mix(float(0.28), float(0.5), run);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, H), rain); pane.position.set(0, H / 2, -hz - 0.03); pane.name = 'rain on the glass'; const reds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 0.5, 0.35) }), 11), m = new THREE.Matrix4(); reds.frustumCulled = false; reds.name = 'eleven red lights';
  const horn = new THREE.Group(), black = new THREE.MeshStandardNodeMaterial({ color: 0x0b0b0c, roughness: 0.25 }); for (const [y, h, q] of [[0, 0.15, 0.014], [0.085, 0.035, 0.03], [-0.085, 0.035, 0.03]] as const) { const c = new THREE.Mesh(new THREE.CylinderGeometry(q, q, h, 14), black); c.position.y = y; c.castShadow = true; horn.add(c); } horn.name = 'the receiver'; let t = 0;
  moves(horn, (dt, game) => {
    t += dt; time.value = t; for (let i = 0; i < 11; i++) reds.setMatrixAt(i, m.makeTranslation(win.x - 3 + i * 0.75, i < STUDIO.reds ? 1.6 + 0.9 * Math.abs(Math.sin(i * 2.3)) + 0.06 * Math.sin(t * 2 + i) : -50, -hz - 6 - (i % 3) * 2)); reds.instanceMatrix.needsUpdate = true;
    if (STUDIO.call === 1) { horn.position.set(ROOM.sits.x - 0.125, 1.13, ROOM.sits.z + 0.1); horn.rotation.set(-0.55, 0, -0.12); } else if (STUDIO.call === 2) { const h = game.hero.pos, f = game.hero.facing; horn.position.set(h.x + Math.sin(f - 0.5) * 0.3, h.y + 1.25, h.z + Math.cos(f - 0.5) * 0.3); horn.rotation.set(0.4, f, 0); } else { horn.position.set(phone.x, desk.y + 0.1, phone.z); horn.rotation.set(0, 0, PI / 2); }
  });
  return [pane, reds, horn, night()];
}
/** the lift's two leaves */
export const STUDIO_MOVERS: readonly Mover[] = [-1, 1].map((k): Mover => ({ draw: (l) => { l.box([-ROOM.lift.hx / 2, 0, -0.03], [ROOM.lift.hx / 2, 2.5, 0.03], { scan: 'metal-sheet', tint: [0.6, 0.55, 0.45], grime: 0.3 }, { bevel: 0.01 }); }, at: (o) => { o.makeTranslation(k * (ROOM.lift.hx / 2 + ROOM.lift.hx * 0.96 * STUDIO.open), 0, ROOM.lift.z0 - 0.06); } }));
/** what hangs in a closed place, moved in every picture while he is in it */
const alive = (room: Closed, of: () => readonly THREE.Object3D[]): Closed => { const { game } = room.at; game.extras.add({ draw(dt: number) { if (room.room.on) for (const o of of()) (o.userData.moves as Moves | undefined)?.(dt, game); }, stop: () => undefined }); return room; };
const closed = (t: Tools, city: Game, of: Omit<ConstructorParameters<typeof Closed>[2], 'builds'>, builds: (s: Set4) => THREE.Object3D[]): Closed => { let all: THREE.Object3D[] = []; return alive(new Closed(t, city, { ...of, builds: (s) => (all = builds(s)) }), () => all); };
export const studioRoom = (t: Tools, city: Game): Closed => closed(t, city, { id: 'studio', at: STUDIO_AT, marks: STUDIO_MARKS, movers: STUDIO_MOVERS, burns: 1, air: () => ({ sky: [0.13, 0.105, 0.08], ground: [0.09, 0.064, 0.044] }), holds: (q) => Math.abs(q.x) < ROOM.hx + 1 && q.z > -ROOM.hz - 1.5 && q.z < ROOM.lift.z1 + 1 && q.y > -2 && q.y < 5 }, buildsStudio);
/** twelve round him, all facing the doors; the one at his shoulder is Ho */
const AROUND: readonly (readonly [number, number])[] = [[0.62, 6.75], [-0.62, 6.7], [-1.35, 6.4], [1.35, 6.45], [-0.45, 5.8], [0.5, 5.75], [1.3, 5.7], [-1.3, 5.75], [-1.4, 7.15], [-0.95, 7.9], [0.95, 7.95], [1.35, 7.2]];
const shingOf = (game: Game): Standing => { const c = Cast.in(game), was = c.has('shing'); if (was) return was; const w = c.put('shing', SHING_BODY, { x: ROOM.sits.x, z: ROOM.sits.z, facing: 0 }); w.st.mode = 'sit'; return w; };
const twelveOf = (game: Game): Standing[] => { const c = Cast.in(game); return AROUND.map(([x, z], i) => c.has(`guard ${i}`) ?? c.put(`guard ${i}`, i ? { ...CREW[i % CREW.length]!, seed: 1500 + i } : HO, { x, z, facing: PI })); };
/** they stay in the lift: whoever comes in later finds nobody of them */
const alone = (game: Game): Standing => { Cast.in(game).clear('guard'); STUDIO.reds = 0; return shingOf(game); };
/** the receiver at his ear, or not */
const calls = (shing: Standing, yes: boolean): void => { STUDIO.call = yes ? 1 : 0; shing.st.contact = yes ? { weight: 1, right: { x: ROOM.sits.x - 0.15, y: 1.06, z: ROOM.sits.z + 0.15, curl: 1 } } as never : undefined; };

/** Twelve guards, and he in the middle of them. Nobody draws */
export const LIFT = { mother: 2.6, coat: 6.2, two: 10.2, opens: 13, over: 15 } as const;
export const lift: Beat = ({ game }) => {
  game.put('start'); const twelve = twelveOf(game), ho = twelve[0]!; STUDIO.open = 1; STUDIO.reds = 0; calls(shingOf(game), true); let t = 0, n = 0, left = false, word: (() => void) | null = null; const says = (id: string): void => { word?.(); word = game.says(`m13/lift.${id}`); }, order = ['mother', 'coat', 'two'] as const;
  ho.speaks = () => !!game.saying?.startsWith('m13/lift.') && !game.saying.endsWith('coat');
  return {
    hands: 'none', skip() { left = true; }, tick(dt) { t += dt; STUDIO.open = t < LIFT.opens ? Math.max(0, 1 - t / 1.4) : Math.min(1, (t - LIFT.opens) / 1.2); while (n < order.length && t > LIFT[order[n]!]) says(order[n++]!); return left || t > LIFT.over ? 'done' : 'on'; },
    lens(): Lens { return t < LIFT.opens ? shot(V(1.25 - 0.03 * t, 2.2, 5.45), V(0.1, 1.42, 7.1), 62) : shot(V(0.1, 2.2, 8.6), V(0, 1.1, -2.5), 50); }, stop() { word?.(); ho.speaks = null; STUDIO.open = 0; Cast.in(game).clear('guard'); },
  } as Playing;
};
/** He is on the telephone, writes a card, and waves him in; then they talk */
export const tea: Beat = ({ game }) => {
  const shing = alone(game); game.put('chair'); calls(shing, true); let t = 0, talk: Playing | null = null, word: (() => void) | null = null; shing.looks = () => (t > 3 ? game.hero.pos : null);
  return { hands: 'none', skip() { if (talk) talk.skip?.(); else t = 9; }, draw: (dt, k) => talk?.draw?.(dt, k), tick(dt) { if (talk) return talk.tick(dt); t += dt; if (!word && t > 0.8) word = game.says('m13/studio.sixty-one'); if (t > 5) { word?.(); calls(shing, false); game.sound('dry_fire', ROOM.phone); talk = among(game, 'm13/tea', { shing }, 'shing'); } return 'on'; }, lens: (dt) => talk?.lens?.(dt) ?? shot(V(1.7, 1.5, -0.4), V(-0.1, 1.05, -3.3), 44), stop() { word?.(); talk?.stop(); } } as Playing;
};
/** The controls come back. What lies there can be looked at; then the telephone rings, and he takes the receiver out of his hand. She has already hung up */
export const DESK = { rings: 16, soon: 5, looks: 2.6, film: 1, see: 5.4, takes: 8.6, dead: 2.4 } as const;
const LOOK = [{ at: ROOM.towel, word: 'Take the towel', eye: V(3.9, 1.5, 1.2), near: 1.6 }, { at: ROOM.spike, word: 'Look at the cards', eye: V(-0.95, 1.5, -2.02), near: 1.5 }, { at: ROOM.sheet, word: 'Look at the sheet', eye: V(0.25, 1.35, -2.3), near: 1.5 }, { at: ROOM.cards, word: 'Take a white card', eye: V(0.85, 1.35, -2.1), near: 1.5 }] as const;
export const desk: Beat = ({ game, fresh }) => {
  if (fresh) game.put('chair'); const shing = alone(game), { hero } = game; calls(shing, false); shing.looks = () => hero.pos; const seen = new Set<number>(); let t = 0, on: 'free' | 'rings' | 'talks' | 'dead' = 'free', at = 0, look = -1, looks = 0, ring = 0, n = 0, helped = false, left = false, word: (() => void) | null = null;
  const to = (p: typeof on): void => { on = p; at = 0; }, says = (id: string): void => { word?.(); word = game.says(`m13/studio.${id}`); }, near = (p: Vec, d: number): boolean => flat(hero.pos, p) < d, take = V(ROOM.sits.x, 1.2, ROOM.desk.z1);
  return {
    get hands() { return look >= 0 || on === 'dead' ? 'none' as const : 'walk' as const; }, get to() { return on === 'talks' && at > DESK.takes ? V(0, 0, -1.6) : null; }, get at() { return on; }, skip() { left = true; },
    use() {
      if (look >= 0) return null; if (on === 'talks' && at > DESK.takes) return near(take, 1.7) ? { at: take, word: 'Take the receiver', press() { word?.(); word = null; shing.st.contact = undefined; STUDIO.call = 2; game.sound('dry_fire', take); to('dead'); } } : null;
      if (on !== 'free') return null; let best = -1, d = 9; LOOK.forEach((l, i) => { const f = flat(hero.pos, l.at); if (!seen.has(i) && f < l.near && f < d) { best = i; d = f; } }); const l = LOOK[best]; return l ? { at: { ...l.at }, word: l.word, press() { seen.add(best); look = best; looks = 0; /* (an invitation: mission 17 asks for it) */ if (best === 3) game.mark('card', 'taken'); game.sound(best === 3 ? 'pickup' : 'dry_fire', l.at); } } : null;
    },
    tick(dt: number) {
      t += dt; at += dt; if (look >= 0 && (looks += dt) > DESK.looks) look = -1; if (!helped && on === 'free' && look < 0 && game.hand.isHeld('attack')) { helped = true; says('help'); }
      if (on === 'free' && look < 0 && (t > DESK.rings || (seen.size === LOOK.length && t > DESK.soon))) to('rings'); if (on === 'rings') { if ((ring -= dt) < 0) { ring = 1.6; game.sound('ward_phone', ROOM.phone); } if (at > 2.6) { calls(shing, true); to('talks'); } }
      if (on === 'talks') { if (n < 1 && at > DESK.film) { n = 1; says('film'); } if (n < 2 && at > DESK.see) { n = 2; says('see-her'); } } const over = left || (on === 'dead' && at > DESK.dead); if (over) game.mark('card', 'left'); /* (only if he has not taken one) */ return over ? 'done' : 'on';
    },
    lens(): Lens | null { const l = LOOK[look]; if (l) return shot(l.eye, l.at, 34); return on === 'dead' ? shot(V(1.5, 1.6, -0.6), V(0, 1.2, -2.6), 44) : null; }, stop() { word?.(); calls(shing, false); shing.looks = null; },
  } as unknown as Playing;
};
/** It is the first thing he hasn't said yes to. Then boots in the corridor, the window, and eleven small red lights */
export const oneNight: Beat = ({ game }) => {
  const shing = alone(game); game.put('chair'); calls(shing, false); const talk = among(game, 'm13/one-night', { shing }, 'tao', 'shing'); let end = -1;
  return { hands: 'none', skip() { if (end < 0) talk.skip?.(); else end = 9; }, draw: (dt, k) => talk.draw?.(dt, k), tick(dt) { if (end < 0) { if (talk.tick(dt) !== 'done') return 'on'; talk.stop(); end = 0; game.put('window'); shing.looks = () => game.hero.pos; } end += dt; const was = STUDIO.reds; STUDIO.reds = Math.min(11, Math.floor(end / 0.24)); if (STUDIO.reds > was) game.sound('dry_fire', ROOM.window); return end > 4 ? 'done' : 'on'; }, lens: (dt) => (end < 0 ? talk.lens?.(dt) ?? null : shot(V(1.6, 1.8, -1.6), V(3, 1.6, -5.5), 52)), stop() { if (end < 0) talk.stop(); shing.looks = null; } } as Playing;
};

/** The valve hall under the lower streets: a small table among the wheels, laid for two; the drain beside her, running */
export const TABLE = { y: 0.74, hers: V(0, 0, -0.78), his: V(0, 0, 0.8), cup: V(0.06, 0.74, 0.3), pipe: V(-0.72, 0.9, -0.62), out: V(0, 0, 5.2) } as const;
export const VALVE_MARKS: Readonly<Record<string, Mark>> = { start: mark(TABLE.his.x, TABLE.his.z), out: mark(0, 2.2, 0) };
const RUST: Paint = { scan: 'metal-flaking', tint: [0.5, 0.3, 0.2], wet: 0.5, grime: 0.7 }, WHEELS = [[-4.3, 1.9, 0.9], [-1.9, 2.3, 1.15], [1.1, 1.8, 0.75], [3.7, 2.2, 1.2]] as const;
/** one of the four turns, slowly */
const wheel = (l: Shape, q: number): void => { const ring = Array.from({ length: 25 }, (_, i): [number, number, number] => [Math.cos((i / 24) * PI * 2) * q, Math.sin((i / 24) * PI * 2) * q, 0]); l.tube(ring, q * 0.07, RUST, 8); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; l.tube([[0, 0, 0], [Math.cos(a) * q, Math.sin(a) * q, 0]], q * 0.05, RUST, 7); } l.tube([[0, 0, -0.16], [0, 0, 0.06]], q * 0.14, RUST, 12, true); };
const VALVE_MOVERS: readonly Mover[] = WHEELS.map(([x, h, q], i): Mover => ({ draw: (l) => { wheel(l, q); }, at: (o) => { o.makeRotationZ(i === 1 ? performance.now() * 5e-5 : i * 0.7); o.setPosition(x, h, -4.55); } }));
function buildsValves(s: Set4): THREE.Object3D[] {
  const { shape } = s, W: Paint = { scan: 'concrete-cast', tint: [0.42, 0.44, 0.4], wet: 0.6, grime: 0.9 }, CLOTH = plain([0.75, 0.72, 0.64]), { y, cup, pipe } = TABLE, high = 5;
  s.floor(-6, 6, 0, -5, 6, W, 0.5, { wet: true }); s.box(-6.4, -6, 0, high, -5, 6, W); s.box(6, 6.4, 0, high, -5, 6, W); s.box(-6, 6, 0, high, -5.4, -5, W); s.box(-6, -0.8, 0, high, 6, 6.4, W); s.box(0.8, 6, 0, high, 6, 6.4, W); s.box(-0.8, 0.8, 2.3, high, 6, 6.4, W); s.box(-0.8, 0.8, 0, 2.3, 6.3, 6.4, W, { unseen: true, clear: true }); shape.box([-6, high, -5], [6, high + 0.2, 6], W); shape.box([-0.8, 0, 6.35], [0.8, 2.3, 6.4], plain([0.02, 0.02, 0.02]));
  for (const [x, h] of WHEELS) { shape.tube([[x, 0, -4.8], [x, high, -4.8]], 0.2, RUST, 14); shape.tube([[x, h, -4.8], [x, h, -4.5]], 0.14, RUST, 12); } for (const h of [3.4, 4.1]) shape.tube([[-6, h, -4.5], [6, h, -4.5]], 0.14, RUST, 12); shape.tube([[pipe.x - 0.25, 0, pipe.z], [pipe.x - 0.25, high, pipe.z]], 0.17, RUST, 16);
  s.box(-0.5, 0.5, 0, y, -0.42, 0.42, CLOTH, { unseen: true }); shape.box([-0.5, y - 0.03, -0.42], [0.5, y, 0.42], CLOTH, { bevel: 0.01 }); for (const x of [-0.44, 0.44]) for (const z of [-0.36, 0.36]) shape.tube([[x, 0, z], [x, y - 0.03, z]], 0.02, P.wood, 8); for (const z of [TABLE.hers.z, TABLE.his.z]) shape.tube([[0, 0, z], [0, 0.44, z]], 0.17, P.wood, 16, true);
  const bone = plain([0.8, 0.8, 0.74], { wet: 0.6 }); for (const [x, z] of [[cup.x, cup.z], [-0.12, -0.26]] as const) shape.tube([[x, y, z], [x, y + 0.055, z]], 0.036, bone, 16); for (const [x, h, z, power] of [[0.9, 2.1, 1.1, 18], [-1.5, 2.2, 1.5, 9], [-4.6, 3, 2, 28], [4.6, 3, 2, 28]] as const) hangs(s, x, h, z, high, [1, 0.74, 0.46], power);
  const china = new THREE.MeshStandardNodeMaterial({ color: 0x6a2f1c, roughness: 0.4 }), pot = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14).scale(1, 0.8, 1), china), spout = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 0.1, 10).rotateX(1.1).translate(0, 0.02, 0.1), china); pot.add(body, spout,
    /* lid, knob, foot, and the handle where her hand is */ new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.01, 20).translate(0, 0.057, 0), china), new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8).translate(0, 0.07, 0), china), new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.012, 20).translate(0, -0.058, 0), china), new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.0075, 10, 20).rotateY(Math.PI / 2).translate(0, 0.004, -0.092), china)); for (const o of pot.children) o.castShadow = true; pot.name = 'the teapot';
  const amber = new THREE.MeshStandardNodeMaterial({ color: 0xa8622a, roughness: 0.1 }), thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 8).translate(0, -0.5, 0), amber), full = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.002, 18), amber); thread.name = 'the tea'; for (const o of [thread, full]) o.frustumCulled = false;
  moves(pot, () => { const p = STUDIO.pours; pot.position.set(p ? cup.x + 0.02 : 0.3, p ? y + 0.24 : y + 0.06, p ? cup.z - 0.15 : -0.16); pot.rotation.x = p ? 0.55 : 0; const top = y + 0.205, low = y + 0.006 + 0.046 * STUDIO.cup; thread.position.set(cup.x + 0.02, p ? top : -9, cup.z - 0.035); thread.scale.y = Math.max(0.01, top - low); full.position.set(cup.x, low, cup.z); });
  return [pot, thread, full];
}
export const valveRoom = (t: Tools, city: Game): Closed => closed(t, city, { id: 'valves', at: VALVE_AT, marks: VALVE_MARKS, movers: VALVE_MOVERS, burns: 1.3, air: () => ({ sky: [0.12, 0.118, 0.1], ground: [0.08, 0.072, 0.056] }), holds: (q) => Math.abs(q.x) < 7 && q.z > -6 && q.z < 7 && q.y > -2 && q.y < 6 }, buildsValves);
const fong = (game: Game): Standing => { const c = Cast.in(game), was = c.has('fong'); if (was) return was; const w = c.put('fong', FONG, { x: TABLE.hers.x, z: TABLE.hers.z, facing: 0 }); w.st.mode = 'sit'; return w; };
/** She pours as long as they talk, and with her other hand she taps the pipe */
export const POURS = 46;
export const slowly: Beat = ({ game }) => {
  game.put('start'); const w = fong(game), talk = among(game, 'm13/slowly', { fong: w }, 'fong', 'tao', undefined, /* (he sits: seen as if he stood, there was only his hat; and a little from below, under its brim) */ 1.08); let t = 0; STUDIO.cup = 0; STUDIO.pours = false; const { his, cup, pipe } = TABLE, seat: HeroState = { pos: { x: his.x, y: game.hero.pos.y - M.bodySkin, z: his.z }, facing: PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', armed: false, action: null, clip: null, blow: null, lookAt: { x: 0, y: 1.2, z: TABLE.hers.z } } as unknown as HeroState;
  return {
    ...talk, skip: () => talk.skip?.(), body: () => seat, tick(dt: number) { t += dt; STUDIO.pours = t > 14 && STUDIO.cup < 1; if (STUDIO.pours) STUDIO.cup = Math.min(1, STUDIO.cup + dt / POURS); w.st.contact = STUDIO.pours ? { weight: 1, right: { x: cup.x + 0.02, y: TABLE.y + 0.25, z: cup.z - 0.27, curl: 0.8 }, ...(game.line === 'water' ? { left: { ...pipe, curl: 0.2 } } : {}) } as never : undefined; return talk.tick(dt); },
    lens: (dt: number): Lens | null => { const l = talk.lens?.(dt) ?? null; return l && game.line ? l : shot(V(1.7, 1.45, 1.2), V(0, 0.95, -0.2), 40); }, stop() { talk.stop(); STUDIO.pours = false; STUDIO.cup = 1; w.st.contact = undefined; },
  } as unknown as Playing;
};
/** Out, and on to the clinics: he stands on the clinic tower's street, a few steps above its three counters, where the next one begins. In the city's own metres */
export const clinics: Beat = ({ game, fresh }) => {
  const to = RING.start!.at, from = RING.out!; if (fresh || Math.hypot(game.hero.pos.x - from.at.x, game.hero.pos.z - from.at.z) > 40) { void comesTo(from.at); game.put(from); } let left = false;
  return { hands: 'walk', to, skip() { left = true; }, tick: () => (left || (flat(game.hero.pos, to) < 1.6 && Math.abs(game.hero.pos.y - to.y) < 1.5) ? 'done' : 'on'), stop() {} } as Playing;
};
