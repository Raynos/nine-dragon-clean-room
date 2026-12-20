import { HAWK_RIFLE, STACK_HAWK } from '../combat/boss';
import type { FightEvent } from '../combat/events';
import { PERKS } from '../game/items';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { HAWK_ARENA } from '../places/stack/hawk';
import type { Offer } from './chapter';
import { storyWave } from './encounters';

export const HAWK_DEN = 'dragon-vein:hawk';
export const HAWK_FLAGS = ['hawk-duel', 'hawk-pipe', 'hawk-yielded'] as const;
type Phase = 0 | 1 | 2;
type Vent = { at: Vec; phase: 1 | 2; rise?: boolean; offset: number };
const vents: readonly Vent[] = [
  { at: HAWK_ARENA.riser, phase: 1, rise: true, offset: 0 },
  { at: HAWK_ARENA.duelVent, phase: 1, offset: 3.6 },
  { at: HAWK_ARENA.pipeVents[0], phase: 2, offset: 0 },
  { at: HAWK_ARENA.pipeVents[1], phase: 2, offset: 3.6 },
];
const PERIOD = 7.2, HISS = 1.45, BLOW = 2.9;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const hawkPhase = (g: Game): Phase => g.log.flag('hawk-pipe') ? 2 : g.log.flag('hawk-duel') ? 1 : 0;

export class Hawk {
  private body: Foe | null = null;
  private travelling = false;
  private advance = false;
  private rebuild = false;
  private time = 0;
  private heard = false;
  private previous: ('still' | 'hiss' | 'blow')[] = [];
  private touched = new Set<number>();
  constructor(private readonly g: Game) { g.fight.on((e) => this.fought(e)); }

  private get current(): boolean {
    const goal = this.g.log.step('hawk')?.goal;
    return goal?.do === 'fight' && goal.den === HAWK_DEN;
  }
  get checkpoint() { return this.current ? HAWK_ARENA.checkpoints[hawkPhase(this.g)] : null; }
  private get phase() {
    if (this.g.log.flag('hawk-yielded')) return 'verdict';
    if (!this.current) return 'idle';
    return (['sight', 'steam', 'pipe'] as const)[hawkPhase(this.g)];
  }
  get objective(): { at: Vec; text: string } | null {
    if (!this.current || this.g.log.flag('hawk-yielded')) return null;
    const { hero } = this.g, p = hawkPhase(this.g);
    if (!p) return { at: this.body?.pos ?? HAWK_ARENA.posts[0], text: 'Break Hawk’s sight line and close the gap' };
    if (p === 1) return hero.pos.y < 213.5
      ? { at: HAWK_ARENA.riser, text: 'Ride the steam or take the Works stairs' }
      : { at: HAWK_ARENA.posts[1], text: 'Duel Hawk on the upper ring' };
    if (hero.pos.x > 7 && hero.pos.y < 213.5) {
      return { at: HAWK_ARENA.lowerStairs, text: 'Follow the service stairs back to the red main' };
    }
    return { at: hero.pos.x < -9 ? HAWK_ARENA.pipeEntry : HAWK_ARENA.posts[2], text: 'Face Hawk on the red main' };
  }
  get state() {
    const phase = this.phase, shot = this.body?.act?.tell;
    const live = (phase === 'sight' || phase === 'steam') && !!shot && shot.attack.id === HAWK_RIFLE && !shot.cancelled && !shot.struck && !!shot.to;
    const aim = live ? { from: shot.at, to: shot.to!, seconds: Math.max(0, shot.strikeAt - this.g.fight.time),
      blocked: !this.g.fight.clear(shot.at, this.g.hero.eye), locked: shot.locked } : null;
    return { phase, at: this.body?.pos ?? this.objective?.at ?? null, shot: aim, travelling: this.travelling,
      vents: vents.map((v, i) => ({ at: v.at, phase: this.previous[i] ?? 'still', lift: !!v.rise })) } as const;
  }

