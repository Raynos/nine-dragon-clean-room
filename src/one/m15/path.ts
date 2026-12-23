// The path of planks before the Hanging Village (missions/m11-m15.md, M15, part 2): a metre and a half wide, a cliff at one hand and at the other nothing, and a
// long way down a street of gold windows. Old Sze sits on it and mends it. A first plain staging in a place of its own: it moves over to the district when both stand.
//
// Metres, y up. The cliff is at x 0, the path runs along z and he comes from +z; past x 1.5 there is nothing.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import { SZE_BODY, szeThings, type SzeThings } from '../../foes/bosses/sze-body';
import type { Foe } from '../../foes/foe';
import { dice } from '../../look/stand/street';
import { block } from '../../kit/grey';
import type { Ledge } from '../../kit/lines';
import { LinesView } from '../../kit/lines-view';
import { FoeBody } from '../../yard/bodies';
import { says } from '../cabin';
import { once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { Standing, shot } from '../standing';
import { plankName, planksOf, SZE, SzeFight, type SzeEvent } from './sze';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.02, z), facing });
export const PATH: Ledge = { at: V(0, 0, 0), along: V(0, 0, 1), out: V(1, 0, 0), half: 8, wide: 1.5 };
/** where the path begins and ends; where she sits and mends it; so near she speaks (m) */
export const WAY = { from: 24, to: -22, sits: 1.5, speaks: 4.2 } as const;
const ROCK: Paint = { scan: 'concrete-cast', tint: [0.62, 0.52, 0.42], wet: 0.1, grime: 0.8 }, BOARD: Paint = { ...P.planks, tint: [0.72, 0.58, 0.42] }, HEMP: Paint = { scan: 'plain', tint: [0.42, 0.32, 0.18], wet: 0 };

