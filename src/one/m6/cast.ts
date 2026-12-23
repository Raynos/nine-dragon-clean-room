// The people of mission 6 who stand somewhere and speak: made before their place opens, with finished heads, and kept under the floor until a beat wants them.
// A head has three sizes, and each is only there once it has been drawn: whoever is first drawn at a cut to his face stands there without one for seconds
// (mission 5 found it: src/one/m5-hall.ts, drawnFirst). So they are drawn below, in every size, while the place is still black.
import type { Extra, Game } from '../../../pages/one/types';
import { HO } from '../../foes/clips/crew';
import type { Hero } from '../../hero/hero';
import { ROLES as THEM } from '../m3/folk';
import { FEI } from '../m4/folk';
import { headed, Standing, type Stands as Spot } from '../standing';
import { painted } from '../../look/terrace/furnish';

export const ROLES = { ...THEM, fei: FEI, ho: HO };
export type Who = keyof typeof ROLES;
const HEADS: Partial<Record<Who, string>> = { kang: 'kang', yun: 'yun', fei: 'fei', ho: 'ho' };
const casts = new WeakMap<Game, Cast>();

export class Cast implements Extra {
  private readonly all = new Map<Who, Standing>(); private readonly heads: Promise<void>[] = []; private readonly owner = new Map<Who, object>(); private readonly left = new Set<Who>();
  private constructor(private readonly game: Game) { game.extras.add(this); }
  static of(game: Game): Cast { let c = casts.get(game); if (!c) casts.set(game, (c = new Cast(game))); return c; }
  /** makes them, and waits for their heads */
  async peopled(who: readonly Who[]): Promise<void> { for (const w of who) this.make(w); await Promise.all(this.heads); /* (the weak light of a film on a face; it changes shaders, so it comes before they are drawn) */ for (const s of this.all.values()) { this.game.light.edge?.on(s.body.group); s.hide(true); } }
  private make(who: Who): Standing {
    let s = this.all.get(who); if (s) return s; this.all.set(who, (s = new Standing(this.game.scene, ROLES[who], { x: 0, z: 0, facing: 0 }))); const head = HEADS[who]; if (head && painted()) this.heads.push(headed(s.body, head)); s.hide(true); return s;
  }
  /** stands in the place just now, for this beat or for the one before it */
  shown(who: Who): boolean { return this.owner.has(who) || this.left.has(who); }
  /** he comes up and stands there, for as long as `by` has him */
  take(who: Who, by: object, at: Spot): Standing { const s = this.make(who); if (!this.shown(who)) s.hide(false); this.left.delete(who); this.owner.set(who, by); s.put(at.x, at.z, at.facing); s.pos.y = at.y ?? 0; return s; }
  /** `by` needs him no longer. If nobody else takes him now, he goes back under the floor */
  give(who: Who, by: object): void { if (this.owner.get(who) !== by) return; const s = this.all.get(who)!; this.owner.delete(who); this.left.add(who); s.looks = null; s.speaks = null; s.st.mode = 'move'; s.st.seat = s.st.load = s.st.contact = undefined; }
  draw(dt: number): void { for (const [who, s] of this.all) { if (this.owner.has(who)) continue; if (this.left.delete(who)) s.hide(true); s.draw(dt); } }
  stop(): void { for (const s of this.all.values()) s.stop(); this.all.clear(); this.game.extras.delete(this); casts.delete(this.game); }
}

/** The same for Zhen, who has a body of her own: drawn below the floor until the first beat begins */
export function below(game: Game, her: Hero): void {
  if (!painted()) return; game.light.edge?.on(her.group); const seen: { frustumCulled: boolean }[] = []; her.group.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; seen.push(o); } }); game.scene.add(her.group);
  const e: Extra = { draw(dt) { her.update(dt, { pos: { x: 0, y: -40, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true }); }, tick() { e.stop(); }, stop() { if (!game.extras.delete(e)) return; for (const o of seen) o.frustumCulled = true; /* (she stays in the scene: the beat that begins has put her where it wants her) */ } }; game.extras.add(e);
}
