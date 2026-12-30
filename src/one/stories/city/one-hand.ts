// One Hand, the first mission, in the city: a cable car hangs at the lookout before the gate of Dragon Gate Square. He gets in, is asked for his knives, and
// rides out over the gorge; on its roof the guards come, and Zhen. The beats are src/move/m1.ts, src/foes/m1.ts, src/duel/beat.ts and the films, as ever;
// here is only where they are, what each step of the quest is done with, and how he begins and goes on.
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import { film } from '../../../../pages/one/film';
import type { Vec } from '../../../core/hook';
import { fromCar } from '../../../core/rides';
import { fightOne } from '../../../duel/beat';
import * as roof from '../../../foes/m1';
import { CABLE_CAR, HATCH } from '../../../move/cars';
import { gap, hatch, over } from '../../../move/m1';
import { looksAt } from '../../../move/turns';
import { press } from '../../../core/sheet';
import { settings } from '../../../ui/settings';
import { lesson, type Part } from '../../../play/first-hints';
import { comesTo } from '../../../zone/city/now';
import { LINES } from '../../../talk/book';
import beatPart from '../../../zone/parts/beat';
import type { Quests } from '../../../zone/quests';
import { ticks } from '../../../zone/stories/ticks';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { bleeds } from '../../../kit/bled';
import { readies as crew, wreck } from '../../../kit/one-wreck';
import { bucket, Cabin, cabinOf, leaves } from '../../cabin';
import { clears, dark, fong, marketOf } from '../../fong';
import { AWAY as GONE } from '../../../night/people';
import { AFTER, fights, hallOf } from '../../m1/hall';
import { FLOOR, Line, STOPS, X } from '../../m1/line';
import { wayUp } from '../../m1/return-way';

const ID = 'm1', FIRST = 'bucket', /** those in the hall of the Night Market */ BELOW: readonly string[] = ['wreck', 'dark', 'fong'], /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm1 amid', /** m: so far from the car, or from the hall, he has walked away */ AWAY = 45, /** somebody goes over the side of his car: its railing is folded there */ OVER: Readonly<Record<string, 'near' | 'far'>> = { ho: 'near', c2: 'near', c3: 'far' };
/** the last step of the lookout: there the car's end hangs */
const LANDING: Vec = { x: X, y: FLOOR + 0.05, z: 74.7 };
/** kept once he has read why he goes there, and s that takes */ const READ = 'm1 why', READS = 60;
/** m: so near he comes before anybody is made for it */ const MAKES = 60;

/** what throws a man, by its key as he has set it; on glass by the word on its button */ const THROWS = (device: Tools['o']['input']['device']): string => `Weaken them, then ${device === 'touch' ? 'tap Hook' : press('grapple', device, settings.keys).caps.at(-1) ?? 'the hook'} to throw`;
/** plain directions for the beats whose step has no words, or whose words are done with */
const WAYS: Readonly<Record<string, string | typeof THROWS>> = { three: THROWS, five: THROWS, over: 'Hook back to your own car', ten: THROWS };

/** which of the first lessons can be of use to him in which beat: how to jump, to cut, to block, to hook */
const PARTS: Readonly<Record<string, Part>> = { hatch: 'car', three: 'roof', five: 'plank', gap: 'gap', over: 'gap', fight: 'duel', wreck: 'wreck' };

export interface Here { line: Line; /** the hall of the Night Market, as the mission sees it */ hall: Game; /** its people for the fight, made while he talks on the roof */ folk: Promise<void> | null; beats: Beats | null; cabin: Cabin | null; made: Promise<void> | null; /** he was beaten: as soon as he is on his feet again it goes on where he was */ again: boolean }
const all = new WeakMap<Tools, Here>();
const films = () => import('../../../film/one');
const filmed = (id: 'c2' | 'c3'): Beat => film(id, async (c) => { await zhen(c.game); return (await films())[id](c); }, 1);
const zhen = async (g: Game): Promise<void> => { if (g.zhen) return; const her = (await (await films()).people()).get('zhen'); if (her && !g.zhen) { g.light.edge?.on(her.body.group); g.zhen = her.body; } };

