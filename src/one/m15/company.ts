// The many people of one place (the square's fifteen, the hall's fifty-eight), made ahead: a body costs 200 ms, and all of the hall's at once was a picture that
// stood for eleven seconds. Three quarters of it are head and face, and those the workers make (yard/parts.ts); the rest is put together one body to a picture.
// Whoever is wanted before his turn is made on the spot, so that a beat never has to ask whether they are there.
import type { Game } from '../../../pages/one/types';
import type { GangRole } from '../../hero/gang';
import { type Parts, partsOf } from '../../yard/parts';
import { Standing } from '../standing';

export interface Wants { x: number; z: number; facing: number; /** on a stool */ sits?: boolean; /** has a part in something: he moves in every picture */ busy?: boolean }
type Put = (role: GangRole, at: Wants) => Standing;
export interface Company<T> { /** all of them, now */ (game: Game): T; /** all of them, a body to a picture */ ahead(game: Game): Promise<void>;
  /** They have no part any more, and nobody sees them: their bodies go, one to a picture. Whoever asks for them again gets them made anew */ goes(game: Game): Promise<void> }

const makes = (game: Game, role: GangRole, { x, z, facing, sits, busy }: Wants, parts?: Parts): Standing => { const s = new Standing(game.scene, role, { x, z, facing }, { parts }); if (sits) { s.st.mode = 'sit'; s.st.seat = 0.46; } if (!busy) s.idle = game.camera; game.extras.add(s); return s; };
const picture = (): Promise<void> => new Promise((yes) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { yes(); }); else yes(); });

/** `build` says who is there, always the same people in the same order: it is run once to hear whom it wants, and once to be given them. `then`: what is done with them once */
export function company<T>(build: (put: Put) => T, then?: (all: T) => void): Company<T> {
  const had = new WeakMap<Game, (Standing | undefined)[]>(), done = new WeakMap<Game, T>(), of = (game: Game): (Standing | undefined)[] => { let h = had.get(game); if (!h) had.set(game, (h = [])); return h; };
  const now = (game: Game): T => { let all = done.get(game); if (all === undefined) { const h = of(game); let i = 0; all = build((role, at) => (h[i++] ??= makes(game, role, at))); done.set(game, all); then?.(all); } return all; };
  return Object.assign(now, { async ahead(game: Game): Promise<void> {
    if (done.has(game)) return; const h = of(game), want: [GangRole, Wants][] = []; build((role, at) => { want.push([role, at]); return null as never; });
    const heads = want.map(([role]) => partsOf(role)); for (const [i, [role, at]] of want.entries()) { const parts = await heads[i]; if (done.has(game) || had.get(game) !== h) return; h[i] ??= makes(game, role, at, parts); await picture(); } /* (sent away while they were being made: nobody comes after all) */ if (had.get(game) === h) now(game);
  }, async goes(game: Game): Promise<void> {
    const all = (had.get(game) ?? []).filter((s) => !!s); had.delete(game); done.delete(game); for (const s of all) game.extras.delete(s); for (const s of all) { s.stop(); await picture(); }
  } });
}
