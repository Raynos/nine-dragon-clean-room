// The bare cliff: a ledge, a freezing wind, and one steel door that Zhen has guarded for a year (missions/m16-m20.md, M16, step 4 and "The door"). She is no
// enemy here. She turns every cut with the flat, stands wherever he is aiming, and never lets steel ring; only what falls on her from the pipe over the door
// locks their blades. Then she gives no step, and the door does.
//
// Metres, y up. The door stands on z 0 and the rock behind it; the ledge goes out to +z, and there is nothing after it.
import { LOCK } from '../../duel/clips';
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Mark, Playing } from '../../../pages/one/types';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import type { HeroState } from '../../hero/state';
import { Moves } from '../../moves/moves';
import { hash2 } from '../../core/rng';
import { herself, locks, Stands } from '../m10/sister';
import { flat } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { airAt, dressed } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';
import { shot } from '../standing';
import { plate } from './signs';
import { ease, talk16, V } from './talk';

const mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.05, z), facing });
/** half the ledge's width and how far out it goes; the door: half its width, its height; the pipe over it that he comes down from; where she stands */
export const LEDGE = { hx: 8, out: 6.6, door: { hx: 1.7, high: 3.3 }, pipe: { y: 4.05, z: 0.62, r: 0.45 }, at: V(0, 0, 1.15), him: V(0, 0, 3.6) } as const;
export const SHEET = 'the steel door', BEHIND = 'the light behind the door';

