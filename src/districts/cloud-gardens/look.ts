// The first garden as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type * as THREE from 'three/webgpu';
import { Sounds } from '../../kit/sounds';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { LAST_LAWNS, MIDDLE } from './last';
import { bed, type Bed } from './sound';
import { pool, steps, STILL } from './pool';
import { SPOUT, jet } from './spout';
import { things } from './things';
import { turf } from './turf';
import { LAWNS, Y } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), put = await things(), water = jet(), still = (STILL.pool = pool({ lamps: drawn.lamps, phone })); let runs = true;
  const lawns = (): THREE.Object3D[] => { const far = turf(LAST_LAWNS, .012); far.position.set(MIDDLE.x, MIDDLE.y, MIDDLE.z); far.rotation.y = MIDDLE.turn * Math.PI / 180; return [turf(LAWNS, Y + .012), far]; };
  return { ...drawn, things: [...(typeof document === 'undefined' ? [] : lawns()), ...put, water, still.mesh], zone,
    draw(dt) { still.draw(dt); },
    shows(name, how) { if (name !== SPOUT) return false; runs = how !== 'on'; water.visible = runs; return true; },
    // (there is no sound before his first tap or key, so it is asked for again until there is)
    begin(game) { let on: Bed | null = null; const wade = steps(still); return { draw(dt) { wade(dt, game.hero.pos); if (!on) { const to = Sounds.now?.audio.into('ambience'); if (!to) return; on = bed(to.ctx, to.to); } on.tick(dt, game.hero.pos, game.cam.eye, game.cam.look.yaw, runs); }, stop() { on?.stop(); on = null; } }; },
  };
}
