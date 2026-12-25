// The First Station, mission 12, in the city: he knocks at the back door of the wheels' hall, at the end of the drains, and Captain Yip stands on the walkway; behind her doors a
// whole town sits at supper. Then the telephone, the water gate high over the wheels, the white light, the lamp in the top bunk, and Wen's old board. The beats are src/one/m12;
// here is only where they are, what each step of the quest is done with, and how he begins and goes on. The wheels' hall is a part of the city (src/districts/first-station-wheels).
import type { Beat, Cue, Game, Mark } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { RUNS } from '../../../districts/first-station-wheels/runs';
import { city, DRAIN, faces, GANTRY, WALK } from '../../../districts/first-station-wheels/where';
import { LIGHT } from '../../../districts/first-station/now';
import { TABLE } from '../../../districts/first-station/where';
import { zone } from '../../../districts/first-station/zone';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import type { Quests } from '../../../zone/quests';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { M12, type M12Beat } from '../../m12/beats';
import { helmets, knock, people, yip } from '../../m12/captain';
import { c9, gate, rim } from '../../m12/gate';
import { board, MARKS as HALL, SPOTS, white } from '../../m12/hall';
import { among, beside, BY, bunks, cable, cast, doors, fiveSeconds, lamps, light, oneMan, running, STAY, stay, telephone, tookAges, wen } from '../../m12/supper';

const ID = 'm12', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm12 amid', /** m: so far from where a beat plays he has walked away */ AWAY = 60;
const at = (x: number, y: number, z: number, yaw: number): Mark => ({ at: city({ x, y: y + 0.05, z }), facing: faces(yaw) });
/** where he stands among the wheels when a beat begins */
const WHEELS: Readonly<Record<string, Mark>> = { helmets: at(0, 0, WALK.near - 5.4, Math.PI), after: at(0.8, 0, WALK.far + 1.6, 0), gantry: at(GANTRY.x + 0.9, GANTRY.y, WALK.gaps[2]!.at.z, Math.PI) };
const MARKS: Readonly<Record<string, Mark>> = { ...HALL, ...WHEELS }, KNOCK = city(DRAIN.knock);
const START: Readonly<Record<M12Beat, Beat>> = { knock, helmets, yip, doors, telephone, 'one-man': oneMan, /* (the red doors stand open behind him: whoever goes back in to the telephone finds Wen there) */ rim: beside(rim, { id: 'rings-only', first: 'wen', at: SPOTS.phone, word: 'Look at the telephone', from: { at: { ...SPOTS.phone, y: SPOTS.phone.y + 0.03, z: SPOTS.phone.z - 1.3 }, facing: -0.9 }, there: { wen: [SPOTS.phone.x - 1.4, SPOTS.phone.z - 0.4, 2.1] } }), gate, c9, light, running, bunks, 'took-ages': tookAges, wen, lamps, 'five-seconds': fiveSeconds, cable };
/** whose lines may be said, from that beat on; and where he is put somewhere else, so that nothing is to be seen until it is there */
const SCENES: Partial<Readonly<Record<M12Beat, string | null>>> = { knock: 'wall', yip: 'walkway', doors: null, telephone: 'telephone', 'one-man': null, c9: null, lamps: 'board' }, DARK: readonly M12Beat[] = ['knock', 'doors', 'rim', 'light'];
/** beaten there, or come back to it, he begins at that earlier one: the talk with her is not played twice, the gate is not turned for the film alone */
const BACK: Partial<Readonly<Record<M12Beat, M12Beat>>> = { c9: 'gate', light: 'gate' };
/** plain directions for the beats whose step speaks of what comes only later */
const WAYS: Partial<Readonly<Record<M12Beat, string>>> = { bunks: 'One lamp is on, right at the top of the bunks', rim: 'Step on the rim of the last wheel: it carries you up to the gate' };
const inHall = (id: string | undefined): boolean => M12.some((b) => b.id === id && b.place === 'hall'), after = (id: string | undefined, than: M12Beat): boolean => M12.findIndex((b) => b.id === id) > M12.findIndex((b) => b.id === than);

