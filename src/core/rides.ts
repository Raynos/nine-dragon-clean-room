// Things that carry you: the Rail City monorail (ride inside, or fight on the roof through the
// Needle Tower), the Throat cable car, and the vein lift up to the Dragon Crown.
import * as THREE from 'three';
import type { Game } from './game';
import type { Enemy } from '../actors/enemy';
import { GeoBuilder, mul, rgb, type RGB } from '../world/geo';
import { NEON } from '../world/theme';
import { RAIL, RAIL_LEN, RAIL_STATIONS, railAt, CABLE, PAGODA, RIDE_EXITS, type RailPt } from '../world/rail';
import { bodyBlocked } from './safe-ground';
import { floorY } from './constants';
import { audio } from './audio';
import type { BoxCol } from '../world/ctx';
import type { WorldDirective } from '../game/types';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const live = (g: THREE.Group) => { g.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; o.matrixAutoUpdate = true; }); return g; };

// ---------------------------------------------------------------- monorail
const CAR_L = 12, CAR_W = 2.9, FLOOR = 0.3, ROOF = 3.3, PITCH = CAR_L + 0.9, CARS = 3;
const HATCH_X = 3.6;
const V_MAX = 23;

interface Xf { x: number; z: number; tx: number; tz: number; yaw: number; }

