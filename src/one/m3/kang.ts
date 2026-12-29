// Kang on his step (missions/m01-m05.md, M3, "The boss: Kang"). Nothing moves him: whoever cuts at him goes down the stair, and whoever dashes at him goes
// further. Then he swings, once and honestly, and somebody who stands still and holds his blade up is not moved either. Each blow that is stopped
// after the first takes his heel back by an inch; the fifth inch takes it over the sill. His heel is his bar: there is no other.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Lens, Playing } from '../../../pages/one/types';
import quest from '../../../story/quests/m3.json';
import { clamp } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { dressed } from '../../foes/m1';
import { M } from '../../metrics';
import type { Stop } from '../../moves/arts/stop';
import { lends } from '../../moves/lent';
import type { Moves } from '../../moves/moves';
import { cut } from '../../moves/page/people';
import { KANG } from './kang-look';
import { Doorway } from './where';

export const RULES = {
  /** where he stands (m, out from the sill), and where he is once his heel is over it; so many inches between the two */
  stands: 0.62, over: -0.1, inches: 5,
  /** nobody comes nearer to the sill than this (m) */
  gate: 0.35,
  /** steps down the stair: for a cut, or a blow that was not stopped; for a dash. The first of them, how long one is (m), and how fast he goes (m/s) */
  thrown: { cut: 6, dash: 12, from: 3.2, run: 0.34, pace: 7 },
  /** what it costs him (share of his health) */
  costs: 0.07,
  /** and what his blow does (against an ordinary one): "it would break a leg". Less for somebody who has been beaten by him once, and twice */
  weighs: [2.8, 1.6, 0.8],
  /** Nothing works: so many tries, or so long (s), and Kang begins */
  tries: 2, waits: 22,
  /** between two of his blows (s): at first, and at the end */
  rests: [2.6, 1.8],
  /** and after an empty breath */
  breath: 0.5,
  /** a blow stopped, and he may be cut at without paying for it for so long (s): the arm goes there by itself */
  open: 1.3,
  /** down the stair so often and not one blow stopped: he says where to look, it stands on the screen, and he begins (`tries`), so that whoever does as it says has something to block. Later on, missed so often on the same inch, it stands there again */
  says: 2, shows: 2, anew: 2,
  /** from further off than this (m) it says first that he has to go up to him */
  near: 2.8,
  /** missed this often on the same inch, each warning is so much longer */
  eases: 2, by: 1.3,
  /** the shoes and the sill are looked at for so long (s) */
  shoes: 0.85,
  /** from his heel on the carpet to the end (s) */
  after: 1.4,
} as const;
const DT = M.tick;
const IRON = new THREE.MeshStandardNodeMaterial({ color: 0x3b3d41, roughness: 0.5, metalness: 0.7 });

/** what he does at each inch. The two names are the sergeant's (foes/clips), whose arm this is */
const over = (wind: number, o: Partial<Attack> = {}): Attack => cut({ id: 'over', name: 'The iron bar', does: 'hold', wind, recover: 1, cd: 0, from: [0, 3], reach: 3.3, arc: 200, heavy: true, knock: 0, mul: 1, ...o });
/** `empty`: so many breaths before it with no blow in them. The first one moves nobody: it is where he finds out that he can stand there. Then an inch each */
export const BLOWS: readonly { empty: number; a: Attack }[] = [
  // a big, plain, honest one, with a full second of warning
  { empty: 0, a: over(1.1) }, { empty: 0, a: over(1) },
  // quicker, and he breathes in once for nothing
  { empty: 1, a: over(0.85) },
  // he breathes in, and waits
  { empty: 0, a: over(1.9) },
  // both: one for nothing, and then he waits
  { empty: 1, a: over(1.5) },
  { empty: 2, a: over(0.8) },
];
const BREATH = over(0.8, { feint: true, recover: 0.02 });