/** the planks that may go, each a solid of its own */
const planks = Array.from({ length: planksOf(PATH) }, (_, n) => ({ ...block(0, PATH.wide, -0.12, 0, n - PATH.half, n + 1 - PATH.half, 'floor'), of: plankName(n) }));
export const path: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1505), { half, wide } = PATH, things: THREE.Object3D[] = [];
  s.box(-6, 0, -30, 26, WAY.to - 6, WAY.from + 4, ROCK); for (let i = 0; i < 190; i++) { const y = -26 + r() * 48, z = WAY.to - 4 + r() * (WAY.from - WAY.to + 6), h = 0.5 + r() * 2.4, d = 0.06 + r() * (y > 2.6 || y < -1.5 ? 0.7 : 0.06), w = 0.6 + r() * 2.2; shape.box([-0.2, y, z], [d, y + h, z + w], { ...ROCK, tint: [0.5 + 0.2 * r(), 0.44 + 0.14 * r(), 0.36 + 0.1 * r()] }, { bevel: 0.08 }); }
  // firm boards before and behind, and a gate of posts at both ends
  for (const [a, b] of [[half, WAY.from], [WAY.to, -half]] as const) { s.box(0, wide, -0.3, 0, a, b, BOARD, { tone: 'floor' }); for (let z = a + 0.9; z < b; z += 1.8) { shape.box([0.05, -0.62, z], [wide + 0.05, -0.3, z + 0.16], P.wood); shape.tube([[0.05, -1.7, z + 0.08], [wide - 0.1, -0.45, z + 0.08]], 0.05, P.wood, 6, true); } }
  for (const z of [WAY.from, WAY.to - 0.3]) s.box(0, wide + 0.4, 0, 3, z, z + 0.3, P.wood);
  // under the planks that may go: only the two beams on their struts, at the wall, where nobody falls on them
  for (let z = -half; z <= half; z += 2) shape.tube([[0.02, -0.9, z], [0.5, -0.16, z]], 0.045, P.wood, 6, true);
  // the four ropes, as thick as a man, down from the lip on to the village's legs
  for (const z of [-19.5, -13, 13.5, 20]) { shape.tube([[-0.1, 26, z * 0.7], [1, 14, z * 0.9], [1.9, 5.4, z]], 0.3, HEMP, 12); for (let k = 0; k < 9; k++) shape.tube([[1.9 - 0.55 * k * 0.18, 5.4 + k * 1, z * (1 - 0.0125 * k) - 0.32], [1.9 - 0.55 * k * 0.18, 5.6 + k * 1, z * (1 - 0.0125 * k) + 0.32]], 0.05, { ...HEMP, tint: [0.3, 0.22, 0.12] }, 6); }
  // the houses over the path's ends: their backs on a ledge, their fronts on two long legs
  for (let i = 0; i < 7; i++) { const z = [-21, -16.4, -11.8, 11.6, 16.2, 20.8, 25][i], y = 4.6 + 1.1 * r(), h = 2.5, w = 1.95, deep = 2.4 + 0.5 * r(), warm = 0.55 + 0.35 * r(); shape.box([-0.1, y - 0.16, z - w], [deep, y, z + w], BOARD); shape.box([0, y, z - w + 0.1], [deep - 0.25, y + h, z + w - 0.1], { ...P.wood, tint: [0.62 + 0.3 * r(), 0.5 + 0.2 * r(), 0.42] }); shape.box([-0.1, y + h, z - w - 0.15], [deep + 0.35, y + h + 0.14, z + w + 0.15], P.roof); for (const k of [-0.9, 0.35]) shape.box([deep - 0.26, y + 0.8, z + k], [deep - 0.22, y + 1.75, z + k + 0.75], { scan: 'plain', tint: [1, 0.66, 0.3], glow: warm }); if (Math.abs(z) > 10) for (const k of [-1.5, 1.5]) shape.tube([[deep - 0.2, y - 0.1, z + k], [0.15, y - 3.6, z + k]], 0.075, P.wood, 7, true); shape.lamp({ at: [deep + 0.3, y - 0.4, z], colour: [1, 0.68, 0.34], power: 13, reach: 8, kind: 'lamp' }); }
  // the gold street, a long way under his boots; and the other side of the valley
  for (let i = 0; i < 420; i++) { const x = 7 + r() * 60, z = -80 + r() * 160, y = -78 + (Math.abs(x - 26) < 4 ? 0 : r() * 26); shape.box([x, y, z], [x + 0.9, y + 1.1, z + 0.9], { scan: 'plain', tint: [1, 0.62 + 0.2 * r(), 0.24], glow: 0.35 + 0.5 * r() }); }
  for (let i = 0; i < 26; i++) { const z = -120 + i * 9.4, w = 3.5 + r() * 3, h = -30 + r() * 62; shape.box([70 + r() * 16, -90, z - w], [96, h, z + w], { scan: 'concrete-cast', tint: [0.4 + 0.2 * r(), 0.42 + 0.16 * r(), 0.46], grime: 0.6 }); for (let k = 0; k < 9; k++) { const y = -60 + r() * (h + 58), q = z - w + r() * w * 1.8; shape.box([69.6, y, q], [70, y + 1.2, q + 1], { scan: 'plain', tint: [1, 0.7, 0.4], glow: 0.4 }); } }
  // every plank a mesh of its own, so that it can tip and go
  const wood = new THREE.MeshStandardNodeMaterial({ color: 0x7a5d40, roughness: 0.86 }); for (let n = 0; n < planks.length; n++) { const g = new THREE.Group(); g.name = plankName(n); g.position.set(0, 0, n + 0.5 - half); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(wide - 0.02 + 0.08 * Math.sin(n * 7 + k * 3), 0.07, 0.225).translate(wide / 2, -0.035, -0.375 + k * 0.25), wood); m.castShadow = m.receiveShadow = true; g.add(m); } things.push(g); }
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: [...s.solids, ...planks] }, solids: s.light, lamps: shape.lamps, things, gone: -14, lights: { clock: 18.4, open: 1, bearing: 118, faces: 0.65 }, marks: { start: mark(0.8, 21, Math.PI), fight: mark(0.75, 5.4, Math.PI), end: mark(0.8, -18, Math.PI) }, box: { min: V(0, -1, WAY.to), max: V(wide, 2, WAY.from) } };
};