function buildCar(i: number): { group: THREE.Group; cols: BoxCol[] } {
  const b = new GeoBuilder(0);
  const red = rgb(0x7a1c1c), dark = rgb(0x15171d), gold = rgb(0xc9a24e), warm: RGB = [1.0, 0.72, 0.4], cream = rgb(0xd8ccb0);
  const cols: BoxCol[] = [];
  const col = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => cols.push({ x, y, z, hx: sx / 2, hy: sy / 2, hz: sz / 2, rotY: 0 });
  const hw = CAR_W / 2, hl = CAR_L / 2;
  // underframe + skirt light
  b.box('solid', 0, 0.02, 0, CAR_L - 0.6, 0.36, CAR_W - 0.5, dark);
  for (const s of [-1, 1]) b.box('neon', 0, 0.16, s * (hw - 0.02), CAR_L - 0.4, 0.05, 0.04, NEON.cyan, { params: [2.6, 0, 0, 0.2] });
  // floor
  b.box('solid', 0, FLOOR - 0.06, 0, CAR_L, 0.12, CAR_W, mul(cream, 0.5));
  col(0, FLOOR - 0.1, 0, CAR_L, 0.2, CAR_W);
  // roof, with a skylight hatch over the cargo stack
  const roofTop = ROOF, rt = 0.16, ry = roofTop - rt / 2;
  const piece = (x0: number, x1: number, z0: number, z1: number) => {
    b.box('solid', (x0 + x1) / 2, ry, (z0 + z1) / 2, x1 - x0, rt, z1 - z0, dark);
    col((x0 + x1) / 2, ry, (z0 + z1) / 2, x1 - x0, rt, z1 - z0);
  };
  piece(-hl, HATCH_X - 1, -hw, hw);
  piece(HATCH_X + 1, hl, -hw, hw);
  piece(HATCH_X - 1, HATCH_X + 1, -hw, -0.7);
  piece(HATCH_X - 1, HATCH_X + 1, 0.7, hw);
  for (const s of [-1, 1]) {
    b.box('solid', 0, roofTop + 0.07, s * (hw - 0.05), CAR_L, 0.14, 0.1, gold, { params: [0.3, 0, 0, 0] });
    b.box('neon', 0, roofTop + 0.02, s * (hw - 0.16), CAR_L - 0.5, 0.03, 0.05, NEON.red, { params: [2.2, 0, 0, 0.3] });
  }
  for (const x of [HATCH_X - 1.05, HATCH_X + 1.05]) b.box('solid', x, roofTop + 0.05, 0, 0.1, 0.1, 1.5, gold, { params: [0.3, 0, 0, 0] });
  // roof furniture: ribs and low vents (nothing to trip on)
  for (let k = -4; k <= 4; k++) if (Math.abs(k * 1.25 - HATCH_X) > 1.3) b.box('solid', k * 1.25, roofTop + 0.02, 0, 0.08, 0.05, CAR_W - 0.5, mul(dark, 1.8));
  for (const x of [-4.4, -1.2]) { b.box('solid', x, roofTop + 0.09, 0, 1.1, 0.16, 0.9, mul(dark, 2.2), { grad: 0.3 }); b.box('neon', x, roofTop + 0.18, 0, 0.7, 0.02, 0.5, NEON.cyan, { params: [1.2, 0, 0, 0.6] }); }
  // gangway lips so the roof run is one street
  for (const s of [-1, 1]) {
    b.box('solid', s * (hl + 0.35), roofTop - 0.05, 0, 0.9, 0.08, 2.2, mul(dark, 1.4));
    col(s * (hl + 0.35), roofTop - 0.06, 0, 0.9, 0.1, 2.2);
  }
  // walls: lacquer below, lit windows, gold band; the middle stands open as the doorway
  for (const s of [-1, 1]) {
    const z = s * (hw - 0.06);
    for (const [x0, x1] of [[-hl, -1.6], [1.6, hl]]) {
      const cx = (x0 + x1) / 2, w = x1 - x0;
      b.box('solid', cx, FLOOR + 0.5, z, w, 1.0, 0.1, red, { grad: 0.25 });
      b.box('solid', cx, FLOOR + 1.02, z, w, 0.07, 0.14, gold, { params: [0.3, 0, 0, 0] });
      b.box('neon', cx, FLOOR + 1.62, z, w - 0.2, 1.1, 0.04, warm, { params: [0.85, 0, 0, 0.6] });
      for (let k = 0; k <= 4; k++) b.box('solid', x0 + (w * k) / 4, FLOOR + 1.62, z, 0.09, 1.16, 0.12, dark);
      b.box('solid', cx, FLOOR + 2.52, z, w, 0.66, 0.1, red);
      col(cx, (FLOOR + roofTop) / 2, z, w, roofTop - FLOOR, 0.12);
    }
    // doorway frame
    for (const x of [-1.6, 1.6]) b.box('neon', x, FLOOR + 1.4, z, 0.06, 2.7, 0.06, NEON.cyan, { params: [2.2, 0, 0, 0.2] });
    b.box('neon', 0, roofTop - 0.2, z, 3.2, 0.05, 0.06, NEON.cyan, { params: [2.2, 0, 0, 0.2] });
  }
  for (const s of [-1, 1]) {
    const x = s * (hl - 0.06);
    b.box('solid', x, FLOOR + 0.5, 0, 0.1, 1.0, CAR_W, red, { grad: 0.25 });
    b.box('neon', x, FLOOR + 1.62, 0, 0.04, 1.1, CAR_W - 0.5, warm, { params: [0.85, 0, 0, 0.6] });
    b.box('solid', x, FLOOR + 2.52, 0, 0.1, 0.66, CAR_W, red);
    for (const z of [-hw + 0.1, 0, hw - 0.1]) b.box('solid', x, FLOOR + 1.62, z, 0.12, 1.16, 0.1, dark);
    col(x, (FLOOR + roofTop) / 2, 0, 0.12, roofTop - FLOOR, CAR_W);
  }
  // inside: benches, a cargo stack under the hatch, two paper lanterns
  for (const s of [-1, 1]) for (const [x0, x1] of [[-hl + 0.4, -2], [-0.6 + HATCH_X + 1.8, hl - 0.4]]) if (x1 > x0) b.box('solid', (x0 + x1) / 2, FLOOR + 0.42, s * (hw - 0.4), x1 - x0, 0.1, 0.5, mul(cream, 0.7));
  b.box('solid', HATCH_X, FLOOR + 0.5, 0, 1.3, 1.0, 1.2, rgb(0x5a4630), { grad: 0.3 });
  b.box('solid', HATCH_X, FLOOR + 0.5, 0, 1.34, 0.1, 1.24, red);
  col(HATCH_X, FLOOR + 0.5, 0, 1.3, 1.0, 1.2);
  b.box('solid', HATCH_X - 1.1, FLOOR + 0.25, 0.2, 0.7, 0.5, 0.7, rgb(0x4a3a2a), { rotY: 0.3 });
  col(HATCH_X - 1.1, FLOOR + 0.25, 0.2, 0.7, 0.5, 0.7);
  for (const x of [-3.6, 0]) b.ball('neon', x, roofTop - 0.5, 0, 0.16, 0.22, 0.16, warm, { params: [1.1, 0, 0, 0.4], seg: 6, rings: 4 });
  // nose and tail
  if (i === 0 || i === CARS - 1) {
    const s = i === 0 ? 1 : -1, lamp = i === 0 ? NEON.white : NEON.red;
    b.box('solid', s * (hl + 0.5), FLOOR + 0.9, 0, 1.0, 1.9, CAR_W - 0.5, red, { grad: 0.3 });
    b.box('solid', s * (hl + 1.15), FLOOR + 0.6, 0, 0.5, 1.2, CAR_W - 1.1, mul(red, 0.8));
    b.box('solid', s * (hl + 0.5), FLOOR + 1.9, 0, 1.04, 0.1, CAR_W - 0.4, gold, { params: [0.3, 0, 0, 0] });
    for (const z of [-0.7, 0.7]) b.ball('neon', s * (hl + 1.4), FLOOR + 0.7, z, 0.12, 0.16, 0.16, lamp, { params: [4, 0, 0, 0.2], seg: 6, rings: 4 });
    b.box('neon', s * (hl + 1.02), FLOOR + 1.5, 0, 0.04, 0.34, 1.5, i === 0 ? NEON.amber : NEON.red, { params: [2.4, 0, 0, 0.5] });
  }
  return { group: live(b.build()), cols };
}

