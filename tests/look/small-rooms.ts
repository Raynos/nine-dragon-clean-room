// Five rooms of the size this city has: 3 or 4 m wide, one way through, everything a family owns at the walls. For the test page
// (pages/parts) and the tests; they are not rooms of the game. The fight keeps the 6 by 6 m and the height a fight must have.
import type { Sheet } from '../../src/plan/rooms/sheet';
import type { V3 } from '../../src/look/parts/shape';

const rows = (c: string, w: number, d: number): string[] => [Array.from({ length: d }, () => c.repeat(w)).join('\n')];
export interface Small { sheet: Sheet; /** metres, floor to ceiling */ high: number; windows?: string[]; view?: 'steam' | 'open'; eye: V3; at: V3 }
const base = { in: 'block', storey: 0, bays: [0, 0, 1, 1] as [number, number, number, number] };
export const SMALL: readonly Small[] = [
  { high: 2.6, windows: ['S x0 3.1-4.2'], eye: [1.45, 1.62, 4.85], at: [1.35, 1.12, .6], sheet: { ...base, id: 'noodle shop', job: 'shop', plan: rows('S', 3, 5), doors: [{ at: 'S z5 0.3-2.7', to: 'street:low lane' }],
    who: 'A father and three sons who press noodles all night and do not speak', things: 'vat .57 .57; vat 1.5 .57; fridge 2.57 .42; steel .47 1.88 e; counter 2.2 1.95 e; stool 2.71 1.4; stool 2.71 1.95; stool 2.71 2.5; table .57 3.7; stool .4 4.4; crate 2.58 3.95',
    one: 'The fourth stool is always kept empty, with a bowl in front of it', gives: 'person: the youngest son, who will talk outside', enter: 'All four look up, and the eldest points at a stool', outside: 'Steam and a yellow lamp through the raised shutter' } },
  { high: 3.2, windows: ['M z0 0.5-1.7'], eye: [4.9, 1.65, 5.2], at: [2.5, 1.0, 1.9], sheet: { ...base, id: 'mah-jong den', job: 'fight', plan: rows('M', 6, 6), doors: [{ at: 'M z0 3.4-5.8', to: 'street:hill street' }, { at: 'M x0 4.4-5.7', to: 'back stair' }], foes: { how: 'group', in: 'M' },
    who: 'Four card players who owe the same man money', things: 'table 2.9 2.9; stool 2.9 2.1; stool 2.9 3.7; stool 2.1 2.9; stool 3.7 2.9; bench seat .38 3.3 e; cabinet .35 .6 e; bench seat 5.62 2.4 e; fridge 5.58 3.7; urn 5.62 4.4; lockers 3.2 5.66; tv 2.1 5.62; boxes 1.15 5.6; crate 4.2 5.62; rack .37 1.75 e; drum 5.55 1.2; bucket 5.6 .5',
    one: 'The tiles are glued down: the game is a front', gives: 'fight: four men and a way to the hill', enter: 'They go on playing for a second too long, then stand up', outside: 'Clacking tiles behind a red curtain, day and night' } },
  { high: 2.55, windows: ['U x3 3.45-4.6'], view: 'open', eye: [2.05, 1.6, 4.0], at: [1.0, 1.05, .6], sheet: { ...base, id: 'umbrella mender', job: 'home', plan: rows('U', 3, 5), doors: [{ at: 'U x3 1.75-2.95', to: 'street:side alley' }],
    who: 'An umbrella mender, blind, who knows every step on the stair', things: 'rail .85 .4; bench .48 1.75 e; stool 1.05 1.9; stove .42 3.2 e; bunk 1.15 4.42; wardrobe 2.2 .42; altar 2.66 4.2 e; crate 2.6 1.15; bucket 2.7 3.3',
    one: 'Forty umbrellas on ceiling hooks, and one is oiled silk', gives: 'gear: oiled silk that glides farther', enter: 'He says your weight aloud before you speak', outside: 'One open umbrella hung over the door, whatever the weather' } },
  { high: 2.55, windows: ['R x0 0.95-2.1'], view: 'open', eye: [2.05, 1.5, .75], at: [.7, .95, 3.1], sheet: { ...base, id: 'radio girl', job: 'secret', plan: rows('R', 3, 4), doors: [{ at: 'R z0 1.4-2.6', to: 'street:back lane' }],
    who: 'A girl of eleven who mends radios and listens to the guards for fun', things: 'desk .37 1.1 e; desk .37 2.05 e; stool .92 1.75; bed 1.1 3.27; shelf 2.67 3.3 e; tv 2.63 2.3 e; boxes 2.63 1.35 e; bucket .3 .35',
    one: 'Nine radios, and one is tuned to the patrol', gives: 'secret: where the guards will be tonight', enter: 'She puts a finger to her lips and turns one dial down', outside: 'A thread of static from a window with foil on it' } },
  { high: 2.7, windows: ['D z0 1.2-2.5'], eye: [2.85, 1.6, 3.8], at: [1.7, 1.0, .9], sheet: { ...base, id: 'dentist', job: 'shop', plan: rows('D', 4, 4), doors: [{ at: 'D z4 1.5-3.9', to: 'street:low lane' }],
    who: 'A dentist without papers, whose hands never shake', things: 'chair 2.05 1.5; cabinet .6 .35; sink 1.6 .37; desk .38 1.35 e; stool 3.15 1.0; shelf .32 2.4 e; cabinet .38 3.4 e; bench seat 3.63 2.1 e; plant 3.68 .35; tv 3.0 .37',
    one: 'A jar of gold teeth on the sill', gives: 'person: the dentist', enter: 'She asks you to sit down before she asks your name', outside: 'A row of painted teeth over the door, one of them gold' } },
];
