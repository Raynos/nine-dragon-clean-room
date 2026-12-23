// The set itself: a wooden case with a cloth over its speaker, a lit dial with its needle, two knobs, a green eye that closes as a station comes in,
// and a small lamp for each one found. Its foot is at the origin and it looks along +z; .56 m wide.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { atan, smoothstep, uniform, uv, vec2, vec3 } from '../../look/tsl';
import type { Tuning } from './tuning';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const W = .56, H = .35, D = .22, FACE = D / 2;
/** the dial's glass: its middle, and how far the needle goes to either side */
const GLASS = { y: .245, w: .46, h: .1, runs: .2 } as const;
const paper = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const wood = (): THREE.CanvasTexture => paper(512, 320, (g) => { g.fillStyle = '#5a2c14'; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 420; i++) { const y = Math.random() * 320, k = Math.random(); g.strokeStyle = k < .5 ? `rgba(24,8,2,${.05 + k * .25})` : `rgba(168,92,44,${(k - .5) * .28})`; g.lineWidth = .5 + Math.random() * 1.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(160, y + Math.random() * 14 - 7, 340, y + Math.random() * 14 - 7, 512, y + Math.random() * 6 - 3); g.stroke(); } for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(214,160,104,.32)'; g.lineWidth = .8; const x = Math.random() * 512, y = Math.random() * 320; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 34 - 17, y + Math.random() * 12 - 6); g.stroke(); } });
const cloth = (): THREE.CanvasTexture => paper(256, 128, (g) => { g.fillStyle = '#8a6a3c'; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 3) for (let y = 0; y < 128; y += 3) { g.fillStyle = (x + y) % 2 ? `rgba(52,32,12,${.3 + Math.random() * .3})` : `rgba(226,190,120,${.12 + Math.random() * .2})`; g.fillRect(x, y, 2, 2); } });
/** medium wave above, the short one below, as such dials have them */
const scale = (): THREE.CanvasTexture => paper(1024, 224, (g) => {
  g.fillStyle = '#f0cf88'; g.fillRect(0, 0, 1024, 224); const x = (k: number): number => 512 + (k - .5) * 2 * GLASS.runs / GLASS.w * 1024; g.fillStyle = g.strokeStyle = '#2c1406'; g.textAlign = 'center'; g.font = '600 40px Georgia, serif'; const top = [530, 600, 700, 800, 1000, 1200, 1400, 1600], low = [3, 4, 6, 8, 11, 15];
  g.lineWidth = 3; for (const y of [78, 146]) { g.beginPath(); g.moveTo(x(0), y); g.lineTo(x(1), y); g.stroke(); } for (let i = 0; i <= 70; i++) { const long = i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 10; g.lineWidth = i % 10 ? 2 : 4; g.beginPath(); g.moveTo(x(i / 70), 78); g.lineTo(x(i / 70), 78 + long); g.moveTo(x(i / 70), 146); g.lineTo(x(i / 70), 146 - long * .8); g.stroke(); }
  top.forEach((n, i) => g.fillText(String(n), x(i / 7), 60)); g.font = '600 34px Georgia, serif'; low.forEach((n, i) => g.fillText(String(n), x(.05 + i * .18), 192)); g.fillStyle = '#8c1f10'; g.font = '700 28px Georgia, serif'; g.fillText('kHz', 992, 121); g.fillText('MHz', 988, 192);
});

