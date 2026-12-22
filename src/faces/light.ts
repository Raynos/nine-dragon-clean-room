// Four lights to judge a face in: his picture's (a warm lamp through the cut in the hat, blue dusk), one warm lamp with a
// pink tube behind, neon alone, and plain noon. Each brings its own sky for the shine, and its own blurred city behind, painted.
import * as THREE from 'three/webgpu';
import { t } from './tsl';

const { dot, float, min, mix, vec3, screenSize, screenUV, texture, vec2 } = t;

type RGB = number;
type V3 = [number, number, number];
interface Lamp { colour: RGB; power: number; from: V3; to?: V3; angle?: number; blur?: number; soft?: number; reach?: number; shadow?: boolean; tight?: number }
interface Glow { colour: RGB; power: number; size: [number, number]; at: V3 }
export interface Rig { lamps: Lamp[]; sky: [RGB, RGB, number]; room: RGB; glows: Glow[]; shine: number; exposure: number; /** the small light in the eyes */ glint: RGB; behind: 'dusk' | 'night' | 'noon' | 'street' }

export const RIGS: Record<'picture' | 'lantern' | 'lamp' | 'neon' | 'noon', Rig> = {
  lantern: {
    lamps: [
      { colour: 0xffa24e, power: 17, from: [-.95, .42, -.30], soft: 6, shadow: true },
      { colour: 0xffd2b4, power: .95, from: [-.42, .26, 1.10], soft: 16, shadow: true },
      { colour: 0xd070d0, power: 1.4, from: [.95, .16, -.10], soft: 9, shadow: true },
    ],
    sky: [0x8c8498, 0x4a3c38, 1.4], room: 0x120c1a, shine: .6, exposure: 1.1, glint: 0xffc890, behind: 'street',
    glows: [{ colour: 0xffa850, power: 34, size: [.4, .55], at: [-1.7, .8, -.3] }, { colour: 0xf4ccaa, power: 9, size: [.4, .5], at: [-.6, .6, 2] }, { colour: 0xd080d0, power: 5, size: [.2, 1.4], at: [1.8, .4, .1] }, { colour: 0x6a5a98, power: .9, size: [5, 2.4], at: [0, 2.4, 1.5] }],
  },
  picture: {
    lamps: [
      { colour: 0xffa04a, power: 24, from: [.98, .16, .52], to: [.066, -.016, .0], angle: .040, blur: 1, soft: 14, shadow: true, tight: .0014 },
      { colour: 0xff9a48, power: 50, reach: .97, from: [.55, .62, .55], to: [.066, .046, .125], angle: .055, blur: 1, soft: 3, shadow: true, tight: .0014 },
      { colour: 0x7e98cf, power: 9, from: [-.35, 1.35, .75], soft: 9, shadow: true },
      { colour: 0xb0a49c, power: 1.25, from: [-.35, .06, 1.2], soft: 14, shadow: true },
      { colour: 0xff9a50, power: 2.2, from: [.75, -.02, -.60], angle: .4, soft: 6, shadow: true },
    ],
    sky: [0x6d86b8, 0x2a1d1c, .62], room: 0x0c1424, shine: .55, exposure: 1.05, glint: 0xffb070, behind: 'dusk',
    glows: [{ colour: 0xffa860, power: 34, size: [.32, .40], at: [1.05, .55, 1.6] }, { colour: 0x6f8fd0, power: 1.5, size: [4.5, 2.4], at: [-1.6, 1.5, 2.2] }, { colour: 0xff50b0, power: 6, size: [.1, .9], at: [2, .3, -.6] }],
  },
  lamp: {
    lamps: [
      { colour: 0xffbd84, power: 5.6, from: [.78, .42, .66], soft: 7, shadow: true },
      { colour: 0xff4fae, power: 1.7, from: [-.72, .10, -.30], soft: 9, shadow: true },
    ],
    sky: [0x7387b4, 0x33211c, .85], room: 0x0a1020, shine: .5, exposure: 1.05, glint: 0xffc890, behind: 'night',
    glows: [{ colour: 0xffb878, power: 32, size: [.36, .44], at: [.95, .75, 1.9] }, { colour: 0xff40a8, power: 9, size: [.12, 1.8], at: [-2, .3, -.6] }, { colour: 0x5a78b8, power: .9, size: [5, 2.4], at: [0, 2.4, 1.5] }],
  },
  neon: {
    lamps: [
      { colour: 0xff3f9c, power: 3.8, from: [-.85, .22, .72], soft: 13, shadow: true },
      { colour: 0x25cfe0, power: 2.6, from: [.90, .10, .12], soft: 13, shadow: true },
    ],
    sky: [0x51609a, 0x301428, .75], room: 0x0a0c1c, shine: .6, exposure: 1.15, glint: 0xffdcec, behind: 'night',
    glows: [{ colour: 0xff3fa0, power: 15, size: [.16, 1.2], at: [-1.15, .5, 1.7] }, { colour: 0x25d8e8, power: 11, size: [.16, 1.2], at: [1.7, .3, .6] }, { colour: 0x4a5fa0, power: .8, size: [5, 2.4], at: [0, 2.4, 1.5] }],
  },
  noon: {
    lamps: [{ colour: 0xfff1dc, power: 6.6, from: [.55, 1.25, .95], soft: 2.6, shadow: true }],
    sky: [0xbcd0ea, 0x8a7460, 2.1], room: 0x54657c, shine: .75, exposure: .74, glint: 0xf4f6ff, behind: 'noon',
    glows: [{ colour: 0xdce9ff, power: 3, size: [6, 4], at: [0, 3, 1.2] }, { colour: 0xfff4e2, power: 26, size: [.5, .5], at: [.9, 2.0, 1.6] }, { colour: 0xb99f80, power: .8, size: [6, 3], at: [0, -2.2, 1] }],
  },
};

