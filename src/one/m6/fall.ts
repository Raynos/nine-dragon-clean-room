// Mission 6, the fall (steps 9 to 13): the kit's house that comes apart (src/kit/bouts/house.ts), played as five beats of the mission's page. One house stands
// for all five; a beat that is begun again gets a new one, put into the state in which that beat begins.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { ApartView } from '../../kit/apart-view';
import type { Scene } from '../../kit/bout';
import { bouts, House, LEANS, type Part } from '../../kit/bouts/house';
import { M } from '../../metrics';
import { carries, COUNT, sceneOf, stairOf, type StairMark } from './more';

/**
 * Where Ren Tao is safe while the block above shears off: a brick pocket on the landing of the old stair. The building check has not proved it yet, so
 * all of it is said here and nowhere else. Floor 6; `wide` and `deep` are its inside, `door` its opening (m).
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
    settle(this.house, s, beat); this.was = this.house.part; game.cam.yaw = game.hero.facing + Math.PI; game.cam.pitch = -0.2; game.cam.cut();
    this.tally = new Tally(stair); this.tally.settle(Tally.goal(this.house, stair)); game.extras.add(this); falls.set(game, this);
  }
  /** the house of this place, as it stands; anew if a beat is begun again */
  static of(game: Game, beat: FallBeat, fresh: boolean): Fall { const f = falls.get(game); if (f && !fresh) return f; f?.stop(); return new Fall(game, beat); }
  /** once a tick, by the beat that is on, after the fight's own */
  play(): 'on' | 'lost' {
    const { house: h, game, tally } = this; h.tick(game.hand);
    if (h.part !== this.was) { this.heard(h.part); this.was = h.part; }
    if (tally.tick(Tally.goal(h, tally.stair), M.tick)) game.sound('table_tap');
    return h.ended === 'failed' ? 'lost' : 'on';
  }
  private heard(p: Part): void {
    const { game } = this;
    if (p === 'doors') game.cue('second-door'); if (p === 'dust') { game.cue('listen'); game.cue('dust'); } if (p === 'peng') game.cue('wardrobe');
    if (p === 'stair') game.cue('one-stair'); if (p === 'quiet') game.hero.soft = 'soft';
  }
  draw(dt: number): void { const { game } = this; this.view ??= new ApartView(this.house, this.group()); this.view.draw(dt, game.hero.pos, game.camera); }
  /** all that the view draws hangs together, so that it goes together; the fog it turns is the real scene's */
  private own: THREE.Group | null = null; private fog: THREE.Scene['fog'] = null;
  private group(): THREE.Scene {
    const { scene } = this.game, own = (this.own = new THREE.Group()); this.fog = scene.fog; scene.add(own);
    for (const k of ['fog', 'background'] as const) Object.defineProperty(own, k, { get: () => scene[k], set: (v) => { (scene as unknown as Record<string, unknown>)[k] = v; } });
    return own as unknown as THREE.Scene;
  }
  stop(): void {
    if (this.broken) return; this.broken = true; this.free(); const { game, house, scene } = this, { world } = game.fight.phys;
    for (const s of house.apart.sections) { for (const p of [...s.pieces, ...s.loads]) world.removeRigidBody(p.body); if (s.frame) world.removeRigidBody(s.frame); }
    world.removeRigidBody((house as unknown as Inside).bar); for (const r of house.rings) scene.place.anchors.removeBuilding(r.a.id);
    game.hero.empty(); game.hero.soft = null; game.fight.moves = this.moves as typeof game.fight.moves; game.extras.delete(this); falls.delete(game);
    this.own?.removeFromParent(); game.scene.fog = this.fog;
  }
}
const falls = new WeakMap<Game, Fall>();

export const fall = (beat: FallBeat): Beat => ({ game, fresh }) => {
  const f = Fall.of(game, beat, fresh), until = UNTIL[beat];
  if (beat === 'open-room') game.cue('open-room');
  return {
    hands: 'all', get count() { return String(f.tally.now); }, get prompt() { return f.house.offer; },
    tick() { const is = f.play(), { house } = f; if (is === 'lost') return is; if (house.ended === 'done') { f.tally.settle(COUNT.all - COUNT.short); return 'done'; } return until && later(house.part, until) ? 'done' : 'on'; },
    // (the house, and who is in it, stay from beat to beat)
    stop() { if (beat === 'old-floors' && f.house.ended === 'done') f.stop(); },
  } as Playing & { count: string; prompt: House['offer'] };
};