export const ledge: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, { hx, out, door, pipe } = LEDGE, ROCK: Paint = { scan: 'concrete-stained', tint: [0.34, 0.36, 0.4], wet: 0.45, grime: 0.8 }, IRON: Paint = { ...P.iron, tint: [0.26, 0.27, 0.29] };
  s.floor(-hx, hx, 0, -0.2, out, { ...ROCK, scan: 'paving-granite', tint: [0.86, 0.9, 0.98], grime: 0.4 }, 1.2); s.floor(-door.hx - 0.4, door.hx + 0.4, -0.02, -8, -0.2, P.cast, 0.6);
  // the cliff, in slabs that don't quite meet; round the door it is cast, and black behind it
  for (let i = 0; i < 150; i++) { const x = -34 + hash2(i, 1) * 68, y = -46 + hash2(i, 2) * 84, w = 3 + hash2(i, 3) * 6, h = 3 + hash2(i, 4) * 7, z = -0.5 + 1.1 * hash2(i, 5) - (Math.abs(x) + w > 9 ? 0 : 0.7); if (Math.abs(x) < w + 3 && y - h < 5.6 && y + h > -1.4) continue; shape.at([x, y, z - 3], 8 * (hash2(i, 6) - 0.5), () => shape.box([-w, -h, -3], [w, h, 3], { ...ROCK, tint: [0.3 + 0.1 * hash2(i, 7), 0.32 + 0.1 * hash2(i, 7), 0.36 + 0.1 * hash2(i, 7)] }, { bevel: 0.35 })); }
  for (const k of [-1, 1]) s.box(Math.min(k * door.hx, k * 9), Math.max(k * door.hx, k * 9), -1.4, 6.4, -1.2, 0, P.cast); s.box(-door.hx, door.hx, door.high, 6.4, -1.2, 0, P.cast); shape.box([-34, -50, -7], [34, 40, -6.4], ROCK);
  for (const k of [-1, 1]) shape.box([Math.min(k * door.hx, k * (door.hx + 0.28)), 0, -0.05], [Math.max(k * door.hx, k * (door.hx + 0.28)), door.high + 0.28, 0.1], IRON, { bevel: 0.03 }); shape.box([-door.hx, door.high, -0.05], [door.hx, door.high + 0.28, 0.1], IRON, { bevel: 0.03 });
  // the warm duct comes up out of the dark on the left, and goes in at the side; over the door it runs level, and one can stand on it
  shape.tube([[-6.4, -26, 1.2], [-6.4, 3.2, 1.2], [-6.1, 3.85, 1], [-5.4, 4.05, 0.75], [-4.4, pipe.y, pipe.z], [4.2, pipe.y, pipe.z], [4.9, pipe.y, 0.2], [4.9, pipe.y, -1]], pipe.r, { scan: 'metal-green', tint: [0.42, 0.5, 0.48], wet: 0.3, grime: 0.7 }, 16); for (let x = -4; x < 4.4; x += 2) shape.tube([[x - 0.05, pipe.y, pipe.z], [x + 0.05, pipe.y, pipe.z]], pipe.r + 0.05, IRON, 16);
  s.box(-4.6, 4.4, pipe.y - pipe.r, pipe.y + pipe.r, pipe.z - 0.42, pipe.z + 0.42, IRON, { unseen: true, tone: 'floor', clear: true });
  // the cable goes in over the top of it, and a lamp hangs there; along the ledge the small door for staff, with a book on a string
  shape.tube([[7, 34, 60], [3.4, 13, 22], [1.4, 6.4, 5], [0.9, 5.5, 0.2], [0.9, 5.5, -1.5]], 0.2, { scan: 'plain', tint: [0.05, 0.05, 0.055], wet: 0.3 }, 12); s.lamp([0, 3.55, 0.35], [0.82, 0.92, 1], 16, 9); s.lamp([5.9, 2.6, 0.25], [1, 0.72, 0.42], 8, 6);
  shape.box([5.4, 0, -0.02], [6.4, 2.1, 0.06], { scan: 'metal-green', tint: [0.4, 0.5, 0.48], grime: 0.6 }, { bevel: 0.02 }); shape.tube([[6.24, 1.05, 0.06], [6.24, 1.05, 0.14]], 0.03, P.brass, 8, true); shape.tube([[6.75, 1.5, 0.05], [6.77, 1.2, 0.1]], 0.008, P.cloth, 5); shape.box([6.62, 0.95, 0.03], [6.92, 1.2, 0.09], { scan: 'plain', tint: [0.5, 0.42, 0.28] }, { bevel: 0.01 });
  // frost along the foot of the wall and on the edge
  for (let i = 0; i < 240; i++) { const x = -hx + hash2(i, 11) * 2 * hx, z = i % 2 ? 0.02 + hash2(i, 12) * 0.5 : out - 0.1 - hash2(i, 12) * 0.7, w = 0.03 + hash2(i, 13) * 0.07; if (Math.abs(x) < door.hx && z < 1) continue; shape.tube([[x, 0.001, z], [x, 0.003 + 0.003 * hash2(i, 14), z]], w * 1.7, { scan: 'plain', tint: [0.34, 0.38, 0.44], wet: 0.5 }, 9, true); }
  // (nobody goes over the edge: a rail he is held by, thin and seen)
  for (const x of [-hx, -hx / 2, 0, hx / 2, hx]) shape.tube([[x, 0, out - 0.12], [x, 1, out - 0.12]], 0.025, IRON, 6); shape.tube([[-hx, 1, out - 0.12], [hx, 1, out - 0.12]], 0.02, IRON, 6); s.box(-hx, hx, 0, 6, out - 0.1, out, IRON, { unseen: true, clear: true }); for (const k of [-1, 1]) s.box(Math.min(k * hx, k * (hx + 0.2)), Math.max(k * hx, k * (hx + 0.2)), 0, 6, 0, out, IRON, { unseen: true, clear: true });
  const sheet = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x5a6066, roughness: 0.42, metalness: 0.85 }), add = (g: THREE.BufferGeometry, x: number, y: number, z: number): void => { const m = new THREE.Mesh(g, steel); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; sheet.add(m); };
  add(new THREE.BoxGeometry(door.hx * 2 - 0.02, door.high - 0.02, 0.09), 0, door.high / 2, 0); for (const y of [0.35, 1.2, 2.05, 2.9]) add(new THREE.BoxGeometry(door.hx * 2 - 0.1, 0.1, 0.05), 0, y, 0.06); for (const k of [-1, 1]) for (const y of [0.5, 1.65, 2.8]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), k * (door.hx - 0.03), y, 0.07);
  for (const [ids, w, h, x, y, ground, ink] of [[['air-works', 'no-flame'], 1.5, 0.78, 0, 2.47, '#e7e1d0', '#a3241c'], [['dust'], 1.5, 0.22, 0, 1.63, '#d8b53a', '#1b1c1e']] as const) { const p = plate(ids, w, h, { ground, ink }); p.position.set(x, y, 0.095); sheet.add(p); }
  sheet.name = SHEET; const light = new THREE.Mesh(new THREE.PlaneGeometry(door.hx * 2, door.high), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 6.4, 5) })); light.position.set(0, door.high / 2, -1.1); light.name = BEHIND; light.visible = false;
  const town = painted() ? [dressed([[0, 1.7, 3], [-5, 1.7, 5], [5, 1.7, 5]] as never, airAt(18.9, 0.5, 0.8), 0, Array.from({ length: 90 }, (_, i) => { const a = hash2(i, 21) * Math.PI, d = 60 + hash2(i, 22) * 260, c = 0.24 + 0.14 * hash2(i, 23); return [Math.cos(a) * d, -70 + hash2(i, 24) * 60, 20 + Math.sin(a) * d, 10 + hash2(i, 25) * 9, 90, 10 + hash2(i, 26) * 9, 40 * hash2(i, 27), c, c * 0.88, c * 0.82, hash2(i, 28) < 0.6 ? 'h' : 'p', 30]; }) as never)] : [];
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: [...s.solids, { tone: 'wall', x: 0, y: door.high / 2, z: -0.05, hx: door.hx, hy: door.high / 2, hz: 0.06 }], anchors: [{ id: 'pipe', x: 2.4, y: pipe.y + 1.4, z: 1.12, land: V(2.4, pipe.y + pipe.r, pipe.z), first: true }] }, solids: s.light, lamps: shape.lamps, things: [sheet, light, ...town], lights: { clock: 18.9, bearing: 200, open: 1.2, faces: 1 },
    marks: { start: mark(3.2, 4.6), before: mark(0, 3.6), edge: mark(0, 4.8) }, box: { min: V(-hx, -1.4, 0), max: V(hx, 2, out) },
  };
};

