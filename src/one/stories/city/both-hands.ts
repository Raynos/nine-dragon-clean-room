// Both Hands, mission 20, in the city: on Engine Row's last street, where every screen shows the same film and twelve doors have to switch off; up a stair at the New Tower's side, past the
// windows and the two seniors and the nine; and on that tower's top, where Zhen waits, the last lamp goes out, the paper is read, fight five is fought and the lever comes down.
// Weeks later he is by Kang's red door, and at nine on the ridge. The beats are src/one/m20; here
// is only where they are, what each step of the quest is done with, and how he begins and goes on.
//
// What he does with her at the end is kept as the choice `m20.zhen`, and the beats after it ask for it (`choseOf`). The three ways are as long as one another, end in the same picture and give
// the same, and nothing on the screen or in the save says that one of them is better.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import beatPart from '../../../zone/parts/beat';
import { comesTo, lends } from '../../../zone/city/now';
import { street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import type { Visit } from '../../../zone/visit';
import { ticks } from '../../../zone/stories/ticks';
import { AtDoor, Doorway } from '../../m3/where';
import { herself } from '../../m18/her';
import { ROOF } from '../../roof/roof';
import { M20, type M20Beat } from '../../m20/beats';
import { answersOf, lendsStair } from '../../m20/answers';
import { blades, c10, paperBeat } from '../../m20/both-hands';
import { Places, type Where20 } from '../../m20/city';
import { stageAt } from '../../m20/duel';
import { choiceOf, clash, deedOf, leaves, type Chose } from '../../m20/end';
import { DOOR_MARKS, EVE, evening, eveningOf, fromAbove, looksUp, whole } from '../../m20/evening';
import { lastLamp, roofTalk } from '../../m20/lamps';
import { HIS, lastOf, tower } from '../../m20/last';
import { leverOf } from '../../m20/lever';
import { seniorsAt } from '../../m20/seniors';
import { STAIR_MARKS } from '../../m20/stairs';
import { NOON } from '../../m8/where';
import { MARKS as RIDGE } from '../../m16/ridge';
import { click, people, screenBeat } from '../../m20/street';
import { nine, students } from '../../m20/students';
import { TOP_MARKS, topOf } from '../../m20/up';
import { waterOf } from '../../m20/water';
import { LAST, LAST_MARKS, STAIRS, TOP } from '../../m20/where';
import { stairsOne, stairsTwo, yunAtFoot } from '../../m20/windows';

const ID = 'm20', ROOF_ID = 'm20 top', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm20 amid', /** m: so near he comes before anything is made for it, and so far he walks away from it */ MAKES = 60, AWAY = 60;
type Row = { readonly id: M20Beat; readonly place: Where20; readonly step?: string };
const ROWS: readonly Row[] = M20, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
/** whose lines may be said, from that beat on */
const SCENES: Readonly<Record<M20Beat, string | null>> = { screen: 'every-screen', click: null, 'stairs-one': 'windows', seniors: 'landings', 'stairs-two': 'windows', students: 'landings', 'roof-talk': 'towers', 'last-lamp': 'last-lamp', paper: null, c10: null, gap: 'duel', pairs: 'duel', runs: 'duel', hers: 'duel', clash: null, choice: 'choice', deed: null, lever: null, answers: 'city-answers', evening: 'after', last: 'after' };
/** his sword is in his hand in these, and on his back in all others */ const ARMED: readonly M20Beat[] = ['seniors', 'gap', 'pairs', 'runs', 'hers', 'clash', 'choice'];
/** what he did with her, as it is kept; whoever comes in behind the choice by a save that has none has held out a hand */ const choseOf = (t: Tools) => (): Chose => (t.o.visit.quests.chose(ID, 'zhen') as Chose | null) ?? 'hand';
const startOf = (t: Tools, it: Here): Readonly<Record<M20Beat, Beat>> => ({ screen: screenBeat, click, 'stairs-one': stairsOne, seniors: seniorsAt(STAIRS), 'stairs-two': stairsTwo, students, 'roof-talk': roofTalk, 'last-lamp': lastLamp, paper: paperBeat, c10, gap: stageAt('gap', TOP), pairs: stageAt('pairs', TOP), runs: stageAt('runs', TOP), hers: stageAt('hers', TOP),
  clash, choice: choiceOf((c) => { t.o.visit.quests.choose(ID, 'zhen', c); }), deed: deedOf(choseOf(t)), lever: leverOf(choseOf(t)), answers: answersOf(choseOf(t)),
  evening: eveningOf(choseOf(t), { stair: (yes) => { it.places.runs(yes); }, lok: () => t.o.visit.quests.chose('m8', 'door') === 'lok' }),
  /* (seen from the ridge, she is on the stair by the river, which hangs over the terrace's gorge) */ last: lastOf(choseOf(t), { there: (yes) => { const { group, game } = it.at.door; group.visible = yes; it.places.runs(yes); if (yes) looksUp(evening(game)); else { evening(game).rest(); evening(game).only(); } }, lens: (k) => it.at.door.shows(fromAbove(k, t.o.game.camera.aspect)) }) });
/** who of the last street is away while its twelve stand in their doors */ const GONE = ['waits', 'goes-home', 'talks-1', 'talks-2'].map((id) => `engine-row-last/${id}`);
const { lever, stair } = ROOF, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), EAST = Math.PI / 2;
const ROOF_MARKS = { start: { at: V(-7.6, 0.02, 4), facing: EAST }, stairhead: { at: V(stair.x1 + 0.3, 0.02, stair.z0 + 0.5), facing: EAST }, middle: { at: V(0, 0.02, 0), facing: EAST }, lever: { at: V(lever.x - 1.05, 0.02, lever.z), facing: EAST }, ...TOP_MARKS };

