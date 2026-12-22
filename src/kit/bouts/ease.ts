// P18, the same fight on easy, on normal and on hard: two waves of the company's own, in one plain yard. What differs is in
// src/combat/ease.ts and pace.ts; here is only the fight.
import { Bot, ORDINARY } from '../../combat/bot';
import { EASE, type EaseId } from '../../combat/ease';
import type { Vec } from '../../core/hook';
import { send } from '../../foes/kinds';
import type { Bout, Scene, Yard } from '../bout';
import { block } from '../grey';
import type { Game } from '../room';

const LEVEL = 4, WAVES = [['baton', 'baton', 'spear'], ['shield', 'baton', 'rifle', 'baton']] as const;
export class Eased implements Game {
  readonly goal = 'Beat them'; readonly said: string[] = [];
  ended: Game['ended'] = null;
  private wave = 0;
  constructor(readonly s: Scene, ease: EaseId) { s.fight.ease = EASE[ease]; this.next(); }
  private next(): void {
    const h = this.s.hero.pos, ids = WAVES[this.wave++];
    // (from the side of the yard he is not on)
    const away = Math.atan2(-h.x, -h.z) || 0;
    ids.forEach((id, i) => { const a = away + (i - (ids.length - 1) / 2) * 0.45, f = send(this.s.fight, id, LEVEL, { x: Math.sin(a) * 9, y: 0, z: Math.cos(a) * 9 }); f.wake(); });
  }
  get up(): number { return this.s.fight.foes.filter((f) => f.open).length; }
  get count(): string { return `${this.wave} of ${WAVES.length}`; }
  tick(): void {
    if (this.s.fight.fighter.down) this.ended = 'failed';
    else if (!this.up) { if (this.wave < WAVES.length) this.next(); else this.ended = 'done'; }
  }
}
function yard(): Yard {
  return {
    solids: [block(-14, 14, -1, 0, -14, 14, 'floor'), block(-14.5, -14, 0, 4, -14, 14), block(14, 14.5, 0, 4, -14, 14), block(-14, 14, 0, 4, -14.5, -14), block(-14, 14, 0, 4, 14, 14.5), block(-8, -5.5, 0, 1.2, -3, -1), block(5.5, 7.5, 0, 1.2, 2, 4.5)],
    spawn: { x: 0, y: 0, z: 9 } as Vec, facing: Math.PI,
  };
}
export const bouts: Bout<Eased>[] = (['easy', 'normal', 'hard'] as const).map((id) => ({
  id: `ease-${id}`, name: `The same fight, ${id}`, row: 'P18', level: LEVEL,
  keys: { easy: 'One comes at a time, nobody strikes from behind you, and they let you get your breath.', normal: 'As the fight is made.', hard: 'Two at once, with shorter warnings, and from behind too.' }[id],
  yard, begin: (s) => new Eased(s, id),
  bot: (_g, s, how) => new Bot(s.fight, ORDINARY, `${how}${s.fight.rng.next?.() ?? ''}`, { ranged: false, hook: false, heavy: true }),
}));
