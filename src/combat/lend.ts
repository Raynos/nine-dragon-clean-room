// Who of the foes has a body, when there are more foes than bodies: by need, not by who asked first. Whoever is in the
// fight comes first, then whoever is nearest; a body is taken from somebody only where nobody sees it go. No pictures
// here, so that a test can ask it (tests/game/station-bodies.test.ts); combat/bodies.ts has the bodies themselves.
import type { Vec } from '../core/hook';

/** the part of a foe that is read here */
export interface Asker { readonly kind: { readonly id: string }; readonly pos: Vec; readonly awake: boolean; readonly st: string }
/** the part of a body: whose it is now, and of somebody killed whom the fight has let go, how long he has lain (else -1) */
export interface Lent<F> { readonly kind: string; foe: F | null; lain: number }
/** what is done to a body as it changes hands */
export interface Hands<F, B> { give(b: B, f: F): void; free(b: B): void; /** its foe was killed and is gone from the fight: he lies a while yet */ lie(b: B): void }

/** nearer than this (m) a foe has to have a body, in sight or not: a turn of the head shows him */
export const NEAR = 30;
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** how soon somebody is to have a body: less is sooner. Whoever is awake before anybody asleep, then by how near */
export const need = (f: Asker, hero: Vec): number => (f.awake ? 0 : 1e5) + far(f.pos, hero);

export class Lending<F extends Asker, B extends Lent<F>> {
  private readonly by = new Map<F, B>();
  /** `ready`: the bodies there are now (more may come while the page loads) */
  constructor(private readonly ready: () => readonly B[]) {}
  of(f: F): B | null { return this.by.get(f) ?? null; }
  /** a body has been taken back by its keeper (somebody killed has lain long enough) */
  drop(b: B): void { if (b.foe) this.by.delete(b.foe); }

  /** Once a frame, before anybody is drawn. `seen`: is this place on the screen? */
  assign(foes: readonly F[], hero: Vec, seen: (p: Vec) => boolean, on: Hands<F, B>): void {
    const here = new Set(foes);
    // whom the fight has let go: somebody killed lies where he fell, anybody else is simply gone
    for (const [f, b] of this.by) if (!here.has(f) && b.lain < 0) { if (f.st === 'dead') on.lie(b); else { on.free(b); this.by.delete(f); } }
    const all = this.ready(), kinds = new Set(all.map((b) => b.kind));
    for (const kind of kinds) {
      const bodies = all.filter((b) => b.kind === kind), asks = foes.filter((f) => f.kind.id === kind).sort((a, b) => need(a, hero) - need(b, hero));
      const due = new Set(asks.slice(0, bodies.length));
      for (const f of due) {
        if (this.by.has(f)) continue;
        const dead = bodies.filter((b) => b.lain >= 0).sort((a, b) => b.lain - a.lain), spare = bodies.filter((b) => b.foe && b.lain < 0 && !due.has(b.foe) && !seen(b.foe.pos));
        // nobody's; then a dead man's who is out of sight; then a living one's who is not due one and out of sight; and for
        // somebody who is in the fight or close, a dead man's in plain sight: better he goes early than a foe has no body
        const b = bodies.find((x) => !x.foe) ?? dead.find((x) => !seen(x.foe!.pos)) ?? spare.sort((x, y) => need(y.foe!, hero) - need(x.foe!, hero))[0] ?? (f.awake || far(f.pos, hero) < NEAR ? dead[0] : undefined);
        if (!b) continue;
        if (b.foe) { this.by.delete(b.foe); on.free(b); }
        on.give(b, f); this.by.set(f, b);
      }
    }
  }
}
