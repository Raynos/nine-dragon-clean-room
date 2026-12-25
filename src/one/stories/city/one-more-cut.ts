// One More Cut, mission 6, in the city: home to the red door, up the theatre's front against Yun, supper at the foot of its steps, and Zhen in the brick doorway on its roof, over the
// only stair, while the house cracks. Then down through it as it falls, up the theatre's aisle with a child on each arm, and out on to what is left of the terrace. The beats are
// src/one/m6; here is only where they are, what each step of the quest is done with, and how he begins and goes on.
//   The theatre stands until he is out of it: the roof and the scaffold are put on it for the mission (m6/top.ts), the falling house and the aisle are two closed places (m6/inner.ts),
//   and in the dark after them the district is what the mission leaves of it, without a load (`anew`), so that he comes out before the heap itself.
import * as THREE from 'three/webgpu';
import { film } from '../../../../pages/one/film';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { RED_DOOR } from '../../../districts/red-door/doorway';
import type { House } from '../../../kit/bouts/house';
import type { Step } from '../../../kit/bouts/stands';
import type { Theatre } from '../../../kit/rooms/seats';
import { laid } from '../../../look/terrace/furnish';
import { door as leaf, DOORWAY } from '../../../look/terrace/leaves';
import { MARKS as TERRACE, supperThings } from '../../../look/terrace/terrace';
import beatPart from '../../../zone/parts/beat';
import { anew, comesTo } from '../../../zone/city/now';
import type { Visit } from '../../../zone/visit';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { AtDoor } from '../../m3/where';
import { SAVED_THERE } from '../../m6/after';
import { M6, type M6Beat } from '../../m6/beats';
import { Cast } from '../../m6/cast';
import { c7 } from '../../m6/drop';
import { Fall, fall, type FallBeat } from '../../m6/fall';
import { herBody } from '../../m6/her';
import { type Inner, theAisle, theHouse } from '../../m6/inner';
import { Laden } from '../../m6/laden';
import { cart, exchange, free, Roof } from '../../m6/roof';
import { c8 } from '../../m6/shutter';
import { Top } from '../../m6/top';
import { door, hand, hisPlay, hoist, lastScene, out, race, supper, wall } from '../../m6/way';
import { FALL_AT, HEAP_AT, HEAP_MARKS, ROOF_AT, ROOF_MARKS, sits } from '../../m6/where';

