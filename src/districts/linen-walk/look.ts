import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { place } from '../../zone/rooms/street/plan';
import { card } from './card';
import { houses } from './rooms';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawing } = await shapesOf(card.id, { phone });
  const pots = houses().flatMap(({ made, foot, turn }) =>
    made.steams.map(q => ({ ...q, at: place(foot, turn, q.at) })));
  if (!pots.length) return { ...drawing, zone };
  const mist = bakeNoise(), steam = steamMesh(pots, drawing.lamps, mist);
  return {
    ...drawing, zone, things: [steam.mesh],
    draw(dt, eye) {
      steam.mesh.visible = Math.abs(eye.y - 341) < 23 && Math.abs(eye.z + 201) < 52 && Math.abs(eye.x - 113) < 43;
      steam.time.value += dt;
    },
    end() { mist.dispose(); },
  };
};
