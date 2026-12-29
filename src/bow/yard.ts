import * as T from 'three/webgpu';
import { PLATE, type Plates } from './plates';
import { BRASS, CORD, EDGE, END, free, HORN, LINEN, OAK, STEEL, WIRE, Work } from './work';

function timber() {
  const w = new Work();
  // The dummy's battered waist and projecting arms double as the stand.
  w.rod(OAK, [0, .055, -.07], [0, 1.72, -.07], .15, .118, 13);
  for (const y of [.18, .52, .75, 1.15, 1.57]) w.rod(END, [0, y, -.07], [0, y + .038, -.07], .153 - .018 * y);
  for (let i = 0; i < 6; i++) w.rod(i % 2 ? LINEN : 0x997441, [0, .76 + i * .055, -.07], [0, .807 + i * .055, -.07], .144);
  w.rod(OAK, [-.87, PLATE.high, -.09], [.87, PLATE.high, -.09], .066);
  w.rod(HORN, [0, 1.69, -.07], [0, 1.76, -.07], .127);
  w.rod(BRASS, [0, 1.725, -.07], [0, 1.738, -.07], .128);
  const { width, depth } = PLATE;
  w.block(END, 0, .017, 0, width * 2, .035, depth * 2);
  for (const s of [-1, 1]) {
    const x = PLATE.arm * s;
    w.rod(STEEL, [x, PLATE.high, -.18], [x, PLATE.high, .085], .044);
    w.block(OAK, 0, .05, s * (depth + .024), width * 2 + .08, .1, .045);
    w.block(HORN, s * (width + .021), .05, 0, .04, .105, depth * 2);
    for (const dx of [-1, 1]) {
      w.block(BRASS, s * width, .056, dx * (depth + .018), .092, .112, .055);
      w.rod(WIRE, [x + dx * .024, .077, PLATE.front], [x + dx * .024, 1.15, .039], .012);
    }
    for (let i = 0; i < 3; i++) {
      const y = .25 + i * .23;
      w.rod(HORN, [x, y, .106], [x, y + .045, .106], .046);
      w.rod(BRASS, [x, y + .018, .106], [x, y + .025, .106], .048);
    }
  }
  return w.finish(.61, .19);
}

function plate() {
  const w = new Work(), r = PLATE.radius;
  w.rod(HORN, [0, 0, -.094], [0, 0, -.04], r * .73, r, 36);
  w.rod(WIRE, [0, 0, -.04], [0, 0, 0], r, r * .99, 36);
  w.hoop(BRASS, 0, 0, 0, r - .022, .018);
  w.rod(0x1d323c, [0, 0, -.01], [0, 0, .005], r * .74, r * .74, 32);
  w.hoop(LINEN, 0, 0, .01, r * .65, .01);
  w.rod(CORD, [0, 0, 0], [0, 0, .032], r * .47, r * .43, 24);
  w.hoop(BRASS, 0, 0, .034, r * .43, .008);
  w.bead(BRASS, 0, 0, .032, .094, .094, .045);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    w.bead(EDGE, Math.cos(a) * .308, Math.sin(a) * .308, .006, .01);
  }
  return w.finish(.32, .57);
}

function water() {
  const w = new Work();
  w.block(0x296075, 0, .067, 0, PLATE.width * 2, .035, PLATE.depth * 2);
  for (const s of [-1, 1]) {
    const x = PLATE.arm * s;
    for (let j = 0; j < 4; j++) {
      const z = -.21 + j * .135;
      w.block(j % 2 ? 0x477f89 : 0x6a9394, x - j * .062, .085, z, .37, .002, .019);
    }
  }
  return w.finish(.14, .47);
}

export class Dummy {
  readonly group = new T.Group();
  private readonly targets = [plate(), plate()];
  private readonly wakes = [0, 1].map(() => {
    const w = new Work();
    w.hoop(0x94d1d3, 0, 0, 0, .2, .007);
    return w.finish(.17, .35);
  });
  constructor(private readonly plates: Plates) {
    const { at, yaw } = plates.place;
    this.group.name = 'The smith’s practice dummy';
    this.group.position.set(at.x, at.y, at.z); this.group.rotation.y = yaw;
    this.group.add(timber(), water(), ...this.targets, ...this.wakes);
    this.group.traverse(o => { o.receiveShadow = true; o.castShadow = true; });
    for (let i = 0; i < 2; i++) {
      const x = i ? PLATE.arm : -PLATE.arm;
      this.wakes[i].rotation.x = -Math.PI / 2;
      this.wakes[i].position.set(x, .091, PLATE.front);
      this.targets[i].position.set(x, PLATE.high, PLATE.front);
      this.targets[i].material.emissive.setHex(0xffad47);
    }
  }
  draw(dt: number): void {
    const { flash } = this.plates;
    for (let i = 0; i < 2; i++) {
      const f = flash[i] = Math.max(0, flash[i] - dt * 1.35);
      const p = this.targets[i], ripple = this.wakes[i];
      // A shoulder cut invalidates the previous picture's occlusion.
      // The player has the ordinary street culling back after the hit.
      p.frustumCulled = this.plates.shown;
      p.material.emissiveIntensity = f * f * .88;
      p.rotation.x = Math.sin((1 - f) * 19) * .28 * f;
      ripple.scale.setScalar(1 - f * .75);
      ripple.material.emissive.setRGB(.1 * f, .44 * f, .56 * f);
    }
  }
  stop(): void { free(this.group); }
}
