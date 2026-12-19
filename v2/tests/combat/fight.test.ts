// Whole fights, played by a bot with an ordinary player's eyes and thumbs, and long soaks of the arena. These
// hold the rules R1 broke: two attackers at most of every kind, no untold hit, nobody stuck behind a wall.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY } from '../../src/combat/bot';
import type { Foe } from '../../src/foes/foe';
import { FOES, KIND_IDS, KINDS, type KindId } from '../../src/foes/data';
import { M } from '../../src/metrics';
import type { Tell } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { angDiff } from '../../src/core/rng';
import { arenaRing, ring, type Ring } from './ring';

const share = (r: Ring) => r.fighter.hp / r.fighter.maxHp;

/** what must hold on every tick of every fight, whoever is winning */
class Watch {
  most = 0; ticks = 0; busy = 0; off: string[] = []; stuck: string[] = [];
  private off_ = new Map<Foe, number>();
  constructor(private r: Ring) {}
  tick(): void {
    const { fight } = this.r;
    this.ticks++;
    // counted from what is really going on, not from the director's own books
    const at = new Set(fight.foes.filter((f) => f.alive && f.act && !f.act.over).map((f) => f));
    for (const s of fight.shots.live) if (s.by !== 'hero') at.add(s.by);
    this.most = Math.max(this.most, at.size);
    if (at.size) this.busy++;
    for (const f of fight.foes) {
      if (!f.alive) continue;
      if (f.stuck > 3) this.stuck.push(`${f.kind.id} ${f.st}`);
      // standing somewhere no way leads
      const lost = f.grounded && !fight.nav.nearest(f.pos, 1);
      const t = lost ? (this.off_.get(f) ?? 0) + M.tick : 0;
      this.off_.set(f, t);
      if (t > 1) this.off.push(`${f.kind.id} ${f.st} at ${f.pos.x.toFixed(1)},${f.pos.y.toFixed(1)},${f.pos.z.toFixed(1)}`);
    }
  }
}

/** For each hurt, how far outside the last drawn warning the hero's body was, in metres: 0 is inside it. The shapes
 *  are the ones combat/view.ts draws, as they stood on the tick before the blow. */
class Drawn {
  out: { what: string; by: number }[] = [];
  private seen = new Map<Tell, { at: Vec; yaw: number; spot: Vec | null; to: Vec | null }>();
  constructor(private r: Ring) { r.fight.on((e) => { if (e.type === 'hurt') this.judge(e.tell); }); }
  tick(): void {
    for (const f of this.r.fight.foes) {
      const t = f.act?.tell;
      if (t && (!t.struck || t.attack.strike === 'dash')) this.seen.set(t, { at: { ...t.at }, yaw: t.yaw, spot: t.spot && { ...t.spot }, to: t.to && { ...t.to } });
    }
  }
  private judge(t: Tell): void {
    const a = t.attack, s = this.seen.get(t), h = this.r.hero.pos, what = `${t.foe.kind.id} ${a.id}`;
    if (!s) { this.out.push({ what, by: Infinity }); return; }
    const c = s.spot ?? s.at, dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz);
    let by: number;
    if (a.strike === 'leap') by = d - a.reach;
    else if (s.to) {
      // to the drawn line, turned by as much as a burst sweeps to either side
      const lx = s.to.x - s.at.x, lz = s.to.z - s.at.z, l = Math.hypot(lx, lz) || 1;
      const x = h.x - s.at.x, z = h.z - s.at.z, along = Math.max(0, Math.min(l, (x * lx + z * lz) / l));
      const off = Math.hypot(x - (lx / l) * along, z - (lz / l) * along);
      by = off - a.reach - along * Math.tan((((a.sweep ?? 0) / 2) * Math.PI) / 180);
    } else {
      const half = (((a.arc ?? 360) / 2) * Math.PI) / 180, turn = Math.abs(angDiff(s.yaw, Math.atan2(dx, dz)));
      by = Math.max(d - a.reach - (a.lunge ?? 0), turn > half && d > 0.5 ? d * Math.sin(Math.min(Math.PI / 2, turn - half)) : 0);
    }
    this.out.push({ what, by: Math.max(0, by - M.bodyRadius) });
  }
}

