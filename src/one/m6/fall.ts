// Mission 6, the fall (steps 9 to 13): the kit's house that comes apart (src/kit/bouts/house.ts), played as five beats of the mission's page. One house stands
// for all five; a beat that is begun again gets a new one, put into the state in which that beat begins.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { ApartView } from '../../kit/apart-view';
import type { Scene } from '../../kit/bout';
import { bouts, House, LEANS, type Part } from '../../kit/bouts/house';
import { M } from '../../metrics';
import { type HourLight } from '../../look/light/hour-light';
import { toSun } from '../../look/light/hours';
import { swing, worn } from './dress';
import { Homes } from './homes';
import { carries, COUNT, sceneOf, stairOf, type StairMark } from './more';

/**
 * Where Ren Tao is safe while the block above shears off: a brick pocket on the landing of the old stair, said here and nowhere else. Floor 6; `wide` and
 * `deep` are its inside, `door` its opening (m). It holds in the building check (3bf46f22, 22 December). In the city's Red Door, u along the street, v into
 * the hill, floor n at y -57.3 + 2.739 (n - 1), no rubble comes into: this pocket, u -2.89 to -0.84, v 1.1 to 2.6; the stair on floors 1 to 5, u -2.8 to
 * 2.9, v -2.57 to 2.57; the well on floor 4 in it, u 0 to 2.9, v -0.5 to 2.5; and the way to the hatch, u -7.1 to -3.45, v -1.5 to 1.5. The landing before the pocket falls:
 * from here he is cut to the stair on floor 5. Our own house has none of that yet: its old stair stands.
 */
export const POCKET = { floor: 6, wide: 2, deep: 1.5, door: 1, tall: 2.3, /** the middle of its doorway, in the house's own frame (the landing `e-top`) */ at: { x: 12.6, y: 13, z: 28.4 } } as const;

export type FallBeat = 'open-room' | 'well' | 'corridor' | 'one-stair' | 'old-floors';
const PARTS: readonly Part[] = ['fight', 'table', 'down', 'well', 'doors', 'dust', 'peng', 'cable', 'stair', 'seam', 'quiet', 'old', 'out'];
/** the part of the house with which each beat is over; the last one is over when he is out */
const UNTIL: Readonly<Record<FallBeat, Part | null>> = { 'open-room': 'well', well: 'doors', corridor: 'stair', 'one-stair': 'seam', 'old-floors': null };
/** what the house keeps to itself. The kit's owner brings a start at each part; until then it is set from here */
interface Inside { part: Part; partT: number; stop: Vec; sent: number; lurches: number; trailed: boolean; family: boolean; peng: boolean; tabled: boolean; held: number; saved: number; bar: Parameters<Scene['fight']['phys']['world']['removeRigidBody']>[0] }
const later = (a: Part, b: Part): boolean => PARTS.indexOf(a) >= PARTS.indexOf(b);

export const yard = bouts[0].yard;

/** puts a new house, and him, where that beat begins */
export function settle(h: House, s: Scene, beat: FallBeat): void {
  const g = h as unknown as Inside, { apart } = h, rest = (): void => { for (let i = 0; i < 5.2 / M.tick && apart.sections.some((q) => q.moving); i++) apart.moves([]); };
  let at: Vec, facing = -Math.PI / 2;
  if (beat === 'open-room') at = { x: 1, y: 50, z: 0 };
  else {
    rest(); g.tabled = true; g.held = 1; g.sent = 5; for (const j of h.jams) if (j.section === 'flat') j.open = true;
    if (beat === 'well') { g.part = 'down'; const p = apart.piece('b-0-1').top; at = { x: p.x, y: p.y + 0.1, z: p.z }; }
    else {
      apart.lean('hall', { tilt: LEANS.hall, secs: 4 }); rest();
      if (beat === 'corridor') { g.part = 'doors'; at = h.inHall(-4.4, 0, 0); at.y += 0.12; facing = Math.PI / 2; }
      else {
        for (const j of h.jams) j.open = true; g.family = g.peng = true; g.sent = 8;
        if (beat === 'one-stair') { g.part = 'stair'; const p = apart.piece('d-top').top; at = { x: p.x, y: p.y + 0.08, z: p.z }; facing = Math.PI / 2; }
        else {
          apart.lean('stair', { drop: 3.2, tilt: LEANS.stair, secs: 3 }); rest(); g.lurches = 2; g.sent = 11; g.trailed = true; g.part = 'seam';
          const p = apart.piece('d-low').top; at = { x: p.x, y: p.y + 0.08, z: p.z }; facing = 0;
        }
      }
    }
  }
  s.hero.teleport(at, facing); g.stop = { ...at }; g.partT = 0;
  // (what has just been put there is felt after a step of the world)
  s.fight.phys.step();
}