export type KangEvent = 'click' | 'throws' | 'swings' | 'inch' | 'over';
export class Kang implements Mind {
  readonly look: Shown = { stance: 'stand' }; readonly rooted = true; readonly stays = true; readonly dogged = true;
  /** blows stopped, and times he was sent down the stair before Kang began */
  stood = 0; tried = 0;
  /** every time he went down, whatever for */
  thrown = 0;
  /** A cut can meet the bar even while Kang is swinging, with no throw. */
  private denied = 0;
  /** he strikes now, and no longer only stands there */
  strikes = false;
  t = 0; private rest = 1.2; private z: number = RULES.stands; private openT = 0; private missed = 0; private empty = 0; private was: Foe['act'] = null; private eased = -1;
  /** how far down the stair he has to go (z, m), how long he has been on his way, and how long this stretch of it takes (s) */
  private sends: { to: number; t: number; next: number } | null = null;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly at: { x: number; y: number }, private readonly tells: (e: KangEvent) => void, private readonly weight: number = RULES.weighs[0], /** where the sill lies; all numbers here are measured from it */ private readonly door = new Doorway()) {}
  private puts(x: number, y: number, z: number): void { this.f.fight.hero.teleport(this.door.to(x, y, z)); }
  private drivesOut(): void { const d = this.door.dir(0, RULES.thrown.pace); this.f.fight.hero.drive(d.x, d.z); }
  /** inches he has given */
  get heel(): number { return Math.max(0, this.stood - 1); }
  get over(): boolean { return this.heel >= RULES.inches; }
  /** it is time to say it in so many words */
  get hints(): boolean { return !this.over && (this.denied >= RULES.shows || (this.stood ? this.missed >= RULES.anew : this.thrown >= RULES.shows)); }
  /** He strikes nobody from here (`over`: 3 m), and each throw sends one down to 5: who blocks there blocks nothing */
  get far(): boolean { const h = this.f.fight.hero.pos, p = this.f.pos; return !this.f.act && Math.hypot(h.x - p.x, h.z - p.z) > RULES.near; }
  /** he breathes in, and there is no blow in it */
  private get breathes(): boolean { return this.f.act?.tell.attack.feint === true; }
  /** where he is on his way back (m, out from the sill) */
  get spot(): number { return RULES.stands + ((RULES.over - RULES.stands) * this.heel) / RULES.inches; }

  tick(): void {
    const { f, door } = this, { fighter, hero } = f.fight, h = door.from(hero.pos), me = door.from(f.pos);
    this.t += DT; this.openT -= DT; f.hookRest = 9; // (nothing moves him: no hook either)
    if (this.over) return;
    if (!this.strikes && (this.tried >= RULES.tries || this.t > RULES.waits)) { this.strikes = true; this.rest = 0.9; }
    // past him, over him, or in a dash right at him: the bar comes down like a gate
    const near = Math.hypot(h.x - me.x, h.z - me.z), dashes = hero.st === 'dodge' && (this.breathes ? near < 3.4 : near < 1.5 && h.z < me.z + 1.4);
    if (!this.sends && fighter.alive && (h.z < RULES.gate || dashes)) this.throws(this.breathes ? RULES.thrown.cut : RULES.thrown.dash);
    this.drives();
    // (and whatever he was in the middle of, a wall or a leap: not one step further than this)
    if (fighter.alive && h.z < RULES.gate - 0.02) { this.puts(h.x, h.y, RULES.gate); this.drivesOut(); }
    const a = f.act; if (a && a !== this.was) this.tells('swings');
    if (!a && this.was?.tell.attack.feint) { this.empty++; this.rest = RULES.breath; }
    this.was = a;
  }
  /** in short stretches, as soon as his feet are on something: a long one would end over the edge of the first step */
  private drives(): void {
    const s = this.sends, { fighter, hero } = this.f.fight, h = this.door.from(hero.pos); if (!s) return;
    const left = s.to - h.z;
    if ((s.t += DT) > 2.5 || left < 0.2 || !fighter.alive) { this.sends = null; return; }
    // over him, or up the wall beside the door: off it, and out through the air till there is something under his feet
    if (hero.st !== 'move' && hero.st !== 'stun') this.puts(h.x, h.y, Math.max(h.z, RULES.gate));
    if (!hero.grounded) { this.drivesOut(); return; }
    if (s.t < s.next) return;
    const far = Math.min(1.1, left), secs = far / RULES.thrown.pace;
    if (fighter.step(this.door.out + Math.atan2(clamp(this.at.x - h.x, -1, 1), left), far, secs)) s.next = s.t + secs;
  }
  private throws(steps: number, costs = true): void {
    if (this.sends) return;
    this.sends = { to: RULES.thrown.from + steps * RULES.thrown.run, t: 0, next: 0 }; if (!this.strikes) this.tried++;
    this.thrown++; this.tells('click'); this.tells('throws');
    if (costs) this.f.fight.fighter.scathe('the iron bar', RULES.costs, { y: 0, ...this.door.dir(0, 1) }, 0, 'stagger');
  }
  fight(): boolean {
    const { b, f } = this;
    b.face(f.fight.hero.pos, 6);
    if (this.over || !this.strikes || (this.rest -= DT) > 0) return true;
    // (missed twice on the same inch: he gives him more time for it)
    const { empty, a } = BLOWS[this.stood], k = this.missed >= RULES.eases ? 1 : 0, dry = this.empty < empty ? 1 : 0, id = this.stood * 4 + k * 2 + dry;
    if (this.eased !== id) { this.eased = id; f.change([dry ? BREATH : { ...a, mul: a.mul * this.weight, wind: a.wind * (k ? RULES.by : 1) }], f.kind.speed, 1, true); }
    b.ask('over');
    return true;
  }
  /** he has landed one, or it went past */
  strike(act: { t: number; a: Attack }): boolean { if (act.t <= 0 && !act.a.feint) { this.rest = this.pause; this.empty = 0; } return false; }
  private get pause(): number { const [a, z] = RULES.rests; return a + ((z - a) * this.heel) / RULES.inches; }
  hit(): void { this.missed++; this.throws(RULES.thrown.cut, false); }
  /** (moves/arts/stop.ts) he stood still, and it stopped there */
  stopped(): void {
    if (this.over) return;
    this.stood++; this.denied = this.missed = this.empty = 0; this.openT = RULES.open; this.rest = this.pause + 0.6;
    this.tells('click'); if (this.heel) this.tells(this.over ? 'over' : 'inch');
  }
  /** (nobody breaks him: he gives an inch, and stands) */
  parried(): void { if (this.f.st === 'broken') this.b.enter('stagger'); }
  /** he takes everything on the bar, and pushes. Not in the middle of his own blow: that one is coming anyway; but an empty breath is there for just that */
  blow(_b: Blow) {
    this.f.fight.emit({ type: 'clang' });
    this.denied++;
    if (this.openT <= 0 && (!this.f.act || this.breathes) && !this.over) this.throws(RULES.thrown.cut);
    const weak = this.over ? { word: 'Heel over', line: 'His heel is over the sill.' } : { word: 'Iron bar', line: 'Stand still. Block the bar to move his heel.' };
    return { amount: 0, poise: 0, knock: 0, blocked: true, weak };
  }
  slips(): boolean { return false; }
  last(): boolean { return true; }
  move(): boolean {
    const { f, b } = this;
    this.z += (this.spot - this.z) * (1 - Math.exp(-9 * DT));
    b.put(this.door.to(this.at.x, this.at.y + M.bodySkin, this.z)); f.grounded = true;
    return true;
  }
}