/** every hurt has a telegraph that stood long enough */
function told(r: Ring): { hurts: number; least: number } {
  const tells = new Map(r.of('tell').map((e) => [e.tell.id, e.t]));
  let least = Infinity;
  const hurts = r.of('hurt');
  for (const h of hurts) {
    const a = h.tell.attack, shown = tells.get(h.tell.id);
    expect(shown, `${h.tell.foe.kind.id} ${a.id} was never told`).toBeDefined();
    const warn = h.t - shown!;
    expect(warn, `${h.tell.foe.kind.id} ${a.id}`).toBeGreaterThanOrEqual((a.strike === 'leap' ? 0.7 : 0.5) - 1e-6);
    least = Math.min(least, warn);
  }
  return { hurts: hurts.length, least };
}

describe('a crowd', () => {
  it('ten foes of every kind at once: never more than two attack, melee, shots, smoke, marks, calls and elites together', async () => {
    const kinds: KindId[] = ['cleaver_boy', 'toll_shooter', 'runner', 'red_pole', 'painted_knife', 'rope_dart', 'lantern_smoker', 'visor_gunner', 'lookout', 'neon_hawk', 'hopper'];
    const total = { ticks: 0, busy: 0, hurts: 0, kinds: new Set<string>() }, out: Drawn['out'] = [];
    for (const seed of [1, 2, 3]) {
      const r = await ring({ level: 6, seed });
      r.face(kinds, 9);
      r.play(ORDINARY, seed);
      const w = new Watch(r), drawn = new Drawn(r);
      // the hero cannot die here: the sample has to be long
      for (let i = 0; i < 100 / M.tick; i++) {
        r.tick(); w.tick(); drawn.tick();
        r.fighter.hp = Math.max(r.fighter.hp, r.fighter.maxHp * 0.6);
        if (i % 300 === 0) for (const k of kinds) if (!r.fight.foes.some((f) => f.kind.id === k)) { const p = r.fight.nav.nearest({ x: r.fight.rng.range(-20, 20), y: 50, z: r.fight.rng.range(-20, 20) }, 4)!; r.fight.spawn(k, 6, p).wake(); }
      }
      out.push(...drawn.out);
      expect(w.most).toBe(FOES.slots);
      expect(w.off).toEqual([]);
      expect(w.stuck).toEqual([]);
      total.ticks += w.ticks; total.busy += w.busy; total.hurts += told(r).hurts;
      for (const t of r.of('tell')) total.kinds.add(t.tell.attack.strike);
      // two blows never fall together: the mercy after one covers the other
      const hs = r.of('hurt');
      for (let i = 1; i < hs.length; i++) expect(hs[i].t - hs[i - 1].t).toBeGreaterThan(0.4);
    }
    inside(out);
    expect(total.hurts).toBeGreaterThan(40);
    expect(total.busy / total.ticks).toBeGreaterThan(0.5); // and it is a fight, not a queue
    expect([...total.kinds].sort()).toEqual(['arc', 'call', 'dash', 'leap', 'mark', 'pull', 'ring', 'shot', 'smoke'].filter((k) => k !== 'leap' || total.kinds.has('leap')));
  }, 60_000);
});

/** the worst of each blow, and none of them outside by more than one tick of sprinting */
function inside(out: Drawn['out']): void {
  const worst = new Map<string, number>(), n = new Map<string, number>();
  for (const o of out) { worst.set(o.what, Math.max(worst.get(o.what) ?? 0, o.by)); n.set(o.what, (n.get(o.what) ?? 0) + 1); }
  console.info('outside the drawn shape, worst in metres:', [...worst].map(([k, v]) => `${k} ${v.toFixed(2)} (${n.get(k)})`).join(', '));
  for (const [k, v] of worst) expect(v, k).toBeLessThanOrEqual(0.15);
}

