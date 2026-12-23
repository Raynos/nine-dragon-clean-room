// Mission 9 on the last street: the family of five on its bags, the man who winds the gate, the collectors, then the gate by candlelight and the balcony. And the
// moment in her room when the lights go out.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { FloorShade } from '../../crowd/floor-shade';
import type { Pose } from '../../crowd/poses';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things, type Thing } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import { EdgeLight } from '../../rides/edge-light';
import { clearWay } from '../../town/clearing';
import { mirrored } from '../../town/figures';
import type { StreetVoiceId } from '../../town/lines';
import { says } from '../cabin';
import { flat, once } from '../m2/talks';
import { RAIN_TALKS } from '../m4/folk';
import { headed, shot as framed, Standing } from '../standing';
import { Collectors } from './collectors';
import { COMPANY, COMPANY_LIFT, Goes, rider } from './company';
import { AT, bars, GATE as RULES, holdsHim, WindingGate } from './gate';
import { inChest as keys, type At } from '../../foes/clips/key';
import { MORE } from '../../hero/anim/blows';
import { M } from '../../metrics';
import { CLOCK, lights, ROOM, setClock } from './room';
import { lady, stateOf } from './staged';
import { burns, bundle, AT as LIGHTS } from './candles';
import { FAR, FLOORS, GATE, HANDLE, LIT, NIGHT, NIGHTS, STEEL, STREET, TABLES } from './street';

/** one turn of the handle, 0 to 3: his right hand goes round with it, his left lies on the wall */
const turn = (t: number): At => { const a = (t / 3) * Math.PI * 2; return { t, hand: [-0.06 - Math.sin(a) * 0.24, -0.16 + Math.cos(a) * 0.26, 0.42], to: [0, 0.2, 1], trunk: [-6 - Math.sin(a) * 8, 6 - Math.cos(a) * 5, 14 - Math.cos(a) * 9, 0], hips: [-0.02 - Math.sin(a) * 0.03, 0.08 - Math.cos(a) * 0.04, 0.02], off: [0.3, 0.02, 0.4] }; };
Object.assign(MORE, { m9_winds: { keys: keys([0, 0.5, 1, 1.5, 2, 2.5, 3].map(turn)), steps: [], loop: RULES.turn } });
/** his hand flat on the steel, and it shakes under it; the other hangs. `LAYS`: so far from the middle of the steel he stands (m) */
const LAYS = 0.72, lays = (t: number, by: number): At => ({ t, hand: [-0.13 + by, 0.1, 0.52], to: [0.1, 1, 0.1], trunk: [6, 10, 9, 0], hips: [0.05, 0.02, 0], off: [0.24, -0.5, 0.06] });
Object.assign(MORE, { m9_lays: { keys: keys([0, 0.08, 0.16, 0.24, 0.32, 0.4].map((t, i) => lays(t, [0, 0.003, -0.002, 0.003, -0.003, 0][i]!))), steps: [], loop: 0.4 } });
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), LEVEL = 9, WALKS = 1.5;
/** how high the ground is there: the street, the stair, its foot */
export const groundAt = (z: number): number => (z > STREET.top ? 0 : z < STREET.foot.z ? STREET.foot.y : ((STREET.top - z) / (STREET.top - STREET.foot.z)) * STREET.foot.y);

