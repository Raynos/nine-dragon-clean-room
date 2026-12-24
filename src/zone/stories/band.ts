// The men a side story sets against him: each on his own spot, one group after the other, and the rest look on. Who is beaten stays beaten, in the save too.
// When he falls, those who still stand go back to their spots, whole. They never begin while others fight him, and let him go where their ground ends.
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import { his } from '../street-camps';
import type { Tools } from './story';

export interface BandOf {
  /** the name of the fight in the quest: goal.foes */ foes: string; den: string;
  /** how many come together, in turn */ groups: readonly number[];
  /** puts number `i` there, asleep */ /** (`as` goes into what the fight is told of him: he belongs to this story, and quiet ground round a shop does not send him home) */ sends(i: number, as: { den: string; committed: true }): Foe;
  /** they begin when he is so near (m) */ near: number; /** here he has left their ground */ out(at: Vec): boolean;
  fell?(i: number, f: Foe): void;
  /** nobody is there before it is his group's turn: they come up from somewhere */ turns?: boolean;
}
/** m: no floor so far under his spot, and the ground there isn't in yet (a save opens, or he comes flying); s until it is looked at again */
const DEEP = 12, AGAIN = 0.5;
/** m: so near his spot he is before any of them is put there, and so far off he is when who sits there idle goes again */ const FROM = 60, TO = 85;
/** m: from here there has to be a way on foot, or a man counts as lost the moment he lands (Foe.land). The ground comes in first and the ways over it a second later: five men for Mr Chiu's book
 *  were put in at every tick of that second, 369 stood there at once and took 1.5 to 5 GB (24 December 2026) */ const WAYS = 4;
/** after so many lost in a row, whom nobody had struck, the next one waits so long (s), and the page's log says it once */ const ROW = 3, REST = 10;
export class Band {
  readonly men: (Foe | null)[]; private beaten = false; private readonly group: readonly number[];
  /** who fell out of the city by himself: nobody has beaten him, and he comes again */ private readonly lost = new Set<Foe>(); private deaf: (() => void) | null = null; private waits = -Infinity; private row = 0; /** where each of them stands, once he has been put there */ private readonly spots: (Vec & { /** he walks on the city's own ways, and not on a room's, which may be laid anew */ city: boolean } | undefined)[] = [];
  constructor(private readonly t: Tools, private readonly of: BandOf) { this.group = of.groups.flatMap((n, g) => Array.from({ length: n }, () => g)); this.men = this.group.map(() => null); }
  get fallen(): readonly number[] { return this.t.o.visit.won.fallen[this.of.foes] ?? []; }
  get left(): number[] { const { fallen } = this; return this.men.map((_, i) => i).filter((i) => !fallen.includes(i)); }
  /** from him to the nearest of those whose turn it is (m) */ near = Infinity;
  tick(): void {
    const { t: { o }, of, men, group } = this, { fight, hero } = o.game, out = hero.dead || fight.fighter.down;
    this.deaf ??= fight.on((e) => { if (e.type === 'kill' && !his(e)) this.lost.add(e.foe); });
    if (out) this.beaten = true; else if (this.beaten) { this.beaten = false; for (const f of men) if (f?.alive) fight.remove(f); }
    const turn = this.left.length ? group[this.left[0]] : -1;
    for (const i of this.left) { let f = men[i]; if (f && this.lost.delete(f)) { this.loses(f); f = men[i] = null; } if (f?.alive && !f.awake && !this.within(f.pos, TO)) { fight.remove(f); f = men[i] = null; this.row = 0; } if (of.turns && !f && group[i] !== turn) continue; /* (who has given up is out of it too: he walks off by himself, and nobody comes in his place) */ if (f && (!f.alive || f.yielded)) { o.visit.fell(of.foes, i); o.soon(); of.fell?.(i, f); } else if ((!f || !fight.foes.includes(f)) && !out && fight.time >= this.waits) men[i] = this.puts(i); }
    const left = this.left, now = left.length ? group[left[0]] : -1, far = (i: number): number => { const f = men[i], h = hero.pos; return f ? Math.hypot(f.pos.x - h.x, f.pos.y - h.y, f.pos.z - h.z) : Infinity; };
    this.near = Math.min(Infinity, ...left.filter((i) => group[i] === now).map(far)); /* (he has others on him already: a thief who runs about elsewhere is no reason to stand by) */ const others = /* (before his second level no second gang comes on top of the first) */ !!fight.dens.holds?.(of.den) || fight.foes.some((f) => f.awake && f.alive && !f.yielded && f.den !== of.den && Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 7), gone = of.out(hero.pos);
    for (const i of left) { const f = men[i]; if (!f?.alive || out) continue; if (gone) { if (f.awake) f.leave(f.home); } else if (!f.awake && f.st !== 'home' && ((group[i] === now && this.near < of.near && !others) || f.hp < f.maxHp)) f.wake(); }
  }
  private puts(i: number): Foe | null {
    const { of, spots, t: { o: { fight } } } = this, spot = spots[i]; if (spot && !this.within(spot, FROM)) return null; if (spot?.city && !this.stands(spot, fight.nav)) return this.later();
    const f = of.sends(i, { den: of.den, committed: true }), at = spots[i] = { ...f.pos, city: f.nav === fight.nav }; if (this.within(at, FROM) && this.stands(at, f.nav)) return f;
    fight.remove(f); return this.later();
  }
  /** a floor under him, and a way on from there */
  private stands({ x, y, z }: Vec, nav: Nav): boolean { return !!this.t.o.fight.phys.below(x, y + 0.5, z, DEEP) && !!nav.nearest({ x, y, z }, WAYS); }
  private within(p: Vec, m: number): boolean { const h = this.t.o.game.hero.pos; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) < m; }
  private later(s = AGAIN): null { this.waits = this.t.o.fight.time + s; return null; }
  private loses(f: Foe): void { if (f.hurtAt > -Infinity) this.row = 0; else if (++this.row === ROW) console.warn(`the men of ${this.of.foes} are lost where they are put: from now on one comes every ${REST} s`); this.later(this.row >= ROW ? REST : AGAIN); }
  /** where the next of them is */
  get to(): Vec | null { const i = this.left[0]; return i === undefined ? null : this.men[i]?.pos ?? null; }
  get count(): { have: number; of: number } { return { have: this.fallen.length, of: this.men.length }; }
  end(): void { this.deaf?.(); this.deaf = null; for (const f of this.men) if (f?.alive) this.t.o.fight.remove(f); }
}
