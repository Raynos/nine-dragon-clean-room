// What the Courier has won: XP, level, coins, a keener blade. Levels 1 to 6 for the first slice. A level is felt in
// four ways: the wounds close, there is more health, blows land harder (balance.ts), and at 2 and 4 a new weapon.
import { heroHp } from '../combat/balance';
import { WEAPONS } from '../combat/data';

export const TOP_LEVEL = 6;
/** XP from one level to the next. The main line and the fights on its way are enough; the sides come on top. */
export const NEXT = [100, 210, 320, 440, 560] as const;
/** a stall in West Market hones the blade: each edge is this much weapon tier over what the level gives */
export const EDGE = { tier: 0.15, price: [40, 90, 160] as const };

export interface ProgressSave { level: number; xp: number; coins: number; edge: number }
export const newProgress = (): ProgressSave => ({ level: 1, xp: 0, coins: 0, edge: 0 });
export interface Grown { level: number; health: number; weapon: string | null }

export class Progress {
  constructor(readonly save: ProgressSave = newProgress()) {}
  /** 0 to 1, to the next level */
  get share(): number { const n = NEXT[this.save.level - 1]; return n ? this.save.xp / n : 1; }
  /** adds XP and returns the levels it brought */
  gain(xp: number): Grown[] {
    const s = this.save, out: Grown[] = [];
    s.xp += Math.max(0, Math.round(xp));
    while (s.level < TOP_LEVEL && s.xp >= NEXT[s.level - 1]) {
      s.xp -= NEXT[s.level - 1];
      s.level++;
      out.push({ level: s.level, health: heroHp(s.level) - heroHp(s.level - 1), weapon: Object.values(WEAPONS).find((w) => w.unlock === s.level)?.name ?? null });
    }
    if (s.level >= TOP_LEVEL) s.xp = 0;
    return out;
  }
  /** coins in a fallen foe's pockets: a few, and an elite's purse */
  static purse(level: number, elite: boolean, roll: number): number { return Math.round((elite ? 12 : 2) + level * (elite ? 3 : 1) * (0.6 + roll * 0.8)); }
  get edgePrice(): number | null { return EDGE.price[this.save.edge] ?? null; }
  hone(): boolean {
    const p = this.edgePrice;
    if (p === null || this.save.coins < p) return false;
    this.save.coins -= p; this.save.edge++;
    return true;
  }
}
