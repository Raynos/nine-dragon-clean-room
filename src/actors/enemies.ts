// Enemy population: keeps the spawn zones of the active level topped up near the player, runs the pack,
// hands out melee attack tokens so fights stay readable.
import type { Game } from '../core/game';
import { Enemy } from './enemy';
import { PLACE_BY_ID } from '../game/data/places';
import { floorY } from '../core/constants';
import type { SpawnZoneDef, EnemySpec } from '../game/types';

interface ZoneRt { def: SpawnZoneDef; alive: Enemy[]; timer: number; filled: boolean; spent: boolean; }

export class Enemies {
  all: Enemy[] = [];
  /** alive or dying enemies near the player, nearest first */
  near: Enemy[] = [];
  /** how many more melee enemies may start a swing right now */
  tokens = 2;
  private zones: ZoneRt[] = [];
  private tick = 0;
  private level = 0;

  constructor(private game: Game) {}

  setLevel(level: number) {
    if (level === this.level) return;
    this.level = level;
    this.clear();
    this.zones = this.game.rpg.content.spawns.filter((z) => z.level === level).map((def) => ({ def, alive: [], timer: 0, filled: false, spent: false }));
  }
  clear() {
    for (const e of this.all) e.dispose();
    this.all.length = 0; this.near.length = 0;
    this.tokens = 2;
    for (const z of this.zones) { z.alive.length = 0; z.filled = false; }
  }

  spawn(spec: EnemySpec, x: number, y: number, z: number, zone = '', place?: string): Enemy {
    const e = new Enemy(this.game, spec, x, y, z);
    e.zone = zone; e.place = place;
    this.all.push(e);
    return e;
  }
  /** quest / happening packs: spawned around a point, relentless */
  spawnPack(typeId: string, count: number, x: number, y: number, z: number, opts: { level?: number; elite?: boolean; place?: string; radius?: number } = {}): Enemy[] {
    const out: Enemy[] = [];
    for (let i = 0; i < count; i++) {
      const p = this.findSpot(x, y, z, opts.radius ?? 6, 0);
      const spec = this.game.rpg.rollEnemy(typeId, opts.level, { elite: opts.elite });
      const e = this.spawn(spec, p.x, p.y, p.z, 'quest', opts.place);
      e.leash = 60;
      out.push(e);
    }
    return out;
  }
  private findSpot(cx: number, cy: number, cz: number, r: number, minFromPlayer: number): { x: number; y: number; z: number } {
    const g = this.game, pl = g.player.pos;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (Math.hypot(x - pl.x, z - pl.z) < minFromPlayer) continue;
      const gy = g.groundY(x, z, cy + 2.5);
      if (gy < cy - 3 || gy > cy + 2.4) continue; // a hole, or on top of something
      // not inside a wall
      if (g.phys.cast(x, gy + 1.0, z, 1, 0, 0, 0.6) || g.phys.cast(x, gy + 1.0, z, -1, 0, 0, 0.6) || g.phys.cast(x, gy + 1.0, z, 0, 0, 1, 0.6) || g.phys.cast(x, gy + 1.0, z, 0, 0, -1, 0.6)) continue;
      return { x, y: gy + 0.05, z };
    }
    return { x: cx, y: g.groundY(cx, cz, cy + 2.5) + 0.05, z: cz };
  }

  alertNear(src: Enemy) {
    for (const e of this.near) if (e !== src && e.alive && !e.aggro && e.pos.distanceTo(src.pos) < 11) e.aggro = true;
  }

  /** is there an open quest step that needs this kind of enemy dead? */
  private wanted(typeId: string): boolean {
    const rpg = this.game.rpg;
    for (const q of rpg.content.quests) {
      const st = rpg.state.quests[q.id];
      if (!st || st.state !== 'active') continue;
      const step = q.steps[st.step];
      if (step?.objectives.some((o, i) => (o.type === 'kill' || o.type === 'boss') && o.typeId === typeId && (st.counts?.[i] ?? 0) < (o.type === 'kill' ? o.count : 1))) return true;
    }
    return false;
  }
  update(dt: number) {
    const g = this.game, pl = g.player.pos;
    // ---- population
    this.tick -= dt;
    if (this.tick <= 0 && g.build) {
      this.tick = 0.6;
      const fy = floorY(this.level);
      for (const z of this.zones) {
        z.alive = z.alive.filter((e) => e.alive && !e.removed);
        // a named target shows up once a visit, unless someone has a contract out on it
        if (z.spent) { if (z.alive.length === 0 && this.wanted(z.def.types[0].typeId)) z.spent = false; else continue; }
        const streets = z.def.place === 'streets';
        const pd = streets ? null : PLACE_BY_ID[z.def.place];
        if (!streets && !pd) continue;
        const cx = pd ? pd.x : pl.x, cz = pd ? pd.z : pl.z, cy = fy + (pd?.dy ?? 0);
        const dist = Math.hypot(pl.x - cx, pl.z - cz);
        if (!streets && dist > z.def.radius + 75) { z.filled = false; continue; }
        const want = streets ? Math.min(z.def.count, 5) : z.def.count;
        z.timer -= 0.6;
        const burst = !z.filled;
        while (z.alive.length < want && (burst || z.timer <= 0)) {
          let p: { x: number; y: number; z: number };
          if (streets) {
            // a street point ahead of the player, out of sight range, outside the calm heart of the ward
            const pts = g.build.streetPts;
            let ok = false; p = { x: 0, y: 0, z: 0 };
            for (let i = 0; i < 14 && !ok; i++) {
              const sp = pts[(Math.random() * pts.length) | 0];
              const d = Math.hypot(sp.x - pl.x, sp.z - pl.z);
              if (d < 34 || d > 78 || g.isCalm(sp.x, sp.z)) continue;
              p = this.findSpot(sp.x, fy, sp.z, 1.5, 20); ok = true;
            }
            if (!ok) break;
          } else p = this.findSpot(cx, cy, cz, z.def.radius * 0.8, burst ? 12 : 22);
          const tot = z.def.types.reduce((s, t) => s + t.weight, 0);
          let r = Math.random() * tot, type = z.def.types[0].typeId;
          for (const t of z.def.types) { r -= t.weight; if (r <= 0) { type = t.typeId; break; } }
          const e = this.spawn(g.rpg.rollEnemy(type), p.x, p.y, p.z, z.def.id, streets ? undefined : z.def.place);
          e.leash = streets ? 26 : z.def.radius + 10;
          z.alive.push(e);
          if (!burst) z.timer = z.def.respawnSec * (streets ? 0.5 : 1);
          if (z.def.once) { z.spent = true; break; }
        }
        z.filled = true;
      }
    }
    // ---- run
    this.near.length = 0;
    for (let i = this.all.length - 1; i >= 0; i--) {
      const e = this.all[i];
      if (e.removed) { e.dispose(); this.all.splice(i, 1); continue; }
      const d = Math.hypot(e.pos.x - pl.x, e.pos.z - pl.z);
      (e as any)._d = d;
      // far street wanderers melt away
      if (d > 130 && !e.aggro && e.zone !== 'quest') { e.removed = true; continue; }
      e.group.visible = d < 110;
      if (d < 75 || e.aggro) this.near.push(e);
    }
    this.near.sort((a, b) => (a as any)._d - (b as any)._d);
    for (const e of this.near) e.update(dt);
  }

  /** true when anything nearby is fighting the player */
  inCombat(): boolean {
    for (const e of this.near) if (e.alive && e.aggro) return true;
    return false;
  }
}
