// Two kites, one changing mesh. The moving tails hit the same places the
// flight tests for contact, right down to the knot caught by the canopy.
import * as THREE from 'three/webgpu';
import { diffuseColor, positionViewDirection } from 'three/tsl';
import type { Vec } from '../../core/hook';
import type { KitePose } from '../../zone/neighbourhood/dragon-gate/silk';
import { bumpNormal } from '../../look/surface';
import { abs, attribute, dot, float, fract, max, mix, normalView, smoothstep, texture, uv, vec3 } from '../../look/tsl';
import { kiteInk } from './kite-ink';
import { cutKites, LINKS, SLIPS, STRING } from './kite-paper';

const { sin, cos } = Math;
const ORIGIN = new THREE.Vector3(-5, 250, 114);

// A paper panel admits a fraction of the daylight and moving lamps on
// the reverse face. The dark ink and splints stop most of it.
type N = any;
class Backlight extends THREE.PhysicalLightingModel {
  override direct(data: N, builder: N): void {
    super.direct(data, builder);
    const back = max(dot(normalView, data.lightDirection).negate(), 0);
    const through = back.mul(attribute('lining', 'vec2').y).mul(.37 / Math.PI);
    data.reflectedLight.directDiffuse.addAssign((diffuseColor as N).rgb.mul(data.lightColor).mul(through));
  }
}
class Paper extends THREE.MeshStandardNodeMaterial {
  override setupLightingModel(): THREE.PhysicalLightingModel { return new Backlight(); }
  constructor(sheet: THREE.Texture) {
    super({ side: THREE.DoubleSide });
    this.name = 'Dragon Gate, lacquered swallow';
    this.map = sheet;
    const ink = texture(sheet, uv()).rgb, lining = attribute('lining', 'vec2');
    const gold = smoothstep(.42, .84, ink.r).mul(smoothstep(.18, .47, ink.g)).mul(smoothstep(.12, .31, ink.b).oneMinus());
    const leaf = lining.y, dull = lining.x;
    // Gold size stands above the thin washes. Derive the height from
    // the filtered ink so the glint falls away with the painted line.
    const goldSize = gold.mul(.00073).add(ink.g.mul(.00024));
    this.normalNode = bumpNormal(goldSize.mul(leaf));
    this.colorNode = ink.mul(dull);
    this.roughnessNode = mix(float(.55), float(.21), gold).add(dull.oneMinus().mul(.23));
    this.metalnessNode = gold.mul(.54);
    const through = abs(dot(normalView, positionViewDirection)).mul(.61).add(.39);
    // The ribbons are one layer. Their unpainted borders and cutouts
    // show more of the sky behind them than the doubled wing fabric.
    const ribbon = smoothstep(.722, .747, fract(uv().y.mul(2)));
    const clear = leaf.mul(ribbon.mul(.36).add(.31)).mul(gold.mul(.27).oneMinus()).add(.04);
    this.emissiveNode = ink.mul(vec3(1, .93, .82)).mul(dull).mul(clear).mul(through);
  }
}

export class Kites {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  private readonly cut: ReturnType<typeof cutKites>;
  private readonly edge = new THREE.Vector3();
  private readonly front = new THREE.Vector3();
  private readonly path = new THREE.Vector3();
  private readonly here = new THREE.Vector3();
  private time = 0;

  constructor(phone: boolean) {
    this.cut = cutKites(phone);
    this.mesh = new THREE.Mesh(this.cut.g, new Paper(kiteInk(phone)));
    this.mesh.name = 'Dragon Gate, two swallows';
    this.mesh.position.copy(ORIGIN);
    this.mesh.visible = false;
    this.mesh.receiveShadow = true;
  }

  draw(dt: number, pair: readonly KitePose[], eye: Vec, covered: boolean): void {
    const { mesh, cut } = this;
    mesh.visible = false;
    if (covered) return;
    this.time += dt;
    const ball = cut.g.boundingSphere!;
    ball.makeEmpty();
    let live = 0;
    for (const p of pair) {
      if (!(p.size > .001)) continue;
      const at = this.here.copy(p.at).sub(ORIGIN);
      const slot = p.silk === 'red' ? 0 : 1;
      live |= 1 << slot;
      ball.expandByPoint(at);
      if (p.cord) for (const v of p.cord) ball.expandByPoint(this.edge.copy(v).sub(ORIGIN));
      for (const knot of p.tail) ball.expandByPoint(this.edge.copy(knot).sub(ORIGIN));
      this.bird(p, slot * cut.points, eye);
    }
    if (!live) return;
    ball.radius += 1;
    cut.g.setDrawRange(live === 2 ? cut.indices : 0, live === 3 ? 2 * cut.indices : cut.indices);
    cut.relight(live);
    mesh.visible = true;
  }

