// What each district has, and what it still lacks of the plan's two lists: "open" and "finished". Counted from its card, zone and
// people as the game reads them, with your open edits. It only reads, and ends with 0 whatever is missing.
//
//   node tools/zone/bar.mjs                  all 24 (5 s of work; up to 30 s on a full machine)
//   node tools/zone/bar.mjs black-streets    one of them, or several
//   --after 12                               as it is after mission 12. Left out: after the last one that players are led to
//   --json                                   the numbers, for another script
// REACH: a district that is open and that nobody can get to. That one is a fault, and tests/zone/bar.test.ts is red as long as it lasts.
//
// The first list is the plan's (docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-open-zone-PLAN.md, "Open"), the second part 3.3 of
// docs/research/v2-for-real/plan/zone.md. What only eyes, keys or a clock can tell is not counted: see NOT below.
// A district that has districts/<id>/share.json is held against src/zone/share.ts for the second list (more: tools/shares.mjs).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { holds } from '../../src/zone/when.ts';

const HOME = join(import.meta.dirname, '../..');
export const NOT = 'Not counted: bare or grey things in view, proper heads, frame time, the save, street trouble, and whether anybody has played it.';
/** each district's head by the name of his files in src/foes/bosses and src/zone/open. The square has none */
const HEADS = { 2: 'luk', 3: 'rail-king', 4: 'kang', 5: 'madam-rain', 6: 'foreman-wu', 7: 'yiu', 8: 'chow', 9: 'shek', 10: 'sung', 11: 'lo', 12: 'fok', 13: 'yip', 14: 'pui', 15: 'lin', 16: 'sze', 17: 'szeto', 18: 'siu', 19: 'yeung', 20: 'mok', 21: 'mak', 22: 'tsui', 23: 'fung', 24: 'tsang' };
/** the square is home: no gangs and no head. The Night Market's gangs and head come at levels 19 to 20 */
const HOMELY = 1, PEACE = new Set([HOMELY, 14]);

/** Of these the plan asks less, as decided on 23 December 2026: so much is enough, and why. It is printed with the district, so that nobody takes it for forgotten.
 *  `head`: this head waits, for what `why` says. Nobody opens one of these without asking the lead: src/zone/open/ holds none of them with neither `closed: true` nor an `open` of its own (tests/zone/bar.test.ts) */