interface Here { game: Game; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often she has beaten him */ tries: number }
const all = new WeakMap<Tools, Here>();

/** the beats in their order */
export const parts = (t: Tools, it: Here): BeatPart[] => M12.map(({ id, step, place }: { id: M12Beat; step?: string; place: string }): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  /* (the page opened in it: the floors of the walkway were not there yet, and he fought the captain in the water below it, 24 December 2026) */ if (fresh) await comesTo((place === 'hall' ? HALL.doors! : WHEELS.helmets!).at);
  if (id in SCENES) t.scene(SCENES[id]!); stands(id); await makes(it);
  const cue: Cue = { game: it.game, place: it.game, other: () => null, tries: id === 'yip' ? it.tries : 0, fresh }; return START[id](cue);
} }));
/** the station as it is when that beat begins, wherever he comes in */
function stands(id: M12Beat): void { RUNS.back = id === 'helmets' || id === 'yip' ? 1 : 0; RUNS.open = after(id, 'yip') ? 1 : 0; RUNS.water = RUNS.hands = after(id, 'c9') ? 1 : 0; RUNS.pumps = 0; RUNS.turns = null; LIGHT.white = after(id, 'light') ? 1 : 0; }
/** the bodies, made while he is still on his way there */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { people(it.game); await new Promise((r) => { setTimeout(r, 30); }); cast(it.game); board(it.game); white(it.game); })());

/** That step is done. (Who has to be beaten is counted among the beaten: the quest looks at that by itself) */
export function ticks(t: Tools, step: string): void { const { visit } = t.o, s = visit.quests.step(ID); if (s?.id !== step) return; if (s.goal.do === 'beat' && typeof s.goal.foes === 'string') visit.beatCamp(s.goal.foes); else visit.quests.did(ID, step); }
/** what is left of its steps, one after the other: he has played it to its end, wherever he came in */
export function finishes(quests: Quests): void { for (let s = quests.step(ID); s && quests.on(ID); s = quests.step(ID)) if (!quests.did(ID, s.id)) { console.warn(`The First Station is over, and its step ${s.id} can't be done`); return; } }
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, game = t.o.game; let away = false;
  /* (the steps before the beat he goes on with are behind him) */ const all_ = parts(t, it); for (const p of all_.slice(0, Math.max(0, all_.findIndex((x) => x.id === kept[ID])))) if (p.step) ticks(t, p.step);
  const beats: Beats = new Beats(all_, { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { ticks(t, step); }, fell: () => game.hero.dead && kept[ID] !== 'yip', left: () => !game.hero.dead && (away = far(game.hero.pos, HALL.doors!.at) > AWAY) });
  if (!t.o.plays(beats.playing, (how) => {
    const was = kept[ID]; it.beats = null; t.scene(null); t.o.hears?.(null);
    if (how !== 'done') { if (was === 'yip' && !away) it.tries++; it.again = !away; hides(it); if (away) { delete kept[AMID]; t.o.soon(); } return; }
    delete kept[ID]; delete kept[AMID]; finishes(quests); t.o.soon(); hides(it); stands('cable'); white(it.game).put(1);
  })) { beats.playing.stop(); return; }
  it.beats = beats; kept[AMID] = 'yes';
}
/** nobody of the mission stands about while it isn't played */
const hides = (it: Here): void => { if (!it.made) return; const { yip: her, kit, ball } = people(it.game); her.hide(true); kit.hide(true); ball.visible = false; cast(it.game).only({}); };

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID];
  /** It begins at the back door. Whoever left goes on at the red doors, from the side of the hall */ const here = (): Vec => (o.visit.quests.on(ID) && beat() && beat() !== 'knock' ? HALL.doors!.at : KNOCK);
  const offer = { id: 'the first station', get at() { return here(); }, reach: 2.6, get word() { return here() === KNOCK ? 'Knock' : 'Go on: The First Station'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? WAYS[it.beats.beat as M12Beat] ?? null : here() === KNOCK ? 'Knock at the back door, at the end of the drains' : inHall(beat()) ? 'Go back into the supper hall of the First Station' : 'Go back to the red doors, in the supper hall of the First Station'),
    offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as { to?: Vec | null }).to ?? null : here()),
    tick() { if (o.near(HALL.doors!.at, 45)) void makes(it); if (it.again && o.calm && !o.game.hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } },
  };
}

