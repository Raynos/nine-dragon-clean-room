// Who rides along: three who go up to the tea and back all day. They are the cabin's own, stand and sit in its frame, and look at him when he comes near, or out over the city.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { drawn, toCar, type Ride } from '../../core/rides';
import type { GangRole } from '../../hero/gang';
import { Standing } from '../../one/standing';
import { partsOf } from '../../yard/parts';
import { plain } from '../../zone/shops/stand';
import { YAW } from './where';

/** m: further off nobody sees them; from so near they look at him */
const FAR = 110, NEAR = 2.2, SEAT = .45;
interface Rider { role: GangRole; x: number; z: number; /** degrees, 0 the way to the terraces, 90 its left */ turn: number; sits?: true; /** what they look at, in the cabin's own metres */ sees: Vec }
export const RIDERS: readonly Rider[] = [
  { role: { seed: 2071, params: { sex: 1, age: 68, height: 1.52, build: .15, muscle: -.4, skin: .4 }, outfit: plain([.34, .05, .07], { trousers: [.06, .06, .08], hair: { col: [.62, .6, .58], style: 'bun' } }) }, x: 1.36, z: -1.45, turn: -90, sits: true, sees: { x: -40, y: -14, z: 12 } },
  { role: { seed: 2082, params: { sex: 0, age: 44, height: 1.72, build: .35, muscle: .1, skin: .47 }, outfit: plain([.07, .2, .19], { trousers: [.1, .085, .06], hair: { col: [.05, .045, .04], style: 'short' } }) }, x: -1.36, z: .95, turn: 90, sits: true, sees: { x: 40, y: -16, z: -4 } },
  { role: { seed: 2093, params: { height: 1.42, build: -.7, muscle: -.3, sex: 0, age: 12, skin: .43, headScale: 1.12 }, outfit: plain([.5, .32, .06], { trousers: [.07, .08, .13], hair: { col: [.02, .017, .015], style: 'short' } }) }, x: 1.38, z: 1.55, turn: 78, sees: { x: 60, y: -48, z: 24 } },
];
export class Riders {
  private readonly group = new THREE.Group(); private readonly all: Standing[] = []; private over = false;
  constructor(private readonly game: Game, private readonly ride: Ride) {
    if (typeof document === 'undefined') return; this.group.name = 'who rides along'; game.scene.add(this.group);
    void Promise.all(RIDERS.map((r) => partsOf(r.role).catch(() => undefined))).then(async (parts) => {
      for (const [i, r] of RIDERS.entries()) {
        const p = parts[i], make = await Standing.making(this.group, r.role, { x: r.x, z: r.z, facing: r.turn * Math.PI / 180 }, p ? { parts: p } : {}); if (this.over) return; const s = make(); if (r.sits) { s.st.mode = 'sit'; s.st.seat = SEAT; }
        s.looks = () => { const him = this.him(); return him && Math.hypot(him.x - r.x, him.z - r.z) < NEAR ? him : r.sees; }; game.light.edge?.on(s.body.group); this.all.push(s);
      }
    });
  }
  private him(): Vec | null { const { ride, game } = this; return ride.aboard === null ? null : toCar(ride.cars[0]!.pose, game.hero.pos); }
  private get near(): boolean { const p = this.ride.cars[0]!.pose, h = this.game.hero.pos; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) < FAR; }
  tick(dt: number): void { if (this.near) for (const s of this.all) s.tick(dt); }
  draw(dt: number): void { const on = this.group.visible = this.near; if (!on) return; const { x, y, z } = drawn(this.ride.cars[0]!, 1); this.group.position.set(x, y, z); this.group.rotation.y = YAW; this.group.updateMatrixWorld(); for (const s of this.all) s.draw(dt); }
  stop(): void { this.over = true; for (const s of this.all) s.stop(); this.group.removeFromParent(); }
}
