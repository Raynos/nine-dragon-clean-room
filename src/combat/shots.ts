// Projectiles and telegraphed strikes: enemy bolts, lightning circles, and the player's bolts and rockets.
import * as THREE from 'three';
import type { Game, Target } from '../core/game';
import { fxMaterial } from '../render/materials';
import { G_WORLD, G_PLATFORM } from '../core/physics';
import { PK } from '../fx/fx';

interface Bolt {
  pos: THREE.Vector3; dir: THREE.Vector3; speed: number; dmg: number; color: number; knock: number; life: number;
  enemy: boolean; mesh: THREE.Mesh; len: number;
  /** player bolts */
  onHit?: (t: Target | null, p: THREE.Vector3, n: THREE.Vector3) => void;
  /** rockets: weave + home */
  rocket?: { t: number; seed: number; target: Target | null; vel: THREE.Vector3 };
  radius: number;
}
interface Strike { x: number; y: number; z: number; r: number; t: number; delay: number; dmg: number; color: number; ring: THREE.Mesh; }

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

export class Shots {
  private bolts: Bolt[] = [];
  private strikes: Strike[] = [];
  private pool: THREE.Mesh[] = [];
  private boltGeo: THREE.BufferGeometry;
  private ringGeo: THREE.BufferGeometry;

  constructor(private game: Game) {
    // a stretched cross of two quads, unit length along +Z
    const g = new THREE.BufferGeometry();
    const p = [-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1, 0, -1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1];
    const uv = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    this.boltGeo = g;
    const r = new THREE.PlaneGeometry(2, 2);
    r.rotateX(-Math.PI / 2);
    this.ringGeo = r;
  }