  private bird(p: KitePose, start: number, eye: Vec): void {
    const { normal: n, up, right, size, phase } = p;
    const { model, free, pos } = this.cut, at = this.here;
    const pleat = p.pleat ?? 0;
    const fold = p.held ? 1 - size : 0;
    const wing = Math.min(1.34, 1.7 * fold), span = cos(wing), close = sin(wing);
    const wave = p.flutter * .46, ruffle = sin(phase + .37) * (p.home ? .007 : .021);
    const twist = cos(phase * .91) * (p.home ? .013 : .091);
    for (let i = 0; i < free; i++) {
      const across = model[3 * i]!, y = model[3 * i + 1]!, depth = model[3 * i + 2]!;
      const long = Math.max(0, Math.abs(across) - .112);
      let x = across + Math.sign(across) * long * (span - 1);
      const flex = long * long;
      let z = depth + flex * (wave + twist * y) + ruffle * long * across + close * long;
      if (pleat) {
        // Accordion folds around the central cane leave a stripe
        // of each painted wing on the outside of the parcel.
        const crease = Math.abs(across * 6 - Math.round(across * 6));
        x += pleat * (across * .177 + Math.sign(across) * .238 * crease - x);
        z += pleat * (depth * .52 + Math.abs(across) * .065 + .03 * crease - z);
      }
      pos.setXYZ(start + i, at.x + size * (x * right.x + y * up.x + z * n.x),
        at.y + size * (x * right.y + y * up.y + z * n.y), at.z + size * (x * right.z + y * up.z + z * n.z));
    }
    if (p.tail.length <= LINKS) {
      for (let i = free; i < this.cut.points; i++) pos.setXYZ(start + i, at.x, at.y, at.z);
      return;
    }
    this.thread(p, start + this.cut.cord, eye);
    this.stream(p, start + free, eye);
  }

  private thread(p: KitePose, start: number, eye: Vec): void {
    const { path, edge, front, here, cut: { pos } } = this;
    here.addScaledVector(p.up, .51 * p.size);
    if (!p.cord) {
      for (let i = start; i < start + 2 * (STRING + 1); i++) pos.setXYZ(i,here.x,here.y,here.z);
      return;
    }
    path.subVectors(p.cord[STRING]!,p.cord[0]!);
    front.copy(eye).sub(ORIGIN).sub(here);
    edge.crossVectors(front,path).normalize().multiplyScalar(.0034);
    for (let i = 0; i <= STRING; i++) {
      front.copy(p.cord[i]!).sub(ORIGIN);
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1;
        pos.setXYZ(start + i * 2 + j, front.x + s * edge.x, front.y + s * edge.y, front.z + s * edge.z);
      }
    }
  }

  private stream(p: KitePose, first: number, eye: Vec): void {
    const { pos } = this.cut;
    const { edge, front, path, here } = this, { size, tail } = p;
    const loose = p.home ? .2 : 1;
    const detail = here.distanceToSquared(edge.copy(eye).sub(ORIGIN)) < 22 * 22;
    edge.copy(p.right);
    for (let i = 0; i <= LINKS; i++) {
      const a = tail[i]!;
      here.copy(a).sub(ORIGIN);
      path.subVectors(tail[Math.min(i + 1, LINKS)]!, tail[Math.max(i - 1, 0)]!);
      if (path.lengthSq() < 1e-8) path.set(0, -1, 0);
      path.normalize();
      // Transport the ribbon's width around the line. The billow rides
      // down it, keeping the point caught at the end exactly in place.
      edge.addScaledVector(path, -edge.dot(path));
      if (edge.lengthSq() < .001) {
        if (Math.abs(path.y) < .8) edge.set(-path.z, 0, path.x);
        else edge.set(0, path.z, -path.y);
      }
      edge.normalize();
      front.crossVectors(path, edge);
      const curling = sin(p.phase - .81 * i) * .77 * loose;
      const wide = (i === 0 ? .016 : i === LINKS ? .042 : .058) * size;
      const put = (k: number, x: number, y: number, z: number, drop: number) => {
        pos.setXYZ(k, here.x + edge.x * x + path.x * y + front.x * z,
          here.y + edge.y * x + path.y * y + front.y * z - drop,
          here.z + edge.z * x + path.z * y + front.z * z);
      };
      for (let j = -1; j <= 1; ++j) put(first + i * 3 + j + 1,
        j * wide * cos(curling), 0, j * wide * sin(curling) + (j ? .007 * size : 0), 0);
      const tag = SLIPS.indexOf(i);
      if (tag < 0) continue;
      const left = tag % 2 ? -1 : 1;
      const slip = first + 3 * (LINKS + 1) + 15 * tag;
      // The embroidered end slides across the cloth up to the cane.
      // Only its free length can hang below it. In a dive that loose
      // length whips up with the air coming through the folding ribs.
      if (i === LINKS && p.held && p.rib) {
        const gap = path.subVectors(p.rib,a).length();
        path.normalize();
        edge.copy(p.right).setY(0).normalize();
        front.set(-edge.z,0,edge.x);
        for (let k = 0; k <= 4; k++) {
          const t = k / 4, billow = sin(p.phase - 1.6*t), long = t*.246*size;
          const over = Math.min(gap,long), fall = long-over;
          const turn = .62*billow, arch = over*(1-over/Math.max(.001,gap))*.51;
          const rise = .29+.14*billow+(p.lift ?? 0)*2.15;
          for (let j = -1; j <= 1; j++) {
            const x = j * size * (k ? .044 : .011);
            put(slip + 3*k + j + 1, x*cos(turn)+fall*.17*billow, over, x*sin(turn)-fall*sin(rise), fall*cos(rise)-arch);
          }
        }
        continue;
      }
      for (let k = 0; k <= 4; k++) {
        const t = k / 4, billow = loose * sin(p.phase - .54 * i - 2.1 * t);
        // The rising current doubles the end back along the streamer
        // until it snags. Keep it clear of the silk before contact.
        const long = t * size * (i === LINKS ? p.home ? .136 : -.14 : .202);
        const turn = curling + (detail ? .46 * billow : 0);
        for (let j = -1; j <= 1; j++) {
          const x = size * (left * (.033 + t * (.061 + .018 * billow)) + j * (k ? .045 : .008));
          const arch = t * (.015 * sin(this.time * 9 + i) * loose + .012) * size;
          put(slip + k * 3 + j + 1, x * cos(turn), long * .72, x * sin(turn) + arch, long * .28);
        }
      }
    }
  }

  dispose(): void {
    this.mesh.material.map!.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
