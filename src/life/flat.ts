// His own flats, and what stands in them: everything he found, each thing in one place, where it was put. What there is to buy is
// data (story/flats/), and so is what a find looks like at home (story/finds/, a file for each share).
import type { Earner } from '../zone/earn';
import type { Homes } from '../zone/parts/homes';
import type { Won } from '../zone/parts/won';

export type On = 'wall' | 'shelf' | 'floor';
/** `at`: metres from the middle of its floor; `turn`: degrees, 0 looks to +z. `room`: the most it holds, across, up and deep */
export interface Place { id: string; on: On; at: readonly [number, number, number]; turn: number; room: readonly [number, number, number] }
export interface Flat { id: string; name: string; price: number; says: string; size: readonly [wide: number, deep: number, high: number]; places: readonly Place[] }
/** as it is written: `n` places in a row, each `step` further on */
type Row = Place & { n?: number; step?: readonly [number, number, number] };
const rows = (all: readonly Row[]): Place[] => all.flatMap(({ n = 1, step = [0, 0, 0], ...p }) => Array.from({ length: n }, (_, i) => ({ ...p, id: n > 1 ? `${p.id}-${i + 1}` : p.id, at: [p.at[0] + step[0] * i, p.at[1] + step[1] * i, p.at[2] + step[2] * i] as const })));
export interface Find { name: string; says: string; on: On; size: readonly [number, number, number]; shape: 'card' | 'box' | 'ball' | 'rod' | 'cone'; hue: string }

const flats = import.meta.glob<Omit<Flat, 'places'> & { places: readonly Row[] }>('../../story/flats/*.json', { eager: true, import: 'default' });
/** the cheapest first */
export const FLATS: readonly Flat[] = Object.values(flats).map((f) => ({ ...f, places: rows(f.places) })).sort((a, b) => a.price - b.price);
const finds = import.meta.glob<Record<string, Find>>('../../story/finds/*.json', { eager: true, import: 'default' });
export const FINDS: Readonly<Record<string, Find>> = Object.assign({}, ...Object.values(finds));
/** where things are that he put out of sight, or that have no room */
export const CHEST = 'chest';
const fits = (f: Find, p: Place): boolean => f.on === p.on && f.size.every((s, i) => s <= p.room[i] + 1e-6);

export class Home {
  constructor(private readonly homes: Homes, private readonly won: Won, private readonly all: readonly Flat[] = FLATS, private readonly looks: Readonly<Record<string, Find>> = FINDS) {}
  owns(flat: string): boolean { return this.homes.own.includes(flat); }
  buy(flat: string, earner: Earner): boolean {
    const f = this.all.find((x) => x.id === flat);
    if (!f || this.owns(flat) || !earner.spend(f.price)) return false;
    this.homes.own.push(flat);
    return true;
  }
  /** Everything he has that something is known of: finds, and what a rare or a head left him */
  private get things(): string[] { return [...this.won.finds, ...this.won.rares, ...this.won.heads].filter((id) => this.looks[id]); }
  private place(id: string): Place | typeof CHEST | null {
    const [flat, at] = this.homes.put[id] ?? [], f = this.owns(flat ?? '') ? this.all.find((x) => x.id === flat) : undefined;
    // (a flat that was built differently since: it is put somewhere new)
    if (!f) return null;
    if (at === CHEST) return CHEST;
    const p = f.places.find((x) => x.id === at);
    return p && fits(this.looks[id], p) ? p : null;
  }
  /** He comes in: what has no place yet gets one here. What stands somewhere stays there */
  enter(flat: string): void {
    const f = this.owns(flat) ? this.all.find((x) => x.id === flat) : undefined;
    if (!f) return;
    for (const id of this.things) if (!this.place(id)) this.bring(id, flat);
  }
  /** Takes it there, out of another flat or the chest, on to the smallest free place that will do: the big ones are for big things. False: there is none */
  bring(id: string, flat: string): boolean {
    const f = this.owns(flat) ? this.all.find((x) => x.id === flat) : undefined, look = this.things.includes(id) ? this.looks[id] : undefined, taken = new Set(this.in(flat).map((x) => x.place.id));
    const free = f && look && f.places.filter((p) => !taken.has(p.id) && fits(look, p)).sort((a, b) => a.room[0] * a.room[1] - b.room[0] * b.room[1])[0];
    if (free) this.homes.put[id] = [flat, free.id];
    return !!free;
  }
  /** what he has that does not stand in this flat: in another one, or in the chest (null) */
  elsewhere(flat: string): { id: string; find: Find; at: Flat | null }[] {
    return this.things.flatMap((id) => { const p = this.place(id), at = p && p !== CHEST ? this.homes.put[id][0] : null; return at === flat ? [] : [{ id, find: this.looks[id], at: this.all.find((x) => x.id === at) ?? null }]; });
  }
  /** what stands in that flat, and where */
  in(flat: string): { id: string; find: Find; place: Place }[] {
    return this.things.flatMap((id) => { const p = this.homes.put[id]?.[0] === flat ? this.place(id) : null; return p && p !== CHEST ? [{ id, find: this.looks[id], place: p }] : []; });
  }
  /** what he has that stands nowhere */
  get chest(): string[] { return this.things.filter((id) => { const p = this.place(id); return !p || p === CHEST; }); }
  /** puts it there himself; whatever stood there goes into the chest. False: it does not fit */
  put(id: string, flat: string, place: string): boolean {
    const p = this.all.find((x) => x.id === flat)?.places.find((x) => x.id === place), f = this.looks[id];
    if (!this.owns(flat) || !p || !f || !this.things.includes(id) || !fits(f, p)) return false;
    for (const x of this.in(flat)) if (x.place.id === place && x.id !== id) this.away(x.id);
    this.homes.put[id] = [flat, place];
    return true;
  }
  /** out of sight, until he takes it out again */
  away(id: string): void { const at = this.homes.put[id]?.[0] ?? this.homes.own[0]; if (at) this.homes.put[id] = [at, CHEST]; }
}
