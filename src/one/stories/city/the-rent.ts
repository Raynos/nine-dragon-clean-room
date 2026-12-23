// The Rent, mission 2, in the city: Yun waits by the stair of the Night Market. In the dark she has him on her back, and there is light again on the wall under
// Station Road (src/one/m2/cliff.ts), which she climbs with him up to the road's railing. The beats are src/one/m2, as ever; here is only where they are, what each
// step of the quest is done with, and how he begins and goes on.
import type { Beat, Cue, Mark, Playing } from '../../../../pages/one/types';
import { film } from '../../../../pages/one/film';
import type { Vec } from '../../../core/hook';
import { BRIDGE } from '../../../districts/station-road/bridge';
import { OPENING, STOOLS, TEA } from '../../../districts/station-road/tea';
import { LIES } from '../../../kit/wreck-hall';
import { limps } from '../../../kit/limp';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';
import { FEI } from '../../fei';
import { FONG } from '../../folk';
import { Cliff, FRONT } from '../../m2/cliff';
import { SOUP } from '../../m2/folk';
import { head } from '../../m2/heads';
import { climbOf, climbs, HANGS } from '../../m2/wall';
import { view } from '../../m2/view';
import { lost, meanwhile, within, words } from '../../m2/words';
import { Folk } from '../../m3/folk';
import { AtDoor, Doorway } from '../../m3/where';

const ID = 'm2', PI = Math.PI, /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm2 amid';
/** where Yun waits: at the end of the Night Market's aisle, beside the foot of the stair up to the square; he stands 2 m before her when the mission begins */
export const WAITS = new Doorway({ x: LIES.x + 13.8, y: LIES.y, z: LIES.z - 1.5 }, -PI / 2 - .5);
/** what one sees from the wall's top: the New Tower's lit floors, and the Black Streets on the ground of the gorge */
const TOWER: Vec = { x: 124, y: 268, z: 140 }, DARK: Vec = { x: -53, y: 24, z: 118 };
/** where the two look at it from: by the road's railing, 20 m on from where the wall ends, for there no leg of the line stands before the tower */
const VIEW = { tao: { x: 159.45, y: 250.15, z: -19.75 }, yun: { x: 160.1, y: 250.12, z: -18.7 }, first: { x: 162.2, y: 253.4, z: -20.8 }, then: { x: 160, y: 252.3, z: -23.8 } } as const;
/** and where he has his hands again */
export const ROADSIDE: Mark = { at: { ...VIEW.tao }, facing: 1.1 };
/** Mrs Fong on the last stool but one of the tea counter behind the hall, and he beside her; Fei half behind the post on the footbridge; and the woman with the soup, whom he passes on his way to the counter */
const HER = { x: TEA.stools, y: TEA.floor, z: STOOLS[1]! }, BY_HER = { x: 203.1, y: TEA.floor, z: 17.4 }, FEI_AT = { x: BRIDGE.x + .35, y: BRIDGE.deck, z: -5.5 }, BY_FEI = { x: BRIDGE.x, y: BRIDGE.deck, z: -3.6 }, SOUP_AT = { x: 202.7, y: TEA.floor, z: 13.3 };
const faces = (from: Vec, to: Vec): number => Math.atan2(to.x - from.x, to.z - from.z);
/** Shing talks from the screens first, for the soup is his idea and Mrs Fong answers him. But nobody waits for him longer than so (s); and so near one is in his hearing, and at the soup (m) */
const SHING = 32, HEARS = 34, SIPS = 3.2;
/** from the railing to the counter: over the road, up into the hall, and out by its back */
const DOOR = { x: OPENING.x, y: 251.4, z: (OPENING.z0 + OPENING.z1) / 2 }, TO_TEA: readonly Corner[] = [{ x: 160, y: 250.15, z: -19 }, { x: 171, y: 250.2, z: -2 }, { x: 186, y: 250.2, z: 12.9 }, { x: 193, y: 251.4, z: 11.9 }, { x: 198.9, y: 251.4, z: 11.9 }, DOOR];
/** and up the porters' stair to the platform (five times there and back), out to its south end, and up on to the footbridge */
const TO_FEI: readonly Corner[] = [DOOR, ...[0, 1, 2, 3, 4].flatMap((n) => { const y = 251.4 + n * 5.54; return [{ x: 198, y, z: 11.9 }, { x: 198, y: y + 2.77, z: 17.8 }, { x: 200, y: y + 2.77, z: 17.8 }, { x: 200, y: y + 5.54, z: 11.9 }]; }), { x: 192.5, y: 279.13, z: 11.9 }, { x: 192.5, y: 279.13, z: 16.2 }, { x: 187.5, y: BRIDGE.foot, z: 16.2 }, { x: BRIDGE.x, y: BRIDGE.deck, z: 5.2 }];
/** so far under the wall's foot he has fallen off its yard (m) */
const OFF = -3;

