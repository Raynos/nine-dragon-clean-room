// Everything that lies hidden in the whole city, out of the places' own lists: for whoever shows what he has found of it. A place that does not load is
// left out, and the page goes on.
import type { Finds, Hidden, View } from '../zone/finds';
import type { Ground } from '../zone/grounds';

export interface All { /** by its name in the save, `<place>.<id>` */ hidden: Map<string, Hidden>; places: Map<string, { name: string; hidden: number; views: readonly View[] }>; /** by its id in the save: every game with medals, what it is called and how its best result reads (in the save it is a number: seconds, or a share, or how many) */ races: Map<string, { name: string; best?(n: number): string }> }
const secs = (n: number): string => `${n.toFixed(1)} s`;
const zones = import.meta.glob<Ground | undefined>('../districts/*/zone.ts', { import: 'zone' }), lists = import.meta.glob<Finds | undefined>('../districts/*/finds.ts', { import: 'finds' }), cards = import.meta.glob<{ id: string; name: string } | undefined>('../districts/*/card.ts', { import: 'card' });
const lamps = import.meta.glob<readonly { id: string; name: string }[] | undefined>('../districts/*/lamps.ts', { import: 'lamps' });
const others: readonly (() => Promise<Ground>)[] = [async () => (await import('../night/ground')).GROUND, async () => (await import('../one/m3/ground')).free.ground];

export async function hiddenAll(): Promise<All> {
  const out: All = { hidden: new Map(), places: new Map(), races: new Map() };
  const adds = (id: string, name: string, f?: Finds): void => { if (!f || out.places.has(id)) return; out.places.set(id, { name, hidden: f.hidden.length, views: f.views }); for (const h of f.hidden) out.hidden.set(`${id}.${h.id}`, h); };
  const tries = async (f: () => Promise<void>): Promise<void> => { try { await f(); } catch (e) { console.warn('the finds of one place are not known here:', e); } }, ground = (g?: Ground): void => { if (!g) return; adds(g.id, g.name, g.finds); for (const r of g.races ?? []) out.races.set(r.course.id, { name: r.course.name, best: secs }); for (const r of g.rounds ?? []) out.races.set(r.id, { name: r.name, best: secs }); for (const r of g.chases ?? []) out.races.set(r.id, { name: r.name, best: secs }); for (const r of g.breaths ?? []) out.races.set(r.id, { name: r.name }); for (const r of g.hoists ?? []) out.races.set(r.id, { name: r.name, best: (n) => `${n} bowls` }); };
  // (a place whose lamps are others after a mission: his best in both stays his)
  await Promise.all(Object.values(lamps).map((get) => tries(async () => { for (const r of await get() ?? []) out.races.set(r.id, { name: r.name, best: secs }); })));
  await Promise.all([...Object.values(zones).map((get) => tries(async () => ground(await get()))), ...others.map((get) => tries(async () => ground(await get())))]);
  // (a district that keeps its list beside its look, and not in a zone.ts)
  await Promise.all(Object.entries(lists).map(([path, get]) => tries(async () => { const card = await cards[path.replace('finds.ts', 'card.ts')]?.(); if (card) adds(card.id, card.name, await get()); })));
  return out;
}
