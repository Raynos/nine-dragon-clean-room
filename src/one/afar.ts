// A story's people far off, on a phone. Each has a whole body of four draws, however small he is in the picture: at the square, 24 December 2026, eighteen of them 40 to 63 m away were 72 of 310 draws.
// The street's crowd draws whoever is small as a figure, all of one look in a single draw (src/crowd/view.ts). Farther off than FROM these are among them, in the colours of their own clothes.
import type { Game } from '../../pages/one/types';
import type { Live } from '../crowd/view';
import type { GangRole } from '../hero/gang';
import { likest, LOOKS } from '../town/looks';
import type { Standing } from './standing';

/** the crowd's own (REACH in crowd/view.ts, which is fetched only with the crowd) */ export const LIMIT = 32;
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, /** So much farther than the crowd's own limit, some 40 pixels tall: a figure of the street is the same person near and far, but these change into the likest one. And back a little nearer, so that nobody goes to and fro */ FROM = LIMIT * 1.5, BACK = LIMIT * 1.3, COMMON = 941 / Math.tan((23 * Math.PI) / 180);
/** pictures in which he is drawn both ways: the crowd hears of him a tick before it draws him */ const BOTH = 2;
interface One { a: { -readonly [K in keyof Live]: Live[K] }; n: number }
const crowds = new WeakMap<object, Set<Live>>();
/** Whoever draws the crowd of that scene says so, and has them with `now`; before that and after `end` each keeps his own body */
export function drawsAfar(scene: object): { now(): Iterable<Live>; end(): void } { const all = new Set<Live>(); crowds.set(scene, all); return { now: () => all, end() { if (crowds.get(scene) === all) crowds.delete(scene); } }; }

/** one of them for the crowd: the nearest of its looks, in his own coat, trimming and trousers */
export function asLive(id: string, { params, seed, outfit }: Pick<GangRole, 'params' | 'seed' | 'outfit'>): Live {
  const look = likest(params?.sex, params?.age, params?.height), child = look === 'child', { col, trim } = outfit.coat;
  return { who: { id: `afar/${id}`, role: 'watcher', voice: LOOKS[look].voices[0] ?? null, ...(child && { kind: 'child' as const }), seed, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose: null, holds: [], wears: { coat: col, trim: trim ?? col, legs: outfit.trousers ?? col }, many: true, tall: child ? 1 : (params?.height ?? 1.7) / 1.7 };
}

export class Afar {
  private readonly all = new Map<Standing, One>(); private in: Set<Live> | null = null;
  constructor(private readonly game: Pick<Game, 'scene' | 'camera' | 'light' | 'line'>, private readonly phone = PHONE) {}
  /** Once a picture: is he one of the crowd now? Then he needs no drawing of his own. Never in a film or a talk, where the lens may be at his face in the next picture */
  takes(id: string, s: Standing, role: Pick<GangRole, 'params' | 'seed' | 'outfit'>): boolean {
    const { game } = this, crowd = this.phone && !game.light.film && game.line === null ? crowds.get(game.scene) : undefined; if (!crowd) { this.back(s); return false; }
    const { pos: p } = s, c = game.camera, e = c.matrixWorld.elements, near = Math.hypot(p.x - e[12]!, p.y - e[13]!, p.z - e[14]!) * COMMON / (c.projectionMatrix.elements[5]! * (globalThis.innerHeight || 941)); let o = this.all.get(s);
    if (near < (o ? BACK : FROM)) { this.back(s); return false; }
    if (!o) { this.all.set(s, (o = { a: asLive(id, role), n: 0 })); }
    this.in = crowd; crowd.add(o.a); const { a } = o, sits = s.st.mode === 'sit'; Object.assign(a.pos, p); Object.assign(a.vel, s.st.vel); a.facing = s.facing; a.doing = sits ? 'sit' : s.walking ? 'walk' : 'stand'; a.job = sits ? 'sit' : null; a.seat = sits ? s.st.seat : undefined;
    if (++o.n <= BOTH) return false; s.body.group.visible = false; return true;
  }
  /** he has his own body again. (Whoever hides him does so after this) */
  back(s: Standing): void { const o = this.all.get(s); if (!o) return; this.all.delete(s); this.in?.delete(o.a); if (o.n > BOTH) s.body.group.visible = true; }
  stop(): void { for (const s of [...this.all.keys()]) this.back(s); }
}