/** low beside the sill: his heel, the brass, and what is left between the two. The gap is the picture, so it stands in the middle of it */
export const shoes = (z: number, side = 1, door = new Doorway()): Lens => {
  const mid = z / 2, eye = { x: 1.12 * side, y: 0.21, z: mid + 0.5 }, at = { x: 0, y: 0.1, z: mid }, dx = at.x - eye.x, dz = at.z - eye.z;
  return { eye: door.to(eye.x, eye.y, eye.z), look: { yaw: door.out + Math.atan2(-dx, -dz), pitch: Math.atan2(at.y - eye.y, Math.hypot(dx, dz)) }, fov: 40, near: 0.05 };
};
const kind = (made: (m: Kang) => void, at: { x: number; y: number }, tells: (e: KangEvent) => void, weight: number, door: Doorway): OwnKind => ({
  id: 'sergeant', family: 'gang', name: 'Kang', zh: '', levels: [1, 20], outline: '', asks: 'Stand still, and hold your blade up.', /* (so many that the screen shows neither a bar nor a number: `endless`, src/mmo/hud/target.ts) */ hp: 1e5, speed: 0, keep: 2, poise: 1e4, radius: 0.36, height: 1.76, elite: true,
  attacks: [BLOWS[0].a], mind: (f: Foe, b: Grip) => { const m = new Kang(f, b, at, tells, weight, door); made(m); return m; },
} as OwnKind);

