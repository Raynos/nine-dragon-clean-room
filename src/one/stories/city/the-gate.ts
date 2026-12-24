// The Gate, mission 10, in the city: up the Foundry's street to Master Lo's small door, her room and her fight, and out again into the hall before the flood wall, where Zhen stands
// under the raised leaf. The beats are src/one/m10; here is only where they are, what each step of the quest is done with, and how he begins and goes on. At its end the leaf is
// down again and he is behind it, in the tunnel: mission 11 goes on from there, and until it does a small door leads him back.
import type * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { card } from '../../../districts/foundry/card';
import { Set4 } from '../../../look/hall/build';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, type Still, type Waits } from '../../../zone/stories/beats';
import { Inside } from '../../../zone/stories/inside';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { M10, type M10Beat, type M10Place } from '../../m10/beats';
import { handLamp, MARKS as YARD_MARKS, tunnel, YARD } from '../../m10/gate';
import { lo } from '../../m10/lo-beat';
import { built, GLOW, MARKS as ROOM_MARKS, ROOM, tools } from '../../m10/room';
import { before, cheek, comes, herself, pump, wall, works, yard } from '../../m10/sister';
import { bench, smith } from '../../m10/staged';
import { BEGINS, DOOR, floor, near } from '../../m10/street';
import { lip, under } from '../../m10/under';
import { GATE_YARD, LO_ROOM } from '../../m10/where';
import { AtDoor, type Doorway } from '../../m3/where';

const ID = 'm10', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm10 amid', /** m: so near he comes before anybody is made for it; and so far from where a beat plays he has walked away */ MAKES = 60, AWAY: Readonly<Record<M10Place, number>> = { hall: 75, foundry: 1e9, gate: 40 };
/** whose lines may be said, from that beat on */ const SCENES: Partial<Readonly<Record<M10Beat, string | null>>> = { floor: null, bench: null, lo: 'entrance', yard: null, wall: null, comes: null, lip: null, cheek: null };
/** whoever was beaten there hears of it */ const AGAIN: readonly M10Beat[] = ['wall', 'comes', 'cheek'];
/** he is put somewhere else there: nothing is to be seen until it is done */ const DARK: readonly M10Beat[] = ['bench', 'yard'];
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M10Beat[] = ['floor', 'lo', 'wall', 'comes', 'lip', 'cheek', 'under'];
type Row = { readonly id: M10Beat; readonly place: M10Place; readonly step?: string };
const ROWS: readonly Row[] = M10, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
const out = (d: Doorway, m: { at: Vec; facing: number }): { at: Vec; facing: number } => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out });
/** its boxes, where the city has them */
const solids = (d: Doorway, s: Set4): BoxCol[] => s.solids.map((b) => ({ ...b, ...d.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(d.out / 2), z: 0, w: Math.cos(d.out / 2) } }));

/** The tunnel behind the leaf: there and solid while somebody plays at the gate, or stands in it */
export class Tunnel {
  private body: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null = null; private readonly shell: THREE.Object3D; private readonly boxes: BoxCol[];
  constructor(private readonly t: Tools) { const s = new Set4(); this.shell = t.props.add((shape) => { tunnel(Object.assign(s, { shape })); }, GATE_YARD.at, GATE_YARD.out); this.boxes = solids(GATE_YARD, s); }
  static holds(p: Vec): boolean { const q = GATE_YARD.from(p); return Math.abs(q.x) < YARD.leaf.hx && q.z < -0.5 && q.z > -YARD.deep && q.y > -1 && q.y < YARD.leaf.high; }
  get on(): boolean { return this.body !== null; }
  is(on: boolean): void { if (on === this.on) return; const { phys } = this.t.o.fight; this.shell.visible = on; if (on) this.body = phys.addStatic(this.boxes); else { phys.removeBody(this.body!); this.body = null; } }
}