export class RadioSet {
  readonly group = new THREE.Group(); private readonly needle: THREE.Mesh; private readonly knob: THREE.Object3D; private readonly gap: N = uniform(1.1); private readonly glow: THREE.MeshStandardNodeMaterial; private readonly lamps: THREE.MeshStandardNodeMaterial[] = []; private readonly gone: { dispose(): void }[] = []; private shut = 1.1; private warm = .35;
  constructor() {
    const { group, gone } = this, keep = <T extends { dispose(): void }>(x: T): T => { gone.push(x); return x; }, mat = (o: THREE.MeshStandardNodeMaterialParameters): THREE.MeshStandardNodeMaterial => keep(new THREE.MeshStandardNodeMaterial(o)), put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, into: THREE.Object3D = group): THREE.Mesh => { const mesh = new THREE.Mesh(keep(g), m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; into.add(mesh); return mesh; };
    const grain = keep(wood()), brass = mat({ color: 0xb08a48, roughness: .35, metalness: .9 }), dark = mat({ color: 0x140b07, roughness: .45 });
    put(new RoundedBoxGeometry(W, H, D, 5, .035), mat({ map: grain, roughness: .32 }), 0, H / 2 + .012, 0); for (const x of [-.21, .21]) for (const z of [-.07, .07]) put(new THREE.CylinderGeometry(.016, .02, .014, 14), dark, x, .007, z);
    put(new RoundedBoxGeometry(W - .06, .13, .008, 3, .004), mat({ map: keep(cloth()), roughness: .95 }), 0, .1, FACE + .001); for (let i = 0; i < 6; i++) put(new RoundedBoxGeometry(.008, .134, .012, 2, .003), mat({ map: grain, roughness: .35 }), -.2 + i * .08, .1, FACE + .006);
    put(new RoundedBoxGeometry(GLASS.w + .024, GLASS.h + .024, .012, 3, .005), brass, 0, GLASS.y, FACE + .001); const face = keep(scale()); this.glow = mat({ map: face, emissiveMap: face, emissive: new THREE.Color(1, .72, .36), emissiveIntensity: .5, roughness: .5 }); put(new THREE.PlaneGeometry(GLASS.w, GLASS.h), this.glow, 0, GLASS.y, FACE + .009);
    this.needle = put(new THREE.BoxGeometry(.0032, GLASS.h - .01, .002), mat({ color: 0xc01808, emissive: new THREE.Color(.8, .06, .02), emissiveIntensity: .5, roughness: .4 }), 0, GLASS.y, FACE + .013);
    this.knob = new THREE.Group(); for (const [x, turns] of [[.225, true], [-.225, false]] as const) { const hold = turns ? this.knob : new THREE.Group(); hold.position.set(x, .1, FACE + .008); group.add(hold); put(new THREE.CylinderGeometry(.031, .034, .03, 28).rotateX(Math.PI / 2), dark, 0, 0, .015, hold); put(new THREE.CylinderGeometry(.022, .022, .004, 24).rotateX(Math.PI / 2), brass, 0, 0, .031, hold); put(new THREE.BoxGeometry(.003, .014, .003), dark, 0, .012, .034, hold); }
    // the eye: a green disc with a dark wedge in it, that closes as the station comes in
    const eye = keep(new THREE.MeshBasicNodeMaterial()), p: N = (uv() as N).sub(vec2(.5, .5)), a: N = atan(p.x, p.y.negate()).abs(), r: N = p.length().mul(2), lit: N = smoothstep(this.gap, this.gap.add(.07), a).mul(smoothstep(.34, .4, r)).mul(smoothstep(1, .9, r)); eye.colorNode = vec3(.02, .05, .03).add(vec3(.16, 1.25, .5).mul(lit)); put(new THREE.CylinderGeometry(.026, .026, .01, 28).rotateX(Math.PI / 2), brass, 0, .1, FACE + .012); put(new THREE.CircleGeometry(.021, 32), eye, 0, .1, FACE + .018);
    for (let i = 0; i < 3; i++) { const m = mat({ color: 0x3a1c08, emissive: new THREE.Color(1, .5, .12), emissiveIntensity: 0, roughness: .3 }); this.lamps.push(m); put(new THREE.SphereGeometry(.0075, 14, 10), m, -.03 + i * .03, .178, FACE + .003); }
  }
  /** `on`: his hand is on the knob */
  draw(dt: number, q: Tuning, on: boolean): void {
    this.needle.position.x = (q.at - .5) * 2 * GLASS.runs; this.knob.rotation.z = -(q.at - .5) * 15; const soon = Math.min(1, dt * 9);
    this.shut += (1.15 * (1 - q.signal) + .03 - this.shut) * soon; this.gap.value = this.shut; this.warm += ((on ? .95 : .4) + q.signal * .25 - this.warm) * soon; this.glow.emissiveIntensity = this.warm; this.lamps.forEach((m, i) => { m.emissiveIntensity = i < q.found ? 2.4 : i === q.found ? q.held * 1.6 : 0; });
  }
  end(): void { this.group.removeFromParent(); for (const g of this.gone) g.dispose(); }
}