class One implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = V(0, 0, 0); facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; pose: Pose | null; holds: readonly Thing[]; seat?: number; seen = true;
  private way: Vec[] = []; private pace: number = WALKS; private then: (() => void) | null = null;
  constructor(id: string, seed: number, voice: StreetVoiceId, at: Vec, facing: number, o: { child?: boolean; pose?: Pose; holds?: readonly Thing[]; seat?: number } = {}) { this.who = { id: `last/${id}`, role: 'watcher', kind: o.child ? 'child' : undefined, voice, seed, pace: 0, stops: [], walks: [] }; this.pos = { ...at }; this.facing = facing; this.pose = o.pose ?? null; this.holds = o.holds ?? []; if (o.seat) { this.seat = o.seat; this.job = 'sit'; } }
  walks(way: readonly Vec[], pace = WALKS, then: (() => void) | null = null): void { this.way = way.map((p) => ({ ...p })); this.pace = pace; this.then = then; this.job = null; this.seat = undefined; this.pose = null; }
  put(at: Vec, facing: number): void { Object.assign(this.pos, at); this.facing = facing; this.way = []; this.then = null; }
  get goes(): boolean { return this.way.length > 0; }
  tick(dt: number, face: Vec | null): void {
    this.vel.x = this.vel.z = 0; const to = this.way[0]; let want = this.facing;
    if (to) { const dx = to.x - this.pos.x, dz = to.z - this.pos.z, d = Math.hypot(dx, dz), s = this.pace * dt; if (d <= s) { this.pos.x = to.x; this.pos.z = to.z; this.way.shift(); if (!this.way.length) { const then = this.then; this.then = null; then?.(); } } else { this.pos.x += (dx / d) * s; this.pos.z += (dz / d) * s; this.vel.x = (dx / d) * this.pace; this.vel.z = (dz / d) * this.pace; want = Math.atan2(dx, dz); } }
    else if (face) want = Math.atan2(face.x - this.pos.x, face.z - this.pos.z);
    if (this.pos.y > -9 && this.pos.y < 2) this.pos.y = groundAt(this.pos.z); const off = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing)); this.facing += Math.sign(off) * Math.min(Math.abs(off), 4 * dt);
  }
}
const SEATS: readonly [id: string, at: Vec, voice: StreetVoiceId, child: boolean][] = [['father', V(-1.75, 0, 7.1), 'porter', false], ['grandmother', V(-2.2, 0, 5.7), 'granny', false], ['mother', V(-3, 0, 6.4), 'bun', false], ['boy', V(-2, 0, 8), 'shop', true], ['girl', V(-2.9, 0, 8.2), 'shop', true]];
/** Everybody of the street who does not fight */
export class People implements Extra {
  readonly family = SEATS.map(([id, at, voice, child], i) => new One(`family ${id}`, 2040 + i * 17, voice, at, 1.2, { child, ...(i && !child ? { seat: 0.42 } : {}), ...(i ? {} : { pose: 'talk' as Pose, holds: ['bag'] as const }) }));
  readonly man = new One('the man in the good jacket', 2207, 'tiles', V(1.75, 0, 1.3), 0, { pose: 'behind' });
  /** those at the bars, on the stair, the boy with the laundry last */
  readonly nine = Array.from({ length: RULES.people }, (_, i) => new One(`gate ${i}`, 2310 + i * 23, (['granny', 'porter', 'porter', 'bun', 'shop', 'tiles', 'skewer', 'shop', 'shop'] as const)[i], this.bars(i), 0, { child: i === RULES.people - 1, holds: i === 1 || i === 2 ? ['pack'] : i === 0 ? ['bag'] : [], pose: i % 3 === 0 ? 'calls' : 'pressed' }));
  /** round the candle on the bag, beyond the steel. They sing, and see nobody but each other */
  readonly below = Array.from({ length: 5 }, (_, i) => { const a = 0.5 + i * 1.2, r = 0.95 + hash2(i, 9) * 0.35, at = LIGHTS.beyond; return new One(`below ${i}`, 2510 + i * 29, (['bun', 'porter', 'granny', 'shop', 'tiles'] as const)[i], V(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r), a + Math.PI, i % 2 ? { pose: 'listen' } : {}); });
  /** some of the forty, at the glass of the company's lift */
  private readonly forty = Array.from({ length: COMPANY.riders }, (_, i) => new One(`forty ${i}`, 2710 + i * 19, 'porter', V(0, COMPANY.from - 40, 0), 0, i === COMPANY.beard ? {} : { pose: 'behind' })); private lift: Goes | null = null;
  private readonly view: CrowdView; private clock = 0;
  private constructor(private readonly game: Game) { this.view = new CrowdView(game.scene, game.camera, { bodies: 10, roster: nightRoster(24).filter((o) => o.key !== HER), most: 24, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(16) }); }
  static async of(game: Game): Promise<People> { const p = new People(game); p.shows('street'); await p.view.make(); /* (the weak light on a face in a talk, which the father has his back to every lamp for. Not light.edge.on itself: that gives them a second shadow under their feet) */ const { edge } = game.light as { edge?: unknown }; if (edge instanceof EdgeLight) EdgeLight.prototype.on.call(edge, p.view.group); game.extras.add(p); return p; }
  bars(i: number): Vec { const z = -0.95 - Math.floor(i / 3) * 0.7; return V(-0.75 + (i % 3) * 0.75, groundAt(z), z); }
  shows(what: 'street' | 'gate' | 'rail', family = false): void {
    for (const p of this.family) p.seen = what === 'street' || (what === 'rail' && family); this.man.seen = what === 'street'; for (const p of [...this.nine, ...this.below]) p.seen = what === 'gate';
    if (what === 'gate') this.nine.forEach((p, i) => { p.put(this.bars(i), 0); }); if (what === 'rail') this.family.forEach((p, i) => { p.put(V(-2.9 + i * 0.62, STREET.rail.y, STREET.rail.z - 2.1), Math.PI); p.job = null; p.seat = undefined; p.pose = i % 2 ? 'rail' : null; p.holds = []; });
  }
  /** the lift goes up past the end of the street, as he told them in mission 7. Nobody told them anything (?at=): as ever */
  passes(how: 'wave' | 'home'): void { this.lift ??= new Goes(this.game.scene.getObjectByName(COMPANY_LIFT), how); }
  private rides(dt: number): void { const { lift } = this; for (const p of this.forty) p.seen = !!lift && !lift.over; if (!lift || lift.over) return; lift.tick(dt); this.forty.forEach((p, i) => { const at = rider(i); Object.assign(p.pos, { x: COMPANY.x + at.x, y: lift.y, z: COMPANY.z + at.z }); }); }
  get all(): One[] { return [...this.family, this.man, ...this.nine, ...this.below, ...this.forty].filter((p) => p.seen); }
  tick(dt: number): void { this.clock += dt; this.rides(dt); const h = this.game.hero.pos; for (const p of this.all) { if (this.forty.includes(p) || this.below.includes(p)) continue; const near = flat(p.pos, h) < 7; p.look = near && p.pos.y < 3 ? { x: h.x, y: h.y + 1.45, z: h.z } : null; p.tick(dt, near && !p.seat && p.pos.y < 3 ? h : null); } }
  /** (nobody here gives way to the lens. Left at the origin, the way it clears lay right under the gate, and whoever went through it was gone) */
  draw(dt: number): void { clearWay({ x: 0, y: -990, z: 0 }, { x: 0, y: -991, z: 0 }); mirrored.value = -1e6; SHOPS.much.value = 0; SKY.much.value = 0.3; this.view.draw(dt, this.clock, this.game.camera.position, this.all, null); }
  nearest(): number | null { const h = this.game.hero.pos; return Math.min(Infinity, ...this.all.map((p) => flat(p.pos, h))); }
  stop(): void { this.view.stop(); }
}
const state = once((game: Game) => ({ people: null as People | null, async make(): Promise<void> { this.people = await People.of(game).catch((e: unknown) => { console.warn('the people of the last street do not come:', e); return null; }); } }));
export const opensStreet = async (game: Game): Promise<void> => { /* (Madam Rain now, under the floor: made only on the balcony, she was not drawn yet when the picture was half over) */ rain(game); await state(game).make(); await game.readies?.({ dashsword: 3, spear: 2 }).catch((e: unknown) => { console.warn('the collectors are not made beforehand:', e); }); };