/** a cord from here to there, with a belly */
class Cord {
  readonly group = new THREE.Group(); private readonly bits: THREE.Mesh[] = []; private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3();
  constructor(thick: number, many = 10) { const m = new THREE.MeshStandardNodeMaterial({ color: 0xc4ad7a, roughness: 0.9 }), g = new THREE.CylinderGeometry(thick, thick, 1, 6).rotateX(Math.PI / 2); for (let i = 0; i < many; i++) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = true; this.bits.push(q); this.group.add(q); } }
  lay(from: Vec, to: Vec, sag: number): void { const n = this.bits.length, at = (k: number, v: THREE.Vector3): THREE.Vector3 => v.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) - sag * 4 * k * (1 - k), lerp(from.z, to.z, k)); this.bits.forEach((q, i) => { at(i / n, this.a); at((i + 1) / n, this.b); q.position.copy(this.a).lerp(this.b, 0.5); q.scale.set(1, 1, Math.max(0.001, this.a.distanceTo(this.b))); q.lookAt(this.b); }); }
}
/** Old Sze in the fight: her body, the lead on its line, the knife behind the coil, and the planks as they stand */
class SzeView {
  readonly body: FoeBody; private readonly things: SzeThings; private readonly cord = new Cord(0.011, 14); private readonly tip = new THREE.Vector3(); private readonly fist = new THREE.Vector3(); private readonly to = new THREE.Vector3(); private flown = 0; private turn = 0; private readonly fell: number[] = [];
  constructor(private readonly game: Game, private readonly fight: SzeFight) {
    this.body = new FoeBody(fight.foe, 'npc', SZE_BODY); this.things = szeThings(this.body.body); game.scene.add(this.things.lead, this.cord.group); this.body.body.sockets.gripL.add(this.things.knife); this.things.knife.visible = false;
  }
  get group(): THREE.Object3D { return this.body.body.group; }
  draw(dt: number, him: Vec): void {
    const { fight: w, tip, fist, to, things, game } = this, { foe } = w; this.body.draw(dt, him, ''); this.body.body.sockets.gripR.getWorldPosition(fist); const act = foe.act, id = act?.a.id, s = Math.sin(foe.facing), c = Math.cos(foe.facing), left = act ? act.tell.strikeAt - w.fight.time : 0;
    things.knife.visible = id === 'knife'; things.sheathed.visible = id !== 'knife';
    if (act && id !== 'knife' && left > 0) {
      // it whirls: low and flat for his ankles, upright beside her head for his head; and it hangs still in the air for the moment before it goes
      this.flown = 0; const k = 1 - clamp(left / (act.tell.strikeAt - act.tell.t0), 0, 1), slow = clamp((left - 0.1) / SZE.quiet, 0, 1); this.turn += dt * (9 + 9 * k) * slow; const r = 0.45 + 0.35 * k, a = this.turn; if (id === 'ankles') to.set(fist.x + r * Math.cos(a), Math.max(0.12, fist.y - 0.45), fist.z + r * Math.sin(a)); else to.set(fist.x + s * r * Math.cos(a), fist.y + r * Math.sin(a), fist.z + c * r * Math.cos(a));
    } else if (act && id !== 'knife') { this.flown += dt; to.set(him.x - s * 0.2, id === 'ankles' ? 0.16 : 1.5, him.z - c * 0.2); }
    else if (w.winds >= 0) game.him.sockets?.gripR.getWorldPosition(to);
    else if (w.open > 0.25 && w.heels <= 0 && this.flown > 0) to.set(clamp(tip.x, 0.2, 1.4), 0.06, tip.z); // (it lies there, and she hauls it in)
    else { this.flown = 0; to.set(fist.x, fist.y - 0.34, fist.z); }
    tip.lerp(to, 1 - Math.exp(-dt * (this.flown > 0 || w.winds >= 0 ? 34 : 22))); things.lead.position.copy(tip); const far = fist.distanceTo(tip); things.lead.visible = w.winds < 0; this.cord.lay(fist, tip, w.winds >= 0 || far < 0.9 || (act && left > 0) ? 0.005 : 0.05 * far);
    // a loose plank hangs lower at one end and works; one that goes, goes turning
    w.planks.forEach((how, n) => { const g = game.scene.getObjectByName(plankName(n)); if (!g) return; const h = PATH.at.y; if (how === 'gone') { const t = (this.fell[n] = (this.fell[n] ?? 0) + dt); g.visible = t < 2.5; g.position.y = h - 4.9 * t * t; g.rotation.set(1.3 * t, 0, -0.9 * t); return; } this.fell[n] = 0; g.visible = true; const loose = how === 'loose', bears = loose ? clamp(w.bears[n] / SZE.holds, 0, 1) : 0; g.position.y = h - (loose ? 0.035 + 0.09 * bears : 0); g.rotation.set(loose ? 0.05 + 0.03 * Math.sin(w.fight.time * 5 + n) + 0.12 * bears * Math.sin(w.fight.time * 31) : 0, 0, loose ? -0.045 : 0); });
  }
  stop(): void { this.things.lead.removeFromParent(); this.cord.group.removeFromParent(); }
}
/** she as she sits there with a plank across her knees, for the talk; made as the place opens */
export const sits = once((game: Game) => { const s = new Standing(game.scene, SZE_BODY, { x: 0.7, z: WAY.sits, facing: 0 }, { parts: { fittings: SZE_BODY.fittings } as never }); szeThings(s.body).lead.visible = false; game.extras.add(s); return s; });
/** every plank back in its place, for one more try in a place that stays open */
const whole = (game: Game): void => { const { phys } = game.fight; for (const p of planks) if (phys.isGone(p.of)) { phys.restoreBuilding(p.of); for (const id of phys.loadedCells()) { phys.addBuilding(id, p.of, planks); break; } } for (const p of planks) { const g = game.scene.getObjectByName(p.of); if (g) { g.visible = true; g.position.y = 0; g.rotation.set(0, 0, 0); } } };

