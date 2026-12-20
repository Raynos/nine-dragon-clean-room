import { writeFileSync } from 'node:fs';
import type { Game } from '../../src/game/game';
import { M } from '../../src/metrics';

function purse(g: Game) {
  const { level, xp, coins, bankedXp = 0 } = g.progress.save;
  const { parts, bag, claimBox, worn, rewards } = g.save.gear;
  return { level, xp, bankedXp, coins, parts, items: bag.length + claimBox.length, worn: { ...worn }, rewards: [...rewards] };
}

function mission(g: Game, id: string) {
  return {
    id, start: Math.round(g.save.seconds), end: 0, entry: purse(g), exit: purse(g), fightTicks: 0, downs: 0,
    stepXp: 0, completionXp: 0, encounterXp: {} as Record<string, number>, coinsFromFoes: 0, earnedCoins: 0,
    unlocks: [] as { t: number; step: string | null; level: number; weapon: string | null }[],
  };
}

/** The ordinary journey records the production events. Attach again when it opens a saved chapter. */
export class JourneyEconomy {
  private readonly missions: ReturnType<typeof mission>[] = [];
  private active: ReturnType<typeof mission> | undefined;
  private nextAward: 'stepXp' | 'completionXp' | null = null;
  private completed = false;

  attach(g: Game): void {
    g.on(e => {
      if (e.type === 'quest' && e.quest.main) {
        this.finish(g);
        this.active = mission(g, e.quest.id);
        this.missions.push(this.active);
      }
      const m = this.active;
      if (!m) return;
      if (e.type === 'quest_done' && e.quest.id === m.id) { this.nextAward = 'completionXp'; this.completed = true; }
      if (e.type === 'step_done' && e.quest.id === m.id && e.step.xp) this.nextAward = 'stepXp';
      if (e.type === 'xp' && this.nextAward) { m[this.nextAward] += e.n; this.nextAward = null; }
      if (e.type === 'loot') m.coinsFromFoes += e.coins;
      if (e.type === 'coins') m.earnedCoins += e.n;
      if (e.type === 'down') m.downs++;
      if (e.type === 'level') {
        const { level, weapon } = e.grown;
        m.unlocks.push({ t: Math.round(g.save.seconds), step: g.log.step(m.id)?.text ?? null, level, weapon });
      }
    });
    g.fight.on(e => {
      const m = this.active;
      if (m && e.type === 'kill' && e.credited) m.encounterXp[e.foe.den] = (m.encounterXp[e.foe.den] ?? 0) + e.xp;
    });
  }
  tick(g: Game): void {
    if (this.active && g.fight.fighting) this.active.fightTicks++;
    this.finish(g);
    this.nextAward = null;
  }
  private finish(g: Game): void {
    if (this.completed && this.active) {
      this.active.exit = purse(g);
      this.active.end = Math.round(g.save.seconds);
      this.active = undefined;
      this.completed = false;
    }
  }
  write(path: string, branch: string): void {
    const missions = this.missions.map(({ fightTicks, ...data }) => ({ ...data, fightSeconds: Math.round(fightTicks * M.tick) }));
    writeFileSync(`${path}.${branch}.json`, JSON.stringify({ branch, missions }, null, 2));
  }
}
