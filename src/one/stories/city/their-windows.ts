// Their Windows, mission 16, in the city: over the Kite Roofs after the lift that took two women up, through Siu of the ridge, down the one cable to a steel door in the bare
// rock, and to what is behind it; and at nine beside Zhen on the engine's deck. The beats are src/one/m16; here is only where they are, what each step of the quest is
// done with, and how he begins and goes on. Between the painted sun and nine o'clock he goes where he likes: that way is his own.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { ridgeLamps } from '../../../districts/kite-roofs/ridge-lights';
import { SPAN } from '../../../districts/kite-roofs/ridge';
import { zone } from '../../../districts/kite-roofs/zone';
import { RUNS } from '../../../districts/steel-door/runs';
import beatPart from '../../../zone/parts/beat';
import { comesTo } from '../../../zone/city/now';
import type { Quests } from '../../../zone/quests';
import type { Offer } from '../../../zone/open';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { herself, lends, Stands } from '../../m10/sister';
import { M16, type M16Beat } from '../../m16/beats';
import { boy, bulb, cable, fighter, lamps, ridge, SEEN, siu } from '../../m16/evening';
import { clash, DOOR, door, ledgeOf, MARKS as OUT } from '../../m16/ledge';
import { count, goes, nine, windows } from '../../m16/nine';
import { HERS, HIS, left, LIFT, lift, liftSolids, LOW, MARKS, toHer, upTo, BELOW, DECK, HIGH, UNDER, UNDER_HIGH } from '../../m16/ridge';
import { Sand, SAND, MARKS as IN } from '../../m16/sand';
import { beach, shored, supper, wheel } from '../../m16/shore';
import { plate } from '../../m16/signs';
import type { AtDoor } from '../../m3/where';

