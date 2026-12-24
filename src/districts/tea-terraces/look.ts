// The Tea Terraces as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here are the tables and pots out of the art sets, the lawn,
// the water that falls over every wall, and how it sounds.
import type * as THREE from 'three/webgpu';
import { Curtain } from '../../kit/curtain';
import { CurtainView } from '../../kit/curtain-view';
import { Sounds } from '../../kit/sounds';
import { openGarden } from '../../look/catalogue/garden';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { turf } from '../cloud-gardens/turf';
import { card } from './card';
import { STOOLS } from './people';
import { FLOOR, LINK, MID, R, RILL, RINGS, TABLES, WATER, at, deck, link, on } from './plan';
import { PLAN } from './shapes';
import { bed, type Bed } from './sound';
import { zone } from './zone';

const LAWNS = [{ x0: LINK.u0 + .4, x1: 1.6, z0: .3, z1: 3 }, { x0: -3, x1: LINK.u1 - 1.2, z0: 5.2, z1: LINK.v1 - 1 }, { x0: LINK.u0 + .4, x1: -8, z0: 3, z1: 5 }] as const;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ...drawn }, garden] = await Promise.all([shapesOf(card.id, { phone }), openGarden()]), g = new Green(), put = (name: Parameters<typeof garden.put>[1], x: number, y: number, z: number, turn: number): void => { g.at([x, y, z], turn, () => { garden.put(g, name, { dirt: .06 }); }); };
  TABLES.forEach(([x, z], i) => { put('tea-table', MID.x + x, FLOOR[4], MID.z + z, i * 37); }); for (const { i, a } of STOOLS) { const t = a * Math.PI / 180, [x, z] = TABLES[i]!; put('drum-stool', MID.x + x + Math.sin(t) * .95, FLOOR[4], MID.z + z + Math.cos(t) * .95, a); }
  for (const [name, k, n, x, z, turn] of [['clippings-basket', 0, 6, -.5, 2.6, 20], ['clippings-basket', 0, 10, -.4, 2.6, 70], ['clippings-basket', 1, 4, -.7, 2.6, 40], ['pole-buckets', 1, 7, 1.2, .6, 10], ['garden-ladder', 1, 9, -1.3, .8, 0], ['watering-can', 2, 3, -.8, 2.6, 30], ['peony-pot', 0, 5, 2, .6, 0], ['peony-pot', 0, 9, -2, .6, 0], ['peony-pot', 1, 3, 1.95, .5, 0], ['peony-pot', 2, 1, 1.9, .5, 40], ['tray-stand', 3, 2, .8, .6, 0], ['incense-burner', 0, 7, 3.0, 3.6, 0], ['bird-stand', 3, 1, 0, .6, 0]] as const) { const d = deck(k, n), [X, Y, Z] = on(d, x, z); put(name, X, Y, Z, d.turn + turn); }
  const lawn = (): THREE.Object3D => { const m = turf(LAWNS, .012); m.position.set(link.x, link.y, link.z); m.rotation.y = link.turn * Math.PI / 180; return m; };
  return { ...drawn, things: [...streetThings(PLAN, prints), garden.mesh(g), ...(typeof document === 'undefined' ? [] : [lawn()])], zone,
    begin(game) {
      const falls = RINGS.map((k) => { const d = at(WATER, R[k + 1]!, FLOOR[k + 1]!), a = on(d, -RILL, .3), b = on(d, RILL, .3); return new CurtainView(game.scene, new Curtain({ a: { x: a[0], z: a[2] }, b: { x: b[0], z: b[2] }, top: FLOOR[k]! + .05, foot: FLOOR[k + 1]! + .06 }), game.hero); }); let on2: Bed | null = null;
      return { draw(dt) { for (const f of falls) f.draw(dt, null); if (!on2) { const to = Sounds.now?.audio.into('ambience'); if (!to) return; on2 = bed(to.ctx, to.to); } on2.tick(game.hero.pos, game.cam.eye, game.cam.look.yaw); }, stop() { for (const f of falls) f.end(); on2?.stop(); on2 = null; } };
    },
  };
};
