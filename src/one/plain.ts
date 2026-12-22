// Ready-made beats for any mission, so that nobody writes them again: a cut in black with a line of the script, a talk, a wait, and a walk to a
// place where one presses. `black` and `talk` can be the real thing; a beat that stands in for one still missing is named in Mission.plain.
//
//   starts: { cut: black('Three days later.'), door: walks('door', 'Knock'), told: talk('yard'), film: waits(2) }
import type { Beat, Game, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';

/** a beat that knows where he has to go now: the maps and the arrow show it (src/mmo/page.ts) */
export interface Goes extends Playing { readonly to?: Vec | null }
/** nothing happens, for so long. Skip ends it */
export const waits = (secs: number, o: Partial<Playing> = {}): Beat => () => { let t = 0, left = false; return { hands: 'none', tick: (dt) => ((t += dt) >= secs || left ? 'done' : 'on'), skip() { left = true; }, stop() {}, ...o }; };
/** The picture is black, with this line on it, or without one. `text`: words of the script, from the mission's data. How long it stands goes by how long one reads it */
export const black = (text?: string, secs = text ? Math.max(2.5, 1.2 + text.length * 0.06) : 1.2): Beat => waits(secs, { black: text ?? true });
export const talk = (id: string): Beat => ({ game }) => game.talk(id);
/** He walks there and presses (`word` is on the button; without one it is enough to come). `to`: a mark of the place, or a point; `from`: where he begins it if he opens the page here */
export const walks = (to: string | Vec, word?: string, o: { within?: number; from?: string; then?(game: Game): void } = {}): Beat => ({ game, fresh }) => {
  const at = typeof to === 'string' ? game.marks[to]?.at : to, { within = 1.6, from, then } = o; if (!at) throw new Error(`${game.id} has no place called ${String(to)}`); if (fresh && from) game.put(from);
  let done = false; const near = (): boolean => { const p = game.hero.pos; return Math.hypot(p.x - at.x, p.z - at.z) < within && Math.abs(p.y - at.y) < 1.5; }, end = (): void => { if (!done) { done = true; then?.(game); } };
  const playing: Goes = { hands: 'walk', to: at, tick() { if (!word && near()) end(); return done ? 'done' : 'on'; }, use: () => (word && !done && near() ? { at, word, press: end } : null), skip: end, stop() {} };
  return playing;
};
