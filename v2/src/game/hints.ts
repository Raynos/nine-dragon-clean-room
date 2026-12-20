// What a new player is told about the buttons: one thing at a time, when it is first of use, and never again once
// they have done it. Two wordings: thumbs and keys.
import { keyName, type Deed } from '../core/keys';
import { M } from '../metrics';
import { deed, icon } from '../ui/icons';
import { COUNTER } from '../combat/data';
import { settings } from '../ui/settings';
import type { Game } from './game';

interface Hint { id: string; touch: string | ((g: Game) => string); keys: string | ((g: Game) => string); when(g: Game, s: Seen): boolean; done(g: Game, s: Seen): boolean; /** shown this long at most (s) */ most?: number }
/** what the player has done so far */
export interface Seen { walked: number; looked: number; sprinted: number; hits: number; dodged: number; parried: boolean; countered: boolean; carried: boolean; glided: number }

const walks = (): string => (settings.left ? 'Right thumb walks, left thumb looks' : 'Left thumb walks, right thumb looks');
/** the key for it, as the player has it now */
const K = (...d: Deed[]): string => d.map((x) => keyName(settings.keys[x])).join(' ');
const goal = (g: Game): string | undefined => g.log.tracked()?.step.goal.do;
/** (said a few steps before the edge: on it there is no time to read) */
const brink = (g: Game): boolean => { const l = g.log.tracked()?.step.goal, t = g.target(); return l?.do === 'go' && !!l.leap && !!t && t.left < 16 && Math.abs(t.at.y - g.at(l.leap).y) < 1; };
// The first exchange is taught in play. A heavy or a projectile must
// never borrow the timing prompt for an ordinary blade.
const coming = (g: Game) => g.fight.director.tells.find(t => !t.done && !t.struck && t.attack.mul > 0);
const HINTS: readonly Hint[] = [
  { id: 'heavy', touch: `Heavy attack · Tap ${deed('dodge')} to dodge`, keys: () => `Heavy attack · ${K('dodge')} to dodge`,
    when: g => !!coming(g)?.attack.heavy, done: (_, s) => s.dodged >= 2, most: 8 },
  { id: 'counter', touch: `Tap ${deed('cut')} to counter`, keys: () => `${K('attack')} to counter`,
    when: g => g.fight.fighter.counter > 0 && !g.fight.fighter.finish, done: (_, s) => s.countered, most: 5 },
  { id: 'parry', touch: `Parry · Tap ${deed('parry')} just before impact`, keys: () => `Parry · ${K('parry')} just before impact`,
    when: g => {
      const a = coming(g)?.attack;
      return a?.strike === 'arc' && !a.heavy && g.fight.fighter.drawn === 'melee' && g.fight.hero.grounded && g.fight.hero.st === 'move';
    }, done: (_, s) => s.parried, most: 8 },
  { id: 'hook', touch: `Tap ${icon('grapple')} when the green mark is over you`, keys: () => `${K('grapple')} throws your hook at the green mark`, when: (g) => goal(g) === 'hook', done: () => false },
  { id: 'steam', touch: `Into the steam: ${icon('jump')}, then hold it`, keys: () => `Into the steam: ${K('jump')}, then hold it`, when: (g) => !!g.rising && g.rising !== 'over' && g.fight.hero.st !== 'glide' && (g.target()?.dist ?? 99) < 12, done: () => false },
  { id: 'off-steam', touch: 'Now glide to the yellow mark', keys: 'Now glide to the yellow mark', when: (g) => g.rising === 'over', done: () => false, most: 5 },
  { id: 'glide', touch: `Jump off, then hold ${icon('jump')} to glide`, keys: () => `Jump off, then hold ${K('jump')} to glide`, when: (g) => (!!g.leaping || brink(g)) && g.fight.hero.st !== 'glide', done: (_, s) => s.glided > 0.5 },
  { id: 'fold', touch: `Tap ${icon('jump')} to let go`, keys: () => `Tap ${K('jump')} to let go`, when: (g) => !!g.leaping && g.fight.hero.st === 'glide', done: (g, s) => s.glided > 0.5 && g.fight.hero.grounded, most: 6 },
  { id: 'cut', touch: `Tap ${icon('cut')} to strike`, keys: 'Click to strike', when: (g) => g.fight.fighting && !coming(g) && g.fight.fighter.counter <= 0 && g.fight.fighter.drawn === 'melee', done: (_, s) => s.hits >= 2, most: 12 },
  { id: 'dodge', touch: `Red shape on the floor? Tap ${icon('dodge')}`, keys: () => `Red shape on the floor? ${K('dodge')} dodges`, when: (g, s) => g.fight.fighting && s.hits >= 2, done: (_, s) => s.dodged >= 2, most: 14 },
  { id: 'aboard', touch: 'Stand still. The train goes by itself', keys: 'Stand still. The train goes by itself', when: (g) => goal(g) === 'ride' && g.riding && !g.atStop && !g.high, done: (_, s) => s.carried, most: 10 },
  { id: 'out', touch: (g) => `Your stop. The door is ${g.door}`, keys: (g) => `Your stop. The door is ${g.door}`, when: (g) => g.yourStop && goal(g) !== 'ride' && !!g.door, done: () => false },
  { id: 'doors', touch: 'Wait here. Step in when the doors open', keys: 'Wait here. Step in when the doors open', when: (g) => goal(g) === 'ride' && !g.riding && !g.high && (g.target()?.left ?? 99) < 12, done: (_, s) => s.carried },
  { id: 'walk', touch: walks, keys: () => `${K('forward', 'left', 'back', 'right')} move · Mouse look`, when: (g) => g.target() !== null, done: (_, s) => s.walked > 4, most: 5 },
  { id: 'walk-about', touch: walks, keys: () => `Click, then ${K('forward', 'left', 'back', 'right')} to walk and the mouse to look`, when: (g) => g.over, done: (_, s) => s.walked > 12 },
  { id: 'run', touch: 'Push the walking thumb right out to run', keys: () => `Tap and hold ${K('dodge')} to run`, when: (g, s) => s.walked > 25 && !g.fight.fighting && g.fight.hero.grounded, done: (_, s) => s.sprinted > 1, most: 9 },
];