/** The talk before the duel: she stands there as she will in it, and the lens sees them both */
const face: Beat = async (c) => {
  const { game } = c; await zhen(game); const stands = await fightOne({ ...c, fresh: true }), says = game.talk('both-hands'), him = game.marks.duel!.at, her = game.marks.zhen!.at;
  const eye = { x: him.x - 2.1, y: him.y + 1.62, z: him.z + 1.9 }, way = (to: Vec): number => Math.atan2(eye.x - to.x, eye.z - to.z), look = { yaw: (way(him) + way(her)) / 2, pitch: -0.11 };
  return { hands: 'none', tick: (dt) => says.tick(dt), draw: (dt, k) => stands.draw?.(dt, k), stop() { says.stop(); stands.stop(); }, lens: () => ({ eye, look, fov: Math.max(40, Math.atan(0.4 / game.camera.aspect) * 360 / Math.PI) }) };
};
const duel: Beat = async (c) => { await zhen(c.game); return fightOne(c); };

/** Out of the hatch, and the three stand behind him: the lens comes round to them by itself, unless he turns it or walks. (Only two red arrows at the picture's edge told where they were) */
const three: Beat = async (c) => {
  const p = await roof.three(c), { hero, cam, fight } = c.game, tick = p.tick.bind(p), first = (): Vec | null => fight.foes.find((f) => f.awake && f.alive)?.pos ?? null; let left = 6;
  const turns = looksAt(cam, first, hero.pos, () => Math.hypot(hero.vel.x, hero.vel.z) < 1.5); p.tick = (dt) => { if ((left -= dt) > 0) turns(dt); return tick(dt); }; return p;
};

/** the beats in their order. `where`: how his car hangs when he comes in there; `scene`: whose lines may be said */
export function parts(t: Tools, it: Here): BeatPart[] {
  const { line, hall } = it, city = t.o.game, cue = (game: Game, fresh: boolean): Cue => ({ game, place: game, other: () => null, tries: 0, fresh });
  const on = (id: string, beat: Beat, o: { step?: string; back?: string; scene?: string | null; where?: keyof typeof STOPS; goes?: keyof typeof STOPS } = {}): BeatPart => ({ id, ...(o.step ? { step: o.step } : {}), ...(o.back ? { back: o.back } : {}), start(fresh) { if (fresh) line.stands(o.where ?? 'out'); line.parts = OVER[id] ?? null; if (o.goes) line.goes(o.goes); if (o.scene !== undefined) t.scene(o.scene); return beat(cue(line.game, fresh)); } });
  /** told in the car's own frame: the people in the cabin */
  const inside = (beat: Beat): Beat => async (c) => { const p = await beat({ ...c, game: line.car, place: line.car }), { lens } = p; return lens ? Object.assign(p, { lens: (dt: number) => line.shows(lens.call(p, dt)) }) : p; };
  // While Ho is loading, boarding holds the last lens in world space.
  // Depart only when the new lens can travel with the car. A cancelled
  // handover never gets a first tick and cannot set an empty car going.
  const inspection: Beat = async c => {
    const talk = await inside(bucket)(c), tick = talk.tick.bind(talk);
    let waiting = true;
    talk.tick = dt => {
      if (waiting) { waiting = false; line.goes('out'); }
      return tick(dt);
    };
    return talk;
  };
  const out: Beat = async (c) => { const climbs = await hatch(c), { to } = climbs as { to?: Vec }, leave = await inside(leaves(() => climbs))(c); /* (the car goes, and the mark with it) */ return Object.defineProperty(leave, 'to', { get: () => to && fromCar(line.pose, to) }); };
  /** (nobody fights now: the hall's people are made meanwhile) */ const talks: Beat = (c) => { void peoples(it); return face(c); };
  /** down in the hall: the line is done with, and the stalls can break */
  const below = (id: string, beat: Beat, o: { step?: string; back?: string; scene?: string | null } = {}): BeatPart => ({ id, ...(id === 'wreck' ? { dark: true as const } : {}), ...(o.step ? { step: o.step } : {}), ...(o.back ? { back: o.back } : {}), async start(fresh) {
    if (o.scene !== undefined) t.scene(o.scene); line.on(false); line.stands('home'); city.hat?.(false); if (id === 'wreck') { await comesTo(hall.marks.lies!.at); hall.put('lies'); fights(city, true); } await peoples(it); return beat(cue(hall, fresh));
  } });
  return [
    on(FIRST, inspection, { where: 'home', scene: null }), on('hatch', out, { step: 'roof', goes: 'out' }), on('three', three, { scene: 'roof' }), on('five', roof.five, { step: 'three' }),
    on('gap', gap, { step: 'car', scene: 'gap' }), on('over', over), on('ten', roof.ten, { goes: 'home' }), on('ho', roof.ho, { scene: 'ho', where: 'home' }), on('c2', filmed('c2'), { back: 'ho', scene: null, where: 'home' }),
    on('both-hands', talks, { step: 'ten', where: 'home' }), on('fight', duel, { step: 'zhen', scene: 'fight', where: 'home' }), on('c3', filmed('c3'), { scene: null, where: 'home' }),
    below('wreck', wreck, { scene: null }), below('dark', dark, { back: 'wreck' }), below('fong', fong, { step: 'stand', back: 'wreck' }),
  ];
}
/** the bodies, made while he is still on his way there */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { it.cabin = await cabinOf(it.line.car); await roof.readies(it.line.game); await zhen(it.line.game); await (await import('../../../film/ready')).readies(it.line.game); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));