export const AGREED = {
  5: { stories: 0, why: 'no side story is asked. The script gives it none, and none of the others fits' },
  7: { stories: 0, why: 'no side story is asked. The script gives it none; One Tap and Mrs Yiu are there instead' },
  11: { stories: 0, why: 'no side story is asked. The script gives it none, and nobody makes one up' },
  12: { stories: 0, why: 'no side story is asked. The script gives it none. (If one is found for it after all, this line goes)' },
  13: { ways: 1, why: 'one way on foot is enough. The station is a secret, behind the warm wall; its second way, mission 11\'s path, comes with the next join of the city' },
  14: { stories: 0, why: 'no side story is asked. The script gives it none; it gets a small evening happening of its own instead, which is not counted here' },
  21: { head: 'mak', until: 'mission 18', why: 'its head, Mak, waits for mission 18: his place lies behind the tower\'s gate, which that mission opens, and his last line tells how it is got through' },
  23: { head: 'fung', until: 'the ending', ways: 1, stories: 0, why: 'its head, Fung, waits for the ending, which her quarrel gives away. One way on foot is enough, the stair up from the Hanging Village. And no side story is asked: the script gives it none. The Tenth Family plays in a freight yard 350 m below it' },
};
/** A head whose district is not one of the 24: by his own name */
/** @type {Record<string, { until: string, why: string }>} */
export const APART = {};
/** what is missing, from the numbers alone: [for "open", for "finished"] */
export function lacks(d) {
  const less = AGREED[d.number] ?? {}, open = [], end = [], want = (list, has, least, what, many = `${what}s`) => { if (has < least) list.push(least === 1 ? what : `${least - has} ${least - has === 1 ? what : many}`); };
  if (!d.open) open.push('it is shut');
  want(open, d.ways.length, less.ways ?? 2,'way in on foot', 'ways in on foot'); want(open, d.stops, 1, 'travel stop');
  if (!PEACE.has(d.number)) { want(open, d.camps, 2, 'camp'); want(open, d.patrols, 1, 'patrol that walks'); want(open, d.elites + d.rares.length, 1, 'elite or rare'); }
  want(open, d.stories.length, less.stories ?? 1,d.soon.length ? `side story (still shut: ${d.soon.join(', ')})` : 'side story'); want(open, d.jobs, 2, 'contract');
  want(open, d.shops.length, 1, 'shop'); want(open, d.food.length, 1, 'place to eat'); want(open, d.plays.length, 1, d.quiet ? 'thing to do without fighting (it has only contracts)' : 'thing to do without fighting');
  want(open, d.views, 1, 'viewpoint'); want(open, d.finds, 6, 'find'); if (d.hours !== null) want(open, d.hours, 1, 'people who come and go by the hour');
  if (d.share) end.push(...d.share); else {
    if (d.number !== HOMELY) {
      if (d.head !== 'open' && !less.head) end.push({ closed: 'its head: fight written, still shut', rules: 'its head: rules written, not in the city', body: 'its head: a body, no fight here' }[d.head] ?? 'its head');
      want(end, d.camps, 3, 'camp'); end.push('3 camps that take something from the head\'s fight');
    }
    end.push('40 finished rooms', '3 named people with a day of their own', 'the hidden climb', 'the card\'s 8 lines', `districts/${d.id}/share.json, which says all of these`);
  }
  return [open, end];
}
/** Can somebody who is led on as far as mission `last` meet this side story? `quest`: its file in story/quests; `reach`: the mission after which one can get to its place, null: never.
 *  Asked of every moment up to there: between two missions, and in one before its first step and after its last.
 *  `inside`: the missions that are played in the city. No side story waits for another one (`elsewhere` in src/zone/quests.ts): it opens at its level. Left out: all of them are */
const num = (m) => Number(/^m(\d+)$/.exec(m)?.[1] ?? 99);
export function met(quest, reach, last, inside = null) {
  const grown = (m) => !!inside && num(m) < 99 && !inside.includes(m);
  if (reach === null) return false;
  for (let k = reach; k <= last; k++) for (const [on, past] of [[0, 0], [k + 1, 0], [k + 1, k + 1]]) {
    if (on > last) continue; const is = (g) => ({ done: (m) => g(m) || (!grown(m) && num(m) <= k), on: (m) => g(m) || (!grown(m) && num(m) === on), past: (m) => g(m) || (!grown(m) && num(m) <= Math.max(k, past)), chose: () => null, late: () => false, level: () => 20, flag: () => false });
    /* (it opens as if such a mission were over, but it is never too late because of one) */ if (holds(quest.opens, is(grown)) && !(quest.until && quest.until !== 'never' && holds(quest.until, is(() => false)))) return true;
  }
  return false;
}
/** And can he play it to its end? For each way through its choices, the last mission that one of its steps sleeps until: 0 if none does.
 *  `unbuilt`: it comes to a step that nobody has built. (Steps wait for missions done, and hang on choices; anything else would have to be asked here too) */
