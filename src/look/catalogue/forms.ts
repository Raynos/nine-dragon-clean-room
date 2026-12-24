// The two forms of a lot of props (catalogue.ts): the full ones for whoever stands by, and the light ones from far off, a tenth of the triangles or less.
// Both lie one behind the other in the index of one mesh, and whoever draws it says which (src/zone/city/dress.ts).
/** m: beyond `from` it wears the light forms, and nearer than `till` the full ones again. Between them it keeps what it has */
export const LIGHT = { from: 60, till: 55 } as const;
/** how many numbers of the index are the full forms, which come first, and how many the light ones behind them (`geometry.userData.forms`) */
export interface Forms { full: number; light: number }
/** does it wear the light ones from `d` metres off, if it did before or not */
export const wearsLight = (d: number, was: boolean): boolean => d > (was ? LIGHT.till : LIGHT.from);
