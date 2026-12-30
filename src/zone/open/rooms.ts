// The rooms one can go into (src/zone/rooms/card.ts), the same way everywhere: beside each of their doors hangs one small sign, a lit doorway in brass, and no other
// door in the city has it. E goes in, under the dark.
//
// ONE is open at a time. While he is in, whatever is solid of the city in its space is off, its own floor and walls stand there (a platform: the lens goes through it,
// and `whereabouts` keeps no spot on one, so whoever closes the page in here comes back before the door), the city isn't drawn and four lamps burn (city/indoors.ts).
// All of it is undone the moment he isn't in there, whoever took him out: a journey, a mission, a defeat.
//
// NOBODY FIGHTS IN HERE. With somebody after him the door stays shut and says why; and once he is in, no gang wakes.
//
// Cost: a sign for each door of the districts near by, one draw each; an open door (rooms/front.ts) three. The room itself is made while he walks up to its door, one at a time, and
// drawn only while he is in: ten draws more. What it is made of goes when he does.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { G_WORLD, groups } from '../../core/physics';
import { hash2 } from '../../core/rng';
import type { Live } from '../../crowd/view';
import { plain } from '../../look/things/make';
import type { Shape } from '../../look/parts/shape';
import { away, CARDS, FAR, NEAR } from '../city/district';
import { indoors, lends, stands } from '../city/now';
import { comes as again } from '../comes';
import type { Offer, Part, Running, Zone } from '../open';
import type { Anchor } from '../../core/hook';
import { brings } from '../people';
import './rooms.css';
import { speaks } from '../aside/aside';
import roomsPart from '../parts/rooms';
import type { InRoom } from '../../mmo/state';
import { comesIn, faces, goesOut, holds, hull, into, placeIn, type Does, type Lives, type Piece, type RoomCard, type Side } from '../rooms/card';
import { LAMP, POWER, front } from '../rooms/front';
import { RoomLens } from '../rooms/lens';
import type { Darkroom } from '../rooms/darkroom';
import type { Meal } from '../roosts/feed';
import { knows, loft } from '../roosts/ring';
import { alone, before, behind, draws, dryingLine, shadeOf, sideOf, SIDES, solids, thing } from '../rooms/shell';
import { dice } from '../../look/stand/street';
import { plays, type Place, type Round } from '../rooms/hands';
import { Props } from '../stories/props';

const files = import.meta.glob<readonly RoomCard[]>('../../districts/*/indoors.ts', { import: 'indoors' }) as Readonly<Record<string, (() => Promise<readonly RoomCard[]>) | undefined>>;
const BUILDERS = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('rooms');
/** he walks slower in a room; s between two looks at what of the city has come into it again (cells come and go); m of black round it */
const PACE = 0.6, AGAIN = 0.5, ROUND = 6, SEEN = 60;
const BRASS = plain([0.62, 0.4, 0.14], { metal: 1, wet: 0.6 }), LIT = plain([1, 0.72, 0.36], { glow: 0.9 });
/** the sign, beside a door at the height of his eyes (over it an awning would hide it), so many metres from its middle, on the left of whoever stands before it (the house number hangs on the right): a brass plate with a doorway of light in it, its leaf ajar */
const BESIDE = -0.86;
/** s after a door in which nothing is offered: a finger that taps once more in the dark would take him straight back through it */
const REST = 0.7;
/** ms: it stays dark so long at most while a room is made ready */
const LATEST = 4000;
function sign(s: Shape): void {
  s.box([-0.17, 0, 0], [0.17, 0.44, 0.03], BRASS, { bevel: 0.008, skip: 'z' }); s.quad([-0.09, 0.06, 0.032], [0.09, 0.06, 0.032], [0.09, 0.37, 0.032], [-0.09, 0.37, 0.032], LIT);
  s.box([-0.12, 0.06, 0.03], [-0.09, 0.4, 0.06], BRASS); s.box([0.09, 0.06, 0.03], [0.12, 0.4, 0.06], BRASS); s.box([-0.12, 0.37, 0.03], [0.12, 0.4, 0.06], BRASS); s.at([-0.09, 0.06, 0.035], -58, () => { s.box([0, 0, 0], [0.12, 0.31, 0.008], BRASS); });
}
interface Door { of: string; card: RoomCard; at: Vec; sign: THREE.Object3D; /** its open door, if it has one (rooms/front.ts) */ front: THREE.Object3D | null }
/** m from a door at which its room is made, unseen, so that nobody waits at it; and at which it is let go again. m from which its lamp burns */
const COMES = 9, GOES = 16, BURNS = 30;

