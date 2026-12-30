// Rain on the cable car. The small beads stick. A heavier drop moves down
// the pane and gathers them up, leaving a narrow trail that fills in again.
import * as THREE from 'three/webgpu';
import { Rng } from '../core/rng';
import { abs, clamp, float, floor, fract, hash, length, max, mix, sin, smoothstep, texture, vec2 } from '../look/tsl';
import type { CableAir } from './cable-look';

/** No need to interrupt the render pass to copy the frame if the whole
 * car is beyond refraction range. All near panes share one view. */
export const REFRACT_RANGE = 5;
export class PaneView extends THREE.ViewportTextureNode {
  private readonly eye = new THREE.Vector3();
  private readonly bounds = new THREE.Sphere();
  // Transparent draws go from far to near. If the first car samples the
  // placeholder, resizing that very texture at the second car destroys
  // a binding still in the command buffer. Keep the tiny one alive.
  private readonly distant = new THREE.FramebufferTexture(1, 1);
  constructor(at?: THREE.Node, private readonly pixels = new THREE.FramebufferTexture(1, 1)) {
    super(at, null, pixels);
    pixels.magFilter = pixels.minFilter = THREE.LinearFilter;
  }
  override getTextureForReference(): THREE.FramebufferTexture { return this.pixels; }
  override updateReference(frame: THREE.NodeFrame): THREE.FramebufferTexture {
    const mesh = frame.object as THREE.Mesh | null;
    if (frame.camera && mesh?.geometry) {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      this.bounds.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      this.eye.setFromMatrixPosition(frame.camera.matrixWorld);
      if (this.bounds.distanceToPoint(this.eye) > REFRACT_RANGE) return this.value = this.distant;
    }
    return this.value = this.pixels;
  }
  override updateBefore(frame: THREE.NodeFrame): boolean | undefined {
    if (this.value === this.distant) return;
    return super.updateBefore(frame);
  }
  override dispose(): void { this.distant.dispose(); this.pixels.dispose(); super.dispose(); }
}

/** A 51 cm repeat. RG contain the signed slope of a cap and B its coverage.
 *  A varies the contact angle from drop to drop. Store coverage in the slope
 *  so at a distance the two rims average to flat, including across a seam. */
export function beadMask(size: number): Uint8Array {
  const a = new Uint8Array(size * size * 4), rng = new Rng('night cableway');
  for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = 128;
  for (let n = 0; n < 2250; n++) {
    const x = rng.next() * size, y = rng.next() * size;
    const r = size * (.00134 + rng.next() ** 5 * .0084);
    const v = r * (.88 + rng.next() ** 2 * .85), tilt = rng.range(-.26, .26), angle = rng.range(.18, .99);
    const pear = rng.range(-.12, .42), pin = rng.range(-.21, .21);
    for (let j = Math.floor(y - v); j <= y + v; j++) {
      const dy = (j - y) / v;
      const across = r * (1 - pear * dy + pin * (dy * dy - .5));
      for (let k = Math.floor(x - r * 1.45); k <= x + r * 1.45; k++) {
        const dx = (k - x) / across + dy * tilt + pin * (2 * dy * dy - 1);
        const q = dx * dx + dy * dy;
        if (q >= 1) continue;
        const coverage = Math.min(1, (1 - q) * (1.2 + .47 * r));
        const at = (((j + size) % size) * size + (k + size) % size) * 4;
        if (a[at + 2]! > 255 * coverage) continue;
        const strength = 127 * coverage * Math.min(1.68, 1 / Math.sqrt(1.3 - q));
        a[at] = Math.round(128 + Math.max(-127, Math.min(127, dx * strength)));
        a[at + 1] = Math.round(128 + Math.max(-127, Math.min(127, dy * strength)));
        a[at + 2] = Math.round(255 * coverage);
        a[at + 3] = Math.round(255 * angle * coverage);
      }
    }
  }
  return a;
}

export function wetPane(): THREE.DataTexture {
  const size = 512, tex = new THREE.DataTexture(beadMask(size), size, size);
  tex.name = 'cable car • rain beads';
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = tex.needsUpdate = true;
  return tex;
}

/** Exact integral of an exponential relaxation, so a large frame step
 *  displaces water by the same amount as a series of small ones. */
export function paneWeather(air: CableAir, dt: number, rain: number): void {
  if (!(dt > 0)) return;
  const target = Math.max(0, Math.min(1.6, rain));
  const rate = target > air.running.value ? 1.35 : .74;
  const old = air.running.value, change = (target - old) * -Math.expm1(-dt / rate);
  air.running.value += change;
  air.flow.value += target * dt - change * rate;
  const damp = Math.min(1, target);
  air.wet.value += (damp - air.wet.value) * -Math.expm1(-dt / (damp > air.wet.value ? 1.8 : 17));
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export function rainOnGlass(air: CableAir, tile: THREE.DataTexture, panel: N, spots: N) {
  const id = panel.x.mul(11.6);
  const lane = hash(floor(id).add(1782));
  const falls = air.flow.mul(lane.mul(.29).add(.157)).add(fract(lane.mul(97.51)));
  const snake = sin(panel.y.mul(19).add(lane.mul(16))).mul(.024)
    .add(sin(panel.y.mul(49).add(lane.mul(42))).mul(.012));
  const x = fract(id).sub(.2).sub(fract(lane.mul(18.72)).mul(.6)).add(snake);
  const y = fract(panel.y.mul(1.17).add(falls).add(.25)).sub(.25);
  const radius = lane.mul(.046).add(.041);
  const body = vec2(x.div(radius), y.mul(46));
  const head = smoothstep(.44, 1, length(body)).oneMinus();
  const lengthwise = smoothstep(.0, .031, y).mul(smoothstep(.16, .56, y).oneMinus());
  const track = lengthwise.mul(smoothstep(.008, .052, abs(x)).oneMinus());
  const cleared = max(head, lengthwise.mul(smoothstep(.045, .14, abs(x)).oneMinus()));
  const running = clamp(air.running.mul(1.35), 0, 1);
  const still = air.wet.mul(float(1).sub(cleared.mul(running)));
  const uv = panel.mul(1.96).add(spots.rg.mul(.047));
  const cap = texture(tile, uv);
  const slope = cap.rg.sub(128 / 255).mul(2).mul(still)
    .add(body.mul(head).mul(running))
    .add(vec2(x.mul(23), 0).mul(track).mul(running));
  const cover = cap.b.mul(still).add(head.add(track.mul(.48)).mul(running)).clamp(0, 1);
  // Dense pinned drops collect light at the low rim. On the thin film
  // behind a drop the reflected strip is much longer and less intense.
  const sparkle = smoothstep(.18, .76, slope.y.negate().add(slope.x.mul(.27)))
    .mul(mix(float(.29), float(.84), cap.a)).add(track.mul(running).mul(.033));
  return { slope, cover, sparkle, clear: cleared.mul(running) };
}
