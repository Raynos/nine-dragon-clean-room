// The crowd: people with somewhere to be. They walk the streets of whatever level the Courier is
// on, keep clear of holes, stop for you, hurry when a fight breaks out and thin when the rain is
// heavy. No names, no prompts, no physics bodies: one skinned mesh each.
import * as THREE from 'three';
import type { Game } from './game';
import { Rig, type RigSpec } from '../actors/rig';
import { Animator, type AnimParams } from '../actors/anim';
import { LOOKS } from './world';

const KINDS: (keyof typeof LOOKS)[][] = [
  /* 1 sump     */ ['ferryman', 'worker', 'hooded', 'ferryman'],
  /* 2 foundry  */ ['worker', 'smith', 'worker', 'hooded'],
  /* 3 ossuary  */ ['priest', 'granny', 'hooded', 'elder', 'monk'],
  /* 4 market   */ ['merchant', 'granny', 'worker', 'child', 'dancer', 'elder', 'merchant'],
  /* 5 taiping  */ ['granny', 'elder', 'merchant', 'child', 'worker', 'doctor', 'monk', 'child'],
  /* 6 terraces */ ['dancer', 'noble', 'merchant', 'granny', 'child'],
  /* 7 rail     */ ['worker', 'guard', 'merchant', 'hooded', 'doctor'],
  /* 8 pavilion */ ['noble', 'noble', 'doctor', 'dancer', 'guard'],
  /* 9 crown    */ ['monk', 'monk', 'priest', 'elder'],
];
const COUNT = [5, 7, 8, 16, 15, 12, 10, 9, 5];
const TINTS = [0x6a3a5a, 0x3a4a5a, 0x7a5a30, 0x2a5a52, 0x8a2a2a, 0x40406a, 0x5a6470, 0x9a7a3a, 0x30384a, 0x6a2a4a];

class Walker {
  rig: Rig;
  anim: Animator;
  pos = new THREE.Vector3();
  target = new THREE.Vector3();
  facing = Math.random() * 6.283;
  wait = Math.random() * 0.6;
  fade = 1;
  pace = 1.15 + Math.random() * 0.5;
  stuck = 0;
  dead = false;
  p: AnimParams;
  constructor(spec: RigSpec, x: number, y: number, z: number) {
    this.rig = new Rig(spec);
    this.anim = new Animator(this.rig);
    this.pos.set(x, y, z);
    this.target.copy(this.pos);
    this.p = { speed: 0, fwd: 0, side: 0, vy: 0, mode: 'ground', stance: 'unarmed', turn: 0, pitch: 0, vx: 0, vz: 0, facing: this.facing } as AnimParams;
    this.rig.material.uniforms.uDissolve.value = 1;
    this.rig.material.uniforms.uNear.value = 1.5;
  }
}

export class Crowd {
  private list: Walker[] = [];
  private level = 0;
  private tick = 0;
  /** the first fill of a level may put people in view: they fade in with the street */
  private filling = true;

  constructor(private game: Game) {}

  private clear() {
    for (const w of this.list) { this.game.pipe.scene.remove(w.rig.group); w.rig.dispose(); }
    this.list.length = 0;
  }

  /** a street point near (x, z) that can be walked to in a straight line */
  private pick(from: THREE.Vector3, out: THREE.Vector3): boolean {
    const g = this.game, pts = g.build!.streetPts;
    let tries = 0;
    for (let i = 0, k = (Math.random() * pts.length) | 0; i < 90 && tries < 5; i++, k = (k + 7) % pts.length) {
      const sp = pts[k];
      if (Math.abs(sp.x - from.x) > 46 || Math.abs(sp.z - from.z) > 46) continue;
      const jx = sp.x + (Math.random() - 0.5) * sp.w * 0.6, jz = sp.z + (Math.random() - 0.5) * sp.w * 0.6;
      const dx = jx - from.x, dz = jz - from.z, d = Math.hypot(dx, dz);
      if (d < 7 || d > 46) continue;
      tries++;
      if (g.phys.cast(from.x, from.y + 1.0, from.z, dx / d, 0, dz / d, d)) continue;
      // and there is ground at the far end, at about this height
      const gy = g.groundY(jx, jz, from.y + 1.5);
      if (Math.abs(gy - from.y) > 1.2) continue;
      out.set(jx, gy, jz);
      return true;
    }
    return false;
  }