/** the gate stands so high; it stops whoever would go under it before it is over his head */
function gateAt(game: Game, high: number): void { const g = game.scene.getObjectByName(GATE); if (g) g.position.y = high; }
/** the street with its light, or with candles only */
function dark(game: Game, yes: boolean, where = 0): void {
  if (yes) game.light.blackout(); else game.light.reset(); const far = game.scene.getObjectByName(FAR); if (far) (far as THREE.InstancedMesh).count = yes ? 0 : 1240; const floors = game.scene.getObjectByName(FLOORS) as THREE.InstancedMesh | undefined; if (floors) floors.count = yes ? LIT : 0; const sky = game.scene.getObjectByName(NIGHT) as THREE.Mesh | undefined; if (sky) (sky.material as THREE.MeshBasicNodeMaterial).color.setHex(yes ? NIGHTS.dark : NIGHTS.lit); burns(game.scene, !yes ? 'none' : where ? 'rail' : 'gate', STREET.tall);
}

/** What he said to the forty in mission 7. (Nothing chosen, as with ?at=: as ever) */
const forty = (game: Game): 'wave' | 'home' => (game.chose('m7/forty') === 'home' ? 'home' : 'wave');
/** Down the last street, past the family, and through her collectors */
export const stair: Beat = ({ game, fresh, tries }) => {
  if (fresh || !tries) game.put(tries ? 'gate' : 'start'); dark(game, false); gateAt(game, 0); const { hero } = game, people = state(game).people; people?.shows('street'); if (!tries) people?.passes(forty(game)); let talk: Playing | null = null, stage: 'walks' | 'talks' | 'goes' | 'fights' | 'wins' = tries ? 'goes' : 'walks', t = 0, all: Collectors | null = null, last = 'm9-father', high = 0;
  const father = V(-1.75, 0, 7.1), said: (() => void)[] = [];
  const after = (): void => {
    // (what he told them is what they do: home, under the gate that is wound up for them, or to the tables and through her door)
    const home = game.chose('family') !== 'tables'; stage = 'goes'; t = 0;
    people?.family.forEach((p, i) => { const out = home ? [V(0.3, 0, 3.2 + i * 0.2), V((i % 2) * 0.5 - 0.25, 0, 0.6), V(0, 0, STREET.foot.z - 1)] : [V(-2, 0, 11), V(STREET.door.x - 0.3, 0, 11)]; p.walks(out, 1.35 + hash2(i, 3) * 0.2, () => { p.seen = false; }); }); high = home ? 1.95 : 0;
  };
  return {
    get hands() { return stage === 'talks' ? 'none' as const : stage === 'fights' ? 'all' as const : 'walk' as const; }, skip() { talk?.skip?.(); }, draw(dt, k) { talk?.draw?.(dt, k); },
    /** to the father, to the collectors at the gate, and to her door when they lie there */ get to() { return stage === 'walks' ? V(father.x, 1.9, father.z) : stage === 'goes' ? V(0, 1.6, 6.5) : stage === 'wins' ? V(STREET.door.x, 1.4, STREET.door.z) : null; },
    use: () => (stage === 'walks' && flat(hero.pos, father) < 2.6 ? { at: V(father.x, 1.6, father.z), word: 'Talk', press() { stage = 'talks'; talk = game.talk('m9/family'); } } : null),
    tick(dt) {
      t += dt; const g = game.scene.getObjectByName(GATE); if (g) { const up = stage === 'goes' && high && !tries ? (t < 11 ? Math.min(high, t * 0.55) : Math.max(0, high - (t - 11) * 1.1)) : 0; if (Math.floor(up * 4) !== Math.floor(g.position.y * 4)) game.sound('clack', STREET.post); g.position.y = up; } bars(hero, false);
      if (stage === 'walks' && hero.pos.z < 8.4 && flat(hero.pos, father) < 3.4) { stage = 'talks'; talk = game.talk('m9/family'); }
      if (talk) { last = says('m9/family', game.line) ?? last; if (talk.tick(dt) === 'done') { talk.stop(); talk = null; after(); } return 'on'; }
      if (stage === 'goes' && (tries ? t > 0.4 : (!high || t > 13) && t > 4) && hero.pos.z < 8.5) { stage = 'fights'; t = 0; all = new Collectors(game.fight, { level: LEVEL, tries }); if (!tries) said.push(game.says('m9/last-stair.residents')); if (people) people.man.walks([V(-1, 0, 3), V(-2.6, 0, 10), V(STREET.door.x + 0.5, 0.16, 11)], 2.4); }
      if (stage === 'fights' && all) { if (t > (tries ? 0.6 : 2.2)) all.wake(); const is = all.tick(dt); if (is === 'lost') return 'lost'; if (is === 'won') { stage = 'wins'; t = 0; } }
      // (the man with the handle holds the door open for him)
      return stage === 'wins' && t > 1 && flat(hero.pos, V(STREET.door.x + 0.6, 0, 11)) < 1.5 ? 'done' : 'on';
    },
    get prompt() { return null; },
    lens(): Lens | null { if (!talk) return null; const his = last === 'tao', p = hero.pos, at = his ? p : last === 'm9-grandmother' ? SEATS[1]![1] : father, sits = last === 'm9-grandmother', b = his ? father : p, d = Math.max(0.8, flat(at, b)), x = (b.x - at.x) / d, z = (b.z - at.z) / d, y = sits ? 1.12 : 1.5; return framed(V(at.x + x * 1.7 + z * 0.5, y + 0.05, at.z + z * 1.7 - x * 0.5), V(at.x, y - 0.06, at.z), 40, game.camera.aspect); },
    stop() { talk?.stop(); all?.stop(); for (const s of said) s(); },
  } as Playing;
};