export function ends(quest) {
  let ways = [{}]; const steps = quest.steps ?? []; for (const x of steps) if (x.goal?.do === 'choose') ways = ways.flatMap((w) => x.goal.options.map((o) => ({ ...w, [x.id]: o.id })));
  return ways.map((w) => { const now = { done: () => false, on: () => true, past: () => false, chose: (_, id) => w[id] ?? null, late: () => false, level: () => 20, flag: () => false }; return { by: Object.values(w).join(' + '), unbuilt: steps.some((x) => x.unbuilt && holds(x.only, now)), waits: Math.max(0, ...steps.filter((x) => x.waits && holds(x.only, now)).map((x) => num(x.waits.done))) }; });
}
/** the last lines: how many side stories there are, how many of them a player can meet, and how many he can finish */
export function tales(stories, last, inside = null) {
  /* (a step that waits for a mission which is not in the city comes at that mission's level, as a story does) */ const comes = (w) => !w.unbuilt && (!!inside || w.waits <= last), why = (w) => (w.unbuilt ? "isn't built yet" : `waits for mission ${w.waits}`);
  const name = (all) => all.map((x) => x.quest.id).join(', ') || 'none', open = stories.filter((x) => x.built && !x.untried), today = open.filter((x) => met(x.quest, x.reach, last, inside)), not = open.filter((x) => !today.includes(x)), shut = stories.filter((x) => x.untried), can = (x) => ends(x.quest).filter(comes), whole = today.filter((x) => can(x).length), half = today.filter((x) => !can(x).length);
  const but = (x) => { const late = ends(x.quest).filter((w) => !comes(w)); return x.quest.id + (late.length ? ` (not with the choice ${late.map((w) => `"${w.by}", which ${why(w)}`).join(', ')})` : ''); };
  return [`Side stories: ${stories.length} written, ${open.length} open to players. ${inside ? `Missions in the city: ${inside.join(', ') || 'none'}. Players` : `Players are led on as far as mission ${last}, and`} can meet ${today.length} of them today; ${whole.length} can be finished today.`,
    `  Can be finished: ${whole.map(but).join(', ') || 'none'}.`, ...(half.length ? [`  Can be met, and stop on the way: ${half.map((x) => `${x.quest.id} (its last part ${why(ends(x.quest).reduce((a, b) => (b.waits < a.waits ? b : a)))})`).join(', ')}.`] : []),
    ...(not.length ? [`  Open, but nobody can meet them yet: ${name(not)}.`] : []), ...(shut.length ? [`  In the game, but still shut (untried): ${name(shut)}.`] : [])].join('\n');
}
/** An open district that nobody can get to. `reach`: the mission after which he first can, by a stop he has been told of or on foot from a place he can get to; null: never */
export const cutOff = (d) => (d.open && !d.reached ? `REACH: nobody can get here${d.reach === null ? ' (no stop that `known` in its chart.json tells of, no open way from a neighbour)' : ` before mission ${d.reach} is done`}` : null);
/** the heads that wait, and for what: not missing */
export const waiting = () => `Heads that wait, as agreed: ${[...Object.values(AGREED).filter((a) => a.head), ...Object.entries(APART).map(([head, a]) => ({ head, ...a }))].map((a) => `${a.head} (until ${a.until})`).join(', ')}.`;
export function sheet(d) {
  const [open, end] = lacks(d), list = (all) => (all.length ? [...new Set(all)].join(', ') : 'none'), n = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
  return [`D${d.number} ${d.name} (${d.id}), ${d.open ? 'open' : 'shut'}`, ...(cutOff(d) ? [`  ${cutOff(d)}`] : []),
    `  there      ${[n(d.camps, 'camp'), n(d.patrols, 'patrol'), n(d.elites, 'gang with an elite', 'gangs with an elite'), n(d.jobs, 'contract'), n(d.views, 'viewpoint'), n(d.finds, 'find')].join(', ')}`,
    `             rares: ${list(d.rares)}; stories: ${list(d.stories)}`, `             shops: ${list(d.shops)}; food: ${list(d.food)}; to do: ${list(d.plays)}`,
    `             on foot to: ${list(d.ways)}${d.later.length ? `; not counted yet: ${d.later.join(', ')}` : ''}`, `             people: ${d.hours === null ? 'its own crowd, not counted' : `${d.people}, ${d.hours} of them by the hour`}; missions begin or end: ${list(d.missions)}`,
    `  for open   ${open.length ? open.join('; ') : 'nothing that can be counted'}`, ...(AGREED[d.number] ? [`  agreed     ${AGREED[d.number].why}`] : []), `  finished   ${end.length ? end.join('; ') : 'nothing that can be counted'}`, ...d.wrong.map((w) => `  !          could not be read, so the lists above say too much: ${w}`)].join('\n');
}

