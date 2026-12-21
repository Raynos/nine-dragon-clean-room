import type { Game } from '../game/game';
import { ENDGAMES } from '../places/stack/storeroom';
import { attempt, PROBLEMS } from './xiangqi';

// Only solved positions go into the save. Turning a page, asking for help,
// losing or leaving the table costs nothing and never advances a delivery.
export class TeaTable {
  private seated = false;
  constructor(private readonly g: Game) {}

  private get inReach() {
    const { hero: { pos }, log } = this.g;
    return log.flag('second-latch') && log.flag('tea-room') &&
      Math.hypot(pos.x-ENDGAMES.x,pos.y-ENDGAMES.y,pos.z-ENDGAMES.z) <= 2.2;
  }
  get pending() { return this.seated && this.inReach; }
  sit() { this.seated = this.inReach; }
  leave() { this.seated = false; }
  solved(index: number) { return !!PROBLEMS[index] && this.g.log.flag(PROBLEMS[index].id); }
  get count() { return PROBLEMS.filter(p => this.g.log.flag(p.id)).length; }
  get stamped() { return this.count === PROBLEMS.length; }
  get next() { return Math.max(0, PROBLEMS.findIndex(p => !this.g.log.flag(p.id))); }
  play(index: number, from: number, to: number) {
    if (!this.pending || !PROBLEMS[index]) return null;
    const result = attempt(PROBLEMS[index].board,from,to);
    if (!result) return null;
    const paid = result.mate && !this.solved(index) ? 3 + index : 0;
    if (paid) {
      this.g.log.raise(PROBLEMS[index].id);
      this.g.earn(paid);
    }
    return { ...result, paid };
  }
}
