import { Vector3 } from 'three/webgpu';
import { clamp, Rng } from '../../core/rng';
import { SHADE } from '../../hero/props';
import type { CanopyRim } from './canopy-rim';
import { BrimWater } from './brim-water';

const CHANNELS = SHADE.ribs;
export const DROPS = 156;
export type Hit = (point: Vector3, distance: number) => void;

/** Drainage on Kang's umbrella. The silk holds a small film in addition
 * to what drains immediately, so even under cover snapping the ribs out
 * can throw a ring of water. Amounts in ml. One bead represents a group
 * of drops too close to distinguish at the playing distance. */
export class Runoff {
  readonly brim = new BrimWater();
  readonly drops = Array.from({ length: DROPS }, () => ({
    pos: new Vector3(), vel: new Vector3(), tip: -1, age: Infinity, life: 0, width: 0,
  }));
  private readonly rand = new Rng(95127);
  private readonly path = Array.from({ length: CHANNELS }, () => ({ ml: 0, lip: this.rand.range(.148, .32) }));
  private readonly point = new Vector3();
  private head = 0;
  private film = 0;
  private folded = true;
  private beat = .097;
  count = 0;
  get stored(): number { return this.path.reduce((v, p) => v + p.ml, this.film); }
  private readonly release = this.shed.bind(this);

  private shed(at: Vector3, tip: number, x: number, y: number, z: number, width: number, life: number) {
    const d = this.drops[this.head];
    this.head = (this.head + 1) % DROPS;
    if (d.age >= d.life) this.count++;
    d.pos.copy(at); d.vel.set(x,y,z);
    d.tip = tip; d.width = width; d.life = life; d.age = 0;
  }

  private tick(dt: number, wind: Vector3) {
    if (!this.count) return;
    // Closed-form gravity and linear drag. Small beads entrain more air.
    for (const d of this.drops) {
      if (d.age >= d.life) continue;
      if ((d.age += dt) >= d.life) { this.count--; continue; }
      const drag = 1.12 + .0036 / d.width, u = -Math.expm1(-drag*dt), k = u/drag;
      const y = wind.y - 9.81/drag;
      const { vel, pos } = d;
      pos.x += vel.x*k + wind.x*(dt-k); vel.x += (wind.x - vel.x)*u;
      pos.y += vel.y*k + y*(dt-k); vel.y += (y - vel.y)*u;
      pos.z += vel.z*k + wind.z*(dt-k); vel.z += (wind.z - vel.z)*u;
    }
  }

  advance(dt: number, rim: CanopyRim, rain: number, wind: Vector3, hit?: Hit) {
    if (!(dt > 0)) return;
    this.tick(dt, wind);
    this.brim.advance(dt, wind, this.release);
    const { centre, radius, tips, velocity: v } = rim, { rand } = this;
    if (radius < .32) {
      if (!this.folded) {
        for (const p of this.path) { this.film += p.ml * .59; p.ml = 0; }
        this.folded = true;
      }
      if (this.film) this.film *= Math.exp(-dt * .47);
      return;
    }
    const flick = this.folded && radius > .62;
    if (flick) this.folded = false;
    // At rain = 1, 14 mm/h. A fast ascent meets more drops.
    const incoming = rain * Math.PI * radius * radius * 14 / 3.6 * clamp(1 + v.y / 10.75, 0, 2);
    const burst = flick ? Math.min(4, Math.floor(this.film / .47)) : 0;
    if (flick) this.film *= .13;
    this.film = Math.min(2.2, this.film * Math.exp(-dt * 1.56) + incoming * dt * .33);
    for (let i = 0; i < CHANNELS; i++) {
      const p = this.path[i], tip = tips[i];
      const low = clamp(1 + (centre.y - tip.y) * 3.4, .19, 1.94);
      p.ml += incoming * dt * .067 * low;
      if (!incoming) p.ml *= Math.exp(-dt * 2.6);
      if (p.ml < p.lip && !burst) continue;
      const x = (tip.x - centre.x) / radius, z = (tip.z - centre.z) / radius;
      const n = burst || 1;
      for (let j = 0; j < n; j++) {
        const side = burst ? rand.range(-1.2, 1.2) : rand.range(-.17,.17);
        const out = burst ? rand.range(1.7, 4.7) : rand.range(.18,.74);
        this.shed(tip, i, v.x + x*out + z*side, v.y + (burst ? rand.range(-.51, 1.96) : rand.range(-.93,-.24)),
          v.z + z*out - x*side, rand.range(.004, .009), rand.range(.34,.6));
      }
      if (p.ml >= p.lip) { p.ml -= p.lip; p.lip = rand.range(.148,.32); }
    }
    if (this.film < .0001) this.film = 0;
    if (incoming < .1 || radius < .51) return;
    this.beat -= dt;
    if (this.beat > 0) return;
    this.beat += rand.range(.19,.38) * clamp(10/incoming, .68, 1.47);
    const u = Math.sqrt(rand.range(.06,.94)), direction = rand.next() * CHANNELS;
    const i = Math.floor(direction);
    this.point.lerpVectors(tips[i], tips[(i+1)%CHANNELS], direction-i).lerp(centre, 1-u);
    this.point.y += .27 * (1-u*u);
    for (let j = 0; j < 6; j++) {
      this.shed(this.point, -1, v.x + rand.range(-1.45,1.45), v.y + rand.range(.46,1.71),
        v.z + rand.range(-1.45,1.45), rand.range(.003,.006), rand.range(.09,.22));
    }
    hit?.(this.point, u);
  }
}
