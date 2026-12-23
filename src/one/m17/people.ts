// Who has a part in the seventeenth mission besides the game's own people: the evening's guests who do more than dance, and he himself in a black coat. Miss Kwan is
// src/foes/bosses/kwan-body.ts, General Mok mok-body.ts, the cook and the ten from the long cell folk.ts.
import type { Game } from '../../../pages/one/types';
import type { CreateOptions } from '../../hero/hero';
import type { GangRole } from '../../hero/gang';
import type { Tier } from '../../hero/params';
import type { RGB } from '../../hero/garments';
import { evening } from '../../districts/four-towers/evening';
import { Standing, type Stands } from '../standing';

export type Role = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** one of the evening's guests (their list's place), in this colour */
const guest = (i: number, col: number, trim = col): Role => { const o = evening()[i]!; return { seed: 1700 + i * 13, params: o.params, outfit: { ...o.outfit, coat: { ...o.outfit.coat!, col: hex(col), trim: hex(trim) } } } as Role; };
export const SINGER: Role = { ...guest(4 + 2, 0xc9ced4, 0xf2f4f6), seed: 1742 };
/** the old gentleman who cuts in, and his wife, who is very good; the man with medals, two sisters, the waiter who sews straw into his jacket */
export const OLD_MAN = guest(4, 0x16181c), WIFE = guest(5, 0x5c1f4a, 0xb08a3c), MEDALS = guest(7, 0x141213, 0xb08a3c), SISTERS = [guest(1, 0x0f5a43), guest(8, 0xb8872f)] as const, WAITER = guest(2, 0xcfc6b2), MAID = guest(12, 0x23262b, 0xe6e2d8);
/** one of them, where he stands; drawn from the first picture on, so that nobody comes late by a shader */
export function stands(game: Game, role: Role, at: Stands, tier: Tier = 'npc'): Standing { const w = new Standing(game.scene, role, at, { tier }); game.extras.add(w); game.light.edge?.on(w.body.group); return w; }
/** he himself, in somebody else's black evening coat: no hat, no sword, no scarf. His head is his own */
export const IN_BLACK: Role = { ...guest(0, 0x121114), seed: 1, params: {} };
