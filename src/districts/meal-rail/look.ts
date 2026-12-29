import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { zone } from './zone';
import { steamMesh } from '../../look/parts/steam';
import { bakeNoise } from '../../look/noise';
import { hang } from './car-look';
import { web } from './net';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawing } = await shapesOf(card.id, { phone });
  const noise = bakeNoise();
  const steam = steamMesh([
    { at: [59.96, 212.31, -3.19], high: 1.46, wide: .26, thick: .39 },
    { at: [80.68, 212.02, 2.126], high: .83, wide: .13, thick: .24 },
  ], drawing.lamps, noise);
  return {
    ...drawing, ground: { ...drawing.ground, softs: [web()] }, zone, things: [steam.mesh], begin: hang,
    candles: [[60.79, 211.943, -3.01], [63.5, 211.943, -3.158], [81.04, 211.893, 2.61]],
    draw(dt, eye) {
      steam.mesh.visible = Math.abs(eye.y - 212) < 18 && Math.abs(eye.z) < 39 && Math.abs(eye.x - 70) < 43;
      steam.time.value += dt;
    },
    end() { noise.dispose(); },
  };
};