const ID = 'm6', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm6 amid', /** m: so far from the red door he has walked away */ AWAY = 85, /** m: so near he comes before anybody is made for it */ MAKES = 60;
type Where = (typeof M6)[number]['place'];
type Row = { readonly id: M6Beat; readonly place: Where; readonly step?: string };
const ROWS: readonly Row[] = M6, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[nth(id)] ?? ROWS[0]!;
const START: Readonly<Record<M6Beat, Beat>> = {
  door, race, platform: hoist, 'last-scene': film('last-scene', lastScene), 'his-play': hisPlay, supper, wall, exchange, free, cart, c7: film('c7', c7),
  'open-room': fall('open-room'), well: fall('well'), corridor: fall('corridor'), 'one-stair': fall('one-stair'), 'old-floors': fall('old-floors'), theatre: out, c8: film('c8', c8), 'another-hand': hand,
};
/** whose lines may be said, from that beat on */ const SCENES: Partial<Readonly<Record<M6Beat, string | null>>> = { door: null, race: 'way-up', 'last-scene': null, exchange: 'stair-head', c7: null, 'open-room': 'fall', 'old-floors': null, theatre: null, c8: null, 'another-hand': null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M6Beat[] = ['last-scene', 'his-play', 'open-room', 'theatre', 'another-hand'];
/** come back to, it begins at that earlier one */ const BACK: Partial<Readonly<Record<M6Beat, M6Beat>>> = { 'last-scene': 'platform', c7: 'cart', c8: 'theatre' };

interface Here {
  terrace: Game; roof: AtDoor; heap: AtDoor; top: Top; house: Promise<Inner> | null; aisle: Promise<Inner & { at: AtDoor }> | null; /** those two, once they are there */ rooms: Inner[]; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often he was beaten at that beat */ tries: number; lost: string | null;
  table: { group: THREE.Group; bowls: THREE.Group[]; draw(secs: number): void; show(how: string): void } | null; open: THREE.Object3D | null; saved: THREE.Group; over: boolean; undo(): void;
}
const all = new WeakMap<Tools, Here>();
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** the red leaves, open or as they hang */ const opens = (it: Here, yes: boolean): void => { if (!it.open || it.open.visible === yes) return; it.terrace.show('door', 'gone'); it.terrace.show('new door', yes ? 'none' : '1'); it.open.visible = yes; };
/** the city's border does not fetch him while he is up there */
const aboard = (it: Here, yes: boolean): void => { it.terrace.aboard = yes ? () => true : null; };

/** Of the two closed places the one he needs next is made while he still plays elsewhere: what stops the picture for a moment stops it there */
const theirs = (t: Tools, it: Here): Promise<Inner> => (it.house ??= theHouse(t, it.terrace).then((h) => { if (it.over) h.stop(); else it.rooms.push(h); return h; }));
const steel = (t: Tools, it: Here): Promise<Inner & { at: AtDoor }> => (it.aisle ??= theAisle(t, it.terrace).then((h) => { if (it.over) h.stop(); else it.rooms.push(h); return h; }));

/** What a beat goes by, for whoever plays it in a walk by keys (tests/one/m6-keys.ts): `fight` is asked of what is played (beats.ts) */
export interface Rules { readonly roof: Roof | null; readonly step: Step | null; readonly house: House | null; readonly theatre: Theatre | null; readonly hero: Game['hero'] | null }
const knows = async (id: M6Beat, game: Game, is: Playing | Promise<Playing>): Promise<Playing> => {
  const p = await is, rules: Rules = { get roof() { return id === 'free' || id === 'cart' ? Roof.of(game, false) : null; }, get step() { return (p as { step?: Step | null }).step ?? null; }, get house() { return rowOf(id).place === 'fall' ? Fall.of(game, id as FallBeat, false).house : null; }, get theatre() { return (p as { theatre?: Theatre }).theatre ?? null; }, hero: rowOf(id).place === 'theatre' ? game.hero : null };
  return Object.create(p, { fight: { get: () => rules } }) as Playing;
};

/** the beats in their order */
export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: it.lost === id ? it.tries : 0, fresh }), beat = START[id];
  if (place === 'fall') {
    const h = await theirs(t, it), { game } = h; if (!h.room.on) { Laden.of(game)?.stop(); Laden.ready(game, ['peng', 'lok', 'sister']); await new Promise<void>((yes) => { h.room.moves({ at: { x: FALL_AT.x + 1, y: FALL_AT.y + 50.05, z: FALL_AT.z }, facing: -Math.PI / 2 }, yes); }); aboard(it, false); it.top.stands(false); it.table?.show('none'); opens(it, false); }
    if (id === 'corridor') void steel(t, it); return knows(id, game, beat(cue(game)));
  }
  if (place === 'theatre') {
    const h = await steel(t, it), m = h.at.marks.start!; if (!h.room.on) { for (const r of it.rooms) Laden.of(r.game)?.stop(); Laden.ready(h.game, ['lok', 'sister']); await Cast.of(h.game).peopled(['kang']); await new Promise<void>((yes) => { h.room.moves({ at: h.at.door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + h.at.door.out }, yes); }); }
    return h.at.tells((c) => knows(id, h.game, beat({ ...c, game: h.game, place: h.game })))(cue(h.game));
  }
  // (he comes out of the dark before the heap: until then the theatre has stood there all the while)
  if (place === 'street') { it.top.stands(false); await anew(ID); const m = HEAP_MARKS.start!, at = { at: HEAP_AT.to(m.at.x, m.at.y, m.at.z), facing: m.facing + HEAP_AT.out }, r = it.rooms.find((x) => x.room.on); for (const x of it.rooms) Laden.of(x.game)?.stop(); await comesTo(at.at); if (r) await new Promise<void>((yes) => { r.room.leaves(at, yes); }); it.saved.visible = true; return it.heap.tells(beat)(cue(it.heap.game)); }
  { const r = it.rooms.find((x) => x.room.on); if (r) { await comesTo(RED_DOOR.at); await new Promise<void>((yes) => { r.room.leaves(TERRACE.start!, yes); }); } }
  /* (as in missions 3 and 4: before Red Door stands nobody hears that its leaves are open) */ if (nth(id) <= nth('supper')) await comesTo(RED_DOOR.at);
  it.top.stands(true); opens(it, nth(id) <= nth('supper')); it.table?.show(nth(id) >= nth('his-play') ? 'out' : 'none'); aboard(it, place === 'block');
  if (id === 'exchange') void theirs(t, it).catch(() => undefined);
  return place === 'terrace' ? beat(cue(it.terrace)) : it.roof.tells((c) => knows(id, it.roof.game, beat(c)))(cue(it.roof.game));
} }));

