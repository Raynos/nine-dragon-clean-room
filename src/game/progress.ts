// What the Courier has won: XP, level, coins, a keener blade. Levels 1 to 6 for the first slice. A level is felt in
// four ways: the wounds close, there is more health, blows land harder (balance.ts), and new weapons arrive.
import { heroHp } from '../combat/balance';
import { WEAPONS, weaponAt } from '../combat/data';

export const TOP_LEVEL = 6;
/** XP from one level to the next. The main line and the fights on its way are enough; the sides come on top. */
export const NEXT = [100, 210, 320, 440, 560] as const;
/** Cumulative XP needed for levels 1–6. Index by level minus one. */
export const MIN_XP: readonly number[] = NEXT.reduce<number[]>((totals, need) => [...totals, totals[totals.length - 1] + need], [0]);
/** a stall in West Market hones the blade: each edge is this much weapon tier over what the level gives */
export const EDGE = { tier: 0.15, price: [40, 90, 160] as const };

export interface ProgressSave {
  level: number;
  xp: number;
  /** XP earned after the chapter's level cap, kept separately from level advancement. */
  bankedXp?: number;
  coins: number;
  edge: number;
  /** what they bought: game/shop.ts */ lining: number;
  buns: number;
}
export const newProgress = (): ProgressSave => ({ level: 1, xp: 0, coins: 0, edge: 0, lining: 0, buns: 0 });
export interface Grown { level: number; health: number; weapon: string | null }

export class Progress {
  constructor(readonly save: ProgressSave = newProgress(), private readonly stackKit = false) {}
  /** 0 to 1, to the next level */
  get share(): number { const n = NEXT[this.save.level - 1]; return n ? this.save.xp / n : 1; }
  get totalXp(): number { return MIN_XP[this.save.level - 1] + this.save.xp; }
  /** adds XP and returns the levels it brought */
  gain(xp: number): Grown[] {
    const s = this.save, out: Grown[] = [];
    if (!Number.isFinite(xp) || xp <= 0) return out;
    s.xp += Math.min(Number.MAX_SAFE_INTEGER, Math.round(xp));
    while (s.level < TOP_LEVEL && s.xp >= NEXT[s.level - 1]) {
      s.xp -= NEXT[s.level - 1];
      s.level++;
      const weapon = weaponAt(s.level, this.stackKit);
      out.push({ level: s.level, health: heroHp(s.level) - heroHp(s.level - 1), weapon: weapon ? WEAPONS[weapon].name : null });
    }
    if (s.level === TOP_LEVEL && s.xp > 0) {
      s.bankedXp = Math.min(Number.MAX_SAFE_INTEGER, (s.bankedXp ?? 0) + s.xp);
      s.xp = 0;
    }
    return out;
  }
  /** coins in a fallen foe's pockets: a few, and an elite's purse */
  static purse(level: number, elite: boolean, roll: number): number { return Math.round((elite ? 12 : 2) + level * (elite ? 3 : 1) * (0.6 + roll * 0.8)); }
}