/** The game's files, read by Vite: this runs in its hands, not in Node's, and all of it while it is being loaded. `n`: the last mission he has done, `last`: the last one that players are led to */
const READER = `
const at = (p) => p.split('/').at(-2), byId = (all) => Object.fromEntries(Object.entries(all).map(([p, get]) => [at(p), get]));
const zones = byId(import.meta.glob('/src/districts/*/zone.ts')), peoples = byId(import.meta.glob('/src/districts/*/people.ts')), windows = byId(import.meta.glob('/src/districts/*/windows.ts'));
const charts = byId(import.meta.glob('/src/districts/*/chart.json', { eager: true, import: 'default' })), errands = byId(import.meta.glob('/districts/*/errands.json', { eager: true, import: 'default' })), stories = import.meta.glob('/src/one/stories/*/*.ts'), quests = import.meta.glob('/story/quests/*.json', { eager: true, import: 'default' }), missions = import.meta.glob(['/src/one/m*/zone.ts', '/src/one/m*-zone.ts']);
import { EVERY, settle } from '/src/zone/city/district.ts';
import { locked } from '/src/zone/city/edge.ts';
import { eliteOf } from '/src/zone/grounds.ts';
async function read(n, last, text, bare) {
  const by = (k) => (m) => Number(m.slice(1)) <= k, done = by(n); settle(done); const wrong = {}, tell = (id, e) => { (wrong[id] ??= []).push(String(e?.message ?? e).split('\\n')[0].slice(0, 160)); };
  const cards = EVERY.filter((c) => c.number > 0), whole = (id) => { const c = cards.find((x) => x.id === id); return c ? c.partOf ?? c.id : id; }, of = Object.fromEntries(EVERY.map((c) => [c.id, c])), grounds = {};
  await Promise.allSettled((bare ? [zones] : [zones, peoples, stories, missions]).flatMap((all) => Object.values(all).map((get) => get())));
  for (const c of cards) try {
    if (zones[c.id]) { const m = await zones[c.id](); grounds[c.id] = m.zoneNow?.() ?? m.zone; }
    else if (c.id === 'night-market') grounds[c.id] = (await import('/src/night/ground.ts')).GROUND;
    else if (c.id === 'dragon-gate') {
      // (its zone stands inside its look, which cannot be loaded without a screen: the lists from their files, the rest from its words)
      const said = (re) => [...text.matchAll(re)].map((m) => m[1]); grounds[c.id] = { camps: [], rares: [], jobs: (await import('/src/districts/dragon-gate/work.ts')).jobs, finds: (await import('/src/districts/dragon-gate/finds.ts')).finds,
        keepers: said(/keepers: \\[([^\\]]*)\\]/g).flatMap((s) => s.split(/[', ]+/).filter(Boolean)), tables: said(/game: '(\\w+)'/g).map((game) => ({ game })), ways: said(/\\bto: '([\\w-]+)'/g).map((to) => ({ to })) };
    }
  } catch (e) { tell(whole(c.id), e); }
  // on foot: the ways that are open on both sides, what a card says it runs on into (joins), and a part without gates whose ground runs into its neighbour's. Two gates to the same neighbour are
  // two ways when they lie more than APART metres from one another on the same side, as Sparrow Town's at 104 and at 67 do
  const APART = 30, ONLY = / [(][^)]*[)]$/;
  const walks = (done) => {
  const joins = {}, gates = {}, join = (a, b, how = '', at = null) => {
    const x = whole(a), y = whole(b); if (x === y) return; const had = gates[x + ' ' + y] ??= []; /* (the gates of one side: a long bridge has one at each end) */ if (at && !had.some((q) => Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) < APART)) had.push(at);
    for (const h of at && had.length > 1 ? [how, ' (' + had.length + ' gates)'] : [how]) { (joins[x] ??= {})[y + h] = 1; (joins[y] ??= {})[x + h] = 1; } };
  const boxes = (c) => c.walk ?? [c.box], meet = (a, b) => boxes(a).some((p) => boxes(b).some((q) => ['x', 'y', 'z'].every((k) => Math.min(p.max[k], q.max[k]) - Math.max(p.min[k], q.min[k]) > .3)));
  const ends = EVERY.filter((c) => c.open); // (the ground of a side story too, though it is no district)
  for (const c of ends) {
    for (const w of c.ways ?? []) if (of[w.to]?.open && !locked(w, done) && !(of[w.to].ways ?? []).some((q) => q.to === c.id && locked(q, done))) join(c.id, w.to, '', w.at);
    for (const w of c.joins ?? []) if (of[w.to]?.open) join(c.id, w.to);
    for (const w of grounds[c.id]?.ways ?? []) if (of[w.to]?.open && w.to !== c.id) join(c.id, w.to, ' (a door)');
    if (c.ways && !c.ways.length) for (const q of ends) if (q !== c && meet(c, q)) join(c.id, q.id);
  }
  return joins; };
  // Who can be got to in every state: he begins on the square, and travels to each open stop (city-chart.ts)
  const stopsOf = (c) => [...Object.keys(c.stops ?? {})], reach = {}; let now;
  for (let k = 0; k <= 20; k++) {
    settle(by(k)); const joins = walks(by(k)), there = new Set(['dragon-gate', ...cards.filter((c) => c.open && stopsOf(c).length).map((c) => whole(c.id))]);
    for (const a of there) for (const b of Object.keys(joins[a] ?? {})) there.add(b.replace(ONLY, ''));
    for (const a of there) reach[a] ??= k; if (k === n) now = there;
  }
  // (a way that a mission opens counts once players are led to that mission, whatever state is asked for; until then it is named beside the others)
  settle(done); const free = by(Math.min(n, last)), joins = walks(free), later = {};
  for (const c of cards.filter((x) => x.open)) for (const w of c.ways ?? []) if (locked(w, free) && of[w.to]?.open) for (const [a, b] of [[whole(c.id), whole(w.to)], [whole(w.to), whole(c.id)]]) if (a !== b && !joins[a]?.[b]) (later[a] ??= {})[b + ' (after mission ' + w.until.slice(1) + ')'] = 1;
  const told = {}, soon = {}, count = {}, tales = Object.values(quests).filter((q) => q.kind === 'side').map((quest) => ({ quest: { id: quest.id, opens: quest.opens, until: quest.until, steps: quest.steps.map(({ id, goal, only, waits, unbuilt }) => ({ id, goal, only, waits, unbuilt })) }, built: false, untried: false, reach: null }));
  if (!bare) for (const [p, get] of Object.entries(stories)) try { const { story: s } = await get(), tale = tales.find((x) => x.quest.id === s.quest); if (tale) Object.assign(tale, { built: true, untried: !!s.untried, reach: reach[/* (a story of the whole city begins on the first square: it has no district of its own, and was told as if nobody could get to it) */ at(p) === 'city' ? 'dragon-gate' : whole(at(p))] ?? null }); ((s.untried ? soon : told)[whole(at(p))] ??= []).push(s.quest); } catch (e) { tell(whole(at(p)), e); }
  if (!bare) for (const [p, get] of Object.entries(missions)) try { const { zone: z } = await get(), m = /m\\d+/.exec(p)[0]; for (const [how, q] of [['begins', z.begins], ['ends', z.ends]]) if (q) { const spot = q.at ?? q.spot, id = whole(q.place === 'city' ? spot.split('/')[0] : q.place); (count[id] ??= []).push(m + ' ' + how); } } catch (e) { tell('missions', e); }
  const out = [];
  for (const c of cards.filter((x) => !x.partOf)) {
    const parts = cards.filter((x) => whole(x.id) === c.id), use = c.open ? parts.filter((x) => x.open) : parts, d = { id: c.id, number: c.number, name: c.name, open: !!c.open, reach: reach[c.id] ?? null, reached: now.has(c.id), stops: 0, camps: 0, patrols: 0, elites: 0, rares: [], jobs: 0, quiet: 0, stories: told[c.id] ?? [], soon: soon[c.id] ?? [], shops: [], food: [], plays: [], views: 0, finds: 0, ways: Object.keys(joins[c.id] ?? {}).filter((w, _, all) => of[w.replace(' (a door)', '')]?.number !== 0 && !all.some((q) => w === q + ' (a door)')).sort(), later: Object.keys(later[c.id] ?? {}).sort(), people: 0, hours: 0, missions: count[c.id] ?? [], marks: [], wrong: wrong[c.id] ?? [] };
    for (const x of use) {
      const z = grounds[x.id], names = new Set([...Object.keys(x.spots), ...Object.keys(z?.spots ?? {})]), has = (i, always) => names.has(i) && (always || names.has(i + '-keeper') || (z.keepers ?? []).includes(i));
      d.stops += stopsOf(x).length; d.marks.push(...names); if (windows[x.id]) d.plays.push('windows'); if (errands[x.id]?.length) d.plays.push('errand');
      if (z) {
        /* (one whose walk goes nowhere is a gang that stands, and only notices him late) */ const goes = (q) => !!q.walks && Math.hypot(q.walks.by.x, q.walks.by.y, q.walks.by.z) > 1; d.camps += z.camps.filter((q) => !goes(q)).length; d.patrols += z.camps.filter(goes).length; d.elites += z.camps.filter((q) => q.bands.flat().some(eliteOf)).length;
        d.rares.push(...z.rares.map((r) => r.name)); if (names.has('conductor')) d.rares.push('The Conductor'); d.jobs += z.jobs.length; d.quiet += z.jobs.filter((j) => j.work || j.deed).length;
        d.views += z.finds?.views?.length ?? 0; d.finds += z.finds?.hidden?.length ?? 0;
        d.shops.push(...['smith', 'trader', 'bench', 'tailor'].filter((i) => has(i, i === 'smith'))); d.food.push(...['cook', 'noodles', 'tea'].filter((i) => has(i, i === 'cook')));
        d.plays.push(...(z.races ?? []).map(() => 'race'), ...(z.rounds ?? []).map(() => 'rivets'), ...(z.breaths ?? []).map(() => 'breathing'), ...(z.lamps ?? []).map(() => 'lamps'), ...(z.sorting ?? []).map(() => 'sorting'), ...(z.chases ?? []).map(() => 'rival'), ...(z.hoists ?? []).map(() => 'bowls'), ...(z.arena ? ['arena'] : []), ...(z.tables ?? []).map((t) => t.game), ...(z.levers ?? []).map((l) => l.id), ...(names.has('radio-set') ? ['radio'] : []), ...(names.has('coil-hook') ? ['coil'] : []));
      }
      if (!bare) try { const p = (await peoples[x.id]?.())?.people; if (p) { const all = [...p.stands, ...p.rounds]; d.people += all.length; d.hours += all.filter((q) => q.hours).length; } else if (c.id === 'night-market') d.hours = null; } catch (e) { d.wrong.push('people: ' + String(e?.message ?? e).slice(0, 140)); }
    }
    out.push(d);
  }
  return { cards: out.sort((a, b) => a.number - b.number), wrong: wrong.missions ?? [], tales };
}`;

