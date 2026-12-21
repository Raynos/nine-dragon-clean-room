// Counter service has its own cut. Leave the exploration camera in place
// so closing a shop returns to exactly the same bearing.
import type { Vec } from '../core/hook';
import type { SceneLens } from '../scene/player';
import { STALLS, onStall, type Counter } from '../places/stack/counters';
import type { Game } from './game';

export interface Panel {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface Teller {
  pos: Vec;
  facing: number;
  eyes: number;
}

export function stallTeller(counter: Counter): Teller {
  return { pos: onStall(counter, -0.54, -counter.apron), facing: counter.yaw, eyes: counter.sex ? 1.497 : 1.591 };
}

function seller(g: Game): Teller | null {
  const shop = g.shop;
  if (!g.chapter || !shop) return null;
  if (shop.who === 'seven') {
    const { pos, facing } = g.folk.of('seven');
    return { pos, facing, eyes: 1.474 };
  }
  const counter = STALLS.find(s => s.id === (shop.who ?? 'smith'));
  return counter ? stallTeller(counter) : null;
}

/** Aim through a point off the optical axis. The menu can sit beside or
 * below the merchant. Keep room for the raised hand on larger screens. */
export function tradeLens({ pos, facing, eyes }: Teller, panel: Panel): SceneLens | null {
  const { width, height, left, top } = panel,
    aspect = width / height;
  const side = left > width * 0.205 && left > 232;
  if (!side && top < 99) return null;
  const sin = Math.sin(facing),
    cos = Math.cos(facing);
  const p = (r: number, h: number, d: number) => ({ x: pos.x + r * cos + d * sin, y: pos.y + h, z: pos.z + d * cos - r * sin });
  const short = top < 0.2 * height;
  const eye = p(0.11, 1.54, side ? 2.23 : short ? 2.38 : 1.93),
    target = p(0, eyes - (side ? 0.191 : short ? 0.046 : 0.076), 0.184);
  const u = side ? (0.494 * left) / width : 0.5,
    v = side ? 0.49 : (0.492 * top) / height;
  const x = eye.x - target.x,
    y = target.y - eye.y,
    z = eye.z - target.z,
    distance = Math.hypot(x, y, z);
  const scale = side ? Math.max(1.189, (0.888 * height) / left) : Math.min(3.7, (0.778 * height) / top);
  const tan = Math.min(0.83, scale / (2 * distance));
  const rx = (2 * u - 1) * aspect * tan,
    ry = (1 - 2 * v) * tan;
  const pitch = Math.asin((y * Math.hypot(1, rx, ry)) / (distance * Math.hypot(1, ry))) - Math.atan(ry);
  const yaw = Math.atan2(x, z) + Math.atan2(rx, Math.cos(pitch) - ry * Math.sin(pitch));
  return { eye, look: { yaw, pitch }, fov: (Math.atan(tan) * 360) / Math.PI, roll: 0, heroShown: false };
}

export class TradeLens {
  private current: Game['shop'] = null;
  private panel: Panel | null = null;
  frame(g: Game): SceneLens | null {
    if (this.current !== g.shop) {
      this.panel = null;
      this.current = g.shop;
    }
    const at = seller(g);
    if (!at) return null;
    const width = innerWidth,
      height = innerHeight;
    if (!this.panel || this.panel.width !== width || this.panel.height !== height) {
      const rect = document.querySelector('#game .shop.on')?.getBoundingClientRect();
      if (!rect?.height) return null;
      this.panel = { width, height, top: rect.top, left: rect.left };
    }
    return tradeLens(at, this.panel);
  }
}
