// Mission 6, the fall (steps 9 to 13): the kit's house that comes apart (src/kit/bouts/house.ts), played as five beats of the mission's page. One house stands
// for all five; a beat that is begun again gets a new one, put into the state in which that beat begins.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { ApartView } from '../../kit/apart-view';
import type { Scene } from '../../kit/bout';
import { bouts, House, LEANS, type Part } from '../../kit/bouts/house';
import { clamp } from '../../core/rng';
import { M } from '../../metrics';
import { swing, worn, cutaway } from './dress';
import { Beside } from './beside';
import { Homes } from './homes';
import { Laden } from './laden';
import { carries, COUNT, sceneOf, stairOf, type StairMark } from './more';
import { seat } from './where';
import { LANDING_WALL } from './shell';

/**
 * Where Ren Tao is safe while the block above shears off: a brick pocket on the landing of the old stair, said here and nowhere else. Floor 6; `wide` and
 * `deep` are its inside, `door` its opening (m). It holds in the building check (3bf46f22, 22 December). In the city's Red Door, u along the street, v into
 * the hill, floor n at y -57.3 + 2.739 (n - 1), no rubble comes into: this pocket, u -2.89 to -0.84, v 1.1 to 2.6; the stair on floors 1 to 5, u -2.8 to
 * 2.9, v -2.57 to 2.57; the well on floor 4 in it, u 0 to 2.9, v -0.5 to 2.5; and the way to the hatch, u -7.1 to -3.45, v -1.5 to 1.5. The landing before the pocket
 * stands since 511235be, the flight and the landing above it fall: from here he is still cut to the stair on floor 5. Our own house has none of that yet: its old stair stands.
 */
export const POCKET = { floor: 6, wide: 2, deep: 1.5, door: 1, tall: 2.3, /** the middle of its doorway, in the house's own frame (the landing `e-top`) */ at: { x: 12.6, y: 13, z: 28.4 } } as const;

export type FallBeat = 'open-room' | 'well' | 'corridor' | 'one-stair' | 'old-floors';
const PARTS: readonly Part[] = ['fight', 'table', 'down', 'well', 'doors', 'dust', 'peng', 'cable', 'stair', 'seam', 'quiet', 'old', 'out'];
/** the part of the house with which each beat is over; the last one is over when he is out */
const UNTIL: Readonly<Record<FallBeat, Part | null>> = { 'open-room': 'well', well: 'doors', corridor: 'stair', 'one-stair': 'seam', 'old-floors': null };
/** what the house keeps to itself. The kit's owner brings a start at each part; until then it is set from here */
interface Inside { part: Part; partT: number; stop: Vec; sent: number; lurches: number; trailed: boolean; family: boolean; peng: boolean; tabled: boolean; held: number; saved: number; folds: ReadonlySet<number>; inHall(x: number, floor: number, z: number): Vec; walkers: readonly unknown[]; cable: { state: string }; beam: { at: Vec } | null; beamT: number; bar: Parameters<Scene['fight']['phys']['world']['removeRigidBody']>[0] }
const later = (a: Part, b: Part): boolean => PARTS.indexOf(a) >= PARTS.indexOf(b);

export const yard = bouts[0].yard;