/** Out of the wind and up to her. She doesn't draw yet */
export const door: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const her = new Stands(game, LEDGE.at, 0); her.bare = true; her.looks = () => game.hero.pos; let talk: Playing | null = null;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : LEDGE.him; }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k), lens: (dt) => talk?.lens?.(dt) ?? null,
    tick(dt) { if (!talk && flat(game.hero.pos, her.pos) < 2.7 && game.hero.grounded) talk = talk16(game, 'door', her, 'zhen'); return talk ? talk.tick(dt) : 'on'; }, stop() { talk?.stop(); her.stop(); },
  } as Playing;
};

/** How fast she is there; how near the door she lets him; s till she has driven him out to the edge if he only hacks at her; s that he has to hold */
export const KEEP = { pace: 5.4, line: 1.7, drives: 14, holds: 2.6, shows: 22 } as const;
/** She before the door, with no renderer: she strikes nobody. */
export class Keeper implements Mind {
  readonly look: Shown = { stance: 'stands', k: 0 }; readonly dogged = true; readonly stays = true; readonly swivel = 9; /** s since she turned something aside; how often */ turned = 9; n = 0; drives = 0; locked = false; private t = 0;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly on: (e: 'turns' | 'locks' | 'drives') => void) {}
  /** where she has to be so that he doesn't get past: on the line from him to the door, near it */
  get place(): { x: number; z: number } { const h = this.f.fight.hero.pos, k = this.drives > 0; /* (he is over her: she steps out from under the pipe and looks up) */ if (h.y > 2.5) return { x: Math.max(-1.5, Math.min(1.5, h.x * 0.75)), z: LEDGE.at.z + 1.25 }; return { x: Math.max(-1.5, Math.min(1.5, h.x * 0.75)), z: k ? Math.min(h.z - 1.3, LEDGE.out - 2.2) : LEDGE.at.z }; }
  tick(): void { const DT = 1 / 60; this.turned += DT; this.t += DT; if (this.drives > 0 && (this.drives -= DT) <= 0) this.t = 0; }
  fight(): boolean {
    const { f, b } = this, { fight } = f, h = fight.hero.pos; b.face(h, 9); if (this.locked) return true; const p = this.place, dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = Math.hypot(dx, dz); if (d > 0.08) b.put({ x: f.pos.x + (dx / d) * Math.min(d, KEEP.pace / 60), y: f.pos.y, z: f.pos.z + (dz / d) * Math.min(d, KEEP.pace / 60) });
    // (whoever only hacks at her for a while is walked out to the edge, and she goes back and waits)
    if (this.t > KEEP.drives && this.n > 4 && this.drives <= 0 && h.y < 1) { this.drives = 1.6; this.n = 0; this.on('drives'); }
    if (h.y < 1.2 && fight.hero.grounded && (this.drives > 0 ? h.z < LEDGE.out - 1.2 && Math.hypot(h.x - f.pos.x, h.z - f.pos.z) < 1.7 : h.z < KEEP.line && Math.abs(h.x) < 2.6)) fight.fighter.step(0, 0.5, 0.16);
    return true;
  }
  blow(b: Blow) { if (this.locked) return { amount: 0, poise: 0, knock: 0, blocked: true }; if (b.drop) { this.locked = true; this.on('locks'); } else { this.turned = 0; this.n++; this.on('turns'); } return { amount: 0, poise: 0, knock: 0, blocked: true }; }
  slips(): boolean { return false; }
}
const NONE: Attack = { id: 'none', name: '', strike: 'arc', from: [0, 1], wind: 1, recover: 1, cd: 99, mul: 0, reach: 1, arc: 1, lock: 0.1 } as Attack;
export function keeperIn(game: Pick<Game, 'fight'>, on: (e: 'turns' | 'locks' | 'drives') => void): { foe: Foe; her: Keeper } { let her!: Keeper; const own = { id: 'zhen-door', family: 'gang', name: 'Zhen', zh: '', levels: [1, 20], outline: '', asks: '', /* (nothing hurts her, and the screen shows no number: `endless`, src/mmo/hud/target.ts) */ hp: 1e5, speed: 3, keep: 2, poise: 1e6, radius: 0.34, height: 1.68, elite: true, attacks: [NONE], mind: (f: Foe, b: Grip) => (her = new Keeper(f, b, on)) } as unknown as OwnKind, foe = game.fight.spawn('cleaver_boy', game.fight.fighter.level, { ...LEDGE.at }, { own, facing: 0, committed: true }); foe.wake(); return { foe, her }; }