/** By candlelight: the handle in its socket, and nine people behind the bars */
export const gate: Beat = ({ game }) => {
  game.put('house'); dark(game, true); const people = state(game).people, { hero, scene } = game, steel = scene.getObjectByName(STEEL), crank = scene.getObjectByName(HANDLE), left: One[] = []; people?.shows('gate'); if (crank) crank.visible = true;
  const nine = people?.nine ?? [], boy = nine[RULES.people - 1], bag = bundle(0.52, 0x5b4630); bag.position.set(AT.bag.x, -40, STREET.gate); scene.add(bag);
  const away = (p: One): void => { p.walks([V(p.pos.x * 0.6, 0, 1.2), V(hash2(left.length, 2) * 3 - 0.5, 0, 3.4 + left.length * 0.5)], 2); left.push(p); };
  const rules = new WindingGate((e) => {
    if (e === 'click') game.sound('clack', STREET.post); else if (e === 'jams') { bag.position.y = 0.3; game.sound('hit_metal', AT.bag); } else if (e === 'cut') { bag.position.y = -40; game.sound('cloth', AT.bag); }
    else if (e === 'out') { const next = nine.find((p) => p !== boy && !left.includes(p)); if (rules.boy === 'out' && !left.includes(boy)) away(boy); else if (next) away(next); }
    else if (e === 'missed') { boy?.put(AT.boy, 0); } else if (e === 'boy') game.sound('yes', AT.boy);
    else if (e === 'shout') { game.cue('steel-at-head-height'); const rest = nine.filter((p) => !left.includes(p) && !(p === boy && rules.boy === 'follows')); rest.slice(Math.max(0, RULES.sure - rules.out)).forEach((p, i) => p.walks([V(p.pos.x, 0, STREET.foot.z - 1), V(-1 + (i % 4) * 0.7, 0, STREET.steel - 6)], 3.4)); }
    else if (e === 'link') game.sound('step_metal', V(0, STREET.foot.y + 1, STREET.steel)); else if (e === 'shut') game.sound('land_heavy', V(0, STREET.foot.y, STREET.steel));
  });
  const tables = scene.getObjectByName(TABLES); if (tables) tables.position.y = 0; let side = hero.pos.z;
  let winds = 0; const words = { wind: 'Wind', cut: 'Cut the bag free', boy: 'Take him along' } as const; let laid = -1;
  const playing: Playing & { readonly to: Vec | null } = {
    get hands() { return laid >= 0 ? 'none' as const : 'walk' as const; }, get count() { return `Out ${rules.out} of ${RULES.people}`; },
    get to() { const m = laid < 0 ? rules.mark : null; return m && V(m.x, m.y + 1.3, m.z); },
    get prompt() { return laid < 0 && hero.pos.z > STREET.tables.z && hero.pos.z < STREET.tables.z + 1.9 && hero.pos.x < STREET.tables.to ? { press: 'jump' as const, text: 'Jump' } : laid < 0 && rules.can(hero.pos) === 'wind' ? { press: 'interact' as const, text: 'Wind', hold: RULES.turn, far: rules.turns % 1 } : null; },
    use() { const what = rules.can(hero.pos); if (!what || what === 'wind' || what === 'hand' || laid >= 0) return null; const p = what === 'cut' ? V(AT.bag.x, 1, AT.bag.z) : V(AT.boy.x, AT.boy.y + 1.3, AT.boy.z); return { at: p, word: words[what], press() { rules.press(hero.pos); } }; },
    tick(dt) {
      const holds = laid < 0 && game.hand.isHeld('interact') && rules.can(hero.pos) === 'wind'; winds = holds ? 0.25 : Math.max(0, winds - dt); rules.tick(dt, hero.pos, holds);
      // (to the handle, and his face to it; whoever walks lets go of it)
      side = holdsHim(hero, rules, holds, side, dt); gateAt(game, rules.high); if (crank) crank.rotation.z = -rules.turns * Math.PI * 2; if (steel) steel.position.y = STREET.foot.y + rules.steel; burns(game.scene, 'gate', rules.steel);
      // (he lays his hand on it by himself, when it is down and he is there: up to the steel, and his face to it)
      if (laid < 0 && rules.can(hero.pos) === 'hand') { rules.press(hero.pos); laid = 0; }
      if (laid >= 0) { const k = Math.min(1, dt * 5); hero.carry(V(hero.pos.x + (Math.max(-2.6, Math.min(1.5, hero.pos.x)) - hero.pos.x) * k, hero.pos.y, hero.pos.z + (STREET.steel + LAYS - hero.pos.z) * k), 0); hero.facing = Math.PI; }
      if (rules.boy === 'follows' && boy) { const d = flat(boy.pos, hero.pos); if (d > 0.9) boy.walks([V(hero.pos.x, 0, hero.pos.z)], Math.min(4.6, 1 + d * 2.4)); }
      if (laid >= 0 && (laid += dt) > 4.5) return 'done'; return 'on';
    },
    body: () => (laid > 0.15 ? { pos: { x: hero.pos.x, y: hero.pos.y - M.bodySkin, z: hero.pos.z }, facing: Math.PI, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, action: null, blow: null, clip: null, stance: 'm9_lays' as never, /** the palm flat on it, the fingers up */ contact: { weight: Math.min(1, (laid - 0.15) / 0.7), right: { x: hero.pos.x + 0.2, y: hero.pos.y + 1.36 + 0.002 * Math.sin(laid * 71), z: STREET.steel + 0.165, palm: { fingers: [-0.12, 1, 0], back: [0, 0, 1] }, curl: 0.05 } } } : winds > 0 && laid < 0 && Math.hypot(hero.vel.x, hero.vel.z) < 0.6 ? { pos: { x: hero.pos.x, y: hero.pos.y - M.bodySkin, z: hero.pos.z }, facing: Math.PI, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, action: null, blow: null, clip: null, /** (a stance and no clip: a clip would put his sword in his hand) */ stance: 'm9_winds' as never } : null),
    lens(): Lens | null { if (laid < 0) return null; const p = hero.pos, k = Math.min(1, laid / 4); /* (from the side of the hand that lies on it) */ return framed(V(p.x + 1.95 - 0.35 * k, p.y + 1.52, p.z + 0.5), V(p.x, p.y + 1.32, STREET.steel + 0.42), 40, game.camera.aspect); },
    stop() { if (tables) tables.position.y = -60; scene.remove(bag); if (crank) crank.visible = false; if (steel) steel.position.y = STREET.foot.y; },
  };
  return Object.assign(playing, { gate: rules });
};