describe('the soak', () => {
  it('ten minutes round the arena: foes stay on the floor, nobody sticks, every hit was told', async () => {
    const w: Watch[] = [], totals = { hurts: 0, kills: 0, downs: 0, leaps: 0, least: Infinity, rescued: 0, hops: 0, lost: 0, yanks: 0, drops: 0 };
    const hops = new Map<Foe, number>(), out: Drawn['out'] = [];
    for (const [seed, level] of [[1, 2], [2, 4], [3, 6], [4, 5]] as const) {
      const r = await arenaRing(level, { seed }), b = r.play(ORDINARY, seed), watch = new Watch(r), drawn = new Drawn(r), rooms = r.arena.dens;
      w.push(watch);
      let den = 0, t = 0;
      for (let i = 0; i < 150 / M.tick; i++) {
        r.tick(); watch.tick(); drawn.tick(); t += M.tick;
        if (!b.goal || t > 22 || (!r.fight.fighting && Math.hypot(b.goal.x - r.hero.pos.x, b.goal.z - r.hero.pos.z) < 1.5)) {
          const d = rooms[den++ % rooms.length].box;
          b.goal = r.fight.nav.nearest({ x: r.fight.rng.range(d.min.x + 2, d.max.x - 2), y: r.hero.pos.y, z: r.fight.rng.range(d.min.z + 2, d.max.z - 2) }, 8);
          t = 0;
        }
        for (const f of r.fight.foes) { totals.rescued = Math.max(totals.rescued, f.rescued); hops.set(f, f.hops); }
        if (r.fighter.down) { totals.downs++; r.fight.revive(r.arena.geo.spawn); }
      }
      out.push(...drawn.out);
      const k = told(r);
      totals.hurts += k.hurts; totals.least = Math.min(totals.least, k.least);
      totals.kills += r.of('kill').length; totals.lost += r.of('kill').filter((e) => e.cause === 'lost').length; totals.yanks += r.of('yank').length; totals.drops += r.of('drop_strike').length;
      totals.leaps += r.of('strike').filter((s) => s.tell.attack.strike === 'leap').length;
    }
    totals.hops = [...hops.values()].reduce((a, b) => a + b, 0);
    inside(out);
    console.info('soak', JSON.stringify(totals));
    expect(w.flatMap((x) => x.off)).toEqual([]);
    expect(w.flatMap((x) => x.stuck)).toEqual([]);
    expect(Math.max(...w.map((x) => x.most))).toBeLessThanOrEqual(FOES.slots);
    expect(totals.kills).toBeGreaterThan(40);
    expect(totals.hurts).toBeGreaterThan(20);
    expect(totals.leaps).toBeGreaterThan(0);
    expect(totals.rescued).toBe(0); // put back by teleport
    expect(totals.lost).toBe(0); // taken away for want of any floor
    expect(totals.hops).toBeLessThanOrEqual(2); // thrown onto a spot no way leads to, and hopped back
  }, 120_000);
});

describe('time to kill', () => {
  /** seconds from the first hit to the kill, one on one, with the jian */
  const ttk = async (k: KindId, level: number, seed: number) => {
    const r = await ring({ level, seed }), [f] = r.face([k], 5);
    r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    r.run(60, () => !f.alive || r.fighter.down);
    return { t: r.fight.time - (r.of('hit')[0]?.t ?? 0), won: !f.alive, left: share(r) };
  };
  it('a plain foe falls in 1 to 7 seconds and an elite in 9 to 24, at every level it is met', async () => {
    const rows: string[] = [];
    for (const k of KIND_IDS) {
      const row: string[] = [];
      for (const lv of KINDS[k].family === 'carp' ? [1, 2, 3] : [4, 5, 6]) {
        const runs = [];
        for (const s of [1, 2]) runs.push(await ttk(k, lv, s));
        const won = runs.filter((x) => x.won), mean = won.reduce((s, x) => s + x.t, 0) / won.length;
        expect(won.length, `${k} at ${lv}`).toBeGreaterThanOrEqual(KINDS[k].elite ? 1 : 2);
        const [lo, hi] = KINDS[k].elite ? [9, 24] : k === 'hopper' ? [3, 12] : [0.9, 7];
        expect(mean, `${k} at ${lv}`).toBeGreaterThan(lo);
        expect(mean, `${k} at ${lv}`).toBeLessThan(hi);
        row.push(mean.toFixed(1));
      }
      rows.push(`${k.padEnd(15)} ${row.join('  ')}`);
    }
    console.info(`ttk at its three levels\n${rows.join('\n')}`);
  }, 120_000);
});