/** Afterwards, until mission 13 is over (then he knows more of Yip's twelve than she does): Wen still stands by the chair, and Yip sits at her table. Whoever goes to one of them hears it, and nobody has to */
function stays(t: Tools): Act {
  const it = all.get(t)!, { o } = t, here = (): boolean => !o.visit.quests.done('m13') && o.near(HALL.doors!.at, AWAY); let who: Awaited<ReturnType<typeof stay>> | null = null, asked = false, shown = false, talks = false, gone = false;
  const shows = (yes: boolean): void => { if (!who || yes === shown) return; shown = yes; for (const k of ['wen', 'yip'] as const) { const s = who[k], p = STAY[k]; s.put(p.x, p.z, p.facing); s.pos.y = p.y; s.st.stance = null; s.st.mode = k === 'yip' ? 'sit' : 'move'; s.st.seat = k === 'yip' ? TABLE.seat : undefined; s.hide(!yes); } };
  const talk = (id: string, k: 'wen' | 'yip') => (): void => { const was = o.game.armed; if (talks || !who || !o.calm) return; it.game.put(BY[k]); if (o.plays(among(it.game, id, k, who), () => { talks = false; o.game.armed = was; })) { talks = true; o.game.armed = false; } };
  const wens = { id: 'wen again', at: { ...STAY.wen, y: STAY.wen.y + 1.3 }, reach: 2.2, word: 'Talk to Wen', press: talk('first-switch', 'wen') }, yips = { id: "yip's table", at: { ...STAY.yip, y: STAY.yip.y + 1.1 }, reach: 2.2, word: 'Talk to Yip', press: talk('yips-table', 'yip') };
  return {
    offers: () => (shown && !talks ? [wens, yips] : []), to: () => null, end() { gone = true; shows(false); },
    tick() { const is = here(); if (is && !asked) { asked = true; void stay(it.game).then((two) => { who = two; }, (e: unknown) => { console.warn('nobody stays in the hall:', e); }); } if (!gone) shows(is); },
  };
}

export const story: Story = {
  // (whole and walked, and shut until missions 2 to 11 are in the city as well)
  quest: ID, giver: 'yip', roles: {}, before: act, places: { 'back-door': KNOCK, 'high-water-gate': city({ x: GANTRY.x, y: GANTRY.y, z: GANTRY.mine }) },
  acts: { past: act, gate: act, yun: act, wen: act, lamps: act, cable: act },
  after: stays,
  // (its beats stand where these gangs do)
  rests: zone.camps.map((c) => c.id),
  begin(t) {
    const g = t.o.game, game = as(g, { id: 'station', marks: { ...g.marks, ...MARKS }, put: (m: string | Mark) => g.put(typeof m === 'string' ? MARKS[m] ?? m : m), light: as(g.light as unknown as Game, { reset: () => undefined }) as unknown as Game['light'] });
    const { quests, file } = t.o.visit, { at: kept } = file.mine.get(beatPart), on = quests.on(ID); all.set(t, { game, beats: null, made: null, again: !!kept[AMID] && on, tries: 0 }); if (on && kept[ID]) { stands(kept[ID] as M12Beat); }
  },
  sets() { /* (nobody stands about for it) */ },
  end(t) { const it = all.get(t); if (it) hides(it); },
};
