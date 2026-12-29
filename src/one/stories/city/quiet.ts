// Quiet, mission 18, in the city: over the bridge to the New Tower's gate, up the hollow inside its ring, past the loud men on floor thirty-one, and Zhen outside the sixth door on floor
// forty; a year ago, on that tower's own top; the next doors; and out on to the bridge again under a black tower with one lit floor in it. The beats are src/one/m18; here is only where they
// are, what each step of the quest is done with, and how he begins and goes on.
//   The landings are closed places at their true height (m18/city.ts). The gate, the bridge and the top are the city's own.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { lit } from '../../../districts/new-tower/foot';
import { Y } from '../../../districts/new-tower/plan';
import { RED_DOOR } from '../../../districts/red-door/doorway';
import type { OneOnOne } from '../../../duel/one';
import type { Hush } from '../../../kit/hush';
import type { Soft } from '../../../kit/soft';
import { Set4 } from '../../../look/hall/build';
import { CARDS } from '../../../zone/city/district';
import type { Lends } from '../../../zone/city/lent';
import { comesTo, lends, power } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { street as people } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { AtDoor, type Doorway } from '../../m3/where';
import { sits } from '../../m6/where';
import { M18, type M18Beat } from '../../m18/beats';
import { AT, GATE_AT, GATE_MARKS, GATE_STANDS, GONE, Landing18, type Landings } from '../../m18/city';
import { climb, lift } from '../../m18/climb';
import { door, folk, gateIs, street } from '../../m18/front';
import { lent } from '../../m18/her';
import { doorTalk, knock, next } from '../../m18/knock';
import { loud, loudTalk } from '../../m18/loud';
import { bottles, edge, softly, tassel } from '../../m18/quiet';
import { cast, thatNight } from '../../m18/that-night';
import { TOP } from '../../m20/where';
import { Lit } from '../../roof/lit';
import { holdRoof } from '../../roof/clear';
import { deck, moves, ROOF, roofOf } from '../../roof/roof';

const ID = 'm18', GATE = 'm18 gate', ROOF_ID = 'm18 top', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm18 amid', /** m: so near he comes before anything is made for it, and so far he walks away from it */ MAKES = 60, AWAY = 75;
type Row = { readonly id: M18Beat; readonly place: (typeof M18)[number]['place']; readonly step?: string };
const ROWS: readonly Row[] = M18, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
const START: Readonly<Record<M18Beat, Beat>> = { door, climb, lift, loud, 'loud-talk': loudTalk, 'door-talk': doorTalk, softly, bottles, edge, tassel, knock, 'that-night': thatNight, next, street };
/** whose lines may be said, from that beat on */
const SCENES: Readonly<Record<M18Beat, string | null>> = { door: null, climb: 'stair', lift: 'stair', loud: null, 'loud-talk': null, 'door-talk': null, softly: 'fight', bottles: 'fight', edge: 'fight', tassel: null, knock: 'knock', 'that-night': null, next: 'next-one', street: null };
/** his sword is in his hand in these, and on his back in all others */ const ARMED: readonly M18Beat[] = ['loud', 'softly', 'bottles', 'edge'];
/** he can't stand there alone: come back to, it begins at that earlier one */ const BACK: Partial<Readonly<Record<M18Beat, M18Beat>>> = { tassel: 'edge', 'that-night': 'knock' };
const { stair } = ROOF, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), EAST = Math.PI / 2;
const ROOF_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(-7.6, 0.02, 4), facing: EAST }, stairhead: { at: V(stair.x1 + 0.3, 0.02, stair.z0 + 0.5), facing: EAST } };
/** the city above the middle line: what goes black by itself at midnight */ const UPPER = CARDS.filter((c) => c.box.min.y >= Y).map((c) => c.id);

/** What a beat goes by, for whoever plays it in a walk by keys (tests/one/m18-keys.ts): `fight` is asked of what is played (beats.ts) */
export interface Rules { readonly door: Doorway; /** the landing's middle, or null before the gate and on the roof */ readonly at: Vec | null; readonly hush?: Hush; readonly weight?: { y: number; up: boolean }; readonly soft?: Soft; readonly word?: boolean; readonly spear?: boolean; readonly one?: OneOnOne }
interface Here { releaseRoof?: () => void; land: Landing18; gate: AtDoor; top: AtDoor; roof: THREE.Object3D[]; burns: Lends[]; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often he was beaten at that beat */ tries: number; lost: string | null; night: boolean; undo(): void }
const all = new WeakMap<Tools, Here>();
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), mark = (at: AtDoor, name: string): Mark => { const m = at.marks[name]!; return { ...m, at: at.door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + at.door.out }; };
const landingOf = (place: Row['place']): Landings | null => (place in AT ? place as Landings : null);

/** `first`: the beat he comes in with, and nothing is to be seen until it is there */
export const parts = (t: Tools, it: Here, first?: string): BeatPart[] => ROWS.map(({ id, step, place }, i): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(id === first || BACK[first as M18Beat] === id || ROWS[i - 1]?.place !== place ? { dark: true as const } : {}), async start(fresh) {
  await makes(it); const { land } = it, on = landingOf(place), at = place === 'roof' ? it.top : it.gate; let anew = fresh;
  if (on) { if (land.at !== on) { anew = true; await comesTo(AT[on]); await land.goes(on); } }
  else { const m = mark(at, place === 'gate' ? 'start' : place === 'roof' ? 'stairhead' : 'out'); if (land.on || fresh || place !== 'gate') { anew = true; await comesTo(m.at); await land.out(m); } }
  shows(it, id); t.scene(SCENES[id]); /* ("Get up. Softly.", at every new try) */ if (it.lost === id && it.tries && SCENES[id] === 'fight') t.o.game.says(`${ID}/fight.softly`); t.o.game.armed = ARMED.includes(id); if (place === 'roof') lent(land.game, it.top.game); else if (on) lent(land.game, land.game);
  const game = on ? land.game : at.game, cue: Cue = { game, place: game, other: () => null, tries: it.lost === id ? it.tries : 0, fresh: anew }; return knows(at.door, on && AT[on], on ? await START[id](cue) : await at.tells(START[id])(cue));
} }));
const knows = (door: Doorway, at: Vec | null, p: Playing): Playing => Object.create(p, { fight: { value: Object.create(p, { door: { value: door }, at: { value: at } }) as Rules } }) as Playing;