export interface Here {
  city: Game; room: AtDoor; yard: AtDoor; shut: Inside; tunnel: Tunnel; beats: Beats | null; made: Promise<void> | null; /** what lies about in her room */ filled: Promise<void> | null; again: boolean; /** he goes out again by her door */ out: boolean; /** at which beat he was beaten, and how often */ lost: string | null; tries: number; undo(): void;
}
const all = new WeakMap<Tools, Here>();
/** By the door he came in by he may go out again, until she has his sword in her hand. (Not in the moment he comes in: whoever pressed twice was out again) */
const withDoor = (it: Here, p: Playing): Playing => {
  const at = LO_ROOM.to(0, 1.1, ROOM.z1), near = (): boolean => LO_ROOM.from(it.city.hero.pos).z > ROOM.z1 - 1.5; let since = 0;
  return Object.create(p, { tick: { value: (dt: number) => { since = near() ? since + dt : 9; return p.tick(dt); } }, use: { value: () => (p.hands === 'walk' && since > 3 && near() ? { at, word: 'Back out to the Foundry', press() { it.out = true; } } : p.use?.() ?? null) } }) as Playing;
};

/** the beats in their order */
export const parts = (t: Tools, it: Here): BeatPart[] => {
  const START: Readonly<Record<M10Beat, Beat>> = { floor, bench, lo: lo(it.city), yard, before, wall, pump, comes, lip, cheek, under };
  return ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
    const { shut } = it, tries = it.lost === id ? it.tries : 0; if (id in SCENES) t.scene(tries && AGAIN.includes(id) ? 'again' : SCENES[id]!); await makes(t, it);
    it.city.armed = DRAWN.includes(id); works(it.yard.game).works(place === 'gate'); it.tunnel.is(place === 'gate'); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries, fresh });
    if (place === 'hall') return START[id](cue(it.city));
    if (place === 'foundry') { await fills(t, it); smith(it.room.game).waits(); if (!shut.on) await new Promise<void>((yes) => { shut.moves(out(LO_ROOM, ROOM_MARKS[id === 'lo' ? 'fight' : 'door']!), yes); }); const p = await it.room.tells(START[id])({ ...cue(it.room.game), fresh: id === 'lo' && fresh }); return id === 'bench' ? withDoor(it, p) : p; }
    if (shut.on) { await comesTo(GATE_YARD.at); await new Promise<void>((yes) => { shut.leaves(out(GATE_YARD, YARD_MARKS.start!), yes); }); }
    return it.yard.tells(START[id])(cue(it.yard.game));
  } }));
};
/** the bodies, made while he is still on his way there */
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= (async () => { await herself(it.yard.game); smith(it.room.game).away(); await t.props.readies(); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
const fills = (t: Tools, it: Here): Promise<void> => (it.filled ??= (async () => { for (const o of await tools()) it.room.group.add(o); await t.props.makes(it.room.group); })().catch((e: unknown) => { console.warn("Lo's room is not made beforehand:", e); }));

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), BEFORE = out(GATE_YARD, YARD_MARKS.start!).at;
/** where that beat is waited for, or gone on with */ const waits = (b: Row): Vec => (b.place === 'hall' ? BEGINS.at : b.place === 'foundry' ? DOOR.at : BEFORE);

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, armed = game.armed; let gone = false; it.out = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && (gone = it.out || (!it.shut.on && !it.shut.busy && far(game.hero.pos, waits(rowOf(kept[ID]))) > AWAY[rowOf(kept[ID]).place])) });
  const over = (how: string): void => {
    it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null); works(it.yard.game).works(false);
    if (how === 'done') { delete kept[ID]; delete kept[AMID]; finishes(t.o.visit, ID); t.o.soon(); return; }
    it.tunnel.is(false); it.again = !gone; if (gone) { delete kept[AMID]; if (it.shut.on) it.shut.leaves({ at: DOOR.at, facing: DOOR.facing + Math.PI }); } else { it.lost = kept[ID] ?? null; it.tries++; } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(beat());
  const goes = (): void => { void (o.covered?.(() => { plays(t, it); }) ?? plays(t, it)); }, offer = { id: 'the gate', get at() { return waits(row()); }, reach: 2.4, get word() { return row().place === 'foundry' ? 'Go in to Master Lo' : 'Go on: The Gate'; }, press: goes }, still = (): Still | null => (it.beats?.playing as Partial<Waits> | undefined)?.still ?? null;
  return {
    says: () => { if (it.beats) return still()?.text ?? null; const b = row(); return b.place === 'hall' ? 'Go up the Foundry\u2019s street to Master Lo\u2019s small door' : b.place === 'foundry' ? 'Go back to Master Lo\u2019s small door, in the hall before the gate' : 'Go back to the hall before the Foundry\u2019s gate'; },
    count: () => still(),
    offers: () => (it.beats || row().place === 'hall' ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : waits(row())),
    tick() {
      const { pos, dead } = o.game.hero, b = row(); if (far(pos, waits(b)) < MAKES) void makes(t, it).then(() => fills(t, it)); it.shut.tick(); if (it.beats || !o.calm || dead) return;
      if (it.again) { it.again = false; goes(); return; } /* (nobody calls him up that street: it begins as he goes there) */ if (b.place === 'hall' && it.made && near(pos)) plays(t, it);
    },
  };
}