/** He goes for the door, and she has to stop him. It can't be lost */
export const clash: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('before'); const { fight, hero, scene } = game, body = new Stands(game, LEDGE.at, 0), sheet = scene.getObjectByName(SHEET), light = scene.getObjectByName(BEHIND), was = fight.moves; fight.moves = new Moves(fight, { does: () => true }); let t = 0, held = 0, falls = -1, note = 0;
  const { foe, her } = keeperIn(game, (e) => { if (e === 'turns') game.sound('duel_touch', foe.chest); else if (e === 'locks') { game.sound('land_heavy', foe.pos); game.sound('duel_roll', foe.chest); game.cam.shake?.(0.3); } else game.sound('rustle', foe.pos); }); body.looks = () => hero.pos; body.tick = () => { body.t += 1 / 60; Object.assign(body.pos, foe.pos); body.facing = foe.facing; }; game.wears(foe, { group: new THREE.Group(), draw() { /* her own body is drawn */ } });
  const from = { ...foe.pos }, at = (): number => ease(held / KEEP.holds), tip = (): number => (falls < 0 ? 0 : Math.min(1, (falls / 0.85) ** 2));
  const playing: Playing = {
    get hands() { return her.locked ? 'none' as const : 'all' as const; }, get to() { return her.locked || t < 6 ? null : V(2.4, LEDGE.pipe.y + LEDGE.pipe.r, LEDGE.pipe.z); }, get prompt() { return her.locked && falls < 0 ? { text: 'Hold', press: 'interact' as const, hold: KEEP.holds, far: held / KEEP.holds } : null; },
    use: () => (!her.locked && t > KEEP.shows ? { at: V(2.4, LEDGE.pipe.y + 0.9, LEDGE.pipe.z), word: 'Up on the pipe, and cut on the way down', mute: true as const, press() { /* it only says so */ } } : null), skip() { her.locked = true; falls = 9; },
    tick(dt) {
      t += dt; if (!her.locked) { Object.assign(from, foe.pos); fight.fighter.hp = Math.max(1, fight.fighter.hp); return 'on'; }
      if (falls < 0) { const z = from.z + (0.42 - from.z) * at(); foe.carry(() => V(from.x, 0, z), 0); hero.carry(V(from.x, 0.05, z + LOCK.apart), 0); hero.facing = Math.PI; if (game.hand.isHeld('interact')) held += dt; else held = Math.max(0, held - dt * 0.6); if ((note -= dt) <= 0 && held > 0) { note = 0.7; game.sound('groan', foe.pos); } if (held >= KEEP.holds) { falls = 0; if (light) light.visible = true; game.sound('steel_snap', foe.pos); } return 'on'; }
      const old = falls; falls += dt; if (old < 0.85 && falls >= 0.85) { game.sound('land_heavy', foe.pos); game.sound('block_fall', foe.pos); } return falls > 1.5 ? 'done' : 'on';
    },
    draw() { body.locked = her.locked ? 0 : null; if (her.locked) body.t = t; if (!her.locked && her.turned < 0.3) (body as unknown as { st: HeroState }).st.action = { name: 'parry', t: her.turned }; if (sheet) sheet.rotation.x = -tip() * (Math.PI / 2); if (falls >= 0 && body.body) { const a = tip() * (Math.PI / 2); body.body.group.position.set(from.x, Math.cos(a) * 0.05 + 0.12 * tip(), 0.2 - Math.sin(a) * 0.4 - tip() * 0.6); body.body.group.rotation.x = -a * 0.92; } },
    body(): HeroState | null { if (!her.locked) return null; const z = falls < 0 ? hero.pos.z : 0.42 + LOCK.apart - 2 * tip(); return { pos: V(from.x, 0.05 + 0.25 * tip(), z), facing: Math.PI, vel: V(0, 0, 0), grounded: true, mode: tip() > 0.6 ? 'cower' : 'move', armed: true, ...locks(t), blow: null, lookAt: V(foe.pos.x, 1.4, foe.pos.z) } as HeroState; },
    lens() { if (!her.locked) return null; if (falls < 0) return shot(V(from.x + 2.1, 1.5, foe.pos.z + 1.35), V(from.x, 1.28, foe.pos.z + 0.45), 44 - 5 * at(), game.camera.aspect); return shot(V(from.x + 0.9, 1.75, 4.1 - falls), V(0, 1.2 - 0.5 * tip(), -1.5), 50, game.camera.aspect); },
    stop() { fight.moves = was; if (!foe.gone) fight.remove(foe); if (body.body) body.body.group.rotation.x = 0; body.stop(); if (sheet) sheet.rotation.x = 0; if (light) light.visible = false; },
  } as Playing;
  return Object.defineProperties(playing, { her: { value: her }, foe: { value: foe } });
};
export { herself };
