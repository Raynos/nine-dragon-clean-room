// The unstuck facility (docs/SAVES.md): watches the Courier every frame and puts them back on open
// ground when the geometry holds them (buried, wedged, a crease), when they leave the cube or fall
// under it, or when a position goes NaN. Also records the last safe spot (open ground only) and backs
// the player's own "Unstuck" button in the pause menu.
import type { Game } from './game';
import { levelAt } from './constants';
import {
  SEARCH_R, StuckWatch, TrapWatch, bodyBuried, findOpenGround, isOpenGround, onPlatform, planRescue, spotFault,
  type StuckKind, type Spot,
} from './safe-ground';

/** a spot is kept as safe only once the Courier walked this far (m) off it: a trap is never left, so never kept */
const SAFE_LEAVE = 0.5;
/** a second automatic rescue within this many seconds: the ground the first found did not hold */
const RESCUE_AGAIN_SEC = 2;

export interface LevelSpot extends Spot { level: number }

/** pressing Unstuck again within this many seconds goes straight to the respawn */
export const UNSTUCK_AGAIN_SEC = 6;

export class Unstuck {
  readonly watch = new StuckWatch();
  /** the no-progress watch and the feet ball: what no geometric test sees */
  readonly trap = new TrapWatch();
  /** last spot the Courier stood on open, static ground and walked off (never a platform, a crease, the water, a trap) */
  lastSafe: LevelSpot | null = null;
  /** open ground stood on now, kept as safe once walked off */
  pending: LevelSpot | null = null;
  private rescueT = -1e9;
  private jumpSeen = 0;
  /** the last rescue, for the debug handle and tests */
  last: { kind: StuckKind | 'button'; via: string; t: number } | null = null;
  private safeT = 0;
  private probeT = 0;
  private pressT = -1e9;

  constructor(private game: Game) {
    game.systems.push(this);
  }

  private exempt(): boolean {
    const g = this.game, pl = g.player;
    return !g.ready || g.warping || g.respawningNow || !!pl.mount || pl.dead || pl.busy || pl.st === 'zip' || !!g.world?.cineOn;
  }

  update(dt: number): void {
    const g = this.game, pl = g.player, p = pl.pos;
    const exempt = this.exempt();
    let buried: boolean | null = null;
    this.probeT -= dt;
    if (!exempt && this.probeT <= 0 && Number.isFinite(p.x + p.y + p.z)) { this.probeT = 0.1; buried = bodyBuried(g.phys, p.x, p.y, p.z); }
    const kind = this.watch.update(dt, {
      x: p.x, y: p.y, z: p.z, vx: pl.vel.x, vy: pl.vel.y, vz: pl.vel.z, grounded: pl.grounded,
      pushing: Math.hypot(g.input.move.x, g.input.move.y) > 0.3, exempt, buried,
    });
    if (kind) { this.rescue(kind); return; }
    // no progress: the stick in world space (as Player.update reads it), a jump made this frame
    const mx = g.input.move.x, my = g.input.move.y, sy = Math.sin(g.cam.yaw), cy = Math.cos(g.cam.yaw);
    const jumped = pl.jumps !== this.jumpSeen;
    this.jumpSeen = pl.jumps;
    const free = !exempt && Number.isFinite(p.x + p.y + p.z);
    const trapped = this.trap.step(g.phys, dt, p, free, -sy * my + cy * mx, -cy * my - sy * mx, jumped, !pl.grounded && pl.vel.y <= 0, buried !== null);
    if (trapped) { this.rescue(trapped); return; }
    // the last safe spot: open, static ground stood on, then walked off (never a spot going nowhere)
    this.safeT -= dt;
    if (this.safeT <= 0 && !exempt && pl.grounded) {
      this.safeT = 0.25;
      if (this.trap.suspect) this.pending = null;
      else if (isOpenGround(g.phys, p.x, p.y, p.z) && !onPlatform(g.phys, p.x, p.y, p.z)) {
        const here = { level: levelAt(p.y + 1.2), x: p.x, y: p.y, z: p.z };
        if (!this.pending) this.pending = here;
        else if (Math.hypot(p.x - this.pending.x, p.y - this.pending.y, p.z - this.pending.z) >= SAFE_LEAVE) { this.lastSafe = this.pending; this.pending = here; }
      }
    }
  }