/** That step is done. Whoever has to be beaten is counted among the beaten, and what has to be counted stands on his counter */
export function ticks(visit: Visit, step: string): void {
  const { quests } = visit, s = quests.step(ID); if (s?.id !== step) return; const { goal } = s as { goal: { do: string; foes?: unknown; line?: string; to?: number } };
  if (goal.do === 'beat' && typeof goal.foes === 'string') visit.beatCamp(goal.foes); if (goal.do === 'count' && goal.line) visit.counter.move({ line: goal.line, to: goal.to ?? 0 }); quests.came(ID, step);
}
/** what is left of its steps, one after the other: he has played it to its end, wherever he came in */
export function finishes(visit: Visit): void { const { quests } = visit; for (let s = quests.step(ID); s && quests.on(ID); s = quests.step(ID)) { ticks(visit, s.id); if (quests.step(ID)?.id === s.id) { console.warn(`One More Cut is over, and its step ${s.id} can't be done`); return; } } }

/** Everybody and everything of the terrace and the roof, made while he is still on his way there */
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= (async () => {
  const s = await supperThings(), bowls = s.bowls.map((b) => { const g = t.props.add((x) => { Object.assign(x, b.shape); }); g.matrixAutoUpdate = false; g.visible = true; return g; }); it.terrace.scene.add(s.group);
  it.table = { group: s.group, bowls, show: (how) => { s.show(how); }, draw(secs) { s.bowls.forEach((b, i) => { b.at(secs, bowls[i]!.matrix); bowls[i]!.matrixWorldNeedsUpdate = true; }); } }; it.table.draw(0);
  it.open = t.props.add((x) => { const w = DOORWAY.half - 0.03; for (const a of [-1, 1]) x.at([a * w, 0, -0.06], -a * 84, () => { x.at([-a * w, 0, 0], 0, () => { leaf(false, x, [a]); }); }); }, RED_DOOR.at, RED_DOOR.out);
  await it.top.readies(); it.saved.add(...await laid(SAVED_THERE)); await Cast.of(it.terrace).peopled(['kang', 'yun', 'fei']); await Cast.of(it.roof.game).peopled(['yun', 'ho']);
  if (typeof document !== 'undefined') { it.terrace.zhen ??= await herBody(); it.terrace.light.edge?.on(it.terrace.zhen.group); } await t.props.readies();
})().catch((e: unknown) => { console.warn('not made beforehand:', e); }));

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o; let away = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, step); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && !it.rooms.some(({ room }) => room.on || room.busy) && (away = far(game.hero.pos, RED_DOOR.to(0, 25, 0)) > AWAY) });
  const over = (how: string): void => {
    const was = kept[ID]; it.beats = null; t.scene(null); t.o.hears?.(null); aboard(it, false);
    if (how !== 'done') { it.again = !away; if (!away) { it.lost = was ?? null; it.tries++; } else { delete kept[AMID]; rests(it); t.o.soon(); } return; }
    delete kept[ID]; delete kept[AMID]; finishes(t.o.visit); rests(it); t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** nothing of the mission stands about while it isn't played */
function rests(it: Here): void { it.top.stands(false); it.table?.show('none'); opens(it, false); it.saved.visible = false; for (const r of it.rooms) Laden.of(r.game)?.stop(); it.terrace.zhen?.group.removeFromParent(); }

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], STEPS: Vec = TERRACE.door!.at, HEAP = HEAP_AT.to(12.8, 0.05, 17.2), where = (): Vec => (rowOf(beat()).place === 'street' ? HEAP : STEPS);
  const offer = { id: 'one more cut', get at() { return where(); }, reach: 2.6, get word() { return beat() ? 'Go on: One More Cut' : 'Knock'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? null : beat() ? 'Go back to the red door' : 'Go home to the red door'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : where()),
    tick() {
      if (far(o.game.hero.pos, STEPS) < MAKES) void makes(t, it); if (it.again && o.calm && !o.game.hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } for (const { room } of it.rooms) room.tick();
    },
  };
}

