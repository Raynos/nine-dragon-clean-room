// Left Arm, mission 14, in the city: on the street of the White Wards that winds up round the inside of the clinic tower, and in three rooms behind it. Three counters that ask
// him which one first; the ward without a sound, the hound, Doctor Lin over the sleeping man; and then the way down to the breaker with one arm. The beats are
// src/one/m14; here is only where they are, what each step of the quest is done with, and how he begins and goes on.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { card } from '../../../districts/white-wards/card';
import { AT } from '../../../districts/white-wards/where';
import { zone } from '../../../districts/white-wards/zone';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { bags } from '../../m14/bags';
import { M14, type M14Beat } from '../../m14/beats';
import { lin } from '../../m14/duel';
import { hand } from '../../m14/grip';
import { hound, MARKS as ON } from '../../m14/long';
import { MARKS as BEDS, trail } from '../../m14/night';
import { bench, breaker, counters, folk, MARKS, roof, round, yes } from '../../m14/ring';
import { Rooms, type RoomId } from '../../m14/rooms';
import { light, room, stool } from '../../m14/staged';
import { WARD } from '../../m14/trail';
import { ofBend, onBend, WARD_AT, WHITE_AT, WHOLE, within } from '../../m14/where';
import { MARKS as TILES } from '../../m14/white';

const ID = 'm14', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm14 amid', /** m from the tower's middle, and up and down: so far off he has walked away */ AWAY = { flat: 48, high: 26 } as const, /** m: so near he comes before anybody is made for it */ MAKES = 60;
type Where = 'ring' | RoomId;
const START: Readonly<Record<M14Beat, Beat>> = { counters, trail, hound, room, lin, light, round, bench, stool, bags, yes };
/** whose lines may be said, from that beat on */ const SCENES: Partial<Readonly<Record<M14Beat, string | null>>> = { counters: 'counters', trail: 'twelfth', hound: null, lin: 'lin-fight', light: null, bench: 'bench', stool: null, yes: 'ping' };
/** he is put somewhere else there: nothing is to be seen until it is done */ const DARK: readonly M14Beat[] = ['trail', 'hound', 'room', 'round', 'stool', 'bags', 'yes'];
/** come back to, it begins at that earlier one */ const BACK: Partial<Readonly<Record<M14Beat, M14Beat>>> = { light: 'room' };
const placeOf = (id: string | undefined): Where => M14.find((b) => b.id === id)?.place ?? 'ring', { spots } = card, spot = (n: string): Mark => (spots as Readonly<Record<string, Mark>>)[n]!;
/** where he goes on, by the door behind which that beat is */
const doorOf = (id: string | undefined): Mark => (!id || id === 'counters' ? MARKS.start! : id === 'trail' || id === 'bags' || id === 'bench' ? spot('ward-door') : id === 'yes' ? MARKS.watch! : spot('white-door'));
/** of the ring's own people these have their day off: the mission has their places, or is about them */
export const OFF = ['sits-1', 'sits-2', 'sister', 'sister-noon', 'sister-queue', 'sister-night', 'puller', 'puller-noon', 'puller-late', /* (and these two stop where the lens stands at the breaker) */ 'up-down', 'old'].map((id) => `white-wards/${id}`);