export const story: Story = {
  // (whole, and shut until the missions before it are in the city as well)
  quest: ID, giver: 'lo', roles: {}, before: act, places: { 'lo-bench': DOOR.at, 'gate-yard': BEFORE, 'foundry-gate': card.spots.gate!.at }, acts: { find: act, bench: act, lo: act, yard: act, wall: act, pump: act, cheek: act, under: act },
  // (the hall is theirs otherwise)
  rests: ['foundry.bar-thieves'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const room = new AtDoor(city, LO_ROOM, ROOM_MARKS, { id: 'foundry' }), yardAt = new AtDoor(city, GATE_YARD, YARD_MARKS, { id: 'gate' }), s = new Set4(); let made!: ReturnType<typeof built>;
    const shell = t.props.add((shape) => { made = built(Object.assign(s, { shape })); }, LO_ROOM.at, LO_ROOM.out); room.group.add(...made.things); room.group.visible = false; yardAt.group.add(handLamp());
    const lamp = (x: number, y: number, z: number, colour: [number, number, number], power: number) => { const p = LO_ROOM.to(x, y, z); return { at: [p.x, p.y, p.z] as [number, number, number], colour, power }; }, LAMPS = [lamp(0, 1.9, -5.2, [1, 0.42, 0.12], 34), lamp(-4.4, 2.6, 2.2, [1, 0.7, 0.42], 16), lamp(3.4, 2.9, 3.4, [1, 0.72, 0.46], 13)];
    const shut = new Inside(t, {
      sunless: true, shows: [room.group, shell], solids: () => solids(LO_ROOM, s), holds: (p) => { const q = LO_ROOM.from(p); return Math.abs(q.x) < ROOM.hx + 1 && q.z > ROOM.z0 - 2 && q.z < ROOM.z1 + 1 && q.y > -2 && q.y < ROOM.high; },
      lamp: () => ({ at: LO_ROOM.to(0, 2.4, 0.5), power: 5, reach: 9 }), burns: () => [...LAMPS, { at: GLOW.at, colour: [1, 0.48, 0.17], power: GLOW.power }],
    });
    const follows = { draw(dt: number) { room.follow(); yardAt.follow(); if (shut.on) made.draw(dt); }, stop: () => undefined }; city.extras.add(follows);
    all.set(t, { city, room, yard: yardAt, shut, tunnel: new Tunnel(t), beats: null, made: null, filled: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), out: false, lost: null, tries: 0, undo: () => { city.extras.delete(follows); } });
  },
  sets() { /* (its people are its own) */ },
  /** he is behind the gate, and it is shut: until the next mission takes him on from here he can get back */
  after(t) {
    const it = all.get(t)!, { o } = t, at = GATE_YARD.to(0, 1.1, -YARD.deep + 0.6), offer = { id: 'behind the gate', at, reach: 2.6, word: 'Out by the steel door', press: () => { const m = out(GATE_YARD, YARD_MARKS.before!); void o.covered?.(() => { o.game.put({ at: m.at, facing: m.facing + Math.PI }); }); } };
    return { offers: () => (it.tunnel.on ? [offer] : []), tick() { it.tunnel.is(Tunnel.holds(o.game.hero.pos)); } };
  },
  end(t) { const it = all.get(t); if (!it) return; works(it.yard.game).works(false); it.tunnel.is(false); it.shut.stop(); it.room.stop(); it.yard.stop(); it.undo(); all.delete(t); },
};