/** the quest's own words for it */
const TASK = quest.steps.find((s) => s.id === 'one-step')!.text;
/** the fight as the page plays it, and `kang` for a test that wants to look at him */
export function kangOn({ game, fresh, tries }: Pick<Cue, 'game' | 'fresh' | 'tries'>, door = new Doorway()): { kang: Kang; playing: Playing } {
  const { fight, marks } = game; if (fresh) game.put('before-kang');
  /* (what he is about to learn here he can do here already) */ const back = lends(fight, 'stop');
  const at = marks.kang ? door.from(marks.kang.at) : { x: 0, y: 0, z: RULES.stands }; let mind!: Kang, look = 0, side = 1, left: number = RULES.after, on = true;
  const f = fight.spawn('cleaver_boy', fight.fighter.level, door.to(at.x, at.y, RULES.stands), { own: kind((m) => { mind = m; }, at, (e) => {
    if (e === 'click') game.sound('table_tap', f.chest);
    // (his own words for it, "Feet first.": the page has them for a new try, and says them then by itself)
    if (e === 'throws' && !tries && !mind.stood && mind.thrown === RULES.says) game.cue('again');
    if (e === 'throws') game.sound('land_heavy', f.pos);
    if (e === 'inch' || e === 'over') { look = RULES.shoes * (e === 'over' ? 1.5 : 1); side = door.from(fight.hero.pos).x > 0 ? -1 : 1; game.sound('step_stone', f.pos); }
    if (e === 'over') { fight.slow(0.35, 0.6); game.show('door', 'down'); }
  }, RULES.weighs[Math.min(tries, RULES.weighs.length - 1)], door), facing: door.out, committed: true });
  f.wake();
  // (the sergeant's stick has a live tip: this is a plain bar)
  for (const o of dressed(game, f, KANG).body.sockets.gripR.children) if (o instanceof THREE.Mesh) o.material = IRON;
  // (he has been here before: he has seen that nothing works)
  if (tries > 0) { mind.strikes = true; mind.thrown = RULES.shows; }
  fight.on((e) => { if (on && e.type === 'hurt' && e.tell.foe === f) mind.hit(); }, f);
  return { kang: mind, playing: {
    // (the task alone, and under it as his bar what is left of the way to the sill)
    hands: 'all', duel: true, only: true, get todo() { return { text: TASK, share: 1 - mind.heel / RULES.inches }; },
    tick(dt: number) { if (fight.fighter.down || game.hero.dead) return 'lost' as const; if (!mind.over) return 'on' as const; return (left -= dt) <= 0 ? 'done' as const : 'on' as const; },
    lens(dt: number) { return (look -= dt) > 0 ? shoes(mind.spot, side, door) : null; },
    /* (one hold stops one blow. Who did as it says and held on stopped the first, and the second threw him down the stair) */ get prompt() {
      const stop = (fight.moves as Moves | null)?.arts?.find((a) => a.id === 'stop') as Stop | undefined;
      if (!mind.over && stop?.used) return { press: 'parry' as const, text: 'Let go. Block again.' };
      if (!mind.hints) return null;
      return mind.far ? { press: 'walk' as const, text: 'Step up to Kang' } : { press: 'parry' as const, text: 'Stand still. Block to shift his heel.' };
    },
    stop() { on = false; back(); if (!f.gone) fight.remove(f); },
  } as Playing & { only: true; todo: { text: string; share: number } } };
}
export const kang: Beat = (c) => kangOn(c).playing;
/** the same in the city, before a door that looks some other way */
export const kangAt = (door: Doorway): Beat => (c) => kangOn(c, door).playing;