  tick(): void {
    const { g } = this, { fight, hero } = g;
    if (!this.current || g.log.flag('hawk-yielded')) { this.clearSteam(); return; }
    if (g.framed || fight.fighter.down) { this.clearSteam(); return; }
    const part = hawkPhase(g);
    if (this.rebuild || this.body?.gone) {
      // A revival empties the den at its original floor. Build the ledge
      // they actually reached after the previous body has been removed.
      if (fight.boss.foe?.den === HAWK_DEN) fight.boss.clear();
      fight.dens.remove(HAWK_DEN);
      this.body = null;
      this.travelling = false;
      this.rebuild = false;
    }
    if (!fight.dens.has(HAWK_DEN)) storyWave(g, HAWK_DEN);
    const f = fight.dens.of(HAWK_DEN).find((x) => x.alive && x.awake);
    if (f && f !== this.body) {
      this.body = f;
      this.travelling = false;
      this.advance = false;
      if (part) fight.boss.stageHawk(f, part);
      else if (!this.heard) { this.heard = true; g.bark('hawk.sight'); }
    }
    if (f && fight.boss.foe === f && fight.boss.st === 'fight') {
      if (this.travelling && part) this.follow(f, part);
      else if (part && fight.boss.part !== part) fight.boss.stageHawk(f, part);
      else if (part < 2 && (this.advance || f.hp <= Math.floor(f.maxHp * STACK_HAWK.parts[part + 1].at))) this.next(part);
      else if (part === 1) f.stayAtPost(hero.pos.y < 213.4);
      else if (part === 2 && (hero.pos.y < 213.4 || hero.pos.x < 8)) f.hold(.12);
    }
    if (part === 0 || !this.body?.alive) { this.clearSteam(); return; }
    this.steam(part);
  }
  private next(from: Phase): void {
    this.travelling = true;
    this.advance = false;
    this.time = 0;
    this.clearSteam();
    this.g.log.raise(from === 0 ? 'hawk-duel' : 'hawk-pipe');
    this.g.bark(from === 0 ? 'hawk.steam' : 'hawk.pipe');
  }
  private follow(f: Foe, part: 1 | 2): void {
    const to = HAWK_ARENA.posts[part];
    if (distance(f.pos, to) < 1.1 && f.grounded) {
      if (this.g.fight.boss.stageHawk(f, part)) this.travelling = false;
      return;
    }
    if (!f.routing && f.st === 'fight') f.routeTo(to, false, 24);
  }

  private steam(part: 1 | 2): void {
    this.time += M.tick;
    const { g } = this, { fight, hero } = g, foe = this.body!;
    for (const [i, v] of vents.entries()) {
      if (v.phase !== part) continue;
      const time = (this.time + v.offset) % PERIOD;
      const phase = time < HISS ? 'hiss' : time < HISS + BLOW ? 'blow' : 'still';
      if (this.previous[i] !== phase) {
        this.previous[i] = phase;
        this.touched.delete(i);
        this.touched.delete(i + vents.length);
        if (phase !== 'still') fight.emit({ type: 'boss', what: phase, at: v.at, foe });
        hero.place.setDraft(`hawk-${i}`, phase === 'blow' ? { ...v.at, r: v.rise ? 1.75 : 1.4,
          y0: v.at.y - .12, y1: v.at.y + (v.rise ? 12.5 : 5), lift: v.rise ? 8.5 : 6, keeps: v.rise ? 2.4 : undefined } : null);
      }
      if (phase !== 'blow') continue;
      if (!this.touched.has(i) && hero.grounded && distance(hero.pos, v.at) < 1.22 && hero.toss(v.rise ? 15 : 11)) {
        this.touched.add(i);
        if (!v.rise) {
          const dir = hero.pos.z < 53 ? -1 : 1;
          const shove = fight.fighter.hasPerk('blue-rupture') ? PERKS['blue-rupture'].shove : 1;
          hero.drive(1.2 * shove, dir * 4.8 * shove);
        }
        fight.emit({ type: 'boss', what: 'thrown', at: hero.pos, foe });
      }
      if (!this.travelling && foe.grounded && distance(foe.pos, v.at) < 1.2 && !this.touched.has(i + vents.length)) {
        this.touched.add(i + vents.length);
        foe.crack(1.85);
        fight.emit({ type: 'boss', what: 'caught', at: foe.chest, foe });
      }
    }
  }
  private clearSteam(): void {
    if (!this.previous.length) return;
    for (const i of vents.keys()) this.g.hero.place.setDraft(`hawk-${i}`, null);
    this.previous = [];
    this.touched.clear();
  }
  offer(add: Offer): void {
    if (this.phase !== 'steam' || this.g.fight.fighter.down || !this.body?.awake) return;
    add(HAWK_ARENA.riser, 2.25, 'Release the Works steam', () => {
      if ((this.time % PERIOD) >= HISS + BLOW) this.time = 0;
      this.g.say('Hold jump to open the umbrella after the steam lifts you.');
    });
  }
  private fought(e: FightEvent): void {
    if (e.type === 'boss_yield' && e.foe.den === HAWK_DEN) {
      this.g.log.raise('hawk-yielded');
      this.clearSteam();
    } else if (e.type === 'kill' && e.foe.den === HAWK_DEN && !this.g.log.flag('hawk-yielded')) {
      this.rebuild = true;
    } else if (e.type === 'parry' && e.tell.foe.den === HAWK_DEN && e.precise && e.near && !this.travelling) {
      const phase = hawkPhase(this.g);
      if (phase < 2) this.advance = true;
      else e.tell.foe.crack(1.5);
    }
  }
}
