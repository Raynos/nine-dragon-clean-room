// The mass past the hand-built streets. Surface colour and its skylight are
// baked once, with no shadow or reflection cameras drawing the volume again.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Look } from '../look';
import { hash3 } from '../look/rng';
import { attribute, cameraPosition, dot, exp, float, fract, length, max, min, mix, normalWorldGeometry, positionWorld, smoothstep, step, texture, uniform, uv, vec2, vec3 } from '../look/tsl';
import { bakeNoise } from '../look/noise';
import { Skin, along, type Face } from './faces';
import { paint } from './paint';
import { bays, details, framing, type DistrictDetail } from './relief';
import { landmarks } from './landmarks';
import { highStreet, liftHeight } from './high-street';
import { highPort, movePort } from './high-port';

const finishes = [0xffefd6, 0xe7e4dc, 0xca9a87, 0x8dbfc1, 0xc4b8a0, 0xffefa8, 0xe8f1ee, 0xcbc3b9].map((c) => new THREE.Color(c));
const amber = new THREE.Color(0xbc8261), copper = new THREE.Color(0xdb7649);
type Light = Look['day']['k'];
const air = (day: Light) => {
  const p = positionWorld, sun = smoothstep(175, 345, p.y);
  const sky = mix(vec3(.026, .039, .076), vec3(.53, .69, .92), day);
  const tint = mix(vec3(.072, .058, .065), sky, sun);
  const far = smoothstep(270, 340, cameraPosition.y);
  const depth = float(1).sub(exp(length(cameraPosition.sub(p)).mul(far.mul(-.00146).sub(.00185))));
  return { tint, depth };
};

function material(decks: boolean, phone: boolean, noise: THREE.Texture, day: Light): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  const map = texture(paint(decks, phone), uv()).rgb, p = positionWorld;
  const lit = attribute('baked', 'vec3');
  // Day glass catches the sky. In lower courts the scattered occupied
  // windows are the light source, so keep them warm even below a deck.
  const glow = smoothstep(0.71, 1.0, max(map.r, map.g)).mul(float(1.2).sub(smoothstep(245, 360, p.y).mul(day).mul(0.7)));
  const marks = texture(noise, vec2(p.x.add(p.z).mul(0.18), p.y.add(p.z.mul(0.05)).mul(0.039)));
  const aged = lit.mul(marks.r.mul(0.66).add(0.72)).mul(marks.b.mul(0.43).add(0.73))
    .mul(mix(vec3(.066, .112, .215), vec3(1), day));
  const col = decks ? map.mul(aged) : map.mul(aged.add(glow));
  const { tint, depth } = air(day);
  m.colorNode = mix(col, tint, depth);
  m.name = decks ? 'Damp concrete' : 'Window light';
  return m;
}

function metal(noise: THREE.Texture, day: Light): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  const c = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4'), p = positionWorld;
  const marks = texture(noise, vec2(p.x.add(p.z).mul(0.23), p.y.add(p.z.mul(0.25)).mul(0.17)));
  const n = normalWorldGeometry, incidence = max(dot(n, vec3(-0.47, 0.866, 0.171)), 0);
  const bounce = smoothstep(175, 330, p.y).mul(0.66).add(0.2);
  const edge = min(face.xy, face.zw.sub(face.xy));
  const trim = float(1).sub(smoothstep(0, 0.026, min(edge.x, edge.y)));
  const tone = c.rgb.mul(incidence.mul(1.65).add(0.66)).mul(bounce)
    .mul(marks.r.mul(0.83).add(0.49)).add(trim.mul(0.048))
    .mul(mix(vec3(.146, .205, .344), vec3(1), day));
  const { tint, depth } = air(day);
  m.colorNode = mix(mix(tone, c.rgb, step(8.5, c.w)), tint, depth);
  m.name = 'Patina and trim';
  return m;
}

class Plates {
  pos: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  baked: number[] = [];

  face(skin: Skin, f: Face): void {
    const { at: [x, y, z], n, w, h } = f;
    const seed = hash3(x, y, z), u0 = Math.floor(hash3(y, x) * 8) / 8, v0 = Math.floor(hash3(z, y) * 8) / 8;
    const tint = y < 150 ? amber : x > 49 && x < 66 && z >= 0 && z <= 25 && y > 365
      ? copper : finishes[Math.floor(seed * finishes.length)];
    // Greedy packing can make a single face span both sides of a light
    // well. Sample that shade in the middle too, without restarting its
    // window pattern or costing an extra draw.
    const [cx, cy, cz] = along(f, w / 2, h / 2);
    const near = cx > -132 && cx < 132 && cy > 229 && Math.abs(cz) < 122;
    const cols = near ? Math.ceil(w / 15) : 1, rows = near ? Math.ceil(h / 15) : 1;
    const du = bays(w) / (8 * cols), dv = bays(h) / (8 * rows);
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
      const a = w * col / cols, b = h * row / rows;
      const k = this.pos.length / 3;
      this.pos.push(...along(f, a, b));
      this.n.push(...n);
      this.uv.push(u0 + col * du, v0 + row * dv);
      const [px, py, pz] = along(f, Math.max(.1, Math.min(w - .1, a)), Math.max(.1, Math.min(h - .1, b)), .1);
      const light = skin.daylight(px, py, pz, n);
      this.baked.push(tint.r * light, tint.g * light, tint.b * light);
      if (row && col) {
        const j = k - cols - 2;
        this.idx.push(j, j + 1, k, j, k, k - 1);
      }
    }
  }

  mesh(m: THREE.Material, name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setIndex(this.idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('baked', new THREE.Float32BufferAttribute(this.baked, 3));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    return mesh;
  }
}