interface Here { ring: Game; rooms: Rooms; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often he was beaten at that beat */ tries: number; lost: string | null; iron: THREE.Group; undo(): void }
const all = new WeakMap<Tools, Here>();
/** the bodies and the rooms, made while he is still on his way there */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { const f = folk(it.ring); for (const s of Object.values(f)) s.hide(true); roof(it.ring).hide(true); hand(it.ring); await new Promise((r) => { setTimeout(r, 40); }); await it.rooms.makes(); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** where a room is entered, in the city */
const into = (id: RoomId): Mark => { if (id === 'long') return ON.start!; const [door, m] = id === 'ward' ? [WARD_AT, BEDS.start!] : [WHITE_AT, TILES.start!]; return { at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing }; };

export const parts = (t: Tools, it: Here): BeatPart[] => M14.map(({ id, step }: { id: M14Beat; step?: string }): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(it); const at = placeOf(id), { rooms, ring } = it, tries = it.lost === id ? it.tries : 0; roof(ring).hide(id !== 'yes');
  if (at === 'ring') { /* (the page opened in it: before White Wards stands nobody hears that its signs go out) */ if (fresh) await comesTo(MARKS.dark!.at); if (rooms.now) await rooms.leaves(id === 'round' ? MARKS.dark! : id === 'yes' ? MARKS.watch! : MARKS.bench!); return START[id]({ game: ring, place: ring, other: () => null, tries, fresh } satisfies Cue); }
  if (rooms.now !== at) { const m = into(at); await comesTo(m.at); await rooms.enters(at, m); }
  const { game } = at === 'long' ? { game: ring } : rooms[at], cue: Cue = { game, place: game, other: () => null, tries, fresh }; return at === 'long' ? START[id](cue) : rooms[at].tells(START[id])(cue);
} }));
/** where a room's own way goes on, while the beat itself says nothing */
const LEADS: Readonly<Record<string, (p: Vec) => Vec>> = { trail: () => WARD_AT.to(WARD.last.x, 0, WARD.last.z), hound: (p) => onBend(Math.min(WHOLE - 2, ofBend(p).s + 14), 0), room: () => WHITE_AT.at, lin: () => WHITE_AT.at, light: () => WHITE_AT.at, stool: () => WHITE_AT.at, bags: () => WARD_AT.to(WARD.last.x, 0, WARD.last.z) };
/** m from the tower, on its floors or beside them */
const off = (p: Vec): number => Math.hypot(p.x - AT.x, p.z - AT.z) + Math.max(0, Math.abs(p.y - AT.y - 7) - 14) * 2;
const hides = (it: Here): void => { if (!it.made) return; for (const s of Object.values(folk(it.ring))) s.hide(true); roof(it.ring).hide(true); };

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o; let away = false;
  /* (the steps before the beat he goes on with are behind him) */ const before = M14.findIndex((b) => b.id === (kept[ID] ?? 'counters')); for (const p of M14.slice(0, Math.max(0, before)) as readonly { step?: string }[]) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); }, fell: () => game.hero.dead && kept[ID] !== 'lin',
    left: () => { const p = game.hero.pos; return !game.hero.dead && !it.rooms.now && !it.rooms.busy && (away = Math.hypot(p.x - AT.x, p.z - AT.z) > AWAY.flat || Math.abs(p.y - AT.y - 7) > AWAY.high); } });
  const over = (how: string): void => {
    const was = kept[ID]; it.beats = null; t.scene(null); t.o.hears?.(null); hides(it); for (const id of OFF) street.gone.delete(id);
    if (how !== 'done') { it.again = !away; if (!away) { it.lost = was ?? null; it.tries++; } else { delete kept[AMID]; t.o.soon(); } return; }
    delete kept[ID]; delete kept[AMID]; finishes(t.o.visit, ID); it.iron.visible = false; t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes'; for (const id of OFF) street.gone.add(id);
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], where = (): Vec => doorOf(beat()).at;
  const offer = { id: 'left arm', get at() { return where(); }, reach: 2.4, get word() { return beat() ? 'Go on: Left Arm' : 'Ask at the three counters'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? null : !beat() ? 'Go up the street in the clinic tower, to its three counters' : doorOf(beat()) === spot('white-door') ? 'Go back up to the white door in the clinic tower' : 'Go back to the ward in the clinic tower'),
    offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? LEADS[beat() ?? '']?.(o.game.hero.pos) ?? null : where()),
    tick() { const { hero } = o.game; if (off(hero.pos) < MAKES) void makes(it); it.iron.visible = true; if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } it.rooms.tick(); },
  };
}

export const story: Story = {
  // (whole, and shut until missions 2 to 13 are in the city as well)
  quest: ID, giver: 'ward-sister', roles: {}, before: act, /* (behind the wall: at its door he isn't there yet) */ places: { 'white-room': WHITE_AT.at, 'ring-breaker': MARKS.breaker!.at, 'lin-stool': spot('white-door').at, 'ward-beds': spot('ward-door').at },
  acts: { ring: act, blood: act, lin: act, breaker: act, hand: act, ward: act },
  // (the company's men in the yard and on the bridge stand where he runs to the breaker)
  rests: zone.camps.filter((c) => !c.id.endsWith('pumps')).map((c) => c.id),
  begin(t) {
    const g = t.o.game, own = { ...MARKS, ...ON }, marks = { ...g.marks, ...MARKS }, ring: Game = within(as(g, { id: 'ring', marks, enter: (scene: string | null) => { t.scene(scene); }, put: (m: string | Mark) => { g.put(typeof m !== 'string' ? m : it.rooms.now === 'long' ? ON[m] ?? own[m] ?? m : MARKS[m] ?? m); } }), g), iron = breaker(), rooms = new Rooms(t, ring), { quests, file } = t.o.visit, kept = file.mine.get(beatPart).at;
    iron.visible = false; g.scene.add(iron); const follows = { draw() { rooms.follow(); }, stop: () => undefined }; g.extras.add(follows);
    const it: Here = { ring, rooms, beats: null, made: null, again: !!kept[AMID] && !!quests.on(ID), tries: 0, lost: null, iron, undo: () => { g.extras.delete(follows); iron.removeFromParent(); } }; all.set(t, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; hides(it); for (const id of OFF) street.gone.delete(id); it.rooms.stop(); it.undo(); all.delete(t); },
};