interface Here { places: Places; at: Readonly<Record<Where20, AtDoor>>; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** he is being brought back on to the stair or the roof */ back: boolean; undo(): void }
const all = new WeakMap<Tools, Here>();
/** `first`: the beat he comes in with, and nothing is to be seen until it is there */
export const parts = (t: Tools, it: Here, first?: string): BeatPart[] => ROWS.map(({ id, step, place }, i): BeatPart => ({ id, ...(step ? { step } : {}), ...(id === first || ROWS[i - 1]?.place !== place ? { dark: true as const } : {}), async start(fresh) {
  await makes(it); const { places } = it, at = it.at[place], anew = fresh || places.at !== place, m = at.marks.start!; if (anew) await comesTo(at.door.to(m.at.x, m.at.y, m.at.z)); t.scene(SCENES[id]); shows(it, id); t.o.game.fight.phys.step(); t.o.game.armed = ARMED.includes(id);
  const cue: Cue = { game: at.game, place: at.game, other: () => null, tries: 0, fresh: anew }; return at.tells(startOf(t, it)[id])(cue);
} }));

async function furnishes({ places, at }: Here): Promise<void> {
  await herself(at.top.game); await places.makes(ROOF_ID, at.top.group, at.street.group, at.door.group); if (typeof document === 'undefined') return; people(at.street.game); await whole(at.door.game); tower(at.ridge.game); nine(at.stairs.game); yunAtFoot(at.stairs.game); waterOf(at.stairs.game); waterOf(at.top.game); blades(at.top.game); lendsStair(at.top.game, at.stairs.game); topOf(ROOF_ID).stairs = (yes) => { places.alsoStairs(yes); at.stairs.group.visible = yes || places.at === 'stairs'; };
}
const makes = (it: Here): Promise<void> => (it.made ??= furnishes(it).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** what of it is there in that beat, and who. null: nothing, and the street has its own people again */
function shows(it: Here, id: M20Beat | null): void {
  /* (behind the choice she stays as she is from beat to beat; anywhere else nothing of the end is there) */ if (it.made && !(id && nth(id) >= nth('clash') && nth(id) <= nth('answers'))) { leaves(it.at.top.game); const up = topOf(ROOF_ID); up.dawn = 0; }
  const place = id && rowOf(id).place, { places } = it; places.goes(place); places.lamp = !!id && nth(id) <= nth('last-lamp'); for (const [k, d] of Object.entries(it.at)) d.group.visible = k === place; if (!id) places.dark.back(); else if (place !== 'street') places.dark.always = 'engine-row-last'; else if (id === 'screen') places.dark.always = null;
  for (const who of GONE) if (place === 'street') street.gone.add(who); else street.gone.delete(who);
}

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), spot = (name: string): Vec => { const { at } = LAST_MARKS[name]!; return LAST.to(at.x, at.y, at.z); }, BEGIN = spot('start'), GOES_ON = spot('end'), /** (on the terrace itself: the boards over the gorge are there only while the evening is played) */ EVENING = NOON.to(-2.7, 0.05, 1.6);
/** The last street lies behind a board wall that has a gap by now (districts/last-stair/plan.ts), but the felt floors have it whole: they know no way in, and the arrow led him down into the gorge. So whoever is not in
 *  the street is led to the gap first, and through it he sees where he has to go */
export const GAP_AT: Vec = { x: -186.51, y: 400.1, z: -164.9 }; const inStreet = (p: Vec): boolean => p.z < -165.8 && p.z > -201 && /* (west of the houses, on the way from the travel stop, he is still before the boards: there the goal leapt behind them) */ (p.x > -190.5 || p.z < -194) && p.x > -201 && p.x < -181 && p.y > 396 && p.y < 414;
/** right behind the gap: from there on the floors know the street */ export const THROUGH: Vec = { x: GAP_AT.x, y: GAP_AT.y, z: -167.4 };
/** the place the arrow shows him on the way to `at` */
export const leads = (at: Vec, p: Vec): Vec => (inStreet(at) && !inStreet(p) ? (far(p, GAP_AT) > 1 ? GAP_AT : THROUGH) : at);
/** where that beat is waited for, or gone on with: the stair and the roof are there only while they are played, and the way up to them is at the street's end */
const waits = ({ place, id }: Row): Vec => (place === 'street' ? (id === 'screen' ? BEGIN : spot('door')) : place === 'door' ? EVENING : place === 'ridge' ? HIS : GOES_ON);