const ID = 'm16', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm16 amid', /** m: so far from where a beat plays he has walked away */ AWAY = 70, /** m: so near he comes before anybody is made for it */ MAKES = 60;
type Where = 'ridge' | 'ledge' | 'beach' | 'night';
const START: Readonly<Record<M16Beat, Beat>> = { ridge, siu, lamps, cable, door, clash, beach, wheel, supper, count, nine, goes };
/** whose lines may be said, from that beat on */ const SCENES: Partial<Readonly<Record<M16Beat, string | null>>> = { ridge: null, siu: 'run', lamps: null, count: 'count-play', goes: null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M16Beat[] = ['door', 'beach', 'count'];
/** where on the roofs he is put if he comes in there and not from the beat before */ const FRESH: Partial<Readonly<Record<M16Beat, keyof typeof MARKS>>> = { siu: 'ridge', cable: 'end', count: 'beside', nine: 'beside', goes: 'beside' };
/** come back to, it begins at that earlier one */ const BACK: Partial<Readonly<Record<M16Beat, M16Beat>>> = { lamps: 'siu', wheel: 'beach', nine: 'count' };
const placeOf = (id: string | undefined): Where => (M16.find((b) => b.id === id)?.place ?? 'ridge') as Where, after = (id: string | undefined, than: M16Beat): boolean => M16.findIndex((b) => b.id === id) > M16.findIndex((b) => b.id === than);
/** the day ends with the supper; then he goes his own way, until he stands beside her */ const NIGHT: M16Beat = 'count';
/** under the iron the screen says so, before the tailor's clothes beside it: nothing else leads up there */ const IRON: Offer = { id: 'their windows iron', at: UNDER, reach: BELOW, by: 'grapple', first: true, word: 'Hook', press() {} }, NEXT: Offer = { ...IRON, id: 'their windows high iron', at: UNDER_HIGH };
/** what the screen offers on his way up, from where he is */ export const irons = (p: Vec): readonly Offer[] => (p.y < LOW - 1.5 ? [IRON] : p.y < HIGH - 1 ? [NEXT] : []);
const START_AT: Vec = MARKS.start!.at, DOORWAY: Vec = DOOR.to(0, 0.05, 2.2), /** on the deck, before the ramp up to the ridge */ UP: Vec = MARKS.ridge!.at;

interface Here {
  roofs: Game; ledge: AtDoor; sand: Sand; beats: Beats | null; made: Promise<void> | null; body: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often he was beaten at that beat */ tries: number; lost: string | null;
  /** what the mission has brought on to the roofs: seen from the start until it is over */ things: THREE.Object3D[]; solid: ReturnType<Game['fight']['phys']['addStatic']> | null; /** she waits for him at nine */ waits: Stands | null; undo(): void;
}
const all = new WeakMap<Tools, Here>();

/** the roofs and the ledge as they are when that beat begins, wherever he comes in */
function stands(it: Here, id: M16Beat): void { ridgeLamps(!after(id, 'siu')); const at = placeOf(id); RUNS.falls = at === 'beach' ? 1 : 0; RUNS.light = at === 'beach'; bulb(it.roofs).visible = id === 'ridge'; }
/** the bodies, made while he is still on his way there */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { boy(it.roofs); await new Promise((r) => { setTimeout(r, 30); }); fighter(it.roofs); await hers(it); if (off(it.roofs.hero.pos, 'ledge') < MAKES) await (it.roofs as Game & { view?: { makes?(o: THREE.Object3D): Promise<void> } }).view?.makes?.(it.sand.at.group); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
const hers = (it: Here): Promise<void> => (it.body ??= (async () => { await herself(it.roofs); lends(it.roofs, it.ledge.game); lends(it.roofs, it.sand.at.game); })());

/** the beats in their order: those of the day, or those of the night */
export const parts = (t: Tools, it: Here, night: boolean): BeatPart[] => M16.filter((b) => (b.place === 'night') === night).map(({ id, step }: { id: M16Beat; step?: string }): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(it); const at = placeOf(id), cue = (game: Game, fresh_ = fresh): Cue => ({ game, place: game, other: () => null, tries: it.lost === id ? it.tries : 0, fresh: fresh_ }); stands(it, id);
  /* (the page opened in it: he was put where there was no floor yet, fell 3 m from the ridge before Siu and 20 m from the ledge before Zhen, 24 December 2026) */ if (fresh && FRESH[id]) await comesTo(MARKS[FRESH[id]!]!.at);
  if (at === 'ridge' || at === 'night') return START[id](cue(it.roofs));
  if (at === 'ledge') { if (id === 'door' || fresh) await comesTo(DOOR.at); if (id === 'door') it.ledge.game.put('start'); return it.ledge.tells(START[id])(cue(it.ledge.game)); }
  if (!it.sand.room.on) { await comesTo(DOOR.at); shored(it.sand.at.game); const m = IN.start!; await new Promise<void>((yes) => { it.sand.room.moves({ at: SAND.to(m.at.x, m.at.y, m.at.z), facing: m.facing + SAND.out }, yes); }); }
  return it.sand.at.tells(START[id])(cue(it.sand.at.game));
} }));
/** what is left of its steps, one after the other: he has played it to its end, wherever he came in */
export function finishes(quests: Quests): void { for (let s = quests.step(ID); s && quests.on(ID); s = quests.step(ID)) if (!quests.came(ID, s.id)) { console.warn(`Their Windows is over, and its step ${s.id} can't be done`); return; } }

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m from him to the nearest place that beat plays at */
const off = (p: Vec, at: Where): number => (at === 'ledge' || at === 'beach' ? far(p, DOOR.at) : Math.min(...[START_AT, UP, LIFT, SPAN.at(-1)!].map((q) => far(p, q))));
/** nobody of the mission stands about while it isn't played */
const hides = (it: Here): void => { if (!it.made) return; boy(it.roofs).hide(true); bulb(it.roofs).visible = false; };

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, night = placeOf(kept[ID]) === 'night'; let away = false; it.waits?.stop(); it.waits = null;
  /* (the steps before the beat he goes on with are behind him) */ const list = parts(t, it, night), before = M16.findIndex((b) => b.id === (kept[ID] ?? 'ridge')); for (const p of M16.slice(0, Math.max(0, before)) as readonly { step?: string }[]) if (p.step) quests.came(ID, p.step);
  const beats: Beats = new Beats(list, { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { quests.came(ID, step); }, fell: () => game.hero.dead && kept[ID] !== 'siu',
    left: () => !game.hero.dead && !it.sand.room.on && !it.sand.room.busy && (away = off(game.hero.pos, placeOf(kept[ID])) > AWAY) });
  const over = (how: string): void => {
    const was = kept[ID]; it.beats = null; t.scene(null); t.o.hears?.(null); hides(it);
    if (how !== 'done') { it.again = !away; if (!away) { it.lost = was ?? null; it.tries++; } else { delete kept[AMID]; t.o.soon(); } return; }
    if (night) { delete kept[ID]; delete kept[AMID]; finishes(quests); clears(t, it); t.o.soon(); return; }
    // (out of the painted room again, over the fallen door; and until nine his way is his own)
    kept[ID] = NIGHT; delete kept[AMID]; t.o.soon(); const m = OUT.out!; it.sand.room.leaves({ at: DOOR.to(m.at.x, m.at.y, m.at.z), facing: m.facing + DOOR.out });
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** the lift, the scarf and the lamp's post: there as long as it is not over */
function shows(t: Tools, it: Here): void {
  if (it.things.length) return; const at = t.props.add(left), hung = t.props.add(lift, LIFT, 0), word = plate([], 0.62, 0.17, { ground: '#d9d4c4', ink: '#1f3a33', own: ['GARDENS'] }); word.position.set(0.74, 1.55, 1.02); hung.add(word); it.things = [at, hung]; for (const o of it.things) o.visible = true; it.solid = t.o.fight.phys.addStatic(liftSolids());
}
function clears(t: Tools, it: Here): void { for (const o of it.things) o.visible = false; it.things = []; if (it.solid) t.o.fight.phys.removeBody(it.solid); it.solid = null; }

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], at = (): Where => placeOf(beat());
  const where = (): Vec => { const w = at(); return w === 'night' ? HIS : w === 'ridge' ? (after(beat(), 'ridge') ? UP : START_AT) : DOORWAY; };
  const offer = { id: 'their windows', get at() { return where(); }, get reach() { return at() === 'night' ? 1.9 : 3; }, get word() { return !beat() ? 'Go after the lift' : at() === 'night' ? 'Stand beside her' : 'Go on: Their Windows'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? (SEEN.empty ? 'Hook on to the great cable. It is the only way off' : null) : !beat() ? 'Climb on to the roofs by the travel stop, after the lift' : at() === 'night' ? null : at() === 'ridge' ? 'Go back up to the kite ridge' : 'Go back to the steel door over the Hanging Village'),
    offers: () => (it.beats ? /* (by day the way up is a beat of its own, over the same irons) */ (at() === 'ridge' ? irons(o.game.hero.pos) : []) : [offer, ...(at() === 'ridge' || at() === 'night' ? irons(o.game.hero.pos) : [])]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : at() === 'ridge' ? (where() === UP && o.game.hero.pos.y < DECK - 0.8 ? toHer(o.game.hero.pos) : upTo(o.game.hero.pos, where())) : at() === 'night' ? toHer(o.game.hero.pos) : where()),
    tick() {
      const { hero } = o.game, w = at(); if (Math.min(off(hero.pos, 'ridge'), off(hero.pos, 'ledge')) < MAKES) void makes(it); shows(t, it); if (after(beat(), 'siu')) ridgeLamps(false);
      // (she stands there before he comes, and the tower has its evening's windows for whoever looks from up here; near by it is the city's own)
      const up = w === 'night' && !it.beats && off(hero.pos, 'night') < MAKES; if (up && it.made && !it.waits) void it.made.then(() => { if (it.beats || it.waits || all.get(t) !== it) return; const her = (it.waits = new Stands(it.roofs, HERS, Math.atan2(120 - HERS.x, 140 - HERS.z))); her.sheathed = true; windows(it.roofs).out = -1; windows(it.roofs).show(true); });
      if (!up && !it.beats && it.waits) { it.waits.stop(); it.waits = null; windows(it.roofs).show(false); } if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } it.sand.room.tick();
    },
  };
}

