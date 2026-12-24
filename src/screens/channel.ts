// One picture that every screen of the city shows at once (row R7). Whatever is on, a film, a painted card or a camera in the
// city itself, is drawn into one texture, once for each new frame of it, and thirty screens then only read that texture.
//
// Cost: 1 draw and 9 small steps for the smaller sizes, and only when the film has a new frame (24 a second). 3.5 MB. How
// bright it is, column by column, comes back from the graphics chip a few frames late, for the lamps of the screens.
import * as THREE from 'three/webgpu';
import { clamp, mix, texture, uniform, uv, vec2, vec4 } from 'three/tsl';
import { filmed } from '../hero/sight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const WIDE = 768, HIGH = 432;
/** the picture's light is known in this many columns, left to right */
export const COLUMNS = 8;
/** times a second that light is asked for */
const GLANCES = 20;

/** Something that can be on: it draws or gives a texture, and says when there is a new frame. */
export interface Source {
  /** the picture. Null: nothing yet, and the last one stays */
  readonly picture: THREE.Texture | null;
  /** is there something new since the last call? */
  fresh(): boolean;
  /** draws itself, if it must, before the picture is read */
  draw?(renderer: THREE.WebGPURenderer): void;
  /** the light of the city, not of a finished picture: it goes through a film's curve, this much brighter or darker first */
  exposure?: number;
  /** how bright the middle of the finished picture came out, a few frames late */
  meter?(middle: number): void;
}

/** A painted picture, or a canvas that somebody writes on: say `changed()` after writing. */
export class Card implements Source {
  private is = true;
  constructor(readonly picture: THREE.Texture) {}
  changed(): void { this.is = true; this.picture.needsUpdate = true; }
  fresh(): boolean { const was = this.is; this.is = false; return was; }
}

/** A channel with nobody on it: dim snow. For whoever speaks and has no picture yet, so that nobody else's stands in for theirs. */
export function snow(): Card {
  const c = document.createElement('canvas'); c.width = 192; c.height = 108; const g = c.getContext('2d')!, d = g.createImageData(192, 108); let r = 7;
  for (let i = 0; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; const v = 26 + (r % 61) + 14 * Math.sin(i / 4 / 192 * 0.35); d.data[i] = v * 0.86; d.data[i + 1] = v * 0.97; d.data[i + 2] = v * 1.1; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new Card(t);
}

/** how bright the middle of a finished picture should be: a face in it is then neither burnt out nor lost in the dark */
export const MIDDLE = 0.12;
/** One step of a camera's own exposure towards that: quick, and never past three stops up, where
 *  there is nothing to see, or six down. */
export const expose = (now: number, middle: number): number => Math.min(8, Math.max(1 / 64, now * Math.min(1.6, Math.max(0.6, (MIDDLE / Math.max(middle, 0.002)) ** 0.5))));

/** The city itself, seen by a camera of its own: a few times a second, small. It costs the draws of what that camera sees, so aim it well:
 *  on the test street 32 more in the frames where it looks, 12 times a second, and none in the others. */
export class Live implements Source {
  readonly picture: THREE.Texture; private readonly target: THREE.RenderTarget; private last = 0; exposure = 1;
  constructor(private readonly scene: THREE.Scene, readonly camera: THREE.PerspectiveCamera, private readonly each = 1 / 12, readonly hide: THREE.Object3D[] = []) {
    this.target = new THREE.RenderTarget(WIDE / 2, HIGH / 2, { type: THREE.HalfFloatType }); this.picture = this.target.texture; this.picture.name = 'Screens • live camera'; camera.aspect = WIDE / HIGH; camera.updateProjectionMatrix();
  }
  meter(middle: number): void { this.exposure = expose(this.exposure, middle); }
  fresh(): boolean { const t = performance.now() / 1000; if (t - this.last < this.each) return false; this.last = t; return true; }
  draw(renderer: THREE.WebGPURenderer): void { filmed(); const was = this.hide.map((o) => o.visible); this.hide.forEach((o) => { o.visible = false; }); renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(this.scene, this.camera); this.hide.forEach((o, i) => { o.visible = was[i]; }); }
}

export class Channel {
  private readonly target = new THREE.RenderTarget(WIDE, HIGH, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  private readonly small = new THREE.RenderTarget(COLUMNS, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private readonly copy = new THREE.NodeMaterial(); private readonly glance = new THREE.NodeMaterial(); private readonly quad = new THREE.QuadMesh(this.copy);
  private readonly raw: N = uniform(0);
  /** (what a camera has drawn lies in its texture the other way up) */
  private readonly from: N = texture(new THREE.Texture(), vec2(uv().x, mix(uv().y, uv().y.oneMinus(), this.raw))); private readonly gain = uniform(1);
  private source: Source | null = null; private wanted = true; private asking = false; private asked = 0; private state: N;
  /** linear red, green and blue of each column, left to right */
  readonly light = new Float32Array(COLUMNS * 3).fill(0.12);
  /** how often it was drawn, for whoever counts */
  drawn = 0;
  constructor() {
    this.target.texture.name = 'Screens • the picture'; this.small.texture.name = 'Screens • its light';
    const x: N = this.from.rgb.mul(this.gain), film: N = clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
    this.copy.fragmentNode = vec4(mix(x, film, this.raw as N) as N, 1);
    const at: N = uv(), all: N = texture(this.target.texture); let sum: N = vec4(0);
    for (const x of [-0.25, 0.25]) for (const y of [0.17, 0.5, 0.83]) sum = sum.add(all.sample(vec2(at.x.add(x / COLUMNS), y)).level(5));
    this.glance.fragmentNode = sum.div(6);
  }
  get picture(): THREE.Texture { return this.target.texture; }
  /** put something else on. Every screen changes in the same frame */
  put(source: Source): void { this.source = source; this.wanted = true; }
  /** Once a frame, before the picture is drawn. */
  tick(renderer: THREE.WebGPURenderer): void {
    const s = this.source, now = performance.now() / 1000; if (!s) return;
    if (s.fresh()) this.wanted = true;
    const look = !this.asking && now - this.asked > 1 / GLANCES; if (!s.picture || (!this.wanted && !look)) return;
    this.state = THREE.RendererUtils.resetRendererState(renderer, this.state);
    if (this.wanted) { s.draw?.(renderer); this.gain.value = s.exposure ?? 1; this.raw.value = s.exposure === undefined ? 0 : 1; this.from.value = s.picture; this.quad.material = this.copy; renderer.setRenderTarget(this.target); this.quad.render(renderer); this.wanted = false; this.drawn++; }
    if (look) { this.quad.material = this.glance; renderer.setRenderTarget(this.small); this.quad.render(renderer); }
    THREE.RendererUtils.restoreRendererState(renderer, this.state);
    if (look) { this.asking = true; this.asked = now; void renderer.readRenderTargetPixelsAsync(this.small, 0, 0, COLUMNS, 1).then((d) => { for (let i = 0; i < COLUMNS; i++) for (let c = 0; c < 3; c++) this.light[i * 3 + c] = THREE.DataUtils.fromHalfFloat((d as Uint16Array)[i * 4 + c]); if (this.source === s && s.meter) { const l = this.light; let m = 0; for (let i = 2; i < 6; i++) m += (l[i * 3] * 0.2126 + l[i * 3 + 1] * 0.7152 + l[i * 3 + 2] * 0.0722) / 4; s.meter(m); } }).catch(() => { /* asked again */ }).finally(() => { this.asking = false; }); }
  }
  dispose(): void { this.target.dispose(); this.small.dispose(); this.copy.dispose(); this.glance.dispose(); }
}
