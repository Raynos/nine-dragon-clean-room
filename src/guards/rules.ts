// The numbers and the words of the guards, from story/guards.json.
import data from '../../story/guards.json';

export type Deed = keyof typeof data.guesses.deeds;
export interface Trouble { name: string; guards: number; phone: number; /** s they look for him unseen */ unseen: number; /** what clears it; null: nothing does */ fine: number | null; /** days they know his face */ days: number; lifts: boolean }
type All = typeof data.guesses.all;
export const R = Object.fromEntries(Object.entries(data.guesses.all).map(([k, v]) => [k, v[0]])) as { readonly [K in keyof All]: number };
const first = (x: unknown): number | null => (Array.isArray(x) ? (x[0] as number) : null);
export const TROUBLES: readonly Trouble[] = data.guesses.troubles.map((t) => ({ name: t.name, guards: t.guards, phone: t.phone, unseen: first(t.unseen)!, fine: first(t.fine), days: first(t.days)!, lifts: t.lifts ?? false }));
/** 1 to 3 */
export const trouble = (n: number): Trouble => TROUBLES[Math.max(1, Math.min(3, n)) - 1];
export const DEEDS: Readonly<Record<Deed, number>> = data.guesses.deeds;
export type Ease = 'easy' | 'normal' | 'hard';
/** how the difficulty he has chosen changes them: at a run, until they know him, until they give up */
export const EASE = data.guesses.ease as unknown as Readonly<Record<Ease, readonly [run: number, soon: number, unseen: number]>>;
export const FOES = data.guesses.foes as Readonly<Record<string, readonly string[]>>;
export type When = 'called' | 'sees' | 'loses' | 'hears' | 'below' | 'crowd' | 'sent off' | 'told' | 'held' | 'fined' | 'short' | 'gives up' | 'tired' | 'walks behind' | 'seen off' | 'knows' | 'struck';
export const SAYS = data.says as readonly { on: When; who?: string; text: string }[];