export const story: Story = {
  // (whole, and shut until missions 2 to 15 are in the city as well)
  quest: ID, giver: 'siu', roles: {}, before: act, places: { 'engine-four-mast': LIFT, 'sun-wheel': DOORWAY, 'zhen-ridge-end': HIS, 'rich-tower-ledge': SPAN.at(-1)! },
  acts: { lift: act, door: act, sun: act, ridge: act, climb: act },
  // (the company's two men walk the boards on which Siu stands)
  rests: zone.camps.filter((c) => c.roof).map((c) => c.id),
  begin(t) {
    const g = t.o.game, roofs = as(g, { id: 'roofs', marks: { ...g.marks, ...MARKS }, put: (m: string | Mark) => g.put(typeof m === 'string' ? MARKS[m] ?? m : m) }), ledge = ledgeOf(g), sand = new Sand(t), { quests, file } = t.o.visit, { at: kept } = file.mine.get(beatPart), on = !!quests.on(ID);
    const follows = { draw(dt: number) { ledge.follow(); sand.draw(dt); }, stop: () => undefined }; g.extras.add(follows);
    all.set(t, { roofs, ledge, sand, beats: null, made: null, body: null, again: !!kept[AMID] && on, tries: 0, lost: null, things: [], solid: null, waits: null, undo: () => { g.extras.delete(follows); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; hides(it); clears(t, it); it.waits?.stop(); if (it.made) windows(it.roofs).show(false); it.ledge.stop(); it.sand.stop(); RUNS.falls = 0; RUNS.light = false; it.undo(); all.delete(t); },
};