async function furnishes(t: Tools, it: Here): Promise<void> {
  await it.land.makes(); let set!: Set4; const own = t.props.add((s) => { set = new Set4(s); deck(set, {}, false); }, TOP.at, TOP.out), { arm, face } = moves({ says: '11:59' }, ROOF_ID); it.top.group.add(arm, ...(face ? [face.mesh] : [])); it.roof.push(own, it.top.group);
  it.burns = set.shape.lamps.map(({ at: [x, y, z], colour, power: p }) => { const q = TOP.to(x, y, z); return { at: [q.x, q.y, q.z], colour, power: p }; }); for (const o of it.roof) o.visible = false;
  lent(it.land.game, it.top.game); cast(it.top.game); lent(it.land.game, it.land.game); folk(it.gate.game); it.gate.group.visible = false; await t.props.readies();
}
const making = new WeakMap<Here, Tools>(), makes = (it: Here): Promise<void> => (it.made ??= furnishes(making.get(it)!, it).catch((e: unknown) => { it.made = null; throw e; }));
/** what of it is there in that beat. null: nothing, and the bridge has its own people and the tower its lights again */
function shows(it: Here, id: M18Beat | null): void {
  const place = id && rowOf(id).place, bridge = place === 'gate' || place === 'gate-night'; it.gate.group.visible = bridge;
  // The landing owns a separate scene for the enclosed floors. Only the world scene
  // contains the close rooftop dressing that the player can see from the stairhead.
  if (place === 'roof') it.releaseRoof ??= holdRoof(making.get(it)!.o.game.scene, 'Quiet');
  else { it.releaseRoof?.(); it.releaseRoof = undefined; }
  for (const o of it.roof) o.visible = place === 'roof'; lends(place === 'roof' ? it.burns : null); if (place !== 'roof') midnight(it, false); if (place !== 'gate-night') lit();
  for (const who of GONE) if (bridge) people.gone.add(who); else people.gone.delete(who);
}
/** the top half of the city, by itself */
function midnight(it: Here, black: boolean): void { if (it.night === black) return; it.night = black; for (const id of UPPER) power(id, !black, 0.4); }

const BEGIN = GATE_AT.to(0, 0.05, 2.2);
function plays(t: Tools, it: Here): void {
  const { visit } = t.o, { quests, file } = visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it, kept[ID] ?? ROWS[0]!.id), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (step) => { ticks(visit, ID, step); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && !it.land.on && !it.land.busy && rowOf(kept[ID]).place !== 'roof' && (gone = far(game.hero.pos, BEGIN) > AWAY) });
  const over = (how: string): void => {
    const was = kept[ID]; it.beats = null; t.scene(null); t.o.hears?.(null); game.armed = true;
    if (how === 'done') { delete kept[AMID]; delete kept[ID]; finishes(visit, ID); shows(it, null); t.o.soon(); return; }
    it.again = !gone; if (gone) { delete kept[AMID]; shows(it, null); } else { it.lost = was ?? null; it.tries++; } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID];
  const offer = { id: 'quiet', at: BEGIN, reach: 2.6, get word() { return beat() ? 'Go on: Quiet' : 'Look at the lock'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? null : 'Go to the New Tower'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : BEGIN),
    tick() { const { hero } = o.game; if (far(hero.pos, BEGIN) < MAKES) void makes(it).catch((e: unknown) => { console.warn('not made beforehand:', e); }); if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } it.land.tick(); },
  };
}

export const story: Story = {
  // (shut: nobody has played it through in the city by keys, and the missions before it are not all there)
  quest: ID, giver: 'zhen', roles: {}, before: act,
  places: { 'red-door-frame': RED_DOOR.to(0, 0.05, 1), 'new-tower-gate': BEGIN }, acts: { forty: act, home: act },
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`);
    const g = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) } as Partial<Game>);
    const gate = new AtDoor(g, GATE_AT, GATE_MARKS, { id: GATE }), top = new AtDoor(g, TOP, ROOF_MARKS, { id: ROOF_ID }); sits(gate.game, g, GATE_AT); gateIs(GATE, GATE_STANDS, { lit: new Lit(), one: null, shows: (floor) => { if (floor === null) lit(); else lit(floor); } });
    const it: Here = { land: new Landing18(t, g), gate, top, roof: [], burns: [], beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), tries: 0, lost: null, night: false, undo: () => { g.extras.delete(follows); } };
    const follows = { draw() { gate.follow(); top.follow(); if (it.roof[0]?.visible) midnight(it, roofOf({ id: ROOF_ID }).upper.power.value < 0.5); }, stop: () => undefined }; g.extras.add(follows); gate.group.visible = top.group.visible = false; making.set(it, t); all.set(t, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; shows(it, null); it.land.stop(); it.gate.stop(); it.top.stop(); for (const o of it.roof) o.removeFromParent(); it.undo(); all.delete(t); },
};