/** What his hands can do in a room, as it stands there: its pieces, and the round that is played now or was the last. */
export class Table {
  readonly place: Place; round: Round; private readonly pieces = new Map<string, THREE.Object3D>(); private t = 0; readonly part = (n: string): THREE.Object3D => this.pieces.get(n)!;
  constructor(card: RoomCard, readonly does: Does, props: Props, private readonly seed: () => number) {
    const { what, at, turn = 0 } = does.hands!; this.place = { at: placeIn(card, at[0], at[2], at[1]), turn: card.door.out + turn * Math.PI / 180 }; const root = new THREE.Group(); root.name = `for his hands: ${does.id}`; root.position.set(this.place.at.x, this.place.at.y, this.place.at.z); root.rotation.y = this.place.turn; props.group.add(root); /* (for walks: what a good hand would do now) */ root.userData.round = () => this.round;
    for (const [n, draw] of Object.entries(what.parts)) { const g = seen(props.add(draw)); root.add(g); this.pieces.set(n, g); } this.round = this.again(); this.draw(0);
  }
  /** from the start, with other dice */ again(): Round { return this.round = this.does.hands!.what.begins(dice(this.seed())); }
  draw(dt: number): void { this.t += dt; this.round.shows(this.part, this.t); }
}

/** All that is drawn of a room: made while he walks up to its door, and seen only while he is in */
class Made {
  readonly parts: [Side | 'middle', THREE.Object3D][]; readonly things: [Piece, Side | null, THREE.Object3D][] = []; readonly tables: readonly Table[];
  constructor(o: Zone, readonly card: RoomCard, readonly props: Props) {
    const at = placeIn(card, 0, 0); this.parts = (['middle', ...SIDES] as const).map((side) => { const g = props.add((s) => { draws(card, s, side); }, at, card.door.out); return [side, seen(g)]; });
    card.pieces.forEach((p, i) => { if (alone(p)) this.things.push([p, sideOf(card, p), seen(props.add((s) => { thing(card, s, i); }, at, card.door.out))]); });
    let n = 0; this.tables = card.does.filter((d) => d.hands).map((d) => new Table(card, d, props, () => Math.floor(hash2(o.clock.day() * 31 + n++, d.id.length * 7 + card.id.length) * 1e6)));
  }
}
/** the room he is in (a story that has one of its own opens it so too: src/one/stories/city/twelve-a-minute.ts) */
/** for the arrow (road.ts): the inside of the door, where 'Go out' stands; and is a goal in this very room? */
export const roomOf = (card: RoomCard): InRoom => ({ door: placeIn(card, 0, card.size[1] / 2 - 0.3), holds: (p) => holds(card, p, 0.5) });
export class Within {
  private prints?: Darkroom;
  private meal?: Meal;
  private numbered=false;
  /** his hands are at one of them: the lens is there, and nothing stands before it */ busy = false; /** walls that are not drawn just now: a story has its own there, with an open door in it */ readonly without = new Set<Side>();
  private readonly body; private readonly off = new Set<number>(); private wait = 0; private readonly black: THREE.Mesh; private readonly gone: () => void;
  /** (no iron of the street's holds his line in here: it would pull him out through the wall) */ private readonly none = (): readonly Anchor[] => []; private readonly irons;
  private readonly quiet = (): boolean => true; private readonly was; private readonly his: InRoom;
  constructor(private readonly o: Zone, readonly of: string, readonly card: RoomCard, private readonly props: Props, private readonly made = new Made(o, card, props)) {
    const { phys } = o.fight, m = hull(card); props.group.visible = true;
    this.body = phys.platform(solids(card)); phys.movePlatform(this.body, 0, 0, 0); this.clears(); /* (or he would stand on nothing for a tick) */ phys.step();
    const dark = new THREE.MeshBasicNodeMaterial({ color: 0, side: THREE.BackSide, fog: false }); this.black = new THREE.Mesh(new THREE.BoxGeometry((m.hx + ROUND) * 2, m.hy * 2 + ROUND, (m.hz + ROUND) * 2), dark); this.black.name = 'round the room'; /* (it begins right under the floor: whoever walks in the street below is behind it) */ this.black.position.set(m.x, m.y + ROUND / 2, m.z); this.black.rotation.y = card.door.out; o.game.scene.add(this.black);
    indoors(card.lamps.map((l) => { const p = placeIn(card, l.at[0], l.at[2], l.at[1]); return { at: [p.x, p.y, p.z] as const, colour: l.colour, power: l.power, shade: shadeOf(card, l) }; }));
    const all = (card.lives ?? []).filter((l) => !l.hours || o.clock.between(l.hours[0], l.hours[1])).map((l, i) => this.man(l, i)), r = Math.hypot(m.hx, m.hz); this.gone = brings(o.game.scene, { on: of, box: { min: { x: m.x - r, y: m.y - m.hy, z: m.z - r }, max: { x: m.x + r, y: m.y + m.hy, z: m.z + r } }, now: () => all });
    o.mmo.within = this.his = roomOf(card); this.irons = o.game.hero.moreHooks; o.game.hero.moreHooks = this.none; this.was = o.fight.dens.quiet; o.fight.dens.quiet = this.quiet; o.game.hero.wade = PACE;
    if (card.kit?.kind === 'pigeons') {
      const tray = made.tables.find(t=>t.does.id==='do');
      this.numbered = card.id === loft && knows(o.visit);
      if (tray) void import('../roosts/feed').then(({Meal})=>{
        if (o.mmo.within===this.his) this.meal=new Meal(tray.part,this.numbered);
      }).catch(()=>{ /* Keep the original bird if the loft is offline. */ });
    }
    const line = dryingLine(card);
    if (line) {
      o.audio?.prepare('bath-wave','bath-paper','bath-drip');
      const side = sideOf(card, line.piece) ?? 'middle';
      const wall = made.parts.find(([s]) => s === side)?.[1];
      if (wall) void import('../rooms/darkroom').then(({Darkroom}) => {
        if (o.mmo.within !== this.his) return;
        this.prints = new Darkroom(wall, line.pegs);
        this.review();
      }).catch(() => { /* Keep the original portraits if the room is offline. */ });
    }
  }
  word(d:Does):string { return this.numbered && d.hands ? 'Feed Nineteen' : d.word; }
  get tables(): readonly Table[] { return this.made.tables; }
  finish(print: Round['print']) { return this.prints?.finish(print); }
  review(look = false): void {
    if (!this.prints) return;
    void this.prints.refresh();
    if (look) {
      const p = this.prints.look(this.card, this.o.input, () => this.o.game.camera.aspect);
      if (p && !this.o.plays(p)) p.stop();
    }
  }
  private man(l: Lives, i: number): Live {
    return { who: { id: `${this.of}/${this.card.id}/${i}`, role: 'sitter', voice: l.voice ?? 'tiles', kind: l.child ? 'child' : undefined, seed: l.seed, pace: 0, stops: [], walks: [] }, pos: placeIn(this.card, l.at[0], l.at[1]), vel: { x: 0, y: 0, z: 0 }, facing: this.card.door.out + l.turn * Math.PI / 180, doing: l.does, seat: l.seat ?? 0.45, look: null, far: 0, idle: true, act: null, /* (without this he would stand on his stool's place, whatever `doing` says) */ job: l.does === 'sit' ? 'sit' : null, pose: l.pose ?? null, holds: [], own: [0.02, 0.022, 0.026].map((v) => v * (0.7 + hash2(l.seed, 3))) as unknown as Live['own'] };
  }
  /** What of the city is solid in here is off. Asked again and again, for a cell may come in anew: a handle is good for this moment only */
  private clears(): void {
    const { world } = this.o.fight.phys, m = hull(this.card), found: RAPIER.Collider[] = [];
    world.intersectionsWithShape({ x: m.x, y: m.y, z: m.z }, m.rot!, new RAPIER.Cuboid(m.hx, m.hy, m.hz), (c) => { if (c.parent()?.isFixed()) found.push(c); return true; }, undefined, groups(0xffff, G_WORLD));
    for (const c of found) { c.setEnabled(false); this.off.add(c.handle); }
  }
  /** how the lens stands decides which walls are drawn, and what stands before it goes */
  draw(dt: number): void {
    for (const t of this.tables) { t.draw(dt); if (t.round.print) this.prints?.draw(t.round.print, dt, this.busy ? this.o.audio : undefined); }
    this.meal?.draw(dt);
    const { card } = this, { camera, hero: { pos } } = this.o.game, hide = behind(card, camera.position), eye = into(card, camera.position), him = into(card, { x: pos.x, y: pos.y + 1.1, z: pos.z });
    for (const [side, g] of this.made.parts) g.visible = side === 'middle' || (!hide.has(side) && !this.without.has(side)); for (const [p, side, g] of this.made.things) g.visible = !(side && hide.has(side)) && (this.busy || !before(p, eye, him));
  }
  private hum = 3;
  tick(dt: number): void { const { hum } = this.card; if (hum && (this.hum -= dt) <= 0) { this.hum = hum.every * (0.6 + Math.random() * 0.8); this.o.game.sound(hum.id, placeIn(this.card, 0, -this.card.size[1] / 2, 1)); } if ((this.wait -= dt) <= 0) { this.wait = AGAIN; this.clears(); } }
  end(): void {
    const { phys, dens } = this.o.fight, { world } = phys; for (const h of this.off) { const c = world.getCollider(h); if (c?.isValid()) c.setEnabled(true); }
    this.prints?.stop();
    this.meal?.end();
    world.removeRigidBody(this.body); phys.platforms.delete(this.body); this.props.stop(); this.black.removeFromParent(); this.black.geometry.dispose(); (this.black.material as THREE.Material).dispose(); indoors(null); this.gone(); this.o.game.hero.wade = 1; if (dens.quiet === this.quiet) dens.quiet = this.was; if (this.o.mmo.within === this.his) this.o.mmo.within = null; const { hero } = this.o.game; if (hero.moreHooks === this.none) hero.moreHooks = this.irons;
  }
}