describe('winning and losing', () => {
  const PACKS: [string, number, KindId[]][] = [
    ['Golden Carp, level 1', 1, ['cleaver_boy', 'cleaver_boy', 'toll_shooter']],
    ['Golden Carp, level 2', 2, ['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'runner']],
    ['Neon Visors, level 3', 3, ['visor_blade', 'visor_blade', 'visor_gunner']],
    ['Painted Faces, level 4', 4, ['painted_knife', 'painted_knife', 'rope_dart', 'lantern_smoker']],
    ['Neon Visors, level 5', 5, ['visor_blade', 'visor_blade', 'visor_gunner', 'lookout']],
    ['jiangshi and a smoker, level 6', 6, ['hopper', 'hopper', 'hopper', 'lantern_smoker']],
  ];
  const fight = async (kinds: KindId[], hero: number, foes: number, seed: number, skill = ORDINARY) => {
    const r = await ring({ level: hero, seed });
    const fs = r.face(kinds, 9, foes);
    r.play(skill, seed);
    r.run(120, () => r.fighter.down || (fs.every((f) => !f.alive) && !r.fight.fighting));
    return { won: r.fighter.alive && !r.fight.fighting, left: share(r), t: r.fight.time };
  };
  it('an ordinary player wins a pack of their level, and is hurt doing it', async () => {
    const rows: string[] = [];
    let wins = 0, all = 0, hurt = 0;
    for (const [name, lv, kinds] of PACKS) {
      const runs = [];
      for (let s = 1; s <= 6; s++) runs.push(await fight(kinds, lv, lv, s));
      const won = runs.filter((x) => x.won);
      wins += won.length; all += runs.length; hurt += runs.filter((x) => x.left < 1).length;
      expect(won.length, name).toBeGreaterThanOrEqual(4);
      rows.push(`${name.padEnd(32)} ${won.length}/6 won, ${(won.reduce((s, x) => s + x.t, 0) / won.length).toFixed(0)} s, health left ${won.map((x) => `${Math.round(x.left * 100)}%`).join(' ')}`);
    }
    console.info(`at level\n${rows.join('\n')}`);
    expect(wins / all).toBeGreaterThan(0.8);
    expect(hurt / all).toBeGreaterThan(0.6);
  }, 120_000);
  it('the same player loses the same packs six levels up', async () => {
    let wins = 0, all = 0;
    const rows: string[] = [];
    for (const [name, lv, kinds] of PACKS) {
      let w = 0;
      for (let s = 1; s <= 6; s++) { if ((await fight(kinds, lv, lv + 6, s)).won) w++; all++; }
      wins += w;
      rows.push(`${name.padEnd(32)} ${w}/6 won`);
    }
    console.info(`six levels over\n${rows.join('\n')}`);
    expect(wins / all).toBeLessThan(0.15);
  }, 120_000);
  it('band 1 bites: somebody who only walks in swinging loses to a Red Pole at level 2, and an ordinary player beats him', async () => {
    let careless = 0, ordinary = 0;
    for (let s = 1; s <= 8; s++) {
      if ((await fight(['red_pole'], 2, 2, s, CARELESS)).won) careless++;
      if ((await fight(['red_pole'], 2, 2, s)).won) ordinary++;
    }
    console.info(`Red Pole at level 2: careless ${careless}/8, ordinary ${ordinary}/8`);
    expect(careless).toBeLessThanOrEqual(2);
    expect(ordinary).toBeGreaterThanOrEqual(6);
  }, 60_000);
});
