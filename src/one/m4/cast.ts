// Whoever stands about in a place of the fourth mission, by name, from beat to beat.
import type { Extra, Game, Playing } from '../../../pages/one/types';
import type { GangRole } from '../../hero/gang';
import { Standing, headed, shot, type Stands } from '../standing';
import { under } from '../m2/talks';
import { GLUE, PENG } from '../m5-folk';
import { FEI, FONG, GUEST, HO, KANG, LATE, RAIN_TALKS, YUN } from './folk';

/** whose finished head is there */
const HEADS = new Map<GangRole, string>([[FONG, 'mrs-fong'], [KANG, 'kang'], [GUEST, 'kang'], [HO, 'ho'], [YUN, 'yun'], [FEI, 'fei'], [RAIN_TALKS, 'madam-rain'], [PENG, 'tea-seller'], [GLUE, 'roofer'], [LATE, 'latecomer']]);

export class Cast implements Extra {
  private readonly all = new Map<string, Standing>(); private readonly heads = new Set<Promise<void>>();
  private static readonly of = new WeakMap<Game, Cast>(); private static last: Cast | null = null;
  static in(g: Game): Cast { let c = Cast.of.get(g); if (!c) { Cast.of.set(g, (c = new Cast(g))); g.extras.add(c); } Cast.last = c; return c; }
  private constructor(private readonly game: Game) {}
  /** him, there: made if he is not here yet, else put there */
  has(name: string): Standing | null { return this.all.get(name) ?? null; }
  put(name: string, role: GangRole, at: Stands, o: { holds?: boolean } = {}): Standing {
    let s = this.all.get(name); if (!s) { this.all.set(name, (s = new Standing(this.game.scene, role, at, o))); const head = HEADS.get(role); /* (his light is there with him, dark: no shader is built while he speaks) */ if (head === 'kang' && this.game.id === 'door') under(this.game); if (head && typeof document !== 'undefined') this.heads.add(headed(s.body, head, head === 'kang')); }
    s.put(at.x, at.z, at.facing); s.pos.y = at.y ?? 0; s.body.group.visible = true; return s;
  }
  /** the finished heads of all who are here by now (a place that opens waits for them, or the first picture shows people without one) */
  async whole(): Promise<void> { await Promise.all(this.heads); }
  /** the same for the beat that starts just now: whom it puts there, it puts there in this very step */
  static async ready(): Promise<void> { await new Promise((r) => setTimeout(r)); await Cast.last?.whole(); }
  away(name: string): void { const s = this.all.get(name); if (s) { s.stop(); this.all.delete(name); } }
  /** all whose names begin so */
  clear(begin = ''): void { for (const n of [...this.all.keys()]) if (n.startsWith(begin)) this.away(n); }
  tick(dt: number): void { for (const s of this.all.values()) s.tick(dt); }
  draw(dt: number): void { for (const s of this.all.values()) s.draw(dt); }
  nearest(): number | null { const h = this.game.hero.pos; let d = Infinity; for (const s of this.all.values()) d = Math.min(d, Math.hypot(s.pos.x - h.x, s.pos.y - h.y, s.pos.z - h.z)); return Number.isFinite(d) ? d : null; }
  stop(): void { this.clear(); Cast.of.delete(this.game); if (Cast.last === this) Cast.last = null; }
}
/** he looks at them, they at him */
export const atHim = (g: Game) => () => g.hero.pos;
/** hands: nobody is in the way of a talk: the line that is on the screen says who has the word */
export const speaks = (g: Game, lines: Readonly<Record<string, readonly string[]>>, who: string) => () => !!g.line && (lines[who] ?? []).includes(g.line);
/** where the lens stands, what it looks at, and its angle */
type View = readonly [x: number, y: number, z: number, ax: number, ay: number, az: number, fov: number];
/** the pictures of a talk: everybody first, then one of each who has words in it */
export type Views = { readonly all: View } & { readonly [who: string]: View };
/** Kang's cap leaves his eyes in the shade: a little warm light before him while he has the word, from here in each of his talks */
const CAP: Readonly<Record<string, readonly [x: number, y: number, z: number]>> = { favour: [0.25, 1.34, 0.72], 'eighty-eight': [-0.5, 1.34, 0.85] };
/** a talk in pictures of its own: for so long all of them (s), and then a cut to whoever speaks */
const FIRST = 1.8;
export function pictured(game: Game, id: string, lines: Readonly<Record<string, readonly string[]>>, views: Views): Playing {
  let on = 'all', t = 0; const talk = game.talk(id), lit = CAP[id], light = lit ? under(game) : null, { draw, stop } = talk;
  return Object.assign(talk, light ? { draw(dt: number, between: number) { const at = on === 'kang'; if (at) light.position.set(...lit); light.intensity += ((at ? 1.15 : 0) - light.intensity) * (1 - Math.exp(-9 * dt)); draw?.call(talk, dt, between); }, stop() { light.intensity = 0; stop.call(talk); } } : {}, { lens(dt: number) {
    /* (not while the place is still covered: nobody has said anything yet) */ if (game.line) t += dt; if (t > FIRST) on = Object.keys(lines).find((w) => views[w] && !!game.line && lines[w].includes(game.line)) ?? on; const [x, y, z, ax, ay, az, fov] = views[on];
    return { ...shot({ x, y, z }, { x: ax, y: ay, z: az }, fov, game.camera.aspect), hero: true };
  } });
}
/** how far he is from there, level; Infinity on another storey */
export const far = (g: Game, at: { x: number; y?: number; z: number }): number => (at.y !== undefined && Math.abs(g.hero.pos.y - at.y) > 1.6 ? Infinity : Math.hypot(g.hero.pos.x - at.x, g.hero.pos.z - at.z));