/** one cricket, once: three short strokes of a very high tone */
export function chirps(audio: Zone['audio']): void {
  const bus = audio?.into('sfx'); if (!bus) return; const { ctx } = bus; for (let i = 0; i < 3; i++) { const at = ctx.currentTime + i * 0.075, s = ctx.createOscillator(), g = ctx.createGain(); s.frequency.value = 4350 + i * 40; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.05, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0002, at + 0.06); s.connect(g).connect(bus.to); s.start(at); s.stop(at + 0.07); }
}
/** what is drawn of it casts nothing: its lamps have their own shade (shadeOf) */
const seen = (g: THREE.Group): THREE.Group => { g.visible = true; g.traverse((x) => { x.castShadow = false; }); return g; };

export default {
  id: 'rooms', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const { game, fight, mmo, visit } = o, { hero, cam } = game, took = visit.file.hero.get(roomsPart);
    const doors: Door[] = [], signs = new THREE.Group(), lens = new RoomLens(cam), said = new Map<string, number>();
    signs.name = 'doors of rooms';
    signs.userData.doors = doors;
    game.scene.add(signs);
    const coming = CARDS.filter(c => files[`../../districts/${c.id}/indoors.ts`]);
    // Keep a token while an import or an atlas is in flight. A second
    // approach is a new visit, even when the module promise is shared.
    const blocks = new Map<string, { props?: Props }>();
    let room: Within | null = null, ahead: { d: Door; made: Made; ready: Promise<void> } | null = null, lit = false, busy = false, over = false, wait = 0, rest = 0;
    const under = (work: () => Promise<void> | void): void => {
      if (over || busy) return;
      busy = true;
      const todo = async () => { if (!over) await work(); };
      void (o.covered?.(todo) ?? todo()).catch((e: unknown) => {
        if (!over) console.warn('the door of a room:', e);
      }).finally(() => {
        busy = false;
        if (over) return;
        o.input.consume('interact', 9); rest = REST; o.offers([]);
      });
    };
    const leaves = (): void => { room?.end(); room = null; lens.update(0, null); if (typeof document !== 'undefined') document.body.classList.remove('in-room'); };
    /** a room is made while he walks up to its door, and let go when he walks on */
    const makes = (): void => {
      const far = (d: Door): number => { const [x, y, z] = d.card.door.at; return Math.hypot(hero.pos.x - x, (hero.pos.y - y) * 2, hero.pos.z - z); };
      if (ahead && far(ahead.d) > GOES) { ahead.made.props.stop(); ahead = null; } const d = doors.reduce<Door | null>((a, b) => (!a || far(b) < far(a) ? b : a), null); if (!d || room || busy || far(d) > COMES || ahead?.d === d || !stands(d.of)) return;
      ahead?.made.props.stop(); ahead = null;
      const props = new Props(game);
      try {
        const made = new Made(o, d.card, props);
        const ready = props.readies().then(() => { if (ahead?.made === made) props.group.visible = false; })
          .catch((error: unknown) => {
            // A journey may have already released this room while its
            // shaders were warming. Do not revive it or lose the next one.
            if (over || ahead?.made !== made) return;
            ahead = null;
            props.stop();
            console.warn(`the room ${d.of}/${d.card.id}:`, error);
          });
        ahead = { d, made, ready };
      } catch (e) { props.stop(); console.warn(`the room ${d.of}/${d.card.id}:`, e); }
    };
    /** the lamps before the open doors: the four of the rooms, which nobody needs outside */
    const burns = (): void => { const near = room ? [] : doors.filter((d) => d.front && Math.hypot(hero.pos.x - d.front.position.x, hero.pos.y - d.front.position.y, hero.pos.z - d.front.position.z) < BURNS); if (!near.length && !lit) return; if (!room) lends(near.length ? near.map(({ card: { door: { at: [x, y, z], out: a }, front: f } }) => ({ at: [x + Math.sin(a) * LAMP[2], y + LAMP[1], z + Math.cos(a) * LAMP[2]] as const, colour: f!.lamp, power: f!.hidden ? POWER * 0.3 : POWER })) : null); lit = near.length > 0; };
    const goes = (d: Door): void => { under(async () => {
      if (!doors.includes(d)) return;
      const was = ahead?.d === d ? ahead : null; if (!was) ahead?.made.props.stop(); ahead = null; const props = was?.made.props ?? new Props(game); game.sound('door', { x: d.card.door.at[0], y: d.card.door.at[1] + 1, z: d.card.door.at[2] }); try { room = new Within(o, d.of, d.card, props, was?.made); } catch (e) { props.stop(); throw e; }
      game.put(comesIn(d.card)); visit.goesIn(goesOut(d.card)); /* (a graphics card that hangs keeps him in the dark no longer than this: what isn't ready then comes when it is) */ document.body.classList.add('in-room'); await Promise.race([was?.ready ?? props.readies(), new Promise((r) => { setTimeout(r, LATEST); })]); if (!over && room?.card === d.card) mmo.note({ type: 'zone', name: d.card.name });
    }); };
    const out = (c: RoomCard, to = goesOut(c)): void => { under(() => { leaves(); game.put(to); game.sound('door', to.at); }); };
    const sits = (c: RoomCard, d: Does): void => {
      const { sit } = d; if (!sit) return; let t = 0; const at = placeIn(c, ...(sit.at ?? d.at)), facing = c.door.out + sit.turn * Math.PI / 180;
      o.plays({ hands: 'none', use: () => null, /* (the press that sat him down is not the one that gets him up) */ get prompt() { return t > 0.4 ? { press: 'interact' as const, text: 'Get up' } : null; }, tick(dt) { t += dt; const { x, y } = o.input.move; return t > 0.4 && (Math.hypot(x, y) > 0.3 || o.input.consume('interact')) ? 'done' : 'on'; }, body: () => ({ pos: { ...at }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: sit.up, armed: false, action: null, clip: null, blow: null }), stop() { o.input.letGo(); o.input.consume('interact', 9); } });
    };
    /** he bends over it, and the lens with him */
    const bends = (w: Within, t: Table): void => {
      t.again();
      if (o.plays(plays(t.does.hands!.what, t.round, t.place, {
        input: o.input,
        sound: (id) => { if (id === 'cricket') chirps(o.audio); else game.sound(id, t.place.at); },
        aspect: () => game.camera.aspect,
        ends(q) {
          const reply = w.finish(q.print);
          if (reply) void reply.then(line => { if (room === w) says(w,line); });
          else if (q.says) says(w,q.says);
          done(w,t.does,!!reply || !!q.says);
        },
        stops: () => { w.busy = false; },
      }))) w.busy = true;
    };
    const does = (w: Within, d: Does): void => {
      if (d.id === 'look' || d.id === 'bath') w.review(d.id === 'look');
      const t = w.tables.find((x) => x.does === d);
      if (t) bends(w, t); else done(w, d);
    };
    /** the words of whoever keeps the room, and their voice, if there is one for these */
    const says = (w: Within, text: string): void => { mmo.note({ type: 'say', text }); const [keeper] = w.card.lives ?? []; if (keeper) void speaks(o, 'rooms', text, keeper.child ? 'child' : keeper.voice ?? 'tiles').catch(() => {}); };
    const done = (w: Within, d: Does, told = false): void => {
      const key = `${w.of}/${w.card.id}.${d.id}`; if (!told && d.says?.length) { const n = said.get(key) ?? 0; said.set(key, n + 1); says(w, d.says[n % d.says.length]!); }
      if (d.coins && !took.took.includes(key)) { took.took.push(key); const pay = { xp: 0, coins: d.coins }; visit.earner.take(pay); game.sound('coin'); o.haul.gives(pay, w.card.name); o.soon(); offers(); }
      if (d.gives && !took.took.includes(`${key} worn`)) { took.took.push(`${key} worn`); o.haul.finds({ id: visit.gear.next++, base: d.gives.base, grade: d.gives.grade, level: o.haul.level }, hero.pos); o.soon(); }
      if (d.sit) sits(w.card, d); if (d.to) out(w.card, d.to);
    };
    /** the doors he may go in by: those he stands before, on their floor. (Through a thin wall it was offered from behind too) */ let open: readonly Door[] = [];
    const offers = (): void => {
      const w = room; if (over || busy || rest > 0) return; if (!w) { o.offers(open.map((d): Offer => { const { at: [x, y, z] } = d.card.door; return { id: `into ${d.of}/${d.card.id}`, at: { x, y, z }, reach: 1.5, word: 'Go in', press: () => { goes(d); } }; })); return; }
      const c = w.card, left = c.does.filter((d) => !d.coins || !!d.hands || !!d.says?.length || !took.took.includes(`${w.of}/${c.id}.${d.id}`));
      o.offers([{ id: 'out of the room', at: placeIn(c, 0, c.size[1] / 2 - 0.3), reach: 1.2, word: 'Go out', always: true, press: () => { out(c); } }, /* (whoever stands at the door wants out: the scales beside it took his E) */ ...left.map((d): Offer => ({ id: `room ${d.id}`, at: placeIn(c, ...d.at), reach: Math.max(0.6, Math.min(1.2, Math.hypot(d.at[0], c.size[1] / 2 - 0.3 - d.at[1]) - 0.75)), word: w.word(d), press: () => { does(w, d); } }))]);
    };
    /** the rooms of a district he comes near to */
    const release = (id: string): void => {
      const block = blocks.get(id);
      if (!block) return;
      blocks.delete(id);
      block.props?.stop();
      if (ahead?.d.of === id) { ahead.made.props.stop(); ahead = null; }
      for (let i = doors.length - 1; i >= 0; i--) if (doors[i]!.of === id) doors.splice(i, 1);
      if (open.some(d => d.of === id)) { open = open.filter(d => d.of !== id); offers(); }
    };
    const comes = (): void => {
      for (const c of coming) {
        const far = away(hero.pos, c.box);
        if (blocks.has(c.id)) {
          if (!busy && room?.of !== c.id && far > FAR) release(c.id);
          continue;
        }
        if (far > NEAR) continue;
        const block: { props?: Props } = {};
        blocks.set(c.id, block);
        void again(files[`../../districts/${c.id}/indoors.ts`]!).then(all => {
          if (over || blocks.get(c.id) !== block) return;
          for (const card of all) {
            if (card.street || (card.shut && !BUILDERS)) continue;
            if (!block.props) {
              block.props = new Props(game);
              signs.add(block.props.group);
            }
            const { at: [x, y, z], out: turn } = card.door;
            const at = { x: x + Math.sin(turn) * .05 + Math.cos(turn) * BESIDE,
              y: y + 1.35, z: z + Math.cos(turn) * .05 - Math.sin(turn) * BESIDE };
            // The open front carries its own hanging lamp. Previously a
            // second, invisible brass sign lived beside it for the whole run.
            const face = card.front ? block.props.add(s => front(s, card.front!), { x, y, z }, turn) : null;
            doors.push({ of: c.id, card, at, sign: face ?? block.props.add(sign, at, turn), front: face });
          }
          if (!room) offers();
        }).catch((e: unknown) => {
          if (over || blocks.get(c.id) !== block) return;
          release(c.id);
          // comes() already retried the import. A fresh attempt is due
          // when this district leaves and returns, never twice a second.
          blocks.set(c.id, {});
          console.warn(`no rooms in ${c.id}:`, e);
        });
      }
    };
    const run: Running = {
      tick(dt) {
        /* (he fell, stood up elsewhere, or a journey has taken him) */ if (room && !busy && !holds(room.card, hero.pos, 0.6)) { leaves(); offers(); }
        if (!room && !busy) { const now = doors.filter((d) => faces(d.card.door, hero.pos)); if (now.length !== open.length || now.some((d, i) => d !== open[i])) { open = now; offers(); } }
        if (rest > 0 && !busy && (rest -= dt) <= 0) offers();
        room?.tick(dt);
        lens.update(dt, room && holds(room.card, hero.pos, .6) ? { card: room.card, him: hero.pos } : null);
        if ((wait -= dt) > 0) return;
        wait = .5;
        comes(); makes(); burns();
        for (const d of doors) {
          const { x, y, z } = d.at;
          d.sign.visible = !room && stands(d.of) && Math.hypot(hero.pos.x - x, hero.pos.y - y, hero.pos.z - z) < SEEN;
        }
      },
      draw(dt) { room?.draw(dt); }, get shot() { return room ? lens.shot(game.camera.aspect) : undefined; },
      end() {
        over = true; leaves();
        for (const id of blocks.keys()) release(id);
        if (lit) lends(null);
        signs.removeFromParent();
      },
    };
    return run;
  },
} satisfies Part;
