// The guards of the street and the homes on it, joined up: a home sends for them, they come to its door, and go after him when he is
// off with something. And the other way round: a home that likes him hides him, and what he took goes back when they have him.
import type { Vec } from '../core/hook';
import type { House, Watch } from '../enter/house';
import type { Chase } from './chase';

/** `chase`: asked when it is needed, for a page whose homes are there before its streets */
export function watchOf(chase: () => Chase): Watch {
  return {
    fetch: (door) => chase().fetch(door), off: () => chase().unfetch(), take: (door) => chase().take(door),
    free: (how, here, door, dir, id) => { const c = chase(); if (how === 'after') c.begin('theft', { at: door, dir, of: id, here }); else if (how === 'behind' && here.length) c.behind(here, door); else c.send(here); },
  };
}
/** the home he is in, for Street: hidden, called out, or nobody there to say anything */
export const homeOf = (houses: readonly House[]) => (): { id: string; likes: boolean | null; door: Vec } | null => { const h = houses.find((x) => x.inside); return h ? { id: h.id, likes: h.likes, door: h.door } : null; };
/** what he has on him goes back to whoever saw him take it */
export function giveBack(chase: Chase, houses: readonly House[]): void { chase.on((h) => { if (h.type === 'held') for (const x of houses) if (x.id === h.of || x.memory.taken.some((t) => t.seen)) x.returned(); }); }
