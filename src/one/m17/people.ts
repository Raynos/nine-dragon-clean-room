// Who has a part in the seventeenth mission besides the game's own people: the evening's guests who do more than dance, and he himself in a black coat. Miss Kwan is
// src/foes/bosses/kwan-body.ts, General Mok mok-body.ts, the cook and the ten from the long cell folk.ts.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Worn } from '../../faces/worn';
import type { CreateOptions, Hero } from '../../hero/hero';
import { HIM } from '../../hero/him';
import type { Contact } from '../../hero/state';
import type { GangRole } from '../../hero/gang';
import type { Tier } from '../../hero/params';
import type { RGB } from '../../hero/garments';
import { evening } from '../../districts/four-towers/evening';
import { Standing, type Stands } from '../standing';

export type Role = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** one of the evening's guests (their list's place), in this colour */
const guest = (i: number, col: number, trim = col): Role => { const o = evening()[i]!; return { seed: 1700 + i * 13, params: o.params, outfit: { ...o.outfit, /* (the crowd's cut has pure blue there, for its dye; nobody dyes these) */ trousers: hex(o.outfit.coat!.hem < 0.3 ? col : 0x131216), coat: { ...o.outfit.coat!, col: hex(col), trim: hex(trim) } } } as Role; };
export const SINGER: Role = { ...guest(4 + 2, 0xc9ced4, 0xf2f4f6), seed: 1742 };
/** the old gentleman who cuts in, and his wife, who is very good; the man with medals, two sisters, the waiter who sews straw into his jacket */
export const OLD_MAN = guest(4, 0x16181c), WIFE = guest(5, 0x5c1f4a, 0xb08a3c), MEDALS = guest(7, 0x141213, 0xb08a3c), SISTERS = [guest(1, 0x0f5a43), guest(8, 0xb8872f)] as const, WAITER = guest(2, 0xcfc6b2), MAID = guest(12, 0x23262b, 0xe6e2d8);
/** one of them, where he stands; drawn from the first picture on, so that nobody comes late by a shader */
export function stands(game: Game, role: Role, at: Stands, tier: Tier = 'npc'): Standing { const w = new Standing(game.scene, role, at, { tier }); game.extras.add(w); game.light.edge?.on(w.body.group); return w; }
/** he himself, in somebody else's black evening coat: no hat, no sword, no scarf. His head is his own */
export const IN_BLACK: Role = { ...guest(0, 0x121114), seed: HIM.seed, params: HIM.params };
/** his own head on that body, and the straw hat off it: a waiter has it in a tablecloth */
export const bareheaded = (body: Hero): Promise<void> => Worn.on(body, 'ren-tao', { close: true }).then((w) => { for (const p of (w as unknown as { people: { hat: { visible: boolean } }[] }).people) p.hat.visible = false; }, (e: unknown) => { console.warn('his head does not come:', e); });

type Flat = { x: number; z: number };
/** How two of them hold each other, `p` between them, he facing `f` with `side` on his left: his left hand and her right one palm to palm, out at the side; his right one
 *  under her shoulder blade, hers on the outside of his arm, just below the shoulder (on top of it, it hides his chin). `f0` the floor. Heights and shoulders are read from the two bodies; tests/one/m17-hold.test.ts measures where the hands come */
export function clasp(p: Flat, f: Flat, side: Flat, f0: number, him: Hero, her: Hero): { hand: Vec; his: Required<Pick<Contact, 'left' | 'right'>>; hers: Required<Pick<Contact, 'left' | 'right'>> } {
  const on = (a: number, b: number, y: number): Vec => ({ x: p.x + f.x * a + side.x * b, y: f0 + y, z: p.z + f.z * a + side.z * b }), to = (a: number, b: number, y: number): [number, number, number] => [f.x * a + side.x * b, y, f.z * a + side.z * b];
  const tip = (b: Hero): { x: number; y: number } => { const q = b.rig.restPos[b.rig.id.armR]; return { x: Math.abs(q.x), y: q.y }; }, a = tip(him), b = tip(her), out = 0.281 * (him.rig.m.H + her.rig.m.H) / 2, /* (below their chins, or it hides a face when they turn) */ high = (a.y + b.y) / 2 - 0.1;
  return {
    hand: on(0, out, high),
    his: { left: { ...on(-0.015, out, high), palm: { fingers: to(0, 0.35, 0.94), back: to(-1, 0, 0) }, curl: 0.5 }, right: { ...on(0.2, -0.04 - b.x, b.y - 0.25), palm: { fingers: to(0.8, 0.6, 0), back: to(0.6, -0.8, 0) }, curl: 0.2 } },
    hers: { right: { ...on(0.015, out, high), palm: { fingers: to(0, 0.35, 0.94), back: to(1, 0, 0) }, curl: 0.5 }, left: { ...on(-0.2, -0.065 - a.x, a.y - 0.05), palm: { fingers: to(-0.94, 0, 0.34), back: to(0, -1, 0) }, curl: 0.3 } },
  };
}