const peoples = (it: Here): Promise<void> => (it.folk ??= (async () => { await marketOf(it.hall); await crew(it.hall); })());
/** the hall is whole again, and he is on his feet in it */
const ends = async (t: Tools, it: Here): Promise<void> => { const g = t.o.game, m = await marketOf(it.hall); clears(it.hall); m.stop(); GONE.fong = false; fights(g, false); g.hat?.(true); g.put(AFTER); };

/** (the square lies right over the hall: up its stair he has left it too) */ const out = (p: Vec, hall: Vec): boolean => Math.abs(p.y - hall.y) > 9 || Math.hypot(p.x - hall.x, p.z - hall.z) > AWAY;
/** what is left of its steps, one after the other: he has played it to its end, wherever he came in */
export function finishes(quests: Quests): void { for (let s = quests.step(ID); s && quests.on(ID); s = quests.step(ID)) if (!quests.did(ID, s.id)) { console.warn(`One Hand is over, and its step ${s.id} can't be done`); return; } }
/** Whoever played it through while the roof's step could not be done (23 December, for an hour) stands at the first step with no beat kept, and has heard what is said on the way. For him it is over.
 *  (a beat is kept from the first moment to the last, so whoever only began has one) */
export const was = (quests: Quests, beat: string | undefined, heard: (scene: string, line: string) => boolean): boolean => !!quests.on(ID) && !beat && quests.step(ID)?.id === 'roof' && LINES[ID]!.scenes.some((s) => (s.id === 'ho' || s.id === 'fight') && s.lines.some((l) => 'id' in l && heard(`${ID}/${s.id}`, l.id)));
function plays(t: Tools, it: Here, fromStreet = false): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at; let away = false; it.line.on(true);
  /* (the steps before the beat he goes on with are behind him) */ const all_ = parts(t, it); for (const p of all_.slice(0, Math.max(0, all_.findIndex((x) => x.id === kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  // This crossing is transient. A save in the doorway resumes safely in
  // the cabin and never asks the player to step across a moving car.
  const walk = fromStreet && (!kept[ID] || kept[ID] === FIRST);
  if (walk) {
    all_[0]!.holdLens = true;
    all_.unshift({ id: 'boarding', start: () => it.line.board() });
  }
  const beats: Beats = new Beats(all_, { at: walk ? undefined : kept[ID], on: (id) => {
    if (id === 'boarding') { kept[ID] = FIRST; t.o.soon(); return; }
    kept[ID] = id; t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); }, fell: () => t.o.game.hero.dead, left: () => !t.o.game.hero.dead && (away = BELOW.includes(kept[ID]!) ? out(t.o.game.hero.pos, it.hall.marks.lies!.at) : it.line.away > AWAY) });
  if (t.o.plays(beats.playing, (how) => { it.beats = null; lesson.part = null; it.line.on(false); t.scene(null); t.o.hears?.(null); if (how !== 'done') { it.again = !away; if (away) { delete kept[AMID]; fights(t.o.game, false); t.o.game.hat?.(true); t.o.soon(); } return; } delete kept[ID]; delete kept[AMID]; finishes(quests); t.o.soon(); /* (the market wakes at once, and she of the scene stands there till it is dark: two of her) */ if (t.o.covered) { GONE.fong = true; void t.o.covered(() => ends(t, it)).finally(() => { GONE.fong = false; }); } })) it.beats = beats; else { beats.playing.stop(); it.line.on(false); return; }
  kept[AMID] = 'yes';
}
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID];
  /** (he left it, or the page, down in the hall: there it goes on, and not up at the lookout) */ const at = (): Vec => (BELOW.includes(beat() ?? '') ? it.hall.marks.lies!.at : LANDING);
  const offer = { id: 'one hand', get at() { return at(); }, reach: 3.2, get word() { return (beat() ?? FIRST) === FIRST ? 'Get in' : 'Go on: One Hand'; }, press: () => plays(t, it, true) };
  /** (told once: for the first minute he is about the square, before he has got in. Not asked of the quest: that is on from the opening) */ let told = 0; const why = (): boolean => told < READS && !it.beats && !beat() && !o.visit.quests.done(ID) && !(READ in o.visit.file.mine.get(beatPart).at) && o.near(LANDING, MAKES);
  const words = (id: string): string | null => { /* (he is on it already, on the platform behind it, and nothing there can be hooked) */ if (id === 'over' && it.line.under) return 'Jump twice, up to the roof'; const w = WAYS[id]; return typeof w === 'function' ? w(o.input.device) : w ?? null; };
  // The entrance lies one tread short of the sill and well inside the offer's reach.
  // Only the marker moves. Pressing at a stair never puts him in the car.
  const entrance: Vec = { x: X, y: FLOOR + .25, z: 76.2 };
  const back = () => !beat() ? wayUp(o.game.hero.pos) : undefined;
  return {
    says: () => it.beats ? words(it.beats.beat) : BELOW.includes(beat() ?? '') ? 'Go back to where you fell, in the Night Market' :
      back()?.words ?? `Get into the cable car at Dragon Gate's lookout${why() ? '\nZhen will come. Make her use both hands' : ''}`,
    offers: () => (it.beats ? [] : [offer]),
    to: () => it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : beat() ? at() : back()?.at ?? entrance,
    tick(dt) { if (!it.beats && why() && (told += dt) >= READS) { o.visit.file.mine.get(beatPart).at[READ] = 'yes'; o.soon(); } lesson.part = it.beats ? PARTS[it.beats.beat] ?? null : beat() || o.visit.quests.done(ID) ? null : 'square'; if (o.near(LANDING, MAKES)) void makes(it); if (it.again && o.calm && !o.game.hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } },
  };
}