  private spawn() {
    const g = this.game, b = g.build!, pl = g.player.pos, fwd = g.cam.fwd;
    const pts = b.streetPts;
    if (!pts.length) return;
    for (let i = 0; i < 10; i++) {
      const sp = pts[(Math.random() * pts.length) | 0];
      const dx = sp.x - pl.x, dz = sp.z - pl.z, d = Math.hypot(dx, dz);
      if (d < (this.filling ? 6 : 16) || d > 62) continue;
      // never pop in where you are looking, unless it is far enough to be lost in the mist
      if (!this.filling && d < 40 && (dx * fwd.x + dz * fwd.z) / d > -0.1) continue;
      const y = g.groundY(sp.x, sp.z, g.levelFloor + 2.5);
      if (Math.abs(y - g.levelFloor) > 2.2) continue;
      const kinds = KINDS[g.level - 1], kind = kinds[(Math.random() * kinds.length) | 0];
      const spec: RigSpec = { ...LOOKS[kind] };
      // nobody on a real street wears the same coat
      if (kind !== 'guard' && kind !== 'monk' && Math.random() < 0.75) spec.top = new THREE.Color(TINTS[(Math.random() * TINTS.length) | 0]).toArray() as [number, number, number];
      spec.scale = (spec.scale ?? 1) * (0.94 + Math.random() * 0.1);
      const w = new Walker(spec, sp.x, y, sp.z);
      if (kind === 'child') w.pace *= 1.5;
      if (kind === 'granny' || kind === 'elder') w.pace *= 0.72;
      g.pipe.scene.add(w.rig.group);
      this.list.push(w);
      return;
    }
  }

  update(dt: number) {
    const g = this.game, b = g.build, pl = g.player;
    if (!b || b.level !== g.level || g.warping) return;
    if (this.level !== g.level) { this.clear(); this.level = g.level; this.filling = true; }
    // inside a dungeon, on the Crown in the last fight, or in the black water: nobody is out for a walk
    const quiet = !!g.dungeons.fight || g.dragon.active || Math.abs(pl.pos.y - g.levelFloor) > 14;
    const rain = g.weather ? g.weather.storm : 0;
    const want = quiet ? 0 : Math.round(COUNT[g.level - 1] * (1 - rain * 0.7));
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.35;
      if (this.filling) { for (let i = this.list.length; i < want; i++) this.spawn(); this.filling = false; }
      else if (this.list.length < want) this.spawn();
    }
    const fight = g.enemies.inCombat();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i];
      const dx = pl.pos.x - w.pos.x, dz = pl.pos.z - w.pos.z, d = Math.hypot(dx, dz);
      const leaving = w.dead || d > 78 || this.list.length > want + 2;
      w.fade += ((leaving ? 1 : 0) - w.fade) * Math.min(1, dt * (leaving ? 1.6 : 2.2));
      if (leaving && (w.fade > 0.97 || d > 78)) {
        g.pipe.scene.remove(w.rig.group); w.rig.dispose();
        this.list.splice(i, 1);
        continue;
      }
      // ---- where to
      let speed = 0;
      const tx = w.target.x - w.pos.x, tz = w.target.z - w.pos.z, td = Math.hypot(tx, tz);
      if (w.wait > 0) {
        w.wait -= dt;
        if (w.wait <= 0 && !this.pick(w.pos, w.target)) w.wait = 1.5 + Math.random() * 2;
      } else if (td < 0.5) {
        w.wait = Math.random() < 0.22 ? 1.5 + Math.random() * 4 : 0.01;
      } else if (d < 1.25 && !fight) {
        // you are in the way: they stop, look at you, and find another way round
        w.wait = 0.7 + Math.random() * 0.6;
        w.target.copy(w.pos);
        const a = Math.atan2(dx, dz);
        let da = a - w.facing; da = Math.atan2(Math.sin(da), Math.cos(da));
        w.facing += da * 0.5;
      } else {
        speed = fight && d < 26 ? 4.3 : w.pace;
        const want = Math.atan2(tx, tz);
        let da = want - w.facing; da = Math.atan2(Math.sin(da), Math.cos(da));
        w.facing += da * Math.min(1, dt * 6);
        w.p.turn = da;
        const step = Math.min(td, speed * dt) * Math.max(0.15, Math.cos(da));
        const nx = w.pos.x + Math.sin(w.facing) * step, nz = w.pos.z + Math.cos(w.facing) * step;
        const gy = g.groundY(nx, nz, w.pos.y + 1.1);
        if (Math.abs(gy - w.pos.y) > 0.7) { w.stuck += 1; w.wait = 0.4; w.target.copy(w.pos); if (w.stuck > 6) w.dead = true; }
        else { w.pos.set(nx, gy, nz); w.stuck = 0; }
      }
      // ---- show
      const near = d < 55;
      w.rig.group.visible = d < 80 && w.fade < 0.99;
      if (!w.rig.group.visible) continue;
      w.rig.group.position.copy(w.pos);
      w.rig.group.rotation.y = w.facing;
      w.rig.material.uniforms.uDissolve.value = w.fade;
      w.p.speed = speed; w.p.fwd = speed; w.p.facing = w.facing;
      w.p.vx = Math.sin(w.facing) * speed; w.p.vz = Math.cos(w.facing) * speed;
      w.p.sprint = speed > 3;
      if (near) w.anim.update(dt, w.p);
    }
  }
}