export const story: Story = {
  // (shut until every beat has been played through in the city by real keys)
  quest: ID, giver: 'kang', roles: {}, before: act,
  /* (his steps are over with a beat, and not for whoever strolls by there: so what is only gone to lies over his head) */ places: { 'red-door-steps': RED_DOOR.to(0, 0.05, 1), 'kang-red-door': RED_DOOR.to(0, 0.05, 1), 'theatre-roof': ROOF_AT.to(0, 14, 4), 'steps-table': TERRACE.middle!.at, 'roof-stair-head': ROOF_AT.to(0, 14, 0), 'zhen-in-the-dust': HEAP_AT.to(18, 0.05, 15.2), 'stage-platform': ROOF_AT.to(-8.6, 14, 5.6) },
  acts: Object.fromEntries(ROWS.flatMap((r) => (r.step ? [[r.step, act]] : []))),
  // (their ground is his way up, his table, and where it all comes down)
  rests: ['red-door.tower', 'red-door.lane', 'red-door.patrol'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */
      g = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option), enter: (id: string | null) => { t.scene(id); } } as Partial<Game>);
    const terrace: Game = as(g, { id: 'terrace', marks: { ...g.marks, ...TERRACE }, put: (m: string | Mark) => { g.put(typeof m === 'string' ? TERRACE[m] ?? m : m); }, show: (name: string, how: string) => { if (name !== 'supper') return g.show(name, how); all.get(t)?.table?.show(how); return true; } });
    const roof = new AtDoor(terrace, ROOF_AT, ROOF_MARKS, { id: 'block' }), heap = new AtDoor(terrace, HEAP_AT, HEAP_MARKS, { id: 'street' }), saved = new THREE.Group(); sits(roof.game, terrace, ROOF_AT); sits(heap.game, terrace, HEAP_AT); saved.visible = false; heap.group.add(saved);
    const top = new Top(t, terrace, roof.game); let secs = 0; const follows = { draw(dt: number) { secs += dt; roof.follow(); heap.follow(); const it = all.get(t); it?.table?.draw(secs); for (const r of it?.rooms ?? []) r.draw(dt); }, stop: () => undefined }; g.extras.add(follows); const { quests, file } = visit;
    all.set(t, { terrace, roof, heap, top, house: null, aisle: null, rooms: [], beats: null, made: null, again: !!file.mine.get(beatPart).at[AMID] && !!quests.on(ID), tries: 0, lost: null, table: null, open: null, saved, over: false, undo: () => { g.extras.delete(follows); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; it.over = true; aboard(it, false); rests(it); it.top.stop(); for (const r of it.rooms) { Cast.of(r.game).stop(); r.stop(); } for (const at of [it.roof, it.heap]) { Cast.of(at.game).stop(); at.stop(); } Cast.of(it.terrace).stop(); it.table?.group.removeFromParent(); it.undo(); all.delete(t); },
};
