// One game, being played: by a hero, in a fight's world, on ground that has the game's own walls. It hands the game what it asks
// for and does to the hero what the game says. No screen and no sound: `ears` hears of those.
import type { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import { send } from '../foes/kinds';
import { M } from '../metrics';
import type { Hands } from '../play/ask';
import { off, type Game } from './game';

export interface Ears { cue(name: string): void; sound(name: string, at?: Vec, loud?: number): void; chose?(mark: string): string | null }
/** how far the stick goes for that speed (actors/mover.ts: under 0.45 he walks, whatever it says) */
const stickFor = (pace: number): number => (pace < M.walkSpeed ? 0.2 * pace / M.walkSpeed : pace < M.runSpeed * 0.45 ? 0.4 : Math.min(1, pace / M.runSpeed));
const NONE: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };

export class Playing {
  private hits = 0;
  private sent = 0;
  private was: Vec;
  constructor(readonly game: Game, readonly fight: Fight, private readonly ears: Ears) {
    fight.on((e) => { if (e.type === 'hit') this.hits++; });
    fight.hero.umbrella = !game.full;
    fight.hero.teleport({ ...game.start }, Math.PI); this.was = { ...game.start };
  }
  get over(): boolean { return this.game.over; }
  /** once a tick, before the fight's own */
  tick(hands: Hands): void {
    const { game, fight, ears } = this, { hero, fighter } = fight;
    const speed = Math.hypot(hero.pos.x - this.was.x, hero.pos.z - this.was.z) / M.tick; this.was = { ...hero.pos };
    game.tick({
      dt: M.tick, him: { ...hero.pos }, speed: speed > M.topSpeed ? 0 : speed, hands, cue: (n) => ears.cue(n), sound: (n, at, loud) => ears.sound(n, at, loud),
      put: (at) => { hero.teleport({ ...at }); this.was = { ...at }; },
      hurt: (share) => { fighter.hp = Math.max(1, fighter.hp - fighter.maxHp * share); },
      send: (foes) => { for (const f of foes) { send(fight, f.kind, fighter.level, f.at).wake(); this.sent++; } },
      left: () => fight.foes.filter((f) => f.alive && !f.yielded).length, landed: () => this.hits,
      chose: (m) => ears.chose?.(m) ?? null, foes: () => fight.foes.filter((f) => f.alive && !f.yielded).map((f) => ({ id: f.id, at: { ...f.pos }, facing: f.facing, open: ['stagger', 'broken', 'down', 'air'].includes(f.st), health: f.hp / f.maxHp })),
      brace: (id, health, least, quick) => { const f = fight.foes.find((x) => x.id === id); if (f) { f.change(f.kind.attacks, f.kind.speed * quick, Math.floor(f.maxHp * least)); f.hp = Math.max(f.hp, Math.round(f.maxHp * health)); } },
      reel: (id, secs) => { fight.foes.find((f) => f.id === id)?.reel(secs, true); }, drop: (id) => { fight.foes.find((f) => f.id === id)?.overboard(); }, drag: (k) => fight.slow(k, M.tick * 3),
    });
    this.hits = 0;
    const p = game.pinned;
    if (p && (!hero.grounded || off(hero.pos, p) > 0.3 || Math.abs(hero.pos.y - p.y) > 0.3)) { hero.teleport({ ...p }); this.was = { ...p }; }
  }
  /** his own buttons, as far as the game leaves them to him */
  controls(c: FightControls): FightControls {
    const { game } = this;
    if (game.pinned || game.table) return NONE;
    if (game.full) return { move: c.move, isHeld: (b) => (b === 'jump' || b === 'sprint') && c.isHeld(b), heldFor: (b) => (b === 'jump' ? c.heldFor(b) : 0), consume: (b, early) => b === 'jump' && c.consume(b, early) };
    if (game.pace === Infinity) return c;
    const l = Math.hypot(c.move.x, c.move.y), most = stickFor(game.pace), k = l > most ? most / l : 1;
    // (whoever creeps, or has somebody by the arm, neither sprints nor jumps nor rolls)
    const no = (b: string): boolean => b === 'sprint' || b === 'jump' || b === 'dodge' || b === 'grapple';
    return { move: { x: c.move.x * k, y: c.move.y * k }, isHeld: (b) => !no(b) && c.isHeld(b), heldFor: (b) => (no(b) ? 0 : c.heldFor(b)), consume: (b, early) => !no(b) && c.consume(b, early) };
  }
}
