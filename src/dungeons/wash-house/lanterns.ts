// The lanterns that come with the bets: after each wave he has beaten two more of those who look on set theirs down on the basins' edges, so the room grows
// brighter as the purse grows. When nobody fights they have taken them away again.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { BASIN, BETS, ROOM } from './where';

/** waves beaten in this bout, as the arena says (src/zone/open/arena.ts); null: nobody fights */
export const bets: { waves: number | null } = { waves: null };
/** four lights are enough for ten lanterns: one for each quarter of the room, as bright as lanterns burn in it */
const quarter = (x: number, z: number): number => (x < 0 ? 0 : 1) + (z < 8 ? 0 : 2);
export function lanterns(game: Game): Extra {
  const g = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a3028, roughness: 0.6, metalness: 0.5 }), glass = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(3.2, 1.8, 0.75) });
  const tube = (r: number, y0: number, y1: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, y1 - y0, 12).translate(0, (y0 + y1) / 2, 0), art = [[tube(0.075, 0, 0.05), iron], [tube(0.05, 0.05, 0.17), glass], [tube(0.06, 0.17, 0.21), iron], [tube(0.032, 0.21, 0.235), iron], [new THREE.TorusGeometry(0.07, 0.005, 5, 14, Math.PI).translate(0, 0.19, 0), iron]] as const;
  const all = BETS.map(([x, z], i) => { const o = new THREE.Group(); for (const [geometry, material] of art) o.add(new THREE.Mesh(geometry, material)); o.position.set(x, BASIN.high, z); o.rotation.y = i * 1.7; o.visible = false; g.add(o); return { o, q: quarter(x, z), k: 0 }; });
  const lights = [0, 1, 2, 3].map((q) => { const l = new THREE.PointLight(new THREE.Color().setRGB(1, 0.6, 0.28), 0, 12, 1.6); l.position.set((q % 2 ? 1 : -1) * (BASIN.in - 0.5), BASIN.high + 0.7, q < 2 ? ROOM.long * 0.36 : ROOM.long * 0.72); g.add(l); return l; });
  game.scene.add(g); let t = 0; bets.waves = null;
  return {
    draw(dt) {
      t += dt; const lit = bets.waves === null ? 0 : Math.min(all.length, bets.waves * 2), sum = [0, 0, 0, 0];
      // (each is set down, from a hand's height, and only then burns up; a moment between the two of a pair)
      all.forEach((l, i) => { const on = i < lit; l.k = on ? Math.min(1.6, l.k + dt / (i % 2 ? 1.1 : 0.7)) : Math.max(0, l.k - dt * 2); const down = Math.min(1, l.k * 1.6); l.o.visible = l.k > 0.02; l.o.position.y = BASIN.high + 0.35 * (1 - down) * (1 - down); sum[l.q]! += Math.min(1, l.k); });
      lights.forEach((l, q) => { l.intensity = sum[q]! ? Math.sqrt(sum[q]!) * (3.1 + 0.16 * Math.sin(t * 9 + q * 2)) : 0; });
    },
    stop() { game.scene.remove(g); for (const [geometry] of art) geometry.dispose(); iron.dispose(); glass.dispose(); for (const l of lights) l.dispose(); },
  };
}