/** `bare`: only what stands on the cards, charts and zones, in half the time */
export async function count(asked, bare = false) {
  const { runnerImport } = await import('vite'), has = (path) => existsSync(join(HOME, path)), text = (path) => (has(path) ? readFileSync(join(HOME, path), 'utf8') : '');
  const seen = /\bSEEN\b[^=]*=\s*\[([^\]]*)\]/.exec(text('pages/one/missions.ts'))?.[1].match(/\d+/g); if (!seen) throw new Error('pages/one/missions.ts no longer says in SEEN how far players are led'); const inside = /\bINSIDE\b[^=]*=\s*\[([^\]]*)\]/.exec(text('pages/one/missions.ts'))?.[1].match(/m\d+/g) ?? [], /* (a mission in the city leads him on as well: 23 December it still counted as far as 6 when 13 stood there) */ last = Math.max(...seen.map(Number), ...inside.map((m) => Number(m.slice(1)))), after = asked ?? last;
  const mine = { name: 'bar', enforce: 'pre', /* (some of a story's files bring a style sheet, which only a page can read) */ resolveId: (id) => (id === 'virtual:bar' ? '\0bar.js' : /\.css(\?|$)/.test(id) ? '\0none.js' : undefined), load: (id) => (id === '\0none.js' ? 'export default "";' : id === '\0bar.js' ? `${READER}\nexport const answer = await read(${Number(after)}, ${last}, ${JSON.stringify(text('src/districts/dragon-gate/look.ts'))}, ${!!bare});` : undefined) };
  const { module } = await runnerImport('virtual:bar', { root: HOME, configFile: false, logLevel: 'silent', plugins: [mine] }), { cards, wrong, tales: stories } = module.answer;
  let share = null;
  for (const d of cards) {
    // a play that is a part of its own and asks for this district by name (src/zone/open/props.ts)
    if (text('src/zone/open/props.ts').includes(`'${d.id}'`)) d.plays.push('balsa or oak');
    const head = HEADS[d.number], part = text(`src/zone/open/${head}.ts`); d.head = !head ? null : part && !/\bclosed: true\b/.test(part) && d.marks.includes(head) ? 'open' : part ? 'closed' : has(`src/foes/bosses/${head}.ts`) ? 'rules' : has(`src/foes/bosses/${head}-body.ts`) ? 'body' : 'none'; delete d.marks;
    if (has(`districts/${d.id}/share.json`)) { share ??= { ...await import('../shares.mjs'), ...await import('../../src/zone/share.ts') }; const { shares, known } = await share.look(), s = shares.find((x) => x.id === d.id); if (s) d.share = Object.values(share.missing(s, known)).flat(); }
  }
  return { cards, wrong, after, stories, last, inside };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { json: { type: 'boolean' }, after: { type: 'string' } } }), { cards, wrong, after, stories, last, inside } = await count(values.after && Number(values.after)), strange = positionals.filter((id) => !cards.some((d) => d.id === id));
  const some = cards.filter((d) => !positionals.length || positionals.includes(d.id));
  if (values.json) console.log(JSON.stringify(some, null, 1)); else {
    if (some.length) console.log(`After mission ${after}, with the open edits of this folder.\n\n${some.map(sheet).join('\n\n')}\n\n${NOT}`);
    if (some.length > 1) console.log(`Open, and nobody can get there: ${some.filter(cutOff).map((d) => (d.reach === null ? d.name : `${d.name} (before mission ${d.reach})`)).join(', ') || 'none'}.`);
    if (some.length > 1) console.log(`Nothing countable missing for "open": ${some.filter((d) => !lacks(d)[0].length).map((d) => d.name).join(', ') || 'none'}.`);
    if (some.length > 1) console.log(waiting());
    if (some.length > 1) console.log(tales(stories, last, inside));
    for (const w of wrong) console.log(`! missions: ${w}`);
  }
  if (strange.length) console.error(`No district is called ${strange.join(', ')}. There are: ${cards.map((d) => d.id).join(', ')}`);
  process.exit(0);
}
