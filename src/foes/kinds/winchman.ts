// The winchman: the lift riggers' foreman, a hook in either hand, and both lines run to the drum on his back. He throws the one,
// and it stays where it bit. He throws the other. Then the drum turns, and both come home at once, through whoever stands between
// them and him. A line cut by itself costs him a moment. Cut while the other is out, there is nothing left to hold against it: the
// other one pulls him off his feet. And while nobody keeps him busy he walks to the brake.
import type { Vec } from '../../core/hook';
import { flat, way } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const DT = 1 / 60;
export const WINCH = {
  /** s he reels: one line cut, and one cut while the other is out */
  one: 1, both: 3.4,
  /** he throws from this far (m); how near to a hook that comes home one is caught (m); how fast it comes (m/s) */
  near: 2.5, wide: 0.75, home: 22,
  /** to the brake: how fast (m/s), how near he has to be (m), how long he leans on it (s), how long a cut keeps his mind off it (s) */
  walk: 3.4, reach: 1.1, pull: 1.6, minds: 3,
  /** he goes there when the hero is this far off (m), or for so long after both hooks came home (s) */
  far: 4.2, after: 2.6,
} as const;

export class Winchman implements Mind {
  readonly look: Shown = { stance: 'coil', line: null, lines: [null, null], gone: [false, false] };
  readonly restless = true;
  /** at the lever he is not idle: without this he was sent off again after a second, and never got it down */
  get stays(): boolean { return this.look.stance === 'brake'; }
  readonly swivel = 4;
  /** where the hooks that are out have bitten, the first one first: for whoever draws the lines */
  readonly bitten: Vec[] = [];
  /** where the brake stands, set by the place. Null: there is none, and he only fights */
  brake: Vec | null = null;
  /** he got there */
  braked = false;
  /** 0 to 1, how far the lever is */
  lever = 0;
  private free = 0;
  private busy = 0;
  private reeling = false;
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  get winded(): boolean { return this.f.soft > 1; }
  /** what is out, for whoever draws it: the hooks that lie, and the fist whose hook is in the air. `home`: how far they have come home (m) */
  private shows(flying = false, home = 0): void {
    const { f: { pos }, bitten: [l = null, r = null] } = this, on = (to: Vec | null): Vec | null => { if (!to || !home) return to; const w = way(pos, to), at = w.d - home; return at > 0.4 ? { x: pos.x + w.x * at, y: to.y, z: pos.z + w.z * at } : null; }, lines = [on(l), on(r)] as const;
    this.look.lines = lines; this.look.gone = [!!lines[0] || (flying && !l), !!lines[1] || (flying && !!l)];
  }
  tick(): void {
    const { f, look, bitten } = this;
    this.free = Math.max(0, this.free - DT); this.busy = Math.max(0, this.busy - DT);
    if (f.st === 'fight' || f.st === 'attack') { this.reeling = false; return; }
    // a cut line has cracked him already (fighter.ts); how long he pays for it depends on what else is out
    this.lever = 0; look.line = null;
    if (f.st === 'stagger' && f.soft > 1 && !this.reeling) {
      this.reeling = true;
      if (bitten.length) { const w = way(f.pos, bitten[0]); f.crack(WINCH.both); this.b.shove(w.x * 5, w.z * 5); f.fight.emit({ type: 'clang' }); look.stance = 'down'; }
      else { f.reel(WINCH.one, true); look.stance = 'coil'; }
    }
    bitten.length = 0; this.shows();
  }
  fight(): boolean {
    const { f, b, look, bitten } = this, h = f.fight.hero.pos, w = way(h, f.pos); look.line = null;
    if (bitten.length === 1) { look.stance = 'rag'; b.face(h, 6); b.rest('right', 0); b.ask('right', { far: true, blind: true }); return true; }
    if (bitten.length > 1) { look.stance = 'taut'; b.face(h, 3); b.rest('haul', 0); b.ask('haul', { far: true, blind: true }); return true; }
    if (this.brake && !this.braked && this.busy <= 0 && (this.free > 0 || w.d > WINCH.far)) {
      if (flat(f.pos, this.brake) <= WINCH.reach) {
        look.stance = 'brake'; b.face(this.brake, 8);
        if ((this.lever += DT / WINCH.pull) >= 1) { this.lever = 1; this.braked = true; f.fight.emit({ type: 'clang' }); }
        return true;
      }
      this.lever = 0; look.stance = 'coil';
      if (b.go(this.brake, WINCH.walk)) return true;
    }
    this.lever = 0; look.stance = 'coil'; b.face(h, 5);
    if (w.d < WINCH.near) { if (!b.ask('irons') && !b.step(w.x, w.z, 2.6)) b.step(w.z, -w.x, 2.6); return true; }
    if (b.ask('left')) return true;
    if (w.d > 6) b.go(f.fight.heroGround, f.kind.speed); else if (!b.step(w.z, -w.x, 1.8)) b.step(-w.z, w.x, 1.8);
    return true;
  }
  /** the haul shows the line that is nearer to the hero: that is the one he can cut */
  aim(act: Act): boolean {
    if (act.a.id !== 'haul' || this.bitten.length < 2) return false;
    const { f } = this, h = f.fight.hero.pos, [p, q] = this.bitten, to = off(h, f.pos, p) <= off(h, f.pos, q) ? p : q, w = way(f.pos, to), y = f.pos.y + 1.1;
    act.tell.at = { x: f.pos.x, y, z: f.pos.z }; act.tell.to = { x: to.x, y, z: to.z }; act.tell.yaw = Math.atan2(w.x, w.z);
    act.dir.x = -w.x; act.dir.y = 0; act.dir.z = -w.z;
    return true;
  }
  during({ a, tell }: Act): void { const irons = a.id === 'irons'; this.look.stance = irons ? 'coil' : a.id === 'haul' ? 'taut' : 'rag'; this.look.line = irons ? null : tell.to; }
  strike(act: Act): boolean {
    const { f } = this, { a, tell, dir } = act;
    if (a.id === 'haul') return this.haul(act);
    if (a.id !== 'left' && a.id !== 'right') return false;
    if (act.shots === 0) {
      act.shots = 1; tell.flying++; this.shows(true);
      f.fight.shots.fire({ by: f, tell, p: tell.at, d: { ...dir }, speed: a.speed!, far: Math.min(a.far!, flat(tell.at, tell.to!) + 0.5), r: a.reach,
        onHero: () => { act.hit = true; f.fight.fighter.hurt(tell, f.damageMul(a), dir, a.knock ?? 0, false); },
        // it stays where it bit, on the floor under there
        onEnd: (at) => { if (f.alive && f.act === act) { this.bitten.push({ x: at.x, y: f.pos.y, z: at.z }); this.shows(); } } });
    } else if (tell.flying <= 0) act.over = true;
    return true;
  }
  /** both at once: whoever stands on a line when its hook comes by is caught, and brought along */
  private haul(act: Act): boolean {
    const { f } = this, { a, tell, t } = act, h = f.fight.hero.pos; let coming = false;
    for (const to of this.bitten) {
      const w = way(f.pos, to), at = w.d - WINCH.home * Math.max(0, t); if (at <= 0.4) continue;
      coming = true;
      if (act.hit || Math.hypot(h.x - f.pos.x - w.x * at, h.z - f.pos.z - w.z * at) > WINCH.wide || h.y - f.pos.y > 1) continue;
      act.hit = true; if (f.fight.fighter.hurt(tell, f.damageMul(a), { x: -w.x, y: 0, z: -w.z }, 0, !!a.heavy)) f.fight.fighter.drag(f);
    }
    if (!coming) { this.bitten.length = 0; this.look.line = null; this.free = WINCH.after; act.over = true; }
    this.shows(false, WINCH.home * Math.max(0, t));
    return true;
  }
  struck(): void { this.busy = WINCH.minds; this.lever = 0; }
}
/** how far p is from the line between a and b, level (m) */
function off(p: Vec, a: Vec, b: Vec): number {
  const x = b.x - a.x, z = b.z - a.z, u = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(p.x - a.x - u * x, p.z - a.z - u * z);
}