  private boltMesh(color: number, width: number, len: number): THREE.Mesh {
    let m = this.pool.pop();
    if (!m) {
      const mat = fxMaterial(/* glsl */ `
        uniform vec3 uColor;
        void main() {
          float x = abs(vUv.x * 2.0 - 1.0);
          float core = smoothstep(1.0, 0.0, x);
          float a = core * core * smoothstep(0.0, 0.5, vUv.y) * (0.4 + 0.6 * smoothstep(1.0, 0.85, vUv.y));
          vec3 c = mix(uColor, vec3(1.0), core * core * smoothstep(0.6, 1.0, vUv.y));
          gl_FragColor = vec4(c * a * 4.0, 0.0);
          gBuf = vec4(0.0);
        }`, { uColor: { value: new THREE.Color() } });
      m = new THREE.Mesh(this.boltGeo, mat);
      m.frustumCulled = false;
      m.renderOrder = 19;
    }
    ((m.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Color).set(color);
    m.scale.set(width, width, len);
    m.visible = true;
    this.game.fx.group.add(m);
    return m;
  }

  enemyBolt(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, color: number, knock = 2) {
    this.bolts.push({ pos: from.clone(), dir: dir.clone().normalize(), speed, dmg, color, knock, life: 3, enemy: true, mesh: this.boltMesh(color, 0.09, 1.6), len: 1.6, radius: 0.5 });
  }
  /** the player's bolts: fast, thin, call back on impact */
  playerBolt(from: THREE.Vector3, dir: THREE.Vector3, speed: number, color: number, onHit: Bolt['onHit'], width = 0.06, len = 2.2) {
    this.bolts.push({ pos: from.clone(), dir: dir.clone().normalize(), speed, dmg: 0, color, knock: 0, life: 2.2, enemy: false, mesh: this.boltMesh(color, width, len), len, onHit, radius: 0.25 });
  }
  /** firework rocket: weaves, homes gently on a target, bursts on impact or at the end of its fuse */
  rocket(from: THREE.Vector3, dir: THREE.Vector3, target: Target | null, onHit: Bolt['onHit']) {
    const d = dir.clone().normalize();
    this.bolts.push({ pos: from.clone(), dir: d, speed: 30, dmg: 0, color: 0xffb040, knock: 0, life: 1.8, enemy: false, mesh: this.boltMesh(0xffd27a, 0.14, 1.1), len: 1.1, onHit, radius: 0.5, rocket: { t: 0, seed: Math.random() * 100, target, vel: d.clone().multiplyScalar(14) } });
  }
  /** telegraphed ground strike (lightning, mortar): a closing ring, then the hit */
  strike(x: number, y: number, z: number, r: number, delay: number, dmg: number, color: number) {
    const mat = fxMaterial(/* glsl */ `
      uniform vec3 uColor; uniform float uT;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        float rim = smoothstep(0.06, 0.0, abs(d - 0.96));
        float closing = smoothstep(0.05, 0.0, abs(d - (1.0 - uT)));
        float fill = smoothstep(1.0, 0.9, d) * (0.08 + 0.16 * uT) * (0.6 + 0.4 * sin(atan(p.y, p.x) * 8.0 + uTime * 6.0));
        float a = rim + closing * 0.9 + fill;
        gl_FragColor = vec4(uColor * a * 2.2, 0.0);
        gBuf = vec4(0.0);
      }`, { uColor: { value: new THREE.Color(color) }, uT: { value: 0 } });
    const ring = new THREE.Mesh(this.ringGeo, mat);
    ring.position.set(x, this.game.groundY(x, z, y + 1.5) + 0.07, z);
    ring.scale.setScalar(r);
    ring.renderOrder = 17;
    this.game.fx.group.add(ring);
    this.strikes.push({ x, y: ring.position.y, z, r, t: 0, delay, dmg, color, ring });
  }

  update(dt: number) {
    const g = this.game, pl = g.player, fx = g.fx;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      let step = b.speed * dt;
      if (b.rocket) {
        // weave like a festival rocket, then straighten onto the target
        const r = b.rocket;
        r.t += dt;
        const sp = Math.min(34, 14 + r.t * 60);
        _a.copy(b.dir);
        if (r.target && r.target.alive) { _a.set(r.target.pos.x - b.pos.x, r.target.pos.y + r.target.height * 0.5 - b.pos.y, r.target.pos.z - b.pos.z).normalize(); }
        const weave = Math.max(0, 1 - r.t * 1.3) * 0.9;
        _b.set(Math.sin(r.t * 17 + r.seed), Math.cos(r.t * 13 + r.seed * 2), Math.sin(r.t * 11 + r.seed * 3)).multiplyScalar(weave);
        b.dir.lerp(_a, Math.min(1, dt * (r.target ? 5.5 : 0.5))).add(_b.multiplyScalar(dt * 7)).normalize();
        b.speed = sp; step = sp * dt;
        fx.one(PK.Glow, b.pos.x, b.pos.y, b.pos.z, -b.dir.x * 2 + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, -b.dir.z * 2 + (Math.random() - 0.5) * 1.5, 0.5, 0.12, 0.0, Math.random() < 0.5 ? 0xffd27a : 0xff5a36, 4, 3, 1);
        fx.one(PK.Smoke, b.pos.x, b.pos.y, b.pos.z, 0, 0.4, 0, 0.7, 0.1, 0.5, 0x8a7a70, 0.5, 0, 1);
        fx.hold(b.pos, 0xffb040, 8, 1);
      }
      let hitT: Target | null = null;
      let done = false;
      const hit = g.phys.cast(b.pos.x, b.pos.y, b.pos.z, b.dir.x, b.dir.y, b.dir.z, step + 0.2, G_WORLD | G_PLATFORM);
      let travel = step;
      if (hit) { travel = hit.t; done = true; _n.set(hit.nx, hit.ny, hit.nz); }
      if (b.enemy) {
        // segment vs player capsule (as a sphere at the chest)
        _a.set(pl.pos.x, pl.pos.y + 1.0, pl.pos.z).sub(b.pos);
        const along = _a.dot(b.dir);
        if (along > -0.3 && along < travel + 0.3) {
          const perp = Math.sqrt(Math.max(0, _a.lengthSq() - along * along));
          if (perp < b.radius + 0.25 && Math.abs(_a.y - b.dir.y * along) < 1.1) {
            pl.hurt(b.dmg, _b.copy(b.pos).addScaledVector(b.dir, -2), b.knock, false);
            fx.clang(_b.copy(b.pos).addScaledVector(b.dir, along), _n.copy(b.dir).negate(), b.color);
            this.kill(i); continue;
          }
        }
      } else {
        let best = travel + 0.4;
        for (const e of g.targets) {
          if (!e.alive) continue;
          _a.set(e.pos.x, e.pos.y + e.height * 0.5, e.pos.z).sub(b.pos);
          const along = _a.dot(b.dir);
          if (along < -0.5 || along > best) continue;
          const px = _a.x - b.dir.x * along, py = _a.y - b.dir.y * along, pz = _a.z - b.dir.z * along;
          if (Math.hypot(px, pz) < e.radius + b.radius && Math.abs(py) < e.height * 0.5 + b.radius) { best = along; hitT = e; }
        }
        if (hitT) { travel = Math.max(0, best); done = true; _n.copy(b.dir).negate(); }
      }
      b.pos.addScaledVector(b.dir, travel);
      b.mesh.position.copy(b.pos).addScaledVector(b.dir, -b.len);
      b.mesh.lookAt(b.pos);
      if (!done && b.life <= 0 && b.rocket) { done = true; _n.set(0, 1, 0); }
      if (done) {
        if (b.enemy) fx.clang(b.pos, _n, b.color);
        else b.onHit?.(hitT, b.pos, _n);
        this.kill(i);
      } else if (b.life <= 0) this.kill(i);
    }
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      s.t += dt;
      (s.ring.material as THREE.ShaderMaterial).uniforms.uT.value = Math.min(1, s.t / s.delay);
      if (s.t >= s.delay) {
        // the bolt
        const top = new THREE.Vector3(s.x + (Math.random() - 0.5) * 4, s.y + 30, s.z + (Math.random() - 0.5) * 4);
        const bot = new THREE.Vector3(s.x, s.y, s.z);
        for (let k = 0; k < 2; k++) { const bm = fx.beam(k ? 0xffffff : s.color, k ? 0.12 : 0.4, 'bolt'); bm.set(top, bot); bm.jitter = 3.5; bm.autoRemove = true; bm.life = bm.max = 0.22; }
        fx.slam(bot, s.r, s.color);
        fx.light(bot, s.color, 22, 0.3);
        g.sfx('lightning_strike', bot, 1);
        g.cam.shake(Math.max(0, 0.5 - pl.pos.distanceTo(bot) * 0.03));
        if (Math.hypot(pl.pos.x - s.x, pl.pos.z - s.z) < s.r && Math.abs(pl.pos.y - s.y) < 3) pl.hurt(s.dmg, bot, 6, true);
        g.fx.group.remove(s.ring);
        (s.ring.material as THREE.Material).dispose();
        this.strikes.splice(i, 1);
      }
    }
  }
  private kill(i: number) {
    const b = this.bolts[i];
    b.mesh.visible = false;
    this.game.fx.group.remove(b.mesh);
    this.pool.push(b.mesh);
    this.bolts.splice(i, 1);
  }
  clear() {
    for (let i = this.bolts.length - 1; i >= 0; i--) this.kill(i);
    for (const s of this.strikes) { this.game.fx.group.remove(s.ring); (s.ring.material as THREE.Material).dispose(); }
    this.strikes.length = 0;
  }
}
