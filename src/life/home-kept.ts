// What stands in his room, by what his save says he has found: each thing he opened is on the shelf as it lay there, each view he looked out over hangs
// on the wall, and each race he has a medal in has it on its hook. Rules only: nothing is drawn here.
import type { V3 } from '../look/parts/shape';
import type { Vec } from '../core/hook';
import { MEDALS, type Medal } from './dash';

/** a find by its name in the save, `<place>.<id>`, or `<place>.view-<id>` for a view */
export interface Kept { place: string; id: string; view: boolean }
export const keptOf = (finds: readonly string[]): Kept[] => finds.flatMap((name) => { const dot = name.indexOf('.'); if (dot < 1) return []; const id = name.slice(dot + 1), view = id.startsWith('view-'); return [{ place: name.slice(0, dot), id: view ? id.slice(5) : id, view }]; });
/** the best medal he has been paid for in each race: `Races.paid` has `<race>.<medal>` */
export function medalsOf(paid: Readonly<Record<string, number>>): { race: string; medal: Medal }[] {
  const best = new Map<string, Medal>(); for (const m of MEDALS) for (const key of Object.keys(paid)) if (key.endsWith(`.${m}`)) best.set(key.slice(0, -m.length - 1), m);
  return [...best].map(([race, medal]) => ({ race, medal }));
}

/** What a room of his has for that (`home` of its Ground). A shelf and a wall are said by their left end as he looks at them, and by the way they face (degrees: 0 looks to +z) */
export interface HomeAt { /** once that mission is done this room is no more, and his things are in that place: whoever wakes up here all the same (he may have stood here last, by his save) is there at once */ moved?: { after: string; to: string }; /** where he stands to look through it all */ look: Vec; word: string; shelf: { at: V3; turn: number; long: number; boards: readonly Board[] }; /** for the pictures of what he has looked out over: its lower left corner */ wall: { at: V3; turn: number; across: number; up: number }; /** for the medals */ hooks: { at: V3; turn: number; many: number } }

/** a thing to be put away: its size (wide, high, deep), and whether another may lie on it */
export interface Thing { size: V3; flat: boolean }
/** a board of the shelf: how high it is, and how much room is over it (m) */
export interface Board { y: number; room: number }
export interface Lies { /** which thing */ n: number; /** from the shelf's left end to its middle, and how high its foot is (m) */ along: number; y: number }
/** So many things on a shelf this long: the high ones first and low down, the others side by side, and flat ones on each other. What finds no room is left out */
export function shelved(all: readonly Thing[], boards: readonly Board[], long: number, gap = 0.05): Lies[] {
  const rows = boards.map((b) => ({ ...b, end: 0, top: null as { along: number; wide: number; y: number; high: number } | null })), out: Lies[] = [];
  const order = all.map((t, n) => ({ t, n })).sort((a, b) => Number(b.t.size[1] > 0.5) - Number(a.t.size[1] > 0.5) || a.n - b.n);
  for (const { t: { size: [wide, high], flat }, n } of order) {
    const on = rows.find((r) => r.top && wide <= r.top.wide * 1.08 && r.top.high + high <= r.room);
    if (on) { const { top } = on; out.push({ n, along: top!.along, y: on.y + top!.high }); on.top = flat ? { ...top!, wide, high: top!.high + high } : null; continue; }
    const r = rows.find((q) => high <= q.room && q.end + wide <= long); if (!r) continue;
    const along = r.end + wide / 2; out.push({ n, along, y: r.y }); r.end += wide + gap; r.top = flat ? { along, wide, y: r.y, high } : null;
  }
  return out;
}