export class Hints {
  readonly seen: Seen = { walked: 0, looked: 0, sprinted: 0, hits: 0, dodged: 0, parried: false, countered: false, carried: false, glided: 0 };
  private readonly over = new Set<string>();
  private readonly shown = new Map<string, number>();
  private visible: string | null = null;
  /** what is said now */
  now: Hint | null = null;
  private was: { x: number; z: number } | null = null;
  constructor(private readonly g: Game) {
    g.fight.on(e => {
      if (e.type === 'hit') this.seen.hits++;
      if (e.type === 'evade') this.seen.dodged++;
      if (e.type === 'parry') this.seen.parried = true;
      if (e.type === 'swing' && e.move === COUNTER.id) this.seen.countered = true;
    });
  }
  tick(): void { this.now = this.pick(); }
  /** Banners and local chatter can cover a hint even when the game would offer it. */
  present(hint: Hint | null): void { this.visible = hint?.id ?? null; }
  private pick(): Hint | null {
    const { g, seen } = this, { hero } = g.fight, h = hero.pos;
    if (this.was && !g.riding && !g.framed && hero.grounded) seen.walked += Math.min(0.5, Math.hypot(h.x - this.was.x, h.z - this.was.z));
    this.was = { x: h.x, z: h.z };
    if (hero.st === 'glide') seen.glided += M.tick;
    if (hero.sprinting) seen.sprinted += M.tick;
    if (g.riding && g.fight.time > 1 && goal(g) !== 'ride' && !g.atStop) seen.carried = true;
    // (one thing at a time: a hint waits for whoever is talking, and its time does not run while it does)
    if (g.framed || g.shop || g.box || g.saying || g.fight.fighter.down) return null;
    for (const t of HINTS) {
      if (this.over.has(t.id)) continue;
      if (t.done(g, seen)) { this.over.add(t.id); continue; }
      if (!t.when(g, seen)) continue;
      const n = (this.shown.get(t.id) ?? 0) + (this.visible === t.id ? M.tick : 0);
      if (this.visible === t.id) this.shown.set(t.id, n);
      if (t.most && n > t.most) { this.over.add(t.id); continue; }
      return t;
    }
    return null;
  }
}
