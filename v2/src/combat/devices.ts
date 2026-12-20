import * as THREE from 'three/webgpu';
import { clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { droneVariant } from '../foes/variants';
import { Geo, S, V3 } from '../look/geo';
import { propMaterial } from '../look/props';
import type { Tell } from './events';

/** A brass platform cart loaded with parcel crates. Its leading lamps follow the dash marker. */
function trolley(): Geo {
  const g = new Geo();
  g.hex(0x173135).surf(S.paintedMetal).box(1.52, 0.15, 1.82, 0, 0.36, 0);
  g.hex(0xc68a42).surf(S.gold).box(1.55, 0.05, 1.86, 0, 0.43, 0);
  g.hex(0x99a6a0).surf(S.bareMetal).tube([V3(-0.59, 0.43, -0.85), V3(-0.59, 1.35, -0.85), V3(0.59, 1.35, -0.85), V3(0.59, 0.43, -0.85)], 0.038, 6);
  for (const side of [-1, 1]) {
    for (const z of [-0.63, 0.63]) {
      g.hex(0x202024).surf(S.rubber).cyl(0.19, 0.19, 0.1, 12, side * 0.65, 0.2, z, 'x');
      g.hex(0xdc9542).surf(S.gold).cyl(0.08, 0.08, 0.12, 8, side * 0.65, 0.2, z, 'x');
    }
    g.color(3, 0.58, 0.15).surf(S.emissive).box(0.22, 0.1, 0.08, side * 0.55, 0.36, 0.93);
    const x = side * 0.34, h = side < 0 ? 0.74 : 0.5;
    g.hex(side < 0 ? 0x954d2a : 0x384555).surf(S.timber).box(0.65, h, 1.29, x, 0.46 + h / 2, 0);
    for (const dx of [-0.19, 0.19]) g.hex(0xbda475).surf(S.cloth).box(0.045, h + 0.02, 1.31, x + dx, 0.46 + h / 2, 0);
    g.hex(0xf2ce94).box(0.23, 0.13, 0.02, x, 0.67, 0.65);
  }
  return g;
}

/** A double shrouded fan with a glass eye the width of a palm. */
function drone(archive = false): Geo {
  const g = new Geo(), enamel = archive ? 0xaa3b20 : 0x90aeb8, brass = archive ? 0xe7a746 : 0xccc6af;
  const lamp = () => g.color(archive ? 1.87 : .15, archive ? .53 : .87, archive ? .12 : 1.72).surf(S.emissive);
  g.hex(0x1e2735).surf(S.bareMetal).sphere(0.31, 0, 0, 0, 12, 7, 0.82);
  g.hex(brass).surf(S.paintedMetal).cyl(0.24, 0.18, 0.13, 12, 0, 0, 0.22, 'z');
  // The objective projects beyond the luminous ring. With both caps inside
  // the lens the player sees only a white disk, even face to face.
  g.hex(0x111b26).surf(S.rubber).cyl(.174,.164,.045,12,0,0,.343,'z');
  lamp().cyl(.148,.143,.019,16,0,0,.385,'z');
  g.hex(0x091827).surf(S.lacquer).cyl(.11,.093,.026,14,0,0,.401,'z');
  lamp().cyl(.032,.028,.011,8,-.037,.021,.427,'z');
  g.hex(enamel).surf(S.paintedMetal).box(.326,.06,.135,0,.235,.152);
  g.hex(0x192532).surf(S.rubber).box(.24,.038,.058,0,.233,.206);
  for (const side of [-1, 1]) {
    const x = side * 0.44;
    g.hex(0x1b2027).surf(S.bareMetal).box(.19,.088,.128,side*.271,.076,0);
    g.hex(enamel).surf(S.paintedMetal).cyl(0.2, 0.21, 0.078, 12, x, 0.045, 0);
    g.hex(0x1a2730).surf(S.bareMetal).cyl(0.16, 0.16, 0.084, 12, x, 0.045, 0);
    lamp().cyl(0.052, 0.052, 0.115, 10, x, 0.045, 0);
    g.hex(brass).surf(S.paintedMetal).box(.047,.024,.321,x,.134,0).box(.321,.024,.047,x,.134,0);
    g.hex(0x191e24).surf(S.bareMetal).box(.231,.081,.104,x,.08,.157);
    lamp().box(.147,.022,.015,x,.081,.21);
    if (archive) {
      g.hex(0xaa3b20).surf(S.paintedMetal).tube([V3(x*.42,.095,-.12), V3(x*.77,.332,-.217), V3(x,.376,-.242)], .047);
      g.hex(brass).surf(S.paintedMetal).box(.119,.075,.137,x,.361,-.226);
      lamp().box(.064,.03,.019,x,.36,-.151);
    }
    g.hex(0xd5dde2).surf(S.bareMetal).tube([V3(x * 0.35, -0.13, 0), V3(x * 0.65, -0.3, 0), V3(x, -0.3, 0)], 0.022);
  }
  return g;
}

function fuse(): Geo {
  return new Geo().hex(0x272628).surf(S.bareMetal).sphere(0.125)
    .color(3.1, 0.37, 0.06).surf(S.emissive).cyl(0.129, 0.129, 0.045, 10);
}

const PARTS = { drone, archive: () => drone(true), trolley, fuse };
type Part = keyof typeof PARTS;
/** Meshes and geometry are shared across successive visits. */
export class Devices {
  private groups: Record<Part, THREE.Mesh[]> = { drone: [], archive: [], trolley: [], fuse: [] };
  private used = { drone: 0, archive: 0, trolley: 0, fuse: 0 };
  constructor(private scene: THREE.Scene) {}
  private get(id: Part): THREE.Mesh {
    const list = this.groups[id], i = this.used[id]++;
    if (!list[i]) {
      const mesh = new THREE.Mesh(list[0]?.geometry ?? PARTS[id]().build(), propMaterial());
      mesh.name = id; mesh.castShadow = true; list.push(mesh); this.scene.add(mesh);
    }
    list[i].visible = true;
    return list[i];
  }
  draw(foes: readonly Foe[], tells: Iterable<Tell>, now: number): void {
    this.used.drone = this.used.archive = this.used.trolley = this.used.fuse = 0;
    for (const f of foes) {
      if (!droneVariant(f.variant)) continue;
      const body = this.get(f.variant === 'archive_drone' ? 'archive' : 'drone'), down = f.st === 'dead' || f.st === 'down';
      const bob = Math.sin(now * 5 + f.id) * 0.07, float = down ? 0.32 : f.kind.height * 0.65 + bob;
      body.position.set(f.pos.x, f.pos.y + float, f.pos.z);
      body.rotation.set(down ? -0.9 : bob * 0.8, f.facing, down ? 0.64 : Math.sin(now * 3 + f.id) * 0.09);
    }
    for (const t of tells) {
      const a = t.attack;
      if (a.phantom && t.to && t.locked) {
        const { x, y, z } = t.to, d = Math.hypot(x - t.at.x, z - t.at.z) || 1;
        const k = clamp((now - t.strikeAt) * a.speed! / d, 0, 1);
        if (k >= 1) continue;
        const m = this.get('trolley');
        m.position.set(t.at.x + (x - t.at.x) * k, t.at.y + (y - t.at.y) * k, t.at.z + (z - t.at.z) * k);
        m.rotation.set(0, t.yaw, 0);
      }
      if (a.id === 'grenade' && t.spot && t.locked && !t.struck) {
        const k = clamp(1 - (t.strikeAt - now) / (a.lock ?? 0.75), 0, 1), from = t.foe.chest, to = t.spot, m = this.get('fuse');
        m.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + 8 * k * (1 - k), from.z + (to.z - from.z) * k);
        m.rotation.x = k * 9;
      }
    }
    for (const id of Object.keys(PARTS) as Part[]) {
      const list = this.groups[id];
      for (let i = this.used[id]; i < list.length; i++) list[i].visible = false;
    }
  }
}