  /** the Courier was put somewhere (Player.teleport): the last safe spot is from before, the watches start over */
  placed(): void {
    this.lastSafe = this.pending = null;
    this.watch.reset();
    this.trap.reset(this.game.player.pos);
  }

  /** the last safe spot, if its level is still solid and it is still open */
  safeSpot(): LevelSpot | null {
    const s = this.lastSafe, ph = this.game.phys;
    if (!s || !ph.hasLevel(s.level) || !isOpenGround(ph, s.x, s.y, s.z)) return null;
    return s;
  }

  /** put the Courier at a spot, building its level first if its colliders are gone */
  sendTo(s: LevelSpot): void {
    const g = this.game;
    this.watch.reset();
    if (g.phys.hasLevel(s.level)) { g.player.teleport(s.x, s.y + 0.05, s.z); g.player.vel.set(0, 0, 0); }
    else void g.warp(s.level, s.x, s.y + 0.05, s.z);
  }

  private here(): LevelSpot {
    const p = this.game.player.pos;
    return { level: levelAt(p.y + 1.2), x: p.x, y: p.y, z: p.z };
  }

  rescue(kind: StuckKind): void {
    const g = this.game, pl = g.player;
    if (kind === 'nan') {
      // nothing sensible to search from: straight to the checkpoint, this frame (no NaN reaches Rapier again)
      const cp = g.checkpointSpot();
      pl.vel.set(0, 0, 0);
      this.sendTo(cp);
      this.last = { kind, via: 'respawn', t: g.time };
      return;
    }
    const here = this.here();
    const safe = this.safeSpot();
    const plan = planRescue(g.phys, kind, here, safe, g.time - this.rescueT < RESCUE_AGAIN_SEC);
    this.rescueT = g.time;
    this.last = { kind, via: plan.via, t: g.time };
    if (plan.spot) {
      this.sendTo({ level: plan.via === 'safe' && safe ? safe.level : here.level, ...plan.spot });
      g.hud.toast('脫困 · Back on solid ground', 0xaad4ff);
    } else g.fellOut();
  }

  /**
   * The pause menu's Unstuck button. Not on open ground: the nearest open ground. On open ground (the
   * detector saw nothing, yet the player feels stuck): the last safe spot if it is somewhere else.
   * Pressed again within a few seconds, or nothing found: back to the checkpoint.
   */
  press(): 'near' | 'safe' | 'respawn' | 'riding' {
    const g = this.game, pl = g.player, p = pl.pos;
    if (pl.mount) return 'riding';
    const again = g.time - this.pressT < UNSTUCK_AGAIN_SEC;
    this.pressT = g.time;
    if (!again && !pl.dead) {
      const here = this.here();
      if (spotFault(g.phys, p.x, p.y, p.z)) {
        const near = Number.isFinite(p.x + p.y + p.z) ? findOpenGround(g.phys, p.x, p.y, p.z, SEARCH_R, 0, { x: p.x, y: p.y, z: p.z }) : null;
        if (near) { this.sendTo({ level: here.level, ...near }); this.last = { kind: 'button', via: 'near', t: g.time }; return 'near'; }
      } else {
        const s = this.safeSpot();
        if (s && Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) > 2) { this.sendTo(s); this.last = { kind: 'button', via: 'safe', t: g.time }; return 'safe'; }
      }
    }
    this.last = { kind: 'button', via: 'respawn', t: g.time };
    g.fellOut();
    return 'respawn';
  }
}