/** Eighty-eight houses, and one way in. He walks up to her, and she throws him the end of a harness */
export const walk: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const she = sits(game), { hero } = game; she.hide(false); she.put(0.62, WAY.sits, 0); she.st.mode = 'sit'; she.st.seat = 0.12; let talk: Playing | null = null; const who = (): string | null => says('m15/clip-on', game.line); let last = 'sze'; she.looks = () => (hero.pos.z < 12 ? hero.pos : null); she.speaks = () => who() === 'sze';
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : she.pos; }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k),
    lens(): Lens | null { if (!talk) return null; const k = game.camera.aspect, h = hero.pos, f = she.pos; return last === 'tao' ? shot(V(1.5, 1.5, f.z + 0.4), V(h.x, 1.4, h.z), 40, k) : shot(V(2.3, 1.5, h.z - 0.7), V(f.x, 0.75, f.z), 44, k); },
    tick(dt) { last = who() ?? last; if (talk) return talk.tick(dt); if (hero.grounded && hero.pos.z < WAY.sits + WAY.speaks) { talk = game.talk('clip-on'); she.st.mode = 'move'; she.st.seat = undefined; } return 'on'; },
    stop() { talk?.stop(); she.looks = she.speaks = null; she.hide(true); },
  };
};

const HEARD: Partial<Record<SzeEvent['type'], readonly [string, 'hers' | 'his']>> = { whirr: ['wind_rush', 'hers'], lands: ['land_heavy', 'his'], loose: ['hit_metal', 'hers'], falls: ['step_wood', 'his'], wound: ['grapple_hit', 'his'], hauled: ['grapple_zip', 'hers'], dragged: ['land', 'his'], swings: ['grapple_zip', 'hers'] };
/** the two of them on their line, with everything that is drawn for it; `ends` takes all of it off again */
interface Tied { fight: SzeFight; draw(dt: number): void; ends(): void }
function tied(game: Game, tries: number): Tied {
  const { hero, him, scene } = game, fight = new SzeFight(game.fight, hero, { path: PATH, she: 0, tries, on: (e) => { const s = HEARD[e.type]; if (s) game.sound(s[0], s[1] === 'hers' ? fight.foe.pos : hero.pos); if (e.type === 'part' && e.part === 2) game.cue('stage-2'); } });
  // (her body, his on the rope, and the line itself; all three off again on every way out)
  const before = new Set(scene.children), view = new SzeView(game, fight), drawn = typeof document === 'undefined' ? null : new LinesView({ rope: fight.rope }, { hero, fight: game.fight, place: game.fight.place }, scene), update = Object.hasOwn(him, 'update') ? him.update : null; game.wears(fight.foe as Foe, view); game.light.edge?.on(view.group); const more = scene.children.filter((o) => !before.has(o)); drawn?.wears(null, him); drawn?.wears(fight.foe as Foe, view.body.body);
  return { fight, draw(dt) { drawn?.draw(dt, hero.pos, game.camera); }, ends() { fight.stop(); view.stop(); if (update) him.update = update; else if (drawn) delete (him as { update?: unknown }).update; for (const o of more) o.removeFromParent(); whole(game); } };
}
/** the fight hands them on to the talk as they hang there: nothing is taken off and put on again between the two */
const hang = new WeakMap<Game, Tied>();
/** Neither can throw the other off and stay on. It ends when he no longer climbs back */
export const sze: Beat = ({ game, tries }) => {
  sits(game).hide(true); game.put('fight'); game.light.reset(); whole(game); const on = tied(game, tries), { fight } = on;
  const playing: Playing = {
    duel: true, hands: 'all',
    get prompt() { if (fight.winds >= 0) return { press: 'grapple' as const, text: 'Haul', hold: SZE.haul, far: fight.hauled }; const { rope } = fight; return rope.has && !rope.up && !rope.comes ? { press: 'jump' as const, text: 'Climb back' } : null; },
    tick() { fight.tick(game.hand.isHeld('grapple')); if (fight.state === 'won') { hang.set(game, on); return 'done'; } return fight.state === 'lost' ? 'lost' : 'on'; },
    draw: (dt) => on.draw(dt), stop() { if (hang.get(game) !== on) on.ends(); },
  };
  return Object.assign(playing, { sze: fight });
};
/** They hang there, side by side, and talk. Whoever comes back to it hangs beside her at once, and has not to beat her twice */
export const rope: Beat = ({ game }) => {
  let on = hang.get(game); hang.delete(game); if (!on) { sits(game).hide(true); game.put('fight'); game.light.reset(); whole(game); on = tied(game, 0); on.fight.ends(); }
  const { hero } = game, both = on, { fight } = both; let talk: Playing | null = null; const who = (): string | null => says('m15/good-rope', game.line);
  const playing: Playing = {
    duel: true, hands: 'none', skip() { talk?.skip?.(); },
    // (over the shoulder of whoever listens, from the open side: there the sun is)
    lens(): Lens { const h = hero.pos, f = fight.foe.pos, z = (h.z + f.z) / 2, k = game.camera.aspect, by = who() === 'tao' ? h : who() === 'sze' ? f : null, way = Math.sign(by === h ? h.z - f.z : f.z - h.z) || 1; return by ? shot(V(by.x + 1.05, by.y + 1.62, by.z - way * 1.55), V(by.x, by.y + 1.5, by.z), 38, k) : shot(V(5.4, h.y + 1.5, z), V(1.8, h.y + 1.25, z), 46, k); },
    tick(dt) { fight.tick(); if (fight.state === 'won') talk ??= game.talk('good-rope'); return talk ? talk.tick(dt) : 'on'; },
    draw(dt, k) { talk?.draw?.(dt, k); both.draw(dt); }, stop() { talk?.stop(); both.ends(); },
  };
  return Object.assign(playing, { sze: fight });
};