export const kind: OwnKind = {
  id: 'winchman', family: 'works', name: 'Winchman', zh: '絞車長', levels: [7, 12], strong: true, elite: true, heavy: true,
  outline: 'The biggest of the riggers: a drum on his back as wide as he is, two cranks, and a hook as long as a forearm in either fist.',
  asks: 'Let him throw both. Cut one line while the other is out, and the other pulls him down.',
  hp: 10.8, speed: 4.4, keep: 5, poise: 9, radius: 0.5, height: 1.93,
  attacks: [
    { id: 'left', name: 'First hook', strike: 'pull', from: [WINCH.near, 14], wind: 1.05, lock: 0.45, recover: 0.1, cd: 2.6, mul: 0.55, reach: 0.22, speed: 30, far: 16, knock: 1, sever: true },
    { id: 'right', name: 'Second hook', strike: 'pull', from: [0, 16], wind: 0.95, lock: 0.5, recover: 0.1, cd: 0, mul: 0.55, reach: 0.22, speed: 30, far: 16, knock: 1, sever: true, chained: true },
    { id: 'haul', name: 'Both home', strike: 'pull', from: [0, 16], wind: 0.95, lock: 0.5, recover: 1.1, cd: 0, mul: 1.2, reach: 0.75, speed: 22, far: 16, heavy: true, sever: true, chained: true },
    { id: 'irons', name: 'Both irons', strike: 'arc', does: 'parry', from: [0, 2.7], wind: 0.8, recover: 0.95, cd: 1.8, mul: 1.1, reach: 2.4, arc: 130, lunge: 0.5, knock: 4 },
  ],
  mind: (f, b) => new Winchman(f, b),
};