/** That step is over. The choice was made in its beat (come in behind it with none kept, he held out a hand); and the switch has two steps, for two hands or for one: only one of them is his */
export const passes = (visit: Visit, step: string): void => { const now = visit.quests.step(ID)?.id; if (step === 'zhen') { if (now === 'zhen') visit.quests.choose(ID, 'zhen', visit.quests.chose(ID, 'zhen') ?? 'hand'); return; } ticks(visit, ID, step); if (step === 'lever') ticks(visit, ID, 'lever-shared'); };
function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) passes(t.o.visit, p.step);
  const beats: Beats = new Beats(parts(t, it, kept[ID] ?? ROWS[0]!.id), { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (step) => { passes(t.o.visit, step); }, fell: () => game.hero.dead, left: () => !game.hero.dead && (gone = rowOf(kept[ID]).place === 'street' && it.places.at === 'street' && far(game.hero.pos, spot('door')) > AWAY) });
  const over = (how: string): void => {
    it.beats = null; t.scene(null); t.o.hears?.(null); game.armed = true;
    /* (it is over, and he stands on the ridge: from here on the city is his, and he is whole) */ if (how === 'done') { delete kept[AMID]; delete kept[ID]; shows(it, null); t.o.fight.fighter.hp = t.o.fight.fighter.maxHp; t.o.soon(); return; }
    it.again = !gone; if (gone) { delete kept[AMID]; shows(it, null); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(beat());
  const offer = { id: 'both hands', get at() { return waits(row()); }, reach: 2.4, get word() { return beat() ? 'Go on: Both Hands' : 'Watch the screen'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (/* (from the paper on nothing is asked of him in words: the last ones would stand there to the end) */ it.beats ? (nth(row().id) >= nth('paper') ? '' : null) : row().place === 'door' ? 'Go to where the theatre stood' : row().place === 'ridge' ? 'Go back up to the kite ridge' : 'Go to the last street of Engine Row'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : leads(waits(row()), o.game.hero.pos)),
    tick() {
      const { hero } = o.game, { places } = it; if (far(hero.pos, waits(row())) < MAKES) void makes(it); if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); }
      const to = it.beats && !it.back ? places.fallen(hero.pos, hero.grounded) : null; if (to) { it.back = true; void (o.covered?.(() => { o.game.put({ at: to, facing: hero.facing }); }) ?? Promise.resolve()).finally(() => { it.back = false; }); }
    },
  };
}

export const story: Story = {
  // (shut until the missions before it are open)
  quest: ID, giver: 'zhen', roles: {}, before: act,
  /* (on the roof they lie 40 m over his head: a beat that names no goal of its own shows no arrow there) */ told: ['switch-house-lamp', 'tower-roof', 'city-lever'],
  places: { 'tower-last-street': BEGIN, 'zhen-tower-roof': TOP.to(ROOF_MARKS.middle.at.x, 40, 0), 'switch-house-lamp': TOP.to(TOP_MARKS.lamp!.at.x, 40, 0), 'tower-roof': TOP.to(0, 40, 0), 'city-lever': TOP.to(lever.x, 40, lever.z) },
  acts: { street: act, tower: act, lamp: act, paper: act, duel: act, zhen: act, lever: act, 'lever-shared': act, home: act },
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), it = {} as Here;
    /* (in the city the page's own light has no dark: the street's power goes, and the last lamp) */ const light = as(t.o.game.light as unknown as Game, { blackout: () => { if (it.places.at === 'street') it.places.dark.always = 'engine-row-last'; else it.places.lamp = false; } }) as unknown as Game['light'];
    const city = as(t.o.game, { light, talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const places = new Places(t), walks = (at: Where20): Game => as(city, { get ways() { return (places.ways[at] ?? null) as never; } });
    Object.assign(it, { places, at: { street: new AtDoor(city, LAST, LAST_MARKS, { id: 'street' }), stairs: new AtDoor(walks('stairs'), STAIRS, STAIR_MARKS, { id: 'stairs' }), top: new AtDoor(walks('top'), TOP, ROOF_MARKS, { id: ROOF_ID }), door: new AtDoor(city, EVE, DOOR_MARKS, { id: 'evening' }), ridge: new AtDoor(city, new Doorway(V(0, 0, 0)), { start: { at: V(181.6, RIDGE.beside!.at.y, -173), facing: -0.9 }, beside: RIDGE.beside! }, { id: 'nine' }) }, beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), back: false } satisfies Omit<Here, 'undo'>);
    let lit = false; const follows = { draw(dt: number) { for (const d of Object.values(it.at)) d.follow(); places.draw(dt); const l = places.burns; if (l || lit) lends(l); lit = !!l; }, stop: () => undefined }; city.extras.add(follows); it.undo = () => { city.extras.delete(follows); lends(null); };
    for (const d of Object.values(it.at)) (d.group as THREE.Object3D).visible = false; all.set(t, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; shows(it, null); it.places.stop(); for (const d of Object.values(it.at)) d.stop(); it.undo(); all.delete(t); },
};
