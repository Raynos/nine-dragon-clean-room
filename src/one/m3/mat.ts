// The gap where the door was (missions/m01-m05.md, M3, 6): fourteen of them on the stair, Kang on the right half of it with his iron bar and Tao on the
// left one. There is no room to dodge, only the Stop. Each has a man of his own in front of him, and the rest stand behind those two. At first they strike
// one after the other, and the counter clicks for each; then both at once: stop yours as Kang stops his, and the push goes down the whole stair.
import type { Beat, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Attack } from '../../foes/data';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { Stand } from '../../kit/stand';
import type { MoveLayer } from '../../moves/layer';
import { lends } from '../../moves/lent';
import { Folk } from './folk';
import { groundAt } from '../../look/terrace/stair';
import { Doorway } from './where';

export const MAT = {
  all: 14, up: 5, every: 0.9, /** so many inside, and the show is over */ most: 3,
  /** his half of the gap, and Kang's (x) */ his: 0.55, kangs: -0.62,
  /** the first so many go one after the other, Kang's man so long after his (s); after that both at once */ learns: 3, apart: 0.85, once: 0.04,
  /** the two stops are one if they come so close together (s) */ same: 0.5,
  /** what the push costs each of them (share), how far down it goes (m), and how long it takes for a metre of stair (s) */ costs: 0.5, far: 8, falls: 0.055,
  /** Kang's bar alone */ bar: 0.34, /** ... and it gives him so much of his own back: both have a moment to breathe */ gives: 0.08, /** health: a cut takes less of it, and the push the same share */ tough: 1.8,
  /** half of them are gone: nobody comes for so long (s) */ breath: 3,
  /** he waits no longer than this for Kang's man (s) */ waits: 1.5,
  /** Nobody keeps the fight waiting from up on the rail: so far over the ground (m), he tumbles down after so long (s); and whoever lies on the steps is not shoved up there: further to the side than this (m), up to
   *  the rail's end (m), he slides no further out. One had been, held the place before Tao and dared not come down: no sign came for 370 s (25 December 2026) */
  rail: { high: 0.35, after: 1, side: 0.85, ends: 3.1 },
  /** "Stay on the mat": from here on (m) he strikes nobody, and goes back to it in so many seconds */ leaves: 0.55, home: 0.28, /** ... and so far over on Kang's half (x): there he would leave his own open */ over: -0.05,
} as const;

const CHOP: Attack = { ...OWN.cleaver.attacks[0], wind: 0.95, recover: 0.9, cd: 1.2, mul: 0.6, knock: 3, then: undefined }, HEAVE: Attack = { ...OWN.docker.attacks[1], from: [0, 2.6], wind: 1.25, recover: 1.1, cd: 1.2, mul: 0.9, reach: 2.2, knock: 7, heavy: true };
/** (a foe who counts as heavy cannot be stopped before the Sink, M10: here everybody can) */
const MEN: Record<'cleaver' | 'docker', OwnKind> = { cleaver: { ...OWN.cleaver, hp: OWN.cleaver.hp * MAT.tough, attacks: [CHOP] }, docker: { ...OWN.docker, hp: OWN.docker.hp * MAT.tough, heavy: false, levels: [1, 15], attacks: [HEAVE] } };
/** the big ones come with the second half, and one is the last */
const kindOf = (i: number): OwnKind => MEN[i === 6 || i === 9 || i === 13 ? 'docker' : 'cleaver'];

/** Kang's half of it is shut, whatever they try */
class Two extends Stand {
  override gap(near: number): number | null { const s = super.gap(near); return s === null || s < 0 ? null : s; }
  override shut(side: number): boolean { return side < 0.05 || super.shut(side); }
}
/** what the men know of the two in the gap */
interface Gap { mine: Foe | null; kangs: Foe | null; ready(f: Foe): boolean; /** may he strike now? */ goes(): boolean; /** the last one on the stair: Kang has nobody of his own */ last(): boolean; raises(): void; meets(f: Foe): void }
/** One who has his place: in front of Tao he strikes, in front of Kang he strikes when the fight says so */
class InFront implements Mind {
  readonly look: Shown = { stance: 'low' }; private up = false;
  constructor(private readonly f: Foe, private readonly b: Grip, private readonly gap: Gap, private readonly does: string, private readonly door: Doorway) {}
  private get kangs(): boolean { return this.gap.kangs === this.f; }
  private get to() { const h = this.f.fight.hero.pos; return this.kangs ? { ...this.door.to(MAT.kangs, 0, 0.12), y: h.y } : { x: h.x, y: h.y, z: h.z }; }
  fight(): boolean {
    const { f, b, gap, to } = this, before = this.door.dir(0, 1.65 + (f.kind.radius - 0.42)), x = to.x + before.x - f.pos.x, z = to.z + before.z - f.pos.z, l = Math.hypot(x, z);
    b.face(to, 8); this.up = false;
    if (l > 0.14) b.step(x / l, z / l, Math.min(f.kind.speed, 0.6 + l * 2.6));
    if (gap.mine === f && l < 0.5 && gap.goes()) b.ask(this.does);
    return true;
  }
  aim(act: Act): boolean { if (!this.kangs) return false; this.b.face(this.to, 12); act.tell.yaw = this.f.facing; act.tell.at = { ...this.f.pos }; return true; }
  // (Kang's bar is up a moment before it lands: for his own man, and for the last one, whom they stop together)
  during(_: Act, left: number): void { if (!this.up && left < 0.25 && (this.kangs || this.gap.last())) { this.up = true; this.gap.raises(); } }
  strike(act: Act): boolean { if (!this.kangs) return false; act.over = true; this.gap.meets(this.f); return true; }
}

