// The second place: the night market he falls into (src/look/market), as this page asks for it, and the fight in its wreck (src/kit/one-wreck.ts).
// Both are taken from where they lie. While the market is not there, the mission stops behind the black after the fall and says so: an empty
// floor is never shown as the market.
import type { Beat, BuildPlace, Game, PlaceParts } from './types';

const files: Partial<Record<string, () => Promise<unknown>>> = import.meta.glob(['../../src/look/market/place.ts', '../../src/kit/one-wreck.ts']), place = files['../../src/look/market/place.ts'], fight = files['../../src/kit/one-wreck.ts'];
export const HERE = !!place;
/** what `nightMarket()` gives, as far as the page needs to know it */
type NightMarket = Omit<PlaceParts, 'draw' | 'states'> & { draw(dt: number, light: { readonly lit?: number }): void; states: { show(name: string, how: string): void }; grille(down: boolean, atOnce?: boolean): void };

const nothing = (): PlaceParts => {
  const box = { x: 0, y: -0.5, z: 0, hx: 10, hy: 0.5, hz: 10 }, at = { at: { x: 0, y: 0.05, z: 0 }, facing: 0 };
  return { ground: { solids: [{ tone: 'floor', ...box }] }, solids: [box], lamps: [], marks: { lies: at, stair: at, pillar: at, lamp: at, sergeant: at }, box: { min: { x: -10, y: -1, z: -10 }, max: { x: 10, y: 3, z: 10 } } };
};
export const market: BuildPlace = async () => {
  if (!place) return nothing();
  const m = await ((await place()) as { nightMarket(): Promise<NightMarket> }).nightMarket();
  return {
    ...m, /** a weak lamp before Mrs Fong's face */ lights: { face: [7.1, 1.7, 5.2] }, draw: (dt, _between, game) => m.draw(dt, game.light as { lit?: number }),
    // (the grille before the stair comes down by itself: it is asked for like any other thing that can look two ways)
    states: { show(name, how) { if (name !== 'grille') { m.states.show(name, how); return true; } m.grille(how === 'down'); return true; } },
  };
};
/** the fight's bodies, made before anybody sees the place */
export const readies = async (game: Game): Promise<void> => { if (place && fight) await ((await fight()) as { readies?(game: Game): Promise<unknown> }).readies?.(game); };
export const wreck: Beat = async (c) => {
  if (!place) return { hands: 'none', stays: true, black: 'One Hand goes on in the night market. That part is still being built.', tick: () => 'on', stop() {} };
  if (!fight) { c.game.put('pillar'); return { hands: 'none', tick: () => 'done', stop() {} }; }
  return ((await fight()) as { wreck: Beat }).wreck(c);
};