export class Skyline {
  readonly group = new THREE.Group();
  readonly stats = { draw: 0, triangles: 0, buildMs: 0 };
  private readonly outside: THREE.Mesh;
  private readonly back: THREE.Mesh[] = [];
  private readonly skin: Skin;
  private readonly pieces: DistrictDetail[];
  private readonly range: number;
  private readonly street: ReturnType<typeof highStreet>;
  private readonly port: ReturnType<typeof highPort>;
  private readonly marks: ReturnType<typeof landmarks>;
  private readonly eye = new THREE.Vector3();

  constructor(scene: THREE.Scene, phone: boolean, look?: Pick<Look, 'atlas' | 'ctx'>) {
    const begin = performance.now(), skin = new Skin();
    this.skin = skin;
    const flats = new Plates(), decks = new Plates(), facade = new Plates(), inside: Face[] = [];
    skin.each((f) => {
      const [x, y, z] = f.at;
      const outside = f.n[0] && (x === -190 || x === 310) || f.n[2] && (z === -295 || z === 205) || f.n[1] && y === 0;
      const batch = outside ? facade : f.n[1] ? decks : flats;
      batch.face(skin, f);
      if (!outside) inside.push(f);
    });
    const noise = look?.ctx.noise ?? bakeNoise(), day = look?.ctx.day.k ?? uniform(1);
    const homes = material(false, phone, noise, day), trim = metal(noise, day);
    this.pieces = details(inside, trim, phone);
    this.range = phone ? 14 : 26;
    this.outside = facade.mesh(homes, 'Outer faces');
    this.group.name = 'Nine Dragon skyline';
    const interiors = [flats.mesh(homes, 'Houses'), decks.mesh(material(true, phone, noise, day), 'Services'), this.outside];
    this.group.add(...interiors);
    // If a fall carries the lens behind a wall, the back of the same
    // masonry still occludes the blocks behind it. Share all geometry
    // and textures. Normal play pays no extra draws for the interior.
    const lining = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false });
    lining.name = 'Inner masonry';
    const brick = vec2(positionWorld.x.add(positionWorld.z).mul(.41), positionWorld.y.add(positionWorld.z.mul(.38)).mul(.69));
    const grit = texture(noise, brick.mul(.24));
    const joint = min(fract(brick.x), fract(brick.y));
    lining.colorNode = vec3(.214, .187, .168).mul(grit.g.mul(.37).add(grit.r.mul(.26)).add(.29))
      .mul(smoothstep(0, .029, joint).mul(.289).add(.711));
    for (const m of interiors) {
      const reverse = new THREE.Mesh(m.geometry, lining);
      reverse.name = m.name + ' • reverse';
      this.group.add(reverse);
      this.back.push(reverse);
    }
    this.street = highStreet(trim, phone);
    this.group.add(this.street.fixed, this.street.lift);
    this.port = highPort(trim, phone);
    this.group.add(this.port.fixed, this.port.car, this.port.line, this.port.crate);
    this.marks = landmarks(inside, trim, phone, look?.atlas);
    this.group.add(this.marks.marks, this.marks.fan, this.marks.skyline);
    if (this.marks.signs) this.group.add(this.marks.signs);
    this.group.add(framing(inside, trim, phone));
    for (const d of this.pieces) this.group.add(d.mesh);
    this.update({ x: -104, y: 252, z: -28.5 }, 0);
    scene.add(this.group);
    this.stats.buildMs = performance.now() - begin;
  }

  update(eye: Vec, seconds: number): void {
    this.eye.set(eye.x, eye.y, eye.z);
    const enclosed = this.skin.inside(eye.x, eye.y, eye.z);
    for (const mesh of this.back) mesh.visible = enclosed;
    for (const p of this.pieces) p.mesh.visible = p.box.distanceToPoint(this.eye) < this.range;
    this.street.lift.position.set(-56.35, liftHeight(seconds), -26.16);
    movePort(this.port, seconds);
    this.marks.fan.visible = this.eye.distanceToSquared(this.marks.fan.position) < 130 ** 2;
    this.marks.fan.rotation.z = -seconds * 0.78;
    this.outside.visible = eye.x < -190 || eye.x > 310 || eye.z < -295 || eye.z > 205 || eye.y < 0;
    this.stats.draw = this.stats.triangles = 0;
    for (const child of this.group.children) if (child.visible) {
      this.stats.draw++;
      this.stats.triangles += (child as THREE.Mesh).geometry.index!.count / 3;
    }
  }
}