/** Kang's number: how far he should be by now, and one click after another until he is there */
export class Tally {
  now: number; private t = 0;
  constructor(readonly stair: StairMark, begins?: number) { this.now = begins ?? COUNT.begins[stair]; }
  /** who is over the plank, and then who has come down the stair, by the part he is in */
  static goal(h: Pick<House, 'part' | 'tabled' | 'jams'>, stair: StairMark): number {
    const dresser = stair === 'blocked' && h.jams[0].open ? COUNT.twelve : 0, open = COUNT.begins[stair] + (h.tabled ? COUNT.plank : 0) + dresser, all = COUNT.all - COUNT.short;
    // (two doors, a family and Mrs Peng; then the nine on the stair; and whoever follows them)
    return later(h.part, 'quiet') ? all : later(h.part, 'seam') ? all - 9 : later(h.part, 'stair') ? open + 8 : later(h.part, 'peng') ? open + 4 : open;
  }
  /** true: just now somebody was clicked in */
  tick(goal: number, dt: number): boolean { this.t -= dt; if (this.now >= goal || this.t > 0) return false; this.now++; this.t = 0.32; return true; }
  settle(goal: number): void { this.now = goal; }
}

export class Fall implements Extra {
  readonly house: House; readonly tally: Tally; private view: ApartView | null = null; private readonly scene: Scene; private readonly free: () => void; private was: Part = 'fight'; private broken = false; private readonly moves: unknown;
  constructor(readonly game: Game, beat: FallBeat, seed = 1) {
    const s = (this.scene = sceneOf(game)), stair = stairOf(game); this.moves = game.fight.moves;
    game.put({ at: { x: 1, y: 50, z: 0 }, facing: -Math.PI / 2 }); this.house = new House(s, seed); this.free = carries(game, s);
    // the twelve behind the dresser are the ones who never got down the stair. If it was clear the room has a table and a kettle in it, and nobody
    const [dresser] = this.house.jams; if (stair === 'clear') { dresser.open = true; dresser.people = 0; } else dresser.people = COUNT.twelve;
    settle(this.house, s, beat); this.was = this.house.part; game.cam.yaw = game.hero.facing + Math.PI + (beat === 'open-room' ? 0.32 : 0); /* (so that he does not stand before the four at their table) */ game.cam.pitch = -0.2; game.cam.cut();
    this.tally = new Tally(stair); this.tally.settle(Tally.goal(this.house, stair)); game.extras.add(this); falls.set(game, this); worn.by = this.house; this.homes = new Homes(game);
  }
  /** the house of this place, as it stands; anew if a beat is begun again */
  static of(game: Game, beat: FallBeat, fresh: boolean): Fall { const f = falls.get(game); if (f && !fresh) return f; f?.stop(); return new Fall(game, beat); }
  /** Whoever jumps far lands on the lid over the old stair instead of under it, and the house waits for him on the landing below. It gives way under him, once he has stood there a moment */
  private lid = 0;
  private through(): void {
    const { game, house: { part } } = this, { hero } = game, p = hero.pos; if (!later(part, 'seam') || part === 'out' || !hero.grounded || p.y < 15.5 || p.z < 23.5) { this.lid = 0; return; }
    if ((this.lid += M.tick) < 0.4) return; this.lid = 0; const { stop } = this.house as unknown as Inside; game.sound('land_heavy'); game.put({ at: part === 'seam' || part === 'quiet' ? { x: 11.1, y: 13.1, z: 25 } : { ...stop }, facing: 0 });
  }
  /** once a tick, by the beat that is on, after the fight's own */
  play(): 'on' | 'lost' {
    const { house: h, game, tally } = this; h.tick(game.hand); this.through(); this.rid();
    if (h.part !== this.was) { this.heard(h.part); this.was = h.part; }
    if (tally.tick(Tally.goal(h, tally.stair), M.tick)) game.sound('table_tap');
    return h.ended === 'failed' ? 'lost' : 'on';
  }
  /** Whoever he has left behind far above or a long way back goes with the house, and from the quiet floor on nobody is after him. (The page takes a beat for lost
   *  when the last men in it have been out of reach for twenty seconds, pages/one/alone.ts: on 22 December one guard with some life in him did that) */
  private rid(): void {
    const { game, house: { part } } = this, p = game.hero.pos; if (!later(part, 'well')) return; const calm = later(part, 'quiet');
    for (const f of game.fight.foes) if (f.alive && (calm || f.pos.y > p.y + 8 || Math.hypot(f.pos.x - p.x, f.pos.z - p.z) > 26)) f.overboard();
  }
  private heard(p: Part): void {
    const { game } = this;
    if (p === 'doors') game.cue('second-door'); if (p === 'dust') { game.cue('listen'); game.cue('dust'); } if (p === 'peng') game.cue('wardrobe');
    if (p === 'stair') game.cue('one-stair'); if (p === 'quiet') game.hero.soft = 'soft'; if (p === 'old') game.cue('three-short');
  }
  /** plaster keeps running from the torn edge of the uppermost walls */
  private trickle = 0;
  private trickles(dt: number): void {
    if (later(this.house.part, 'well') || (this.trickle -= dt) > 0) return; this.trickle = 0.25 + 0.5 * Math.random(); const flat = this.house.apart.section('flat'), back = Math.random() < 0.35, u = Math.random() * 2 - 1;
    (this.view as unknown as { cloud(at: Vec, wide: number, up: number): void }).cloud(flat.world(back ? { x: -6.8, y: 2.6, z: u * 4.6 } : { x: u * 6.6, y: 2.6, z: Math.random() < 0.5 ? -4.8 : 4.8 }), 0.12, 0.15);
  }
  readonly homes: Homes; private lights: { swings: THREE.PointLight; way: THREE.PointLight } | null = null;
  draw(dt: number): void {
    const { game, house } = this;
    // (floors, walls, furniture and lamps are dress.ts's: the view gets a house without lamps, without its plain people and without the block of light that shows the way)
    this.view ??= new ApartView(Object.create(house, { lamps: { value: [] }, light: { value: null }, people: { value: [] } }) as House, this.group(), { bare: true, shards: new THREE.Color(0.3, 0.22, 0.15) });
    this.view.draw(dt, game.hero.pos, game.camera); evening(game.light); this.trickles(dt); swing.tick(house, dt, game.hero.pos); this.homes.draw(house, dt); worn.papers?.(house);
    if (!this.lights) { this.lights = { swings: new THREE.PointLight(0xffb060, 16, 9, 1.7), way: new THREE.PointLight(0xff7a22, 13, 7, 1.6) }; this.own?.add(this.lights.swings, this.lights.way); }
    const { swings, way } = this.lights; swings.position.copy(swing.near); swings.intensity = swing.lit ? 16 : 0; way.position.copy(swing.way);
  }
  /** all that the view draws hangs together, so that it goes together; the fog it turns is the real scene's */
  private own: THREE.Group | null = null; private fog: THREE.Scene['fog'] = null;
  private group(): THREE.Scene {
    const { scene } = this.game, own = (this.own = new THREE.Group()); this.fog = scene.fog; scene.add(own);
    for (const k of ['fog', 'background'] as const) Object.defineProperty(own, k, { get: () => scene[k], set: (v) => { (scene as unknown as Record<string, unknown>)[k] = v; } });
    return own as unknown as THREE.Scene;
  }
  stop(): void {
    if (this.broken) return; this.broken = true; if (worn.by === this.house) worn.by = null; this.free(); const { game, house, scene } = this, { world } = game.fight.phys;
    for (const s of house.apart.sections) { for (const p of [...s.pieces, ...s.loads]) world.removeRigidBody(p.body); if (s.frame) world.removeRigidBody(s.frame); }
    world.removeRigidBody((house as unknown as Inside).bar); for (const r of house.rings) scene.place.anchors.removeBuilding(r.a.id);
    game.hero.empty(); game.hero.soft = null; game.fight.moves = this.moves as typeof game.fight.moves; game.extras.delete(this); falls.delete(game); worn.papers?.(null); this.homes.stop();
    this.own?.removeFromParent(); game.scene.fog = this.fog;
  }
}
const falls = new WeakMap<Game, Fall>();

