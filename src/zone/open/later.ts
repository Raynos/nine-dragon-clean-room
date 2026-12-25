// The side stories that wait for the main quest. Whoever has one to give stands at his place all the same and says that it isn't time yet, and the quest log lists it under "Later in the story": so nobody
// who goes his own way thinks that there is nothing here for him. Those he can begin stand under "To be had", with their district. What the story is about is said nowhere. (Those that wait for nothing but his level have nobody there yet, and stand on no list.)
import { SHEETS } from '../../mmo/hud/city-map';
import type { Vec } from '../../core/hook';
import type { Mmo, Quest as Logged } from '../../mmo/state';
import { comes } from '../comes';
import type { Part } from '../open';
import { type Quest, shownLevel, type Step } from '../quest';
import type { Quests } from '../quests';
import { Cast } from '../stories/cast';
import { lies, nearest } from '../stories/lies';
import { Props } from '../stories/props';
import type { Story } from '../stories/story';
import type { When } from '../when';

const files = import.meta.glob<{ story: Story }>('../../one/stories/*/*.ts');
/** m: so near somebody stands there; s between two looks */ const NEAR = 70, EVERY = 0.5;
/** what of the main quest it waits for (his level is none of it) */
export const waitsFor = (w: When | undefined): readonly When[] => (!w ? [] : 'all' in w ? w.all.flatMap(waitsFor) : 'done' in w || 'on' in w || 'past' in w ? [w] : []);
/** it can't be begun yet, for the main quest hasn't come so far */
export const early = (quests: Quests, q: Quest): boolean => q.kind === 'side' && !quests.open(q) && !quests.on(q.id) && !quests.done(q.id) && !quests.late(q.id) && waitsFor(q.opens).some((w) => !quests.holds(w));
/** he has asked for it already */ const asked = (id: string): string => `asked.${id}`;
/** What the quest log lists: those he has asked for, and those he has the level for */
export const listed = (quests: Quests, at: Spots = {}): readonly Logged[] => quests.book.quests.filter((q) => early(quests, q) && (quests.flag(asked(q.id)) || quests.level() >= q.level)).map((q) => entry(q, 'later', 'Not yet. Go on with the main quest first', at[q.id]));
/** And those he has begun whose next part waits for it. ("Goes on later" stood there once, and then nothing told him any more that three of his stories lay behind the main quest) */
export const waiting = (quests: Quests, at: Spots = {}): readonly Logged[] => quests.book.quests.filter((q) => { const step = q.kind === 'side' && quests.on(q.id) && !quests.late(q.id) ? quests.step(q.id) : null; return !!step && !quests.ready(step) && waitsFor(step.waits).some((w) => !quests.holds(w)); }).map((q) => entry(q, 'later', 'Not yet. Go on with the main quest first', at[q.id]));
/** Those he can begin now, wherever in the city they are to be had: with an ! on the map (mmo/hud/city-map.ts). Of what they are about nothing is said */
export const offered = (quests: Quests, at: Spots = {}): readonly Logged[] => quests.offers().filter((q) => q.kind === 'side').map((q) => entry(q, 'new', 'Somebody there has work for you', at[q.id]));
/** the place a step sends him to */ const sends = (s: Step): string => String('at' in s.goal ? s.goal.at : 'to' in s.goal ? s.goal.to : '');
/** A step without words of its own: the last he had name what he has already done, unless they send him to the same place (as in stories/run.ts) */
const lastWords = (quests: Quests, q: Quest, step: Step): string => { const last = q.steps.slice(0, q.steps.indexOf(step)).reverse().find((s) => s.text && quests.past(q.id, s.id)); return !last ? 'Go back to where it began' : sends(step) && sends(step) !== sends(last) ? 'Go to its marker' : last.text; };
/** Those he has begun, for wherever nobody near tells them: a story's own file is only there in its district. (One street under The Goddess Wants Duck it was gone from the log, the tracker and the arrow, though he had chosen it) */
export const begun = (quests: Quests, at: Spots = {}): readonly Logged[] => quests.live().filter(({ quest }) => quest.kind === 'side').map(({ quest: q, step }) => ({ ...entry(q, 'running', step.text || lastWords(quests, q, step), at[`${q.id}.${step.id}`]), away: true as const }));
/** m: what lies in the city lies so near its middle */ const CUBE = 300;
/** where a step of it goes on: the place its goal names, or else where it began, or where he stands in its first talk */
export const goesOn = (story: Story, quest: Quest, step: Step): Vec | null => { const { goal } = step, to = 'to' in goal ? goal.to : 'at' in goal ? goal.at : null, spot = typeof to === 'string' ? story.places[to] : undefined; /* (some keep a place ten kilometres off till he may find it) */ return spot?.y !== undefined && Math.max(Math.abs(spot.x), Math.abs(spot.z)) < CUBE ? { x: spot.x, y: spot.y, z: spot.z } : placeOf(story, quest) ?? Object.values(story.stands ?? {})[0]?.at ?? null; };
/** where whoever has it to give stands, for those that no district's folder tells: by quest */ type Spots = Readonly<Record<string, Vec>>;
/** Whoever gives it stands in the closed room he is in: there it begins, and no more at the door in the street. (On the landing of Three Bows, with her before him, the tracker sent him out again: "Go out first") */
export const inRoom = ({ within, pins }: Pick<Mmo, 'within' | 'pins'>, at: Spots): Spots => { const all = within ? pins.filter((m) => m.kind === 'giver' && at[m.id] && within.holds(m.at)) : []; return all.length ? { ...at, ...Object.fromEntries(all.map((m) => [m.id, { x: m.at.x, y: m.at.y, z: m.at.z }])) } : at; };
/** where a side story begins: its own word for it, its place, or that of its first goal */
export const placeOf = (story: Story, quest: Quest | undefined): Vec | null => {
  if (quest?.kind !== 'side') return null; const { early, starts, places } = story, goal = quest.steps[0]!.goal, first = 'to' in goal ? goal.to : 'at' in goal ? goal.at : null, spot = early?.at ?? starts ?? places[quest.place] ?? (typeof first === 'string' ? places[first] : undefined);
  return spot?.y !== undefined ? { x: spot.x, y: spot.y, z: spot.z } : null;
};
/** m on foot: so near the next side story may lie for the arrow to go on to it by itself (the lead, 24 December 2026) */ export const NEXT = 200;
/** That one may be the next: of his level as the screen shows it. (Its `level` is what it pays by: after Three Bows The Goddess Wants Duck, 35 m off and begun, was left out as level 5, and beside it stood level 1) */
export const fits = (q: Quest, not: string, level: number, aside: readonly string[] = []): boolean => q.kind === 'side' && q.id !== not && shownLevel(q) <= level && !aside.includes(q.id);
/** the nearest of them on foot, if one lies within NEXT. No way is shorter than the straight line, so most are never asked about */
export function nextOf(him: Vec, all: readonly { id: string; at: Vec }[], foot: (a: Vec, b: Vec) => number | null): string | null {
  let best: { id: string; far: number } | null = null;
  for (const [{ id, at }, d] of all.map((x) => [x, Math.hypot(x.at.x - him.x, x.at.y - him.y, x.at.z - him.z)] as const).sort((a, b) => a[1] - b[1])) { if (d > (best?.far ?? NEXT)) break; const far = foot(him, at); if (far !== null && far <= NEXT && far < (best?.far ?? Infinity)) best = { id, far }; }
  return best?.id ?? null;
}
const entry = (q: Quest, state: 'later' | 'new' | 'running', text: string, at?: Vec): Logged => { const id = lies(q.id) ?? (at ? nearest(at) : null), area = id ? SHEETS[id]!.name : undefined; return { id: q.id, name: q.name, kind: 'side', state, level: shownLevel(q), at: at ?? null, ...(area ? { area } : {}), lines: [{ text }] }; };