class Train {
  cars: { group: THREE.Group; body: ReturnType<Game['phys']['platform']>; cur: Xf; prev: Xf }[] = [];
  s = RAIL_STATIONS[0] - 220;
  v = V_MAX;
  dwell = 0;
  y0 = floorY(RAIL.level) + RAIL.y;
  active = false;
  attached = false;
  rideD = 0;
  riders: Enemy[] = [];
  private hitCd = 0;
  private pt: RailPt = { x: 0, z: 0, tx: 1, tz: 0 };
  private chimed = false;

  constructor(private game: Game) {
    for (let i = 0; i < CARS; i++) {
      const { group, cols } = buildCar(i);
      group.visible = false;
      game.pipe.scene.add(group);
      const z: Xf = { x: 0, z: 0, tx: 1, tz: 0, yaw: 0 };
      this.cars.push({ group, body: game.phys.platform(cols), cur: { ...z }, prev: { ...z } });
    }
  }
  get halted() {
    const f = this.game.rpg.state.flags;
    return !!f['used:lever_signal'] && !f['used:seal_7'];
  }
  private xf(i: number, out: Xf) {
    const p = railAt(this.s + (1 - i) * PITCH, this.pt);
    out.x = p.x; out.z = p.z; out.tx = p.tx; out.tz = p.tz; out.yaw = Math.atan2(-p.tz, p.tx);
  }
  private place(snap: boolean) {
    const ph = this.game.phys;
    for (let i = 0; i < CARS; i++) {
      const c = this.cars[i];
      Object.assign(c.prev, c.cur);
      this.xf(i, c.cur);
      if (snap) Object.assign(c.prev, c.cur);
      c.group.position.set(c.cur.x, this.y0, c.cur.z);
      c.group.rotation.y = c.cur.yaw;
      ph.movePlatform(c.body, c.cur.x, this.y0, c.cur.z, c.cur.yaw, snap);
    }
  }
  setActive(on: boolean) {
    if (on === this.active) return;
    this.active = on;
    for (const c of this.cars) { c.group.visible = on; if (!on) this.game.phys.movePlatform(c.body, 0, -900, 0, 0, true); }
    if (on) { this.s = RAIL_STATIONS[0] - 160; this.v = V_MAX; this.dwell = 0; this.place(true); }
    else { this.attached = false; this.riders.length = 0; audio.loop('monorail', 0); }
  }
  /** local coords of a world point in a car's frame (prev transform) */
  private local(c: Xf, x: number, z: number, out: { lx: number; lz: number }) {
    const dx = x - c.x, dz = z - c.z;
    out.lx = dx * c.tx + dz * c.tz;
    out.lz = -dx * c.tz + dz * c.tx;
  }
  private carUnder(x: number, z: number, padX: number, padZ: number, out: { lx: number; lz: number }): number {
    let best = -1, bd = 1e9;
    const l = { lx: 0, lz: 0 };
    for (let i = 0; i < CARS; i++) {
      this.local(this.cars[i].prev, x, z, l);
      if (Math.abs(l.lx) <= CAR_L / 2 + padX && Math.abs(l.lz) <= CAR_W / 2 + padZ && Math.abs(l.lx) < bd) { bd = Math.abs(l.lx); best = i; out.lx = l.lx; out.lz = l.lz; }
    }
    return best;
  }
  /** world delta that keeps a rider at the same spot of car i */
  private carryOf(i: number, l: { lx: number; lz: number }, x: number, z: number, out: THREE.Vector3): number {
    const c = this.cars[i].cur;
    out.x += c.x + c.tx * l.lx - c.tz * l.lz - x;
    out.z += c.z + c.tz * l.lx + c.tx * l.lz - z;
    let d = c.yaw - this.cars[i].prev.yaw;
    if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  roofPoint(car: number, lx: number, lz: number, out: THREE.Vector3) {
    const c = this.cars[car].cur;
    return out.set(c.x + c.tx * lx - c.tz * lz, this.y0 + ROOF + 0.05, c.z + c.tz * lx + c.tx * lz);
  }

  update(dt: number) {
    const g = this.game, pl = g.player;
    // ---- drive: cruise, brake into the next station, dwell, go
    const express = this.attached && this.riders.some((e) => e.alive);
    if (this.dwell > 0) {
      this.dwell -= dt; this.v = 0;
      if (this.halted) this.dwell = Math.max(this.dwell, 1);
      if (this.dwell <= 0) { g.sfx('monorail_chime', this.cars[1].group.position, 0.8); this.chimed = false; this.s += 0.5; }
    } else {
      let d = 1e9;
      for (const st of RAIL_STATIONS) { const k = (((st - this.s) % RAIL_LEN) + RAIL_LEN) % RAIL_LEN; if (k < d) d = k; }
      const want = express ? V_MAX : Math.min(V_MAX, Math.sqrt(2 * 4.2 * d) + 0.4);
      this.v += Math.max(-9 * dt, Math.min(4.5 * dt, want - this.v));
      if (!express && d < 60 && !this.chimed) { this.chimed = true; g.sfx('monorail_chime', this.cars[1].group.position, 0.8); }
      if (!express && d < 0.25 && this.v < 1.2) { this.s += d; this.v = 0; this.dwell = 9; }
      else this.s += this.v * dt;
    }
    this.place(false);
    const mid = this.cars[1].group.position;
    const dist = mid.distanceTo(pl.pos);
    audio.loop('monorail', this.v < 0.5 ? 0 : Math.min(1, 26 / Math.max(8, dist)) * (0.35 + 0.65 * (this.v / V_MAX)), 0.7 + 0.5 * (this.v / V_MAX));

    // ---- the Courier
    const l = { lx: 0, lz: 0 };
    const feet = pl.pos.y - this.y0;
    const under = this.carUnder(pl.pos.x, pl.pos.z, 0.85, 0.12, l);
    const inY = feet > 0.18 && feet < ROOF + 7;
    if (!this.attached) {
      if (under >= 0 && inY && pl.grounded && !pl.dead) { this.attached = true; this.rideD = 0; }
    } else {
      const far = this.carUnder(pl.pos.x, pl.pos.z, 4, 2.6, { lx: 0, lz: 0 }) < 0 || feet < -0.6 || feet > ROOF + 9;
      if (far || (pl.grounded && (under < 0 || !inY)) || pl.dead || pl.mount || pl.st === 'zip') {
        this.attached = false;
        // you keep the train's speed when you leave it
        if (!pl.grounded) { const c = this.cars[1].cur; pl.vel.x += c.tx * this.v * 0.85; pl.vel.z += c.tz * this.v * 0.85; }
      }
    }
    if (this.attached) {
      // scraped off by something the train passed under
      if (pl.carryDebt.lengthSq() > 4) { this.attached = false; pl.carryDebt.set(0, 0, 0); }
      pl.carry.add(pl.carryDebt);
    }
    if (this.attached) {
      if (under >= 0) {
        const dy = this.carryOf(under, l, pl.pos.x, pl.pos.z, pl.carry);
        pl.facing += dy; g.cam.yaw += dy;
      } else { const c = this.cars[1].cur; pl.carry.x += c.tx * this.v * dt; pl.carry.z += c.tz * this.v * dt; }
      if (this.v > 3) {
        this.rideD += this.v * dt;
        if (this.rideD > 150) { this.rideD -= 150; g.rpg.dispatch({ type: 'traversed', kind: 'monorail', amount: 1 }); }
        // roof wind
        if (feet > ROOF - 0.3 && Math.random() < dt * 30) { const c = this.cars[1].cur; g.fx.sparkle({ x: pl.pos.x + c.tx * 6 + (Math.random() - 0.5) * 4, y: pl.pos.y + 0.5 + Math.random() * 2, z: pl.pos.z + c.tz * 6 + (Math.random() - 0.5) * 4 }, 0xbfe8ff, 1, 0.4); }
      }
    } else {
      // standing on the track when the 9:40 comes through
      this.hitCd -= dt;
      const hit = this.carUnder(pl.pos.x, pl.pos.z, 0.6, 0.1, l);
      if (hit >= 0 && this.v > 4 && feet > -0.4 && feet < ROOF - 0.5 && this.hitCd <= 0 && !pl.dead) {
        this.hitCd = 1.2;
        const c = this.cars[hit].cur, side = l.lz >= 0 ? 1 : -1;
        const from = new THREE.Vector3(pl.pos.x + c.tz * side, pl.pos.y, pl.pos.z - c.tx * side);
        pl.hurt(g.rpg.stats().maxHp * 0.3, from, 10, true);
        // thrown clear of the car, never into a wall or a pillar (then the knock alone moves them)
        const ox = pl.pos.x - c.tz * side * (CAR_W / 2 + 0.7 - Math.abs(l.lz)), oz = pl.pos.z + c.tx * side * (CAR_W / 2 + 0.7 - Math.abs(l.lz));
        if (!bodyBlocked(g.phys, ox, pl.pos.y + 0.3, oz)) pl.teleport(ox, pl.pos.y + 0.3, oz);
        pl.vel.set(c.tx * this.v * 0.5 - c.tz * side * 9, 8, c.tz * this.v * 0.5 + c.tx * side * 9);
        g.cam.shake(1); g.sfx('monorail_pass', pl.pos); g.freeze(0.09);
        g.hud.toast('撞 · Mind the 9:40', 0xff7a50);
      }
    }
    // ---- the gang on the roof
    for (let k = this.riders.length - 1; k >= 0; k--) {
      const e = this.riders[k];
      if (!e.alive || e.removed) { this.riders.splice(k, 1); continue; }
      const ef = e.pos.y - this.y0;
      const u = this.carUnder(e.pos.x, e.pos.z, 0.85, 0.3, l);
      if (u >= 0) {
        // sure-footed unless thrown: walking never takes them over the edge
        if (ef > ROOF - 0.4 && e.st !== 'air' && e.st !== 'grab') { l.lz = Math.max(-1.05, Math.min(1.05, l.lz)); if (u === 0) l.lx = Math.min(l.lx, CAR_L / 2 - 0.4); if (u === CARS - 1) l.lx = Math.max(l.lx, -CAR_L / 2 + 0.4); }
        if (e.carryDebt.lengthSq() < 4) e.carry.add(e.carryDebt);
        e.facing += this.carryOf(u, l, e.pos.x, e.pos.z, e.carry);
      } else if (ef > -1) { const c = this.cars[1].cur; e.carry.x += c.tx * this.v * dt * 0.6; e.carry.z += c.tz * this.v * dt * 0.6; }
      if (ef < -1.5) {
        // off the train: the common soldiers do not come back
        if (e.spec.elite || e.spec.boss) {
          const p = this.roofPoint(1, 0, 0, new THREE.Vector3());
          e.putAt(p.x, p.y, p.z);
          e.takeHit({ amount: e.spec.maxHp * 0.25, crit: false, dir: new THREE.Vector3(0, 0, 1), knock: 0, stagger: 2, by: 'fall' });
          g.hud.toast('He hauls himself back up the coupling', 0xffb060);
        } else { g.hud.toast('墜 · OVER THE RAIL', 0xffb060); e.takeHit({ amount: e.spec.maxHp * 9, crit: true, dir: new THREE.Vector3(0, -1, 0), knock: 0, stagger: 0, by: 'fall' }); }
      }
    }
  }
  /** quest packs that belong on the roof */
  spawnRiders(s: NonNullable<WorldDirective['spawn']>[number]) {
    const g = this.game, p = new THREE.Vector3(), made: Enemy[] = [];
    for (let i = 0; i < s.count; i++) {
      const car = s.elite ? CARS - 1 : i % 2;
      this.roofPoint(car, s.elite ? -1.5 : -3.5 + i * 1.6, (i % 2) * 1.2 - 0.6, p);
      const e = g.enemies.spawn(g.rpg.rollEnemy(s.typeId, s.level, { elite: s.elite }), p.x, p.y, p.z, 'quest', s.place);
      e.relentless = true; e.riding = true; e.leash = 9999;
      this.riders.push(e);
      made.push(e);
    }
    return made;
  }
}

// ---------------------------------------------------------------- cable car
function chaikin(p: number[][], n: number): number[][] {
  for (let k = 0; k < n; k++) {
    const q: number[][] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

function buildGondola(): THREE.Group {
  const b = new GeoBuilder(0);
  const red = rgb(0x8a2420), dark = rgb(0x15171d), gold = rgb(0xc9a24e), warm: RGB = [1.0, 0.72, 0.4];
  b.box('solid', 0, -0.08, 0, 2.3, 0.16, 2.3, mul(red, 0.7));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('solid', sx * 1.08, 1.3, sz * 1.08, 0.1, 2.6, 0.1, dark);
  for (const s of [-1, 1]) {
    b.box('solid', s * 1.1, 0.5, 0, 0.08, 1.0, 2.2, red, { grad: 0.3 });
    b.box('solid', s * 1.1, 1.03, 0, 0.12, 0.07, 2.3, gold, { params: [0.3, 0, 0, 0] });
    b.box('solid', 0, 0.5, s * 1.1, 0.7, 1.0, 0.08, red, { grad: 0.3 });
    for (const x of [-0.75, 0.75]) b.box('solid', x, 0.5, s * 1.1, 0.7, 1.0, 0.08, red, { grad: 0.3 });
  }
  b.roof(0, 2.6, 0, 3.0, 3.0, 0.8, rgb(0x1c2430), { lift: 0.35 });
  b.box('solid', 0, 3.9, 0, 0.14, 1.9, 0.14, dark);
  b.cyl('solid', 0, 4.7, 0, 0.3, 0.3, 0.22, 10, gold, { params: [0.3, 0, 0, 0] });
  for (const [lx, lz] of [[1.35, 1.35], [-1.35, -1.35]]) { b.box('solid', lx, 2.45, lz, 0.03, 0.3, 0.03, dark); b.ball('neon', lx, 2.2, lz, 0.13, 0.18, 0.13, warm, { params: [1.5, 0, 0, 0.4], seg: 6, rings: 4 }); }
  for (const s of [-1, 1]) b.box('neon', s * 1.12, 0.06, 0, 0.04, 0.05, 2.2, NEON.amber, { params: [2.4, 0, 0, 0.3] });
  return live(b.build());
}

class CableCar {
  pts: THREE.Vector3[] = [];
  len: number[] = [0];
  total = 0;
  cars: { group: THREE.Group; d: number; line: THREE.Group[] }[] = [];
  riding = 0; // 0 no, +1 a->b, -1 b->a
  t = 0;
  private mount = { pos: new THREE.Vector3(), pose: 'stand' as const };
  private tops = [new THREE.Vector3(CABLE.a.x, CABLE.a.y + 2.3, CABLE.a.z - 1.6), new THREE.Vector3(CABLE.b.x + 1.6, CABLE.b.y + 2.3, CABLE.b.z)];
  static readonly DUR = 17;

  constructor(private game: Game) {
    const a = CABLE.a, b = CABLE.b;
    const xz = chaikin([[a.x, a.z], [a.x, a.z - 5.6], [b.x + 6.6, b.z], [b.x, b.z]], 3);
    let H = 0; const hs = [0];
    for (let i = 1; i < xz.length; i++) { H += Math.hypot(xz[i][0] - xz[i - 1][0], xz[i][1] - xz[i - 1][1]); hs.push(H); }
    const ya = floorY(a.level) + 0.3, yb = floorY(b.level) + 0.3;
    // resample finely so height follows a smooth S and arclength is honest
    const N = 160;
    let j = 1;
    for (let i = 0; i <= N; i++) {
      const h = (H * i) / N;
      while (j < hs.length - 1 && hs[j] < h) j++;
      const k = (h - hs[j - 1]) / Math.max(1e-6, hs[j] - hs[j - 1]);
      const p = new THREE.Vector3(xz[j - 1][0] + (xz[j][0] - xz[j - 1][0]) * k, ya + (yb - ya) * smooth(0.1, 0.9, h / H), xz[j - 1][1] + (xz[j][1] - xz[j - 1][1]) * k);
      if (i > 0) { this.total += p.distanceTo(this.pts[i - 1]); this.len.push(this.total); }
      this.pts.push(p);
    }
    for (let i = 0; i < 2; i++) {
      const group = buildGondola();
      game.pipe.scene.add(group);
      const line: THREE.Group[] = [];
      for (let k = 0; k < 2; k++) {
        const lb = new GeoBuilder(0);
        lb.box('solid', 0, 0, 0.5, 0.06, 0.06, 1, [0.04, 0.05, 0.07]);
        const lg = live(lb.build());
        game.pipe.scene.add(lg);
        line.push(lg);
      }
      this.cars.push({ group, d: i === 0 ? 0 : this.total, line });
    }
    this.pose();
  }
  at(d: number, out: THREE.Vector3): THREE.Vector3 {
    d = Math.min(this.total, Math.max(0, d));
    let lo = 0, hi = this.len.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.len[m] <= d) lo = m; else hi = m; }
    const k = (d - this.len[lo]) / Math.max(1e-6, this.len[hi] - this.len[lo]);
    return out.lerpVectors(this.pts[lo], this.pts[hi], k);
  }
  private pose() {
    const time = this.game.time, v = new THREE.Vector3();
    for (const c of this.cars) {
      this.at(c.d, c.group.position);
      const moving = this.riding !== 0 ? 1 : 0.25;
      c.group.rotation.z = Math.sin(time * 1.3 + c.d) * 0.035 * moving;
      c.group.rotation.x = Math.sin(time * 0.9 + c.d * 0.5) * 0.03 * moving;
      c.group.rotation.y = Math.PI / 4;
      // the cable sags to the car from both gantries
      v.copy(c.group.position); v.y += 4.8;
      for (let k = 0; k < 2; k++) {
        const lg = c.line[k];
        lg.position.copy(v);
        lg.lookAt(this.tops[k]);
        lg.scale.set(1, 1, v.distanceTo(this.tops[k]));
      }
    }
  }
  /** which end is the player standing at, if any */
  endNear(): number {
    const p = this.game.player.pos;
    for (let i = 0; i < 2; i++) { const e = i === 0 ? this.pts[0] : this.pts[this.pts.length - 1]; if (Math.abs(p.y - e.y) < 3 && Math.hypot(p.x - e.x, p.z - e.z) < 4.2) return i; }
    return -1;
  }
  board(end: number) {
    if (this.riding) return;
    const g = this.game;
    this.riding = end === 0 ? 1 : -1;
    this.t = 0;
    // whichever car is parked here is ours; the other is the counterweight
    this.cars.sort((a, b) => Math.abs(a.d - (end === 0 ? 0 : this.total)) - Math.abs(b.d - (end === 0 ? 0 : this.total)));
    g.player.setBusy(true);
    g.player.mount = this.mount;
    g.sfx('cablecar');
    g.sfx('bell', g.player.pos, 0.5);
  }
  update(dt: number) {
    const g = this.game, pl = g.player;
    if (this.riding) {
      this.t += dt / CableCar.DUR;
      const u = Math.min(1, this.t), e = u * u * u * (u * (u * 6 - 15) + 10);
      const d = this.riding > 0 ? e * this.total : (1 - e) * this.total;
      this.cars[0].d = d; this.cars[1].d = this.total - d;
      this.pose();
      const c = this.cars[0].group;
      this.mount.pos.set(c.position.x, c.position.y + 0.02, c.position.z);
      audio.loop('wind', 0.25 + 0.5 * Math.sin(Math.PI * u), 0.9);
      if (u >= 1 || pl.dead) {
        const end = this.riding > 0 ? this.pts[this.pts.length - 1] : this.pts[0];
        this.riding = 0;
        pl.mount = null;
        pl.setBusy(false);
        // step out onto the landing, through open ground
        const ex = end === this.pts[0] ? RIDE_EXITS.cableA : RIDE_EXITS.cableB;
        g.placeOpen(ex.x, ex.y, ex.z);
        g.sfx('bell', pl.pos, 0.5);
        g.rpg.dispatch({ type: 'traversed', kind: 'cablecar', amount: 1 });
        audio.loop('wind', 0);
      }
    } else this.pose();
  }
}

// ---------------------------------------------------------------- the vein lift
class Lift {
  group: THREE.Group;
  x = RIDE_EXITS.liftHub.x; z = RIDE_EXITS.liftHub.z;
  y0 = PAGODA.hubY; y1 = PAGODA.crownY;
  riding = 0;
  t = 0;
  at = 0; // 0 bottom, 1 top
  private mount = { pos: new THREE.Vector3(), pose: 'stand' as const };
  constructor(private game: Game) {
    const b = new GeoBuilder(0);
    const gold = rgb(0xc9a24e);
    b.cyl('solid', 0, -0.12, 0, 1.25, 1.45, 0.12, 12, gold, { params: [0.4, 0, 0, 0] });
    b.cyl('neon', 0, -0.02, 0, 1.0, 1.0, 0.03, 12, NEON.violet, { params: [2.6, 0, 0, 0.3] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.box('solid', Math.cos(a) * 1.5, 0.05, Math.sin(a) * 1.5, 0.5, 0.06, 0.34, mul(gold, 0.8), { rotY: -a, params: [0.4, 0, 0, 0] }); }
    b.cyl('neon', 0, 0, 0, 1.42, 1.46, 0.14, 12, NEON.violet, { params: [1.6, 0, 0, 0], caps: false });
    this.group = live(b.build());
    game.pipe.scene.add(this.group);
    this.group.position.set(this.x, this.y0 + 0.14, this.z);
  }
  near(): boolean {
    const p = this.game.player.pos, y = this.at ? this.y1 : this.y0;
    return this.game.level === 9 && !this.riding && Math.abs(p.y - y) < 2.5 && Math.hypot(p.x - this.x, p.z - this.z) < 2.6;
  }
  /** bring the disc to whichever end the Courier is at */
  call() {
    const p = this.game.player.pos;
    if (this.riding) return;
    const want = p.y > (this.y0 + this.y1) / 2 ? 1 : 0;
    if (want !== this.at && Math.hypot(p.x - this.x, p.z - this.z) < 14) { this.at = want; this.group.position.y = (want ? this.y1 : this.y0) + 0.14; }
  }
  board() {
    const g = this.game;
    this.riding = this.at ? -1 : 1; this.t = 0;
    g.player.setBusy(true);
    g.player.mount = this.mount;
    g.sfx('lift');
  }
  update(dt: number) {
    const g = this.game, pl = g.player;
    this.group.visible = g.level === 9;
    this.group.rotation.y += dt * (this.riding ? 2.4 : 0.4);
    if (!this.riding) { this.call(); return; }
    this.t += dt / 7;
    const u = Math.min(1, this.t), e = u * u * (3 - 2 * u), k = this.riding > 0 ? e : 1 - e;
    const y = this.y0 + (this.y1 - this.y0) * k;
    this.group.position.y = y + 0.14;
    this.mount.pos.set(this.x, y + 0.16, this.z);
    if (Math.random() < dt * 40) g.fx.sparkle({ x: this.x + (Math.random() - 0.5) * 2.4, y: y - 0.5, z: this.z + (Math.random() - 0.5) * 2.4 }, 0xb48cff, 2, 0.8);
    g.fx.hold({ x: this.x, y: y + 1, z: this.z }, 0xb48cff, 9, 1.2);
    if (u >= 1 || pl.dead) {
      this.at = this.riding > 0 ? 1 : 0;
      this.riding = 0;
      pl.mount = null; pl.setBusy(false);
      const ex = this.at ? RIDE_EXITS.liftCrown : RIDE_EXITS.liftHub;
      g.placeOpen(ex.x, ex.y, ex.z);
      g.fx.slam(pl.pos, 5, 0xb48cff);
      g.sfx('seal_relight', pl.pos, 0.5);
      g.rpg.dispatch({ type: 'traversed', kind: 'lift', amount: 1 });
    }
  }
}

// ---------------------------------------------------------------- all of them
export class Rides {
  train: Train;
  cable: CableCar;
  lift: Lift;
  constructor(private game: Game) {
    this.train = new Train(game);
    this.cable = new CableCar(game);
    this.lift = new Lift(game);
    const w = game.world;
    w.spawnHooks.push((quest, s) => {
      if (quest !== 'mq12_monorail' || s.place !== 'needle_tower') return false;
      return this.train.spawnRiders(s);
    });
    w.uses.push({
      test: () => (this.cable.riding ? -1 : this.cable.endNear()) >= 0,
      prompt: () => (this.cable.endNear() === 0 ? 'Ride the cable car down the Throat' : 'Ride the cable car up to the Terraces'),
      use: () => this.cable.board(this.cable.endNear()),
    }, {
      test: () => this.lift.near(),
      prompt: () => (this.lift.at ? 'Ride the vein down' : 'Ride the vein up to the Dragon Crown'),
      use: () => this.lift.board(),
    });
  }
  /** runs before the Courier moves, so what carries them and what they stand on agree */
  update(dt: number) {
    const g = this.game;
    this.train.setActive(g.level === RAIL.level && !!g.build && g.build.level === RAIL.level);
    if (this.train.active) {
      this.train.update(dt);
      // the track seal ducks under the cars
      const seal = g.world.things.find((t) => t.def.id === 'seal_7');
      if (seal) { const m = this.train.cars[1].group.position; seal.group.visible = this.train.halted || Math.hypot(m.x - seal.pos.x, m.z - seal.pos.z) > 30; }
    }
    this.cable.update(dt);
    this.lift.update(dt);
  }
}