/** The flat stands open to the east, and he falls in the evening. The city's evening sun comes from the west, behind its back wall: here it comes in at the open side, low, as far as the back wall. From a little south of east, for a neighbour stands before the rest. (The hour itself stays the city's: only the side the sun is on is this house's own, until the light takes that as an option) */
const FROM = 119;
function evening(light: unknown): void {
  const air = (light as { air?: { hours: HourLight; light: { sun: unknown; again(): void }; haze: { sunWay: { value: unknown } } | null } }).air, hour = air?.hours.hour; if (!air || !hour || hour.bearing === FROM || hour.sun[0] < 0.1) return;
  hour.bearing = FROM; const dir = toSun(hour), inside = air.hours as unknown as { way: { value: THREE.Vector3 }; at: THREE.Vector3 }; inside.way.value.set(...dir); inside.at.setScalar(1e9); if (air.haze) (air.haze.sunWay.value as THREE.Vector3).set(...dir);
  air.light.sun = { ...(air.light.sun as object), dir }; air.light.again();
}

export const fall = (beat: FallBeat): Beat => async ({ game, fresh }) => {
  const f = Fall.of(game, beat, fresh), until = UNTIL[beat]; // (nobody sees the table without the four: it is dark until they are there, but not for ever)
  await Promise.race([f.homes.come, new Promise<void>((r) => { setTimeout(r, 9000); })]);
  if (beat === 'open-room') game.cue('open-room');
  return {
    hands: 'all', /* (the house has stops of its own, and what he fell off is often gone by then) */ fallLoses: true, get count() { return String(f.tally.now); }, get prompt() { return f.house.offer; },
    tick() { const is = f.play(), { house } = f; if (is === 'lost') return is; if (house.ended === 'done') { f.tally.settle(COUNT.all - COUNT.short); return 'done'; } return until && later(house.part, until) ? 'done' : 'on'; },
    // (the house, and who is in it, stay from beat to beat)
    stop() { if (beat === 'old-floors' && f.house.ended === 'done') f.stop(); },
  } as Playing & { count: string; prompt: House['offer'] };
};