/** Out over the river, and there is no light at all. Madam Rain is at the rail already */
export const balcony: Beat = ({ game }) => {
  game.put('balcony'); dark(game, true, 1); const { hero } = game, r = STREET.rail, tables = game.chose('family') === 'tables'; state(game).people?.shows('rail', tables); const her = rain(game); her.hide(false); her.put(1.5, r.z - 2.05, Math.PI); her.pos.y = r.y; her.looks = null; let t = -1, hush: (() => void) | null = null, n = 0;
  return {
    get hands() { return t < 0 ? 'walk' as const : 'none' as const; }, get to() { return t < 0 ? V(0, r.y + 1.2, r.z - 2.3) : null; }, /** (her wall is close behind him) */ shot: { boom: 0.62 }, skip() { t = 99; },
    tick(dt) {
      if (t < 0) { if (hero.pos.z < r.z - 1.3) { t = 0; hero.facing = Math.PI; } return 'on'; } t += dt;
      if (n === 0 && t > 0.8) { n = 1; hush = game.says('m9/rail.set'); } if (n === 1 && t > 7) { n = 2; hush = game.says('m9/rail.lamps'); } return t > 13.5 ? 'done' : 'on';
    },
    lens(): Lens | null { if (t < 0) return null; const k = Math.min(1, t / 13), p = hero.pos; return framed(V(p.x - 2.1 + 0.7 * k, r.y + 1.75, p.z + 2.4 - 0.5 * k), V(p.x + 0.9, r.y + 1.2, r.z - 2.6), 44, game.camera.aspect); },
    stop() { hush?.(); her.hide(true); },
  } as Playing;
};
const rain = once((game: Game) => { const s = new Standing(game.scene, RAIN_TALKS, { x: 1.5, z: STREET.rail.z - 2.05, y: STREET.rail.y, facing: Math.PI }); game.extras.add(s); game.light.edge?.on(s.body.group); if (typeof document !== 'undefined') void headed(s.body, 'madam-rain'); s.hide(true); return s; });

