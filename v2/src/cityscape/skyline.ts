// The mass past the hand-built streets. Surface colour and its skylight are
// baked once, with no shadow or reflection cameras drawing the volume again.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Look } from '../look';
import { hash3 } from '../look/rng';
import { attribute, cameraPosition, exp, float, length, max, mix, positionWorld, smoothstep, texture, uv, vec3 } from '../look/tsl';
import { Skin, along, type Face } from './faces';
import { paint } from './paint';

const meter = 25;
const finishes = [0xffefd6, 0xe7e4dc, 0xca9a87, 0x8dbfc1, 0xc4b8a0, 0xffefa8, 0xe8f1ee, 0xcbc3b9].map((c) => new THREE.Color(c));
const amber = new THREE.Color(0xbc8261), copper = new THREE.Color(0xdb7649);
const air = () => {
  const p = positionWorld, sun = smoothstep(175, 345, p.y);
  const tint = mix(vec3(0.072, 0.058, 0.065), vec3(0.54, 0.67, 0.8), sun);
  const depth = float(1).sub(exp(length(cameraPosition.sub(p)).mul(-0.003)));
  return { tint, depth };
};

function material(decks: boolean, phone: boolean): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  const map = texture(paint(decks, phone), uv()).rgb, p = positionWorld;
  const lit = attribute('baked', 'vec3');
  // Day glass catches the sky. In lower courts the scattered occupied
  // windows are the light source, so keep them warm even below a deck.
  const glow = smoothstep(0.71, 1.0, max(map.r, map.g)).mul(float(1.2).sub(smoothstep(245, 360, p.y).mul(0.7)));
  const col = decks ? map.mul(lit) : map.mul(lit.add(glow));
  const { tint, depth } = air();
  m.colorNode = mix(col, tint, depth);
  m.name = decks ? 'Damp concrete' : 'Window light';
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
    const start = this.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      const a = k === 1 || k === 2 ? w : 0, b = k >= 2 ? h : 0;
      this.pos.push(...along(f, a, b));
      this.n.push(...n);
      this.uv.push(u0 + a / meter, v0 + b / meter);
      const [px, py, pz] = along(f, a ? a - 0.1 : 0.1, b ? b - 0.1 : 0.1, 0.1);
      const light = skin.daylight(px, py, pz, n);
      this.baked.push(tint.r * light, tint.g * light, tint.b * light);
    }
    this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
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

  constructor(scene: THREE.Scene, phone: boolean, look?: Pick<Look, 'atlas' | 'ctx'>) {
    const begin = performance.now(), skin = new Skin();
    const flats = new Plates(), decks = new Plates(), facade = new Plates();
    skin.each((f) => {
      const [x, y, z] = f.at;
      const outside = f.n[0] && (x === -190 || x === 310) || f.n[2] && (z === -295 || z === 205) || f.n[1] && y === 0;
      const batch = outside ? facade : f.n[1] ? decks : flats;
      batch.face(skin, f);
    });
    const homes = material(false, phone);
    this.outside = facade.mesh(homes, 'Outer faces');
    this.group.name = 'Nine Dragon skyline';
    this.group.add(flats.mesh(homes, 'Houses'), decks.mesh(material(true, phone), 'Services'), this.outside);
    this.update({ x: -104, y: 252, z: -28.5 }, 0);
    scene.add(this.group);
    this.stats.buildMs = performance.now() - begin;
  }

  update(eye: Vec, _seconds: number): void {
    this.outside.visible = eye.x < -190 || eye.x > 310 || eye.z < -295 || eye.z > 205 || eye.y < 0;
    this.stats.draw = this.stats.triangles = 0;
    for (const child of this.group.children) if (child.visible) {
      this.stats.draw++;
      this.stats.triangles += (child as THREE.Mesh).geometry.index!.count / 3;
    }
  }
}