export const story: Story = {
  quest: ID, giver: 'ho', roles: {}, before: act,
  // (people near it speak of it. By a name that no step asks for: a step that only sends him somewhere is done as he stands there, and at the lookout he is not on the roof yet)
  places: { 'the-lookout': LANDING },
  acts: { roof: act, three: act, car: act, ten: act, zhen: act, stand: act },
  begin(t) {
    // (his blood after the fall is written into his own shaders, and until they are made anew he is not drawn: it stood with the hall's people, who are made while he talks to
    // Zhen on the roof, and there he was gone for a moment, but for his head and hat)
    if (!t.o.visit.quests.done(ID)) bleeds(t.o.game.him);
    const says = (id: string): void => { void t.o.voice?.say(id); }, line = new Line(t.o.game, says), it: Here = { line, hall: hallOf(t.o.game, says), folk: null, beats: null, cabin: null, made: null, again: !!t.o.visit.file.mine.get(beatPart).at[AMID] && t.o.visit.quests.on(ID) }; all.set(t, it); lesson.hatch = () => fromCar(line.pose, { x: HATCH.x, y: CABLE_CAR.roof, z: HATCH.z });
    { const { visit: { quests, file }, game } = t.o; if (was(quests, file.mine.get(beatPart).at[ID], (s, l) => game.said(s, l))) { finishes(quests); t.o.soon(); } }
    t.o.game.extras.add({ draw: (dt) => line.draw(dt), stop: () => undefined });
  },
  sets() { /* (nobody stands about for it: they are in the car) */ },
  end(t) { const it = all.get(t); it?.cabin?.stop(); it?.line.stop(); lesson.part = lesson.hatch = null; },
};
