import * as T from 'three/webgpu';
import { Geo } from '../look/geo';
import type { Vec } from '../core/hook';
import { DISTRICTS } from '../ground/atlas';
import type { ConnectionDoor, Connections } from '../chapter/connections';
import { lettering, metalwork } from './fixtures';

function notice(d: ConnectionDoor) {
  return lettering(768, 216, (c) => {
    c.fillStyle = '#211d1b'; c.fillRect(0, 0, 768, 216);
    c.fillStyle = '#922d21'; c.fillRect(6, 6, 756, 128);
    c.strokeStyle = '#dcbc6c'; c.lineWidth = 3; c.strokeRect(12, 12, 744, 192);
    c.textBaseline = 'middle';
    c.fillStyle = '#ffe8a6'; c.font = '700 77px sans-serif';
    c.fillText(d.id === 'square:platform' ? '列車服務' : DISTRICTS[d.to].zh, 34, 76, 300);
    c.textAlign = 'right'; c.font = '700 36px sans-serif';
    c.fillText(d.destination, 725, 58, 361);
    c.font = '700 26px sans-serif'; c.fillStyle = '#fff0dd';
    c.fillText('CLOSED   /   暫停開放', 725, 104);
    c.textAlign = 'center'; c.font = '600 27px sans-serif';
    c.fillText(d.reason, 384, 169, 690);
  });
}

function grille(width: number, height: number, rail: boolean) {
  const g = new Geo(), n = Math.max(1, Math.round(width / 1.6)), w = width / n;
  // An open folding grille lets the player see the street and train beyond.
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w - width / 2;
    g.at(x, 0, 0);
    g.hex(rail ? 0x193b38 : 0x352f2b).box(w, .32, .22, 0, .18, 0);
    g.hex(0x735842).box(w, .07, .23, 0, .35, 0);
    g.hex(0xb3894a).box(w, .061, .23, 0, height - .31, 0);
    g.hex(0x9e3826).box(w, .2, .21, 0, height - .17, 0);
    g.hex(0x2d3935).box(w, .16, .21, 0, 1.24, 0);
    const hi = height - .5;
    const bars = Math.max(4, Math.round(w / .137));
    for (let j = 0; j < bars; j++) {
      const u = -.5 * w + j * w / bars;
      g.hex(j === 0 ? 0x914a30 : 0x526260).box(!j ? .074 : .026, hi, !j ? .182 : .048, u, hi / 2 + .3, 0);
      if (!j || j === Math.floor(bars / 2)) {
        g.hex(0x2d2c2a).box(.092, .2, .254, u, 1.25, 0);
        g.hex(0xffb847).cyl(.029, .029, .26, 6, u, 1.25, 0, 'z');
      }
    }
    // Diagonal folding arms. All fasteners sit inside the collider.
    for (const s of [-1, 1]) {
      g.at(0, (height - .28 + 1.4) / 2, s * .068, 0, 0, s * Math.atan2(w, height - 1.68))
        .hex(0x435554).box(.044, Math.hypot(w, height - 1.68), .041).pop();
      g.at(w * .31 * s, .18, .12, 0, 0, -.45).hex(0xe1a745).box(.178, .285, .013).pop();
      g.hex(0xc5a26c).cyl(.04, .04, .22, 8, 0, (height - .28 + 1.4) / 2, 0, 'z');
    }
    g.pop();
  }
  return g;
}

export class Shutters {
  private spans: { door: ConnectionDoor; leaf: T.Group; speed: number; range: number }[] = [];
  constructor(scene: T.Scene, private locks: Connections) {
    const printed = new Map<string, T.Material>();
    const metal = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .59, metalness: .34, vertexColors: true });
    for (const door of locks.doors) {
      const b = door.bounds, width = 2 * Math.max(b.hx, b.hz), h = b.hy * 2;
      const leaf = new T.Group(), rail = door.id === 'square:platform';
      leaf.position.set(b.x, b.y - b.hy, b.z);
      if (door.axis === 'x') leaf.rotation.y = Math.PI / 2;
      leaf.add(metalwork(grille(width, h, rail), metal));
      const sign = printed.get(door.to) ?? notice(door);
      printed.set(door.to, sign);
      const span = Math.min(width - .12, 2.85);
      const plane = new T.PlaneGeometry(span, span * .28125);
      for (let i = 0; i < (rail ? 3 : 1); i++) {
        const board = new T.Mesh(plane, sign);
        board.position.set(rail ? (i - 1) * 9.6 : 0, 1.76, .146);
        leaf.add(board);
      }
      // The side on which an open area is located varies for each crossing.
      for (const board of leaf.children.slice(1)) {
        const back = board.clone();
        back.position.z *= -1; back.rotation.y = Math.PI; leaf.add(back);
      }
      const was = this.locks.isOpen(door.to);
      leaf.scale.y = was ? .001 : 1;
      leaf.visible = !was;
      scene.add(leaf);
      this.spans.push({ door, leaf, speed: was ? 0 : 1, range: (rail ? 65 : 54) + width / 2 });
    }
  }

  draw(dt: number, eye: Vec) {
    for (const span of this.spans) {
      const { door, leaf, range } = span;
      const open = this.locks.isOpen(door.to);
      span.speed = Math.max(0, Math.min(1, span.speed + dt * (open ? -1.8 : 3)));
      const p = leaf.position;
      leaf.visible = span.speed > .002 && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 + (p.y - eye.y) ** 2 < range * range;
      if (!leaf.visible) continue;
      // A counterweighted grille sinks into the sill until the last crossbar
      // is flush. The connection stays traversable during the opening motion.
      leaf.scale.y = span.speed;
      leaf.position.y = door.at.y - .04;
    }
  }
}