export interface Here { cliff: Cliff; hall: AtDoor; beats: Beats | null; again: boolean; made: Promise<void> | null; comes: boolean }
const all = new WeakMap<Tools, Here>();

/** the beats in their order. `scene`: whose lines may be said */
export function parts(t: Tools, it: Here, /** the one he begins with: the city comes round him there first, in the dark */ from?: string): BeatPart[] {
  const { cliff } = it, cue = (game: Cue['game'], fresh: boolean): Cue => ({ game, place: game, other: () => null, tries: 0, fresh });
  /** on the wall. It stands there from the first of them on, whichever he begins with; the climb says itself whose words come next */
  const stands = async (): Promise<void> => { if (cliff.on) return; await within((async () => { await comesTo(FRONT.at); await makes(it); })()); cliff.stands(true); };
  const wall = (id: string, beat: Beat, o: { step?: string; scene?: string | null } = {}): BeatPart => ({ id, ...(o.step ? { step: o.step } : {}), ...(id === from ? { dark: true as const } : {}), async start(fresh) {
    if (o.scene !== undefined) t.scene(o.scene); const comes = !cliff.on; try { await stands(); } catch (e) { return lost(e); }
    return cliff.at.tells((c) => beat({ ...c, game: cliff.game, place: cliff.game }))(cue(cliff.at.game, fresh || comes));
  } });
  return [
    { id: 'kilos', dark: true, start(fresh) { /* (her words stand on the black while the wall is put up) */
      t.scene(null); return meanwhile(words('wall', ['kilos'])(cue(cliff.game, fresh)) as Playing, stands().then(() => { if (cliff.on) { cliff.game.put('foot'); climbOf(cliff.game).anew(); } }));
    } },
    wall('carried', climbs('carried')), wall('burnt', climbs('burnt')), wall('fair', climbs('fair')),
    wall('alone', (c) => { limps(c.game.him); return climbs('alone')(c); }), wall('view', film('view', view), { step: 'climb', scene: null }),
  ];
}
/** the wall and Yun's own head, made while he is still in the hall */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { await it.cliff.readies(); await head(climbOf(it.cliff.game).yun, 'yun'); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** nobody plays, and it has not begun: she stands there and waits for him */
const waits = (it: Here, yes: boolean): void => { const folk = Folk.of(it.hall.game, () => 0); if (yes) { folk.only('yun'); folk.put('yun', 0, 0, 0); } else folk.only(); };

function plays(t: Tools, it: Here): void {
  const { visit: { quests, file }, game } = t.o; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at;
  /* (the steps before the beat he goes on with are behind him) */ const list = parts(t, it, kept[ID]); for (const p of list.slice(0, Math.max(0, list.findIndex((x) => x.id === kept[ID])))) if (p.step) quests.did(ID, p.step);
  const beats: Beats = new Beats(list, { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { quests.came(ID, step); }, fell: () => game.hero.dead, left: () => !game.hero.dead && it.cliff.on && FRONT.from(game.hero.pos).y < OFF });
  const over = (how: string): void => { it.beats = null; t.scene(null); t.o.hears?.(null); if (how !== 'done') { /* (beaten or fallen he goes on by himself; where the wall did not come he is still in the hall, and Yun waits) */ if (it.cliff.on) it.again = true; else delete kept[AMID]; return; } delete kept[AMID]; it.cliff.stands(false); game.put(ROADSIDE); t.o.soon(); };
  if (t.o.plays(beats.playing, over)) { it.beats = beats; waits(it, false); } else { beats.playing.stop(); return; } kept[AMID] = 'yes';
}
/** he begins, or goes on in the middle of it: the city changes round him in the dark */
function goes(t: Tools, it: Here): void {
  const { o } = t; if (it.beats || it.comes) return; if (!o.covered) { plays(t, it); return; }
  it.comes = true; void o.covered(async () => { await within(makes(it)); plays(t, it); }).catch((e: unknown) => { console.warn('The Rent does not go on:', e); }).finally(() => { it.comes = false; });
}
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], at = WAITS.to(0, .9, .5); let stands = false;
  const offer = { id: 'the rent', at, reach: 3, get word() { return beat() ? 'Go on: The Rent' : 'Go with Yun'; }, press: () => goes(t, it) };
  return {
    says: () => (it.beats ? null : 'Meet Yun by the stair of the Night Market'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : at),
    tick() { if (o.near(WAITS.at, 40)) { if (it.beats) stands = false; else if (!stands && !it.cliff.on) { stands = true; waits(it, true); } void makes(it); } if (it.again && o.calm && !o.game.hero.dead) { it.again = false; goes(t, it); } },
  };
}
/** At the station: Shing on the screens, the soup that is his idea, and Mrs Fong, who has an answer to that. She speaks when he has said it */
function tea(t: Tools): Act {
  const { o, cast } = t, { game } = o, flat = (a: Vec): number => Math.hypot(a.x - game.hero.pos.x, a.z - game.hero.pos.z), level = (): boolean => Math.abs(game.hero.pos.y - TEA.floor) < 3; let here = 0, sips = -1;
  const heard = (): boolean => here > SHING || !!game.said('m2/station', 'soup');
  return {
    /* (while she may be spoken to, the talk is the runner's own) */ get offers() { return heard() ? undefined : () => []; }, says: () => (heard() || here === 0 ? null : 'Hear what the screens say'),
    tick(dt) {
      if (here > 0 || flat(DOOR) < HEARS) { if (here === 0) t.scene('station'); here += dt; } const soup = cast.get('soup');
      if (sips < 0 && heard() && level() && flat(SOUP_AT) < SIPS) { sips = 0; t.cue('soup'); const f = game.fight.fighter; f.hp = f.maxHp; } if (sips >= 0) { sips += dt; soup.st.action = sips < 1.6 ? { name: 'beckon', t: sips } : null; }
    },
    end() { cast.get('soup').st.action = null; t.scene(null); },
  };
}