/** The third touch is on its way, and every lamp goes out. The house says goodnight, as it does every night */
export const goodnight: Beat = ({ game, fresh }) => {
  if (fresh) game.put('floor'); game.light.reset(); lights(game.scene, 'lamp'); setClock(game.scene.getObjectByName(CLOCK), 60); const l = lady(game), h = game.hero.pos; l.stands(fresh ? ROOM.at : V(h.x, 0, Math.max(-ROOM.hz + 0.6, h.z - 1.9)), 0); l.s.looks = () => h; let t = 0, n = 0, out = false; const said: (() => void)[] = [], people = stateOf(game).folk; if (people) people.eyes = V(0, 3.15, -ROOM.deep); game.hero.facing = Math.PI;
  return {
    hands: 'none', skip() { t = 99; },
    tick(dt) {
      t += dt; if (n === 0 && t > 0.3) { n = 1; said.push(game.says('m9/dark.riverside')); } if (n === 1 && t > 3.2) { n = 2; said.push(game.says('m9/dark.room')); } if (!out && t > 4.8) { out = true; game.light.blackout(); lights(game.scene, 'none'); game.sound('blackout_down', h); } return t > 7.6 ? 'done' : 'on';
    },
    /* (from the side where there is room: near a wall the lens stood among those who look on, behind somebody's hat) */ lens() { const k = Math.min(1, t / 6), s = l.s.pos, side = h.x > 2 ? -1 : 1; return framed(V(h.x + side * (2.7 - 0.5 * k), 1.5, Math.max(-3.2, Math.min(3.2, h.z + 1.2))), V((h.x + s.x) / 2, 1.5, (h.z + s.z) / 2 - 0.4), 46, game.camera.aspect); },
    stop() { for (const s of said) s(); if (people) people.eyes = null; l.away(); },
  } as Playing;
};