/** puts a new house, and him, where that beat begins */
export function settle(h: House, s: Scene, beat: FallBeat): void {
  const g = h as unknown as Inside, { apart } = h, rest = (): void => { for (let i = 0; i < 5.2 / M.tick && apart.sections.some((q) => q.moving); i++) apart.moves([]); };
  let at: Vec, facing = -Math.PI / 2;
  if (beat === 'open-room') at = h.here(1, 50, 0);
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
    const o = seat(game).door.at; game.put({ at: { x: o.x + 1, y: o.y + 50, z: o.z }, facing: -Math.PI / 2 }); this.house = new House(s, seed, o); this.free = carries(game, s);
    // the twelve behind the dresser are the ones who never got down the stair. If it was clear the room has a table and a kettle in it, and nobody
    const [dresser] = this.house.jams; if (stair === 'clear') { dresser.open = true; dresser.people = 0; } else dresser.people = COUNT.twelve;
    settle(this.house, s, beat); this.was = this.house.part; game.cam.yaw = game.hero.facing + Math.PI + (beat === 'open-room' ? 0.32 : beat === 'corridor' ? -1 : 0); /* (so that he does not stand before the four at their table; and in the corridor straight behind him is the end wall, and the lens stood in it) */ game.cam.pitch = -0.2; game.cam.cut();
    this.tally = new Tally(stair); this.tally.settle(Tally.goal(this.house, stair)); game.extras.add(this); falls.set(game, this); worn.by = this.house; worn.way = () => this.lamp; this.homes = new Homes(game); this.beside = new Beside(game, this.house);
  }
  /** the house of this place, as it stands; anew if a beat is begun again */
  static of(game: Game, beat: FallBeat, fresh: boolean): Fall { const f = falls.get(game); if (f && !fresh) return f; f?.stop(); return new Fall(game, beat); }
  /** Whoever jumps far lands on the lid over the old stair instead of under it, and the house waits for him on the landing below. It gives way under him, once he has stood there a moment */
  private lid = 0;
  private through(): void {
    const { game, house: { part } } = this, { hero } = game, p = hero.pos; if (!later(part, 'seam') || part === 'out' || !hero.grounded || p.y < this.house.o.y + 15.5 || p.z < this.house.o.z + 23.5) { this.lid = 0; return; }
    if ((this.lid += M.tick) < 0.4) return; this.lid = 0; const { stop } = this.house as unknown as Inside; game.sound('land_heavy'); game.put({ at: part === 'seam' || part === 'quiet' ? this.house.here(11.1, 13.1, 25) : { ...stop }, facing: 0 });
  }
  /** A blow struck close to a boarded door goes against its boards, wherever he looked: a player cut the air beside one for 83 seconds, and nothing told him that he stood turned away. Not while a guard is at him */
  private strikes(): void {
    const { house: { part }, game: { hero, fight } } = this, a = fight.fighter.act; if (!a || /* (it counts on the first tick after its wind-up) */ a.t > a.move.wind + 0.05 || (part !== 'doors' && part !== 'table')) return; const at = this.first?.at, p = hero.pos;
    if (!at || (part === 'table' && !this.house.tabled) || Math.hypot(at.x - p.x, at.z - p.z) > 2.3 || Math.abs(at.y - p.y) > 1.2 || fight.foes.some((f) => f.alive && !f.yielded && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 3)) return; hero.facing = Math.atan2(at.x - p.x, at.z - p.z);
  }
  /** Where the orange lamp stands ("Follow the orange! Light the door."): it used to stand on the floor that was still shut. Beside the thing, and never in his way to it */
  get lamp(): Vec {
    const { house: h } = this, own = h as unknown as Inside, { first } = this, flat = h.apart.section('flat'); if (h.part === 'fight' || (h.part === 'table' && !h.tabled)) return flat.world({ x: 5.7, y: 0, z: 0 });
    if (first?.at && (h.part === 'table' || h.part === 'doors')) { const s = h.part === 'table' ? flat : h.apart.section('hall'), q = s.local(first.at); return s.world({ x: q.x + 1, y: q.y, z: q.z - Math.sign(q.z) * 1.1 }); }
    return first?.at && (h.part === 'dust' || h.part === 'cable') ? first.at : h.part === 'peng' && first ? own.inHall(2.6, 3, -0.6) : h.light;
  }
  /** The table does not go over the first time it gets to the edge: it catches there for a while, and only after that is it lost. s left of that */
  private edge = 0; private caught = false;
  private catches(): void {
    const { house: h, game } = this; if (h.part !== 'table' || h.tabled) { this.edge = 0; return; }
    if (!this.caught && h.tableX >= EDGE.at) { this.caught = true; this.edge = EDGE.lasts; game.sound('land_heavy'); }
    // (the house lets it slide on in its own step, so much is taken back beforehand)
    if (this.edge > 0 && !h.held) { this.edge -= M.tick; h.tableX -= EDGE.slides * M.tick; }
  }
  /** why he has lost it: said on the black before it begins again */
  get why(): string | null { const { house: h } = this; return h.ended === 'failed' && h.part === 'table' && !h.tabled ? 'The table slid over the edge' : null; }
  /** once a tick, by the beat that is on, after the fight's own */
  play(): 'on' | 'lost' {
    const { house: h, game, tally } = this; this.catches(); this.strikes(); this.shocks(() => h.tick(game.hand)); this.through(); this.rid(); this.shouts();
    if (h.part !== this.was) { this.heard(h.part); this.was = h.part; }
    if (tally.tick(Tally.goal(h, tally.stair), M.tick)) game.sound('table_tap');
    return h.ended === 'failed' ? 'lost' : 'on';
  }
  /**
   * The live cable, however often he walks into it, takes no more than a quarter of his health in all, and never the last of it (on 22 December, by real keys, it alone took all 184 in seventeen seconds).
   * It hurts him inside the house's own step, so what is gone after it is what the cable took
   */
  private burnt = 0;
  private shocks(step: () => void): void {
    const { house: h, game: { fight: { fighter } } } = this; if (h.part !== 'cable') { this.burnt = 0; step(); return; }
    const had = fighter.hp, more = 10 * fighter.maxHp; fighter.hp = had + more; step(); if (!fighter.alive) return;
    const took = clamp(had + more - fighter.hp, 0, Math.max(0, Math.min(CABLE.most * fighter.maxHp - this.burnt, had - CABLE.left * fighter.maxHp))); this.burnt += took; fighter.hp = had - took;
  }
  /** Whoever he has left behind far above or a long way back goes with the house, and from the quiet floor on nobody is after him. (The page takes a beat for lost
   *  when the last men in it have been out of reach for twenty seconds, pages/one/alone.ts: on 22 December one guard with some life in him did that) */
  private rid(): void {
    const { game, house: { part } } = this, p = game.hero.pos, { position: eye } = game.camera, { yaw } = game.cam;
    // (the last of a lot may give up and walk off. Out of this house no way leads, and he stood there with his baton lit for as long as one looked: he goes when the lens is off him)
    for (const f of [...game.fight.foes]) if (f.yielded && f.alive) { const x = f.pos.x - eye.x, z = f.pos.z - eye.z; if (-(x * Math.sin(yaw) + z * Math.cos(yaw)) < 0.55 * Math.hypot(x, z)) game.fight.remove(f); } if (!later(part, 'well')) return; const calm = later(part, 'quiet');
    for (const f of game.fight.foes) if (f.alive && (calm || f.pos.y > p.y + 8 || Math.hypot(f.pos.x - p.x, f.pos.z - p.z) > 26)) f.overboard();
  }
  /** Her one-word calls, each for a move he knows (the script): the word she shouts is the caption, and its English stands on the button for that move. It comes with the blow that this move answers and
   *  goes with it: the Slide for the Sergeant's run, the Stop for a shield's blow. (For five seconds from the first sight of him "Slide" stood there while a shove came that wants a parry) */
  private call: { text: string; press: 'dodge' | 'parry' } | null = null; private readonly called = new Map<string, unknown>();
  private calls(is: 'slide' | 'stop', act: unknown): void {
    const { called } = this; if (called.has(is) && called.get(is) !== act) return; if (!called.has(is)) { called.set(is, act); this.game.cue(is); } this.call = { text: is === 'slide' ? 'Slide' : 'Stop', press: is === 'slide' ? 'dodge' : 'parry' };
  }
  private shouts(): void {
    const { game, house: { part } } = this, { pos: p } = game.hero; this.call = null; if (part !== 'fight' && part !== 'stair') return;
    // (one word at a time: the blow that lands first, of those near him)
    const next = game.fight.foes.filter((f) => f.alive && f.act && !f.act.tell.done && !f.act.tell.struck && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 8 && Math.abs(f.pos.y - p.y) < 4).sort((a, b) => a.act!.tell.strikeAt - b.act!.tell.strikeAt)[0]; if (!next?.act) return;
    // A retry at the stair missed the call in the open room. On a continuous
    // descent calls() remembers that she already said it.
    // A dash during his run-up is just a dodge. Wait for the Slide itself.
    if (part === 'stair' && next.act.a.id === 'ram' && this.house.moves.arts.find(a => a.id === 'slide')?.chance?.()) this.calls('slide', next.act);
    else if (next.kind.name === 'Shield' && !next.act.a.heavy) this.calls('stop', next.act);
  }
  /** What holds him up here, and where. Without it the screen sent him to a floor that was not open yet, while the table slid away from him (or a door stood jammed) somewhere else */
  get first(): { text: string; at?: Vec; /** how much of the time is left, 1 to 0: the bar under it */ share?: number } | null {
    const { house: h } = this, { part, floor } = h, own = h as unknown as Inside; if (part === 'fight') return { text: 'Beat the guards' };
    if (part === 'table' && !h.tabled) { const last = this.edge > 0, secs = Math.max(0, Math.ceil(last ? this.edge : (EDGE.at - h.tableX) / EDGE.slides)); return { text: `${last ? 'Last chance, hold the table' : 'Hold the table'}: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, at: h.below, share: clamp(last ? this.edge / EDGE.lasts : (EDGE.at - h.tableX) / (EDGE.at - 3.6), 0, 1) }; }
    if (part === 'table' || part === 'doors') {
      const p = this.game.hero.pos, far = (q: Vec): number => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), doors = h.jams.filter((j) => !j.open && j.section === (part === 'table' ? 'flat' : 'hall')).map((j) => h.apart.section(j.section).world(j.at)).sort((a, b) => far(a) - far(b));
      return doors[0] ? { text: 'Cut the boards off the door', at: doors[0] } : null;
    }
    // (one floor down the wall is gone, and there is nothing before him but the well: three landing rails, and then the corridor. "Down, 0 m" told nobody that he has to hook)
    if (part === 'down' && this.game.hero.pos.y < h.o.y + BELOW) return { text: 'Hook the landing rail', at: h.rings[0]!.a };
    if (part === 'well') { const r = this.rail; return r ? { text: 'Hook the landing rail', at: r } : { text: 'Drop to the corridor', at: h.light }; }
    if ((part === 'dust' || part === 'stair') && h.up.length) return { text: 'Beat the guards' };
    // (the floor by the far end opens when they are beaten, and they come when he is a few steps in; on the stair they come in lots)
    if (part === 'dust' && floor >= 0 && !own.folds.has(floor)) return { text: 'Go into the dust', at: own.inHall(0, floor, 0) };
    if (part === 'stair' && !own.trailed) return { text: 'More are coming' };
    // (the three before her crawl out past him first)
    if (part === 'peng' && !h.peng) return { text: own.walkers.length ? 'Let them out first' : 'Pick up Mrs Peng', at: own.inHall(1.2, 3, 1.1) };
    if (part === 'cable' && floor === 4 && own.cable.state !== 'off') return { text: 'Hit the switch past the cable', at: own.inHall(3, 4, 0) };
    if (part === 'old' && own.beam && own.beamT < 1) return { text: 'Stop the beam', at: this.turn ?? own.beam.at };
    return null;
  }
  /** On the old stair the beam lies two flights below him, straight under his feet: until he stands on the landing over its flight, the marker goes to the next turn of the stair (a man stood right above it for a minute) */
  private seen = 'e-top';
  private get turn(): Vec | null {
    const { house: { apart }, game: { hero } } = this, on = apart.on(hero.pos)?.id; if (on && /^e(-top|\d-)/.test(on)) this.seen = on; const f = this.seen === 'e-top' ? 0 : Number(this.seen[1]) + (this.seen.endsWith('turn') ? 1 : 0);
    return f < 2 ? apart.piece(`e${f}-turn`).top : null;
  }
  /** the next rail below him in the well that still holds */
  private get rail(): Vec | null { const { house: h, game: { hero } } = this, on = h.apart.on(hero.pos)?.id; return h.rings.find((q) => q.a.y < hero.pos.y + 0.6 && h.apart.piece(q.ledge).solid && on !== q.ledge)?.a ?? null; }
  /** the hook's button, while the rail he is sent to is the one in his sights */
  private get hooks(): House['offer'] {
    const { house: { part }, game: { hero } } = this, r = part === 'well' || part === 'down' ? this.rail : null, on = hero.hook; /* (past the last rail he may catch the corridor's edge with his hands, two metres over the floor, and hung there with no word how to get down) */ if (part === 'well' && !r && (hero.st === 'hang' || hero.st === 'climb')) return { press: 'dodge', text: 'Let go' }; return r && on && hero.st !== 'zip' && Math.hypot(on.x - r.x, on.y - r.y, on.z - r.z) < 0.4 ? { press: 'grapple', text: 'Hook' } : null;
  }
  get prompt(): House['offer'] { const { offer } = this.house; /* (the page writes "Hold E" before it: "Hold E Hold it" said nothing about the table) */ return (offer?.text === 'Hold it' ? { ...offer, text: 'Steady the table' } : offer) ?? this.hooks ?? (this.call && { press: this.call.press, text: this.call.text }); }
  /**
   * In the corridors a wall at his back would press the lens on to him. There it goes out behind the wall instead: the walls are drawn from inside only (dress.ts), and the doors on the side it
   * stands on are left out (`cutaway`). Floors and ceilings still count, so it looks no steeper than it can without going through one. Asked once a picture, before the lens is set
   */
  private close = 0;
  /** The table is what counts in this room, and it stands against the brightest sky of the mission: from when the last man is down until they are off, its lantern burns three times as strong,
   *  the sun catches their shoulders from outside, and some of it comes back from the walls */
  private warm = 0;
  private climax(l: { way: THREE.PointLight; rim: THREE.PointLight; bounce: THREE.PointLight }, dt: number): void {
    const { house: h } = this, flat = h.apart.section('flat'), on = h.part === 'table' && !flat.lost ? 1 : h.part === 'fight' ? 0.35 : 0; this.warm += (on - this.warm) * Math.min(1, dt * 1.5); const k = this.warm;
    l.way.intensity = 13 + 27 * k; l.way.color.setRGB(1, 0.2 + 0.2 * k, 0.016 + 0.1 * k); l.rim.intensity = 34 * k; l.bounce.intensity = 44 * k; if (k < 0.01) return;
    const r = flat.world({ x: h.tableX + 3, y: 2.1, z: -1.6 }), b = flat.world({ x: h.tableX - 2.4, y: 2.3, z: 1.1 }); l.rim.position.set(r.x, r.y, r.z); l.bounce.position.set(b.x, b.y, b.z);
  }
  /** At the table the lens rises, draws back and looks down a little: from below they sat black against the sky, or behind the bar of his skills. `over`: 0 to 1, how far it is there */
  private over = 0;
  private atTable(): { rise: number; tilt: number; boom: number } | null {
    const { house: h, game: { cam, hero: { pos: him } } } = this, by = h.below, there = h.part === 'table' && !h.tabled && Math.hypot(by.x - him.x, by.z - him.z) < 2.6; this.over += ((there ? 1 : 0) - this.over) * 0.06; if (this.over <= 0.01) return null;
    // (upright, the button stands in the middle of the glass: the table comes to lie below it)
    const tall = this.game.camera.aspect < 1; cam.riding = false; cutaway.z = 0; return { rise: 0.35 * this.over, tilt: (tall ? -0.03 : -0.2) * this.over, boom: 1 + (tall ? 0.1 : 0.25) * this.over };
  }
  get shot(): { rise: number; tilt: number; boom?: number } | undefined {
    const table = this.atTable(); if (table) return table;
    // (on the stair, until its second lurch, the corridor he fell out of hangs low over him: the house itself says how to look under it)
    const { stoops } = this.house;
    if (this.house.part === 'stair' || Math.abs(stoops.rise) > 0.002) {
      const { cam, camera } = this.game;
      cam.riding = false; cutaway.z = 0;
      // Follow him through the 2.33 m opening. The spring pays out again
      // as soon as his feet touch the landing.
      if (this.house.part === 'cable') return { ...stoops, boom: Math.min(1, 1.3 / cam.boom(camera.aspect)) };
      // The upper landing sinks below the neighbours' end wall. Leave
      // room in front of it for the lens when looking down the stair.
      const west = -Math.sin(cam.yaw);
      if (this.house.part === 'stair' && west > 0) {
        const x = this.house.apart.section('upper').local(this.game.hero.pos).x;
        const room = x - LANDING_WALL - 0.45;
        return { ...stoops, boom: Math.min(1, Math.max(1, room / west) / cam.boom(camera.aspect)) };
      }
      return stoops;
    }
    const { game: { cam, hero }, house } = this, inside = ['doors', 'dust', 'peng', 'cable'].includes(house.part), hall = house.apart.section('hall'), feet = hall.local(hero.pos), own = cam.pitch + cam.shot.tilt;
    let found: number | null = null, out = 0; if (inside && Math.abs(feet.x) < 7 && Math.abs(feet.z) < 2) {
      const at = hero.pos, low = Math.round(feet.y / STOREY) * STOREY, eye = { x: at.x, y: at.y + 1.6, z: at.z };
      for (let i = 0; i < 40 && found === null; i++) for (const s of [1, -1]) { const pitch = own + s * i * 0.02; if (pitch < -0.6 || pitch > 0.3) continue; const c = Math.cos(pitch) * OUT, q = hall.local({ x: eye.x + Math.sin(cam.yaw) * c, y: eye.y - Math.sin(pitch) * OUT, z: eye.z + Math.cos(cam.yaw) * c }), y = q.y - low; if (y > 0.5 && y < 2.45) { found = pitch; out = q.z; break; } }
    }
    cam.riding = found !== null; this.close += ((found === null ? 0 : found - own) - this.close) * 0.15; cutaway.z = 0;
    if (found !== null) { /* (where it goes in this picture: he may turn right round between two) */ cutaway.z = Math.abs(out) > 1.2 ? Math.sign(out) : 0; return { rise: 0, tilt: this.close, boom: OUT / ((this.game.camera.aspect < 1 ? M.boomTall : M.boomWide) * Math.max(0.5, cam.shot.boom)) }; }
    return Math.abs(this.close) > 0.002 ? { rise: 0, tilt: this.close } : undefined;
  }
  private heard(p: Part): void {
    const { game } = this;
    if (p === 'doors') game.cue('second-door'); if (p === 'dust') { game.cue('listen'); game.cue('dust'); } if (p === 'peng') game.cue('wardrobe');
    if (p === 'stair') game.cue('one-stair'); if (p === 'quiet') { game.hero.soft = 'soft'; /* (said while he still ran from the wall, they were words in the wind) */ (game as Partial<Game>).enter?.('quiet-floor'); } if (p === 'old') game.cue('three-short');
  }
  /** plaster keeps running from the torn edge of the uppermost walls */
  private trickle = 0;
  private trickles(dt: number): void {
    if (later(this.house.part, 'well') || (this.trickle -= dt) > 0) return; this.trickle = 0.25 + 0.5 * Math.random(); const flat = this.house.apart.section('flat'), back = Math.random() < 0.35, u = Math.random() * 2 - 1;
    (this.view as unknown as { cloud(at: Vec, wide: number, up: number): void }).cloud(flat.world(back ? { x: -6.8, y: 2.6, z: u * 4.6 } : { x: u * 6.6, y: 2.6, z: Math.random() < 0.5 ? -4.8 : 4.8 }), 0.12, 0.15);
  }
  private readonly beside: Beside; readonly homes: Homes;
  draw(dt: number): void {
    const { game, house } = this;
    // (floors, walls, furniture and lamps are dress.ts's: the view gets a house without lamps, without its plain people and without the block of light that shows the way)
    this.view ??= new ApartView(Object.create(house, { lamps: { value: [] }, light: { value: null }, people: { value: [] } }) as House, this.group(), { bare: true, shards: new THREE.Color(0.3, 0.22, 0.15) });
    worn.eye = game.cam.eye; this.view.draw(dt, game.hero.pos, game.camera); this.trickles(dt); swing.tick(house, dt, game.hero.pos); this.homes.draw(house, dt, this.beside.draw(dt)); worn.papers?.(house);
    const l = lamps.get(game); if (l) { l.swings.position.copy(swing.near); l.swings.intensity = swing.lit ? 16 : 0; l.way.position.copy(swing.way); this.climax(l, dt); }
  }
  /** all that the view draws hangs together, so that it goes together; the fog it turns is the real scene's */
  private own: THREE.Group | null = null; private fog: THREE.Scene['fog'] = null;
  private group(): THREE.Scene {
    const { scene } = this.game, own = (this.own = new THREE.Group()); this.fog = scene.fog; scene.add(own);
    for (const k of ['fog', 'background'] as const) Object.defineProperty(own, k, { get: () => scene[k], set: (v) => { (scene as unknown as Record<string, unknown>)[k] = v; } });
    return own as unknown as THREE.Scene;
  }
  stop(): void {
    if (this.broken) return; this.broken = true; this.free(); const { game, house, scene } = this, { world } = game.fight.phys;
    if (worn.by === house) { worn.by = null; delete worn.way; }
    house.ears.end(); house.moves.end();
    for (const s of house.apart.sections) { for (const p of [...s.pieces, ...s.loads]) world.removeRigidBody(p.body); if (s.frame) world.removeRigidBody(s.frame); }
    world.removeRigidBody((house as unknown as Inside).bar); for (const r of house.rings) scene.place.anchors.removeBuilding(r.a.id);
    // (and who is in it goes with it: in the city nobody else clears them away, and after a lost try a guard of the last one stood in the new corridor, a floor under him)
    { const { o } = house; for (const f of [...game.fight.foes]) if (Math.abs(f.pos.x - o.x) < 40 && Math.abs(f.pos.z - o.z) < 45 && f.pos.y > o.y - 12 && f.pos.y < o.y + 66) game.fight.remove(f); }
    game.hero.empty(); game.hero.soft = null; game.cam.riding = false; cutaway.z = 0; game.fight.moves = this.moves as typeof game.fight.moves; game.extras.delete(this); falls.delete(game); worn.papers?.(null); this.homes.stop();
    this.own?.removeFromParent(); game.scene.fog = this.fog; { const l = lamps.get(game); if (l) l.swings.intensity = l.way.intensity = l.rim.intensity = l.bounce.intensity = 0; }
  }
}
/** a storey of the house, and how far from him the lens stands in its corridors (m) */
const STOREY = 3.2, OUT = 3.1;
/** the live cable: the most it takes of him in all, and what it always leaves him (shares of his health) */
const CABLE = { most: 0.25, left: 0.15 } as const;
const falls = new WeakMap<Game, Fall>();
/** The lamp that swings nearest to him, and the light on the way out. They hang in the place from the start, dark: one that comes later has every shader of the place made anew */
/** `rim` and `bounce` are for the old ladies' table alone: the evening's last sun on their shoulders, and what the pale walls give back */
/** lower than this he is through the first floor (the kit's house begins at 50) */
const BELOW = 48;
const lamps = new WeakMap<Game, { swings: THREE.PointLight; way: THREE.PointLight; rim: THREE.PointLight; bounce: THREE.PointLight }>();
/** In the city they are never in the scene: what they are is said to its own light once a picture (closed.ts) */
export const lampsOf = (game: Game): readonly THREE.PointLight[] => { const l = lamps.get(game); return l ? [l.swings, l.way, l.rim, l.bounce] : []; };
export function houseLamps(game: Game, hung = true): void { const l = { swings: new THREE.PointLight(0xffb060, 0, 9, 1.7), way: new THREE.PointLight(0xff7a22, 0, 7, 1.6), rim: new THREE.PointLight(0xff9a52, 0, 9, 1.5), bounce: new THREE.PointLight(0xffe2c4, 0, 11, 1.3) }; lamps.set(game, l); if (hung) game.scene.add(l.swings, l.way, l.rim, l.bounce); }


/** the old ladies' table: where in the flat it catches (m), how fast the house lets it slide (m/s, src/kit/bouts/house.ts), and how long it stays there (s) */
const EDGE = { /* (it stands at 3.6 to begin with) */ at: 6.5, slides: 0.09, lasts: 20 } as const, /** the reason stands on the black so long (s) */ SAID = 2.4;
export const fall = (beat: FallBeat): Beat => async ({ game, fresh }) => {
  const f = Fall.of(game, beat, fresh), until = UNTIL[beat]; // (nobody sees the table without the four: it is dark until they are there, but not for ever)
  await Promise.race([f.homes.come, new Promise<void>((r) => { setTimeout(r, 9000); })]);
  // (and black, with the house at a standstill, until they can be drawn: at most six seconds)
  // (the squad's bodies are made in that dark too: made as they came in, they stopped the picture for 0.7 s. Whoever has fallen lends his to the next, so these last down to the street)
  let squad = !game.readies; void game.readies?.({ baton: 3, shield: 3 }).catch((e: unknown) => { console.warn('not made beforehand:', e); }).then(() => { squad = true; });
  const made = (): boolean => f.homes.made && squad; let still = !made(); const from = Date.now(), dark = (): boolean => (still &&= !made() && Date.now() - from < 6000); let told = beat !== 'open-room', gone = 0;
  return {
    get black() { return gone ? f.why ?? true : dark() ? true as const : undefined; }, get hands() { return gone || dark() ? 'none' as const : 'all' as const; }, /* (the house has stops of its own, and what he fell off is often gone by then) */ fallLoses: true, get count() { return String(f.tally.now); }, get prompt() { return f.prompt; }, get shot() { return f.shot; }, /** the round map shows which way, and the goal how far */ get to() { return dark() ? null : (f.first ? f.first.at ?? null : f.house.light); }, /** what has to be done before a floor opens there: until then the way down is no goal */ get todo() { return dark() ? null : f.first; }, /** while the house falls nothing else stands there to be done */ only: true, body: () => Laden.of(game)?.body() ?? null,
    tick() { if (dark()) return 'on'; if (gone) return (gone += M.tick) > SAID ? 'lost' : 'on'; if (!told) { told = true; game.cue('open-room'); } const is = f.play(), { house } = f; if (is === 'lost') { if (!f.why) return is; gone = M.tick; return 'on'; } if (house.ended === 'done') { f.tally.settle(COUNT.all - COUNT.short); return 'done'; } return until && later(house.part, until) ? 'done' : 'on'; },
    // (the house, and who is in it, stay from beat to beat)
    stop() { if (beat === 'old-floors' && f.house.ended === 'done') f.stop(); },
  } as Playing & { count: string; prompt: House['offer']; to: Vec | null; todo: Fall['first']; only: true };
};