export const story: Story = {
  untried: true, quest: ID, giver: 'yun', before: act, places: { 'east-station': ROADSIDE.at },
  roles: { fong: { ...FONG, face: 'mrs-fong' }, fei: { ...FEI, face: 'fei' }, soup: SOUP },
  stands: { 'm2/rent': { at: BY_HER, facing: faces(BY_HER, HER) }, 'm2/footbridge': { at: BY_FEI, facing: faces(BY_FEI, FEI_AT) } }, ways: { tea: TO_TEA, footbridge: TO_FEI },
  acts: { climb: act, tea, train: act, king: act, bag: act, 'carried-home': act },
  begin(t) {
    const cliff = new Cliff(t.o.game, (id) => { t.scene(id); }), hall = new AtDoor(t.o.game, WAITS); HANGS.set(cliff.game, { door: FRONT, city: t.o.game, tower: TOWER, dark: DARK, view: VIEW });
    const follows = { draw() { cliff.at.follow(); hall.follow(); }, stop: () => undefined }; t.o.game.extras.add(follows);
    all.set(t, { cliff, hall, beats: null, made: null, comes: false, again: !!t.o.visit.file.mine.get(beatPart).at[AMID] && !!t.o.visit.quests.on(ID) });
  },
  sets({ cast }, step) {
    /* (on the wall and in the hall its people are its own) */ cast.hide('fong', 'fei', 'soup'); if (step !== 'tea' && step !== 'footbridge' && step !== 'train') return;
    cast.put('fong', { ...HER, facing: faces(HER, BY_HER), sits: TEA.seat }); cast.put('soup', { ...SOUP_AT, facing: -PI / 2 - .6 }); if (step !== 'tea') cast.put('fei', { ...FEI_AT, facing: faces(FEI_AT, BY_FEI) });
  },
  end(t) { const it = all.get(t); it?.beats?.playing.stop(); it?.cliff.stop(); if (it) { Folk.of(it.hall.game).stop(); it.hall.stop(); } all.delete(t); },
};