export default {
  id: 'later', beside: 'whole',
  begin(o) {
    const { quests } = o.visit, city = o.place === 'city', cast = new Cast(o.game), props = new Props(o.game), here: { story: Story; quest: Quest; made: 'no' | 'soon' | 'yes'; on: boolean }[] = [], at: Record<string, Vec> = {}; let wait = 0, over = false, said = '';
    void (async () => {
      for (const [path, get] of Object.entries(files)) {
        if (path.split('/').at(-2) !== o.place) continue; const { story } = await comes(get), quest = quests.book.get(story.quest); if (over) return; /* (only where he really stands. The first of its places lay in another district, and so did the ! on the map) */ const spot = placeOf(story, quest); if (quest && spot) at[quest.id] = spot;
        if (story.early && quest && (story.inside === undefined || story.inside === !!o.inside)) here.push({ story, quest, made: 'no', on: false });
      }
    })().catch((e: unknown) => { console.warn('nobody says that it is too early:', e); });
    const makes = async (x: (typeof here)[number]): Promise<void> => { x.made = 'soon'; const { giver, roles } = x.story; await cast.makes(giver, roles[giver]!, (g) => props.makes(g)); if (!over) x.made = 'yes'; };
    /** He wants to be shown the way to one he can begin: only then is its file asked where that is (they lie in all districts, and nobody needs them all) */ const sought = new Set<string>(), finds = async (id: string | null): Promise<void> => {
      if (!id || at[id] || sought.has(id) || !quests.offers().some((q) => q.id === id)) return; sought.add(id); const get = Object.entries(files).find(([path]) => path.endsWith(`/${id}.ts`))?.[1]; if (!get) return;
      try { const { story } = await comes(get), spot = placeOf(story, quests.book.get(id)); if (spot && !over) at[id] = spot; } catch (e) { sought.delete(id); console.warn(`${id}: nobody says where it begins:`, e); }
    };
    /** the same for those he has begun: where their step goes on */ const goes = async ({ quest, step }: { quest: Quest; step: Step }): Promise<void> => {
      const key = `${quest.id}.${step.id}`; if (sought.has(key)) return; sought.add(key); const get = Object.entries(files).find(([path]) => path.endsWith(`/${quest.id}.ts`))?.[1]; if (!get) return;
      try { const { story } = await comes(get), spot = goesOn(story, quest, step); if (spot && !over) at[key] = spot; } catch (e) { sought.delete(key); console.warn(`${key}: nobody says where it goes on:`, e); }
    };
    /** Where the arrow goes on to after a side story he had chosen: one he can begin or is in the middle of, of his level, that he hasn't turned away from */ let near: ((not: string) => string | null) | null = null;
    if (city) void Promise.all([import('../city/district'), import('../city/road')]).then(([{ CARDS }, { doors, long, road }]) => {
      if (over) return; quests.near = near = (not) => {
        const gates = doors(CARDS, (id) => quests.done(id)), level = quests.level(), runs = quests.live().flatMap(({ quest }) => { const p = o.mmo.quests.find((x) => x.id === quest.id && x.state !== 'new' && !x.rests)?.at; return p ? [{ quest, at: p }] : []; });
        const all = [...quests.offers().flatMap((quest) => (at[quest.id] ? [{ quest, at: at[quest.id]! }] : [])), ...runs].filter(({ quest: q }) => fits(q, not, level, quests.save.aside));
        return nextOf(o.game.hero.pos, all.map((x) => ({ id: x.quest.id, at: x.at })), (a, b) => { const way = road(a, b, CARDS, gates); return way && long(a, way, b); });
      };
    }).catch((e: unknown) => { console.warn('nobody says which side story is next:', e); });
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return; wait = EVERY; const h = o.game.hero.pos;
        for (const x of here) {
          const { at } = x.story.early!, on = early(quests, x.quest) && Math.hypot(at.x - h.x, (at.y ?? h.y) - h.y, at.z - h.z) < NEAR; if (on && x.made === 'no') void makes(x).catch((e: unknown) => { console.warn(`${x.quest.id}: nobody stands there yet`, e); });
          if (x.made !== 'yes' || on === x.on) continue; x.on = on; if (on) cast.put(x.story.giver, at); else cast.hide(x.story.giver);
        }
        o.offers(here.filter((x) => x.on).map((x) => ({ id: `early-${x.quest.id}`, at: cast.get(x.story.giver).pos, reach: 2.3, word: 'Talk', shut: 'Not while they\'re after you', press: () => { quests.raise(asked(x.quest.id)); o.mmo.note({ type: 'say', text: x.story.early!.says }); o.soon(); } })));
        if (city) void finds(quests.save.tracked);
        /* (while he plays one he has chosen the others are asked where they begin, one at a time, so that it is known when this one is over) */ if (city && quests.save.his) { const q = quests.offers().find((x) => x.kind === 'side' && !at[x.id] && !sought.has(x.id)); if (q) void finds(q.id); }
        if (!city) return; /* (what somebody in the district he is in says of his own story stands there already) */ const spots = inRoom(o.mmo, at), told = new Set(o.mmo.quests.flatMap((x) => (x.state === 'running' && !x.away ? [x.id] : []))), left = begun(quests, at).filter((q) => !told.has(q.id)); for (const l of quests.live()) if (left.some((q) => q.id === l.quest.id && !q.at)) void goes(l);
        const all = [...left, ...offered(quests, spots).filter((q) => !o.mmo.quests.some((x) => x.id === q.id && x.lines[0]?.text !== q.lines[0]!.text)), ...waiting(quests, at).filter((q) => !told.has(q.id)), ...listed(quests, at)], is = all.map((q) => q.id + q.state + q.area + q.lines[0]!.text + (q.at ? `${Math.round(q.at.x)} ${Math.round(q.at.y)} ${Math.round(q.at.z)}` : '')).join(); if (is !== said) { said = is; o.mmo.log('later', all); }
      },
      end() { over = true; if (near && quests.near === near) quests.near = null; cast.stop(); props.stop(); if (city) o.mmo.log('later', []); },
    };
  },
} satisfies Part;