const PLATES = { dusk: new URL('./behind/dusk.webp', import.meta.url).href, noon: new URL('./behind/noon.webp', import.meta.url).href, street: new URL('./behind/street.webp', import.meta.url).href };
const plates = new Map<string, THREE.Texture>();

/** a painted city, out of focus, that always fills the picture without stretching */
function behind(kind: Rig['behind']): THREE.Node {
  const href = PLATES[kind === 'night' ? 'dusk' : kind];
  let plate = plates.get(href);
  if (!plate) { plate = new THREE.TextureLoader().load(href); plate.colorSpace = THREE.SRGBColorSpace; plates.set(href, plate); }
  const wide = screenSize.x.div(screenSize.y).mul(1.5), at = screenUV.sub(.5).mul(vec2(min(wide, 1), min(float(1).div(wide), 1))).add(.5);
  const c = texture(plate, vec2(at.x, at.y.oneMinus())).rgb;
  return (kind === 'noon' ? c.mul(c.mul(.7).add(1.1)) : kind === 'street' ? mix(vec3(dot(c, vec3(.3, .59, .11))), c, .5).mul(vec3(.46, .42, .62)) : kind === 'night' ? c.mul(c.add(.45)).mul(1.1) : c.mul(1.1)) as THREE.Node;
}

/** Puts one of the lights into a scene, and takes the one before it out. */
export class Lights {
  private readonly group = new THREE.Group();
  constructor(private readonly renderer: THREE.WebGPURenderer, private readonly scene: THREE.Scene, private readonly sharp = 2048) { scene.add(this.group); }
  set(rig: Rig): void {
    for (const l of [...this.group.children]) { this.group.remove(l); (l as THREE.SpotLight).dispose?.(); }
    for (const l of rig.lamps) {
      const s = new THREE.SpotLight(l.colour, l.power, l.reach ?? 6, l.angle ?? .5, l.blur ?? .5, 2);
      s.position.set(...l.from); s.target.position.set(...(l.to ?? [0, -.03, 0])); s.castShadow = l.shadow ?? false;
      s.shadow.mapSize.set(this.sharp, this.sharp); s.shadow.camera.near = .25; s.shadow.camera.far = 3; s.shadow.bias = -.0004; s.shadow.normalBias = l.tight ?? .0022; s.shadow.radius = l.soft ?? 6;
      this.group.add(s, s.target);
    }
    this.group.add(new THREE.HemisphereLight(rig.sky[0], rig.sky[1], rig.sky[2]));
    const room = new THREE.Scene(); room.background = new THREE.Color(rig.room);
    for (const g of rig.glows) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(...g.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(g.colour).multiplyScalar(g.power), side: THREE.DoubleSide }));
      m.position.set(...g.at); m.lookAt(0, 0, 0); room.add(m);
    }
    const pre = new THREE.PMREMGenerator(this.renderer); this.scene.environment?.dispose();
    this.scene.environment = pre.fromScene(room, .012).texture; this.scene.environmentIntensity = rig.shine; pre.dispose();
    this.scene.backgroundNode = behind(rig.behind); this.renderer.toneMappingExposure = rig.exposure;
  }
}