/** `door`: the gap; `high`: the ground before it, so far out (m, from the sill); `from`: so far out the first of them stand. The people who don't fight are the
 *  place's own, told in the door's metres (AtDoor) */
export const matAt = (door: Doorway, high: (z: number) => number, from: number): Beat => ({ game, fresh }) => {
  const { fight } = game, { hero } = fight, down = door.dir(0, 1), kangs = door.to(MAT.kangs, 0, 0.12), folk = Folk.of(game); if (fresh) game.put('mat');
  const back = lends(fight, 'stop');
  const kang = folk.put('kang', MAT.kangs, 0.12, 0, 0), stand = new Two(fight, { at: door.to(0, 0, 0.1), out: door.out, wide: 1.1, inside: door.to(0, 0, -6) });
  kang.looks = null;
  let sent = 0, next = 0.4, inside = 0, quiet = 0, told = false, beside = 0, went = 0, waited = 0, his = -9, bar = -9, over = false; const falls: { f: Foe; at: number }[] = [];
  /** (the game he is in, not the door's own) */ const sound = (id: string, at: Vec): void => game.sound(id, door.from(at));
  /** only the men of this fight: the city's gangs are in the same list, and are neither counted nor sent away */ const men = new Set<Foe>(), here = (): Foe[] => fight.foes.filter((f) => men.has(f) && f.open && f.alive);
  /** the front rank takes the rest with it, one after the other, and those who had it twice stay down there */
  const push = (): void => {
    his = bar = -9; sound('land_heavy', door.to(0, 0, 1.2)); game.cam.shake(0.4); { const m = fight.fighter; if (m.alive) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * MAT.gives); }
    for (const f of here()) { const r = stand.rel(f.pos); if (r.out > -0.3 && r.out < MAT.far && !falls.some((x) => x.f === f)) falls.push({ f, at: fight.time + Math.max(0, r.out - 1.2) * MAT.falls }); }
  };
  const gap: Gap = {
    mine: null, kangs: null,
    ready: (f) => f.alive && f.st === 'fight' && !f.act && Math.hypot(door.from(f.pos).x - MAT.kangs, door.from(f.pos).z - 1.77) < 0.6,
    goes: () => went < MAT.learns || (gap.kangs !== null && gap.ready(gap.kangs)) || waited > MAT.waits,
    last: () => gap.kangs === null && here().length === 1,
    raises: () => folk.stops('kang'),
    meets: (f) => {
      bar = fight.time; sound('table_tap', kangs); sound('parry', kangs);
      if (bar - his < MAT.same) { push(); return; }
      f.hit({ amount: Math.ceil(f.maxHp * MAT.bar), poise: 4, knock: 6, heavy: true, dx: down.x, dz: down.z }); if (f.alive) f.reel(0.8, true);
    },
  };
  stand.onEvent((e) => {
    if (e.type === 'in') inside++;
    if (e.type === 'stopped') { his = fight.time; sound('table_tap', hero.pos); if (his - bar < MAT.same || gap.last()) push(); }
  });
  // his man lifts his arm, and Kang's man does the same: that one's blow is Kang's to stop, and takes nobody's turn from him
  const deaf = fight.on((e) => {
    if (over || e.type !== 'tell' || e.tell.foe !== gap.mine) return;
    const k = gap.kangs, together = went++ >= MAT.learns; waited = 0;
    if (!k || !gap.ready(k)) return;
    k.begin({ ...k.kind.attacks[0], mul: 0 }, e.tell.strikeAt + (together ? MAT.once : MAT.apart));
    const { tells } = fight.director, i = tells.findIndex((t) => t.foe === k); if (i >= 0) tells.splice(i, 1);
  });
  const send = (): void => {
    const kind = kindOf(sent), z = from + (sent % 3) * 0.8, x = sent % 2 ? 1.1 : -1.1;
    const f = fight.spawn('cleaver_boy', Math.max(1, fight.fighter.level), door.to(x, high(z) + 0.1, z), { facing: door.out + Math.PI, committed: true, own: stand.wants({ ...kind, mind: (f, b) => new InFront(f, b, gap, kind.attacks[0].id, door) }) });
    men.add(f); f.wake(); sent++;
  };
  /** whoever is on his feet and nearest to an empty place has it. (Two others nearer than he: they send him to the ranks, so his place is theirs. Kang's man back there is never ready, and no push would ever come) */
  const up = new Map<Foe, number>(), rail = (dt: number): void => {
    for (const f of here()) {
      const { out, side } = stand.rel(f.pos), to = Math.sign(side || 1), t = f.st === 'fight' && !f.act && door.from(f.pos).y - high(out) > MAT.rail.high ? (up.get(f) ?? 0) + dt : 0; up.set(f, t);
      if (t > MAT.rail.after) { up.set(f, 0); const d = door.dir(-to * 3.8, 0.4); f.hurl(d.x, d.z, 2.6); continue; }
      const d = door.dir(to, 0), v = f.vel.x * d.x + f.vel.z * d.z; if (f.st === 'down' && Math.abs(side) > MAT.rail.side && out < MAT.rail.ends && v > 0) { f.vel.x -= d.x * v; f.vel.z -= d.z * v; }
    }
  };
  const places = (): void => {
    const free = (f: Foe | null): boolean => !f || !f.alive || !f.open || f.st === 'air' || f.st === 'down' || stand.rel(f.pos).out > 3.6 || (!f.act && stand.place(f) > 1);
    if (free(gap.mine)) gap.mine = null; if (free(gap.kangs)) gap.kangs = null;
    if (gap.mine && gap.kangs) return;
    for (const f of here().filter((o) => o !== gap.mine && o !== gap.kangs && o.st === 'fight' && stand.rel(o.pos).out < 3.6 && stand.place(o) < 2).sort((a, b) => stand.rel(a.pos).out - stand.rel(b.pos).out)) { if (!gap.mine) gap.mine = f; else if (!gap.kangs) gap.kangs = f; }
  };
  const fenced = stand.fence(0.8), fence = fight.moves!, out = (): boolean => stand.rel(hero.pos).out - stand.line > MAT.leaves, off = (): boolean => out() || stand.rel(hero.pos).side < MAT.over, strikes = new Set(['attack', 'heavy', 'fire', 'rise', 'sweep', 'ultimate']);
  /** the way back to it on his own feet, for a stick under a lens that looks along `yaw`: in the city a cut takes him down the landing's low steps, and no single stride goes up those */
  const home = (yaw: number): { x: number; y: number } => { const { out, side } = stand.rel(hero.pos), d = door.dir(MAT.his - side, stand.line - out), l = Math.hypot(d.x, d.z) || 1, s = Math.sin(yaw), c = Math.cos(yaw); return { x: (d.x * c - d.z * s) / l, y: -(d.x * s + d.z * c) / l }; };
  // (a cut takes him forward, and three of them half way down the stair: there he has no business)
  const mats: MoveLayer = {
    fences: fence.fences,
    hands: (c, look) => { const m = fence.hands(c, look) ?? c; return off() ? { move: home(look.yaw), isHeld: (a) => !strikes.has(a) && m.isHeld(a), heldFor: (a) => (strikes.has(a) ? 0 : m.heldFor(a)), consume: (a, b) => !strikes.has(a) && m.consume(a, b) } : m; },
    after: (look) => { fence.after(look); const { fighter: f } = fight; if (out() && f.alive && !f.floored && !f.act) f.step(door.out + Math.PI, stand.rel(hero.pos).out - stand.line, MAT.home); },
    meets: (t, m, d, h) => fence.meets(t, m, d, h), may: (w) => fence.may(w),
  };
  fight.moves = mats; const free = (): void => { if (fight.moves === mats) fight.moves = fence; fenced(); };
  return {
    hands: 'all', /** (for a bot) */ stand, get count() { return `${sent - here().length - inside} of ${MAT.all}`; },
    tick(dt) {
      stand.tick(); rail(dt); places(); if (gap.mine && !gap.mine.act) waited += dt;
      const near = Math.hypot(hero.pos.x - kangs.x, hero.pos.z - kangs.z) < 2.2; /* (in the fight: said just before it, the line would wait for it to be over) */ beside = near && fight.fighting ? beside + dt : 0; if (!told && beside > 0.25) { told = true; game.cue('beside-kang'); }
      const n = here().length; next -= dt;
      if (next <= 0 && sent < MAT.all && n < MAT.up && !(sent === MAT.all / 2 && n)) { send(); next = sent === MAT.all / 2 ? MAT.breath : MAT.every; }
      for (let i = falls.length; i--;) if (fight.time >= falls[i].at) {
        const { f } = falls.splice(i, 1)[0]; if (!f.alive || !f.open) continue;
        f.hit({ amount: Math.ceil(f.maxHp * MAT.costs), poise: 9, knock: 0, heavy: true, dx: down.x, dz: down.z }); if (f.alive) f.hurl(down.x * 5.5, down.z * 5.5, 3.2);
      }
      if (fight.fighter.down || game.hero.dead || inside >= MAT.most) return 'lost';
      quiet = sent === MAT.all && !n ? quiet + dt : 0; return quiet > 1.2 ? 'done' : 'on';
    },
    stop() { over = true; deaf(); free(); back(); stand.end(); for (const f of men) if (f.alive && !f.gone) fight.remove(f); },
  } as Playing;
};
/** on the old stair */
export const mat: Beat = matAt(new Doorway(), groundAt, 8);
