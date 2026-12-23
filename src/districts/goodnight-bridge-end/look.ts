// The eastern end of Goodnight Bridge as the city calls it when he comes near (src/zone/city/district.ts). What stands is in shapes.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { hands } from '../goodnight-bridge/hands';
import { card } from './card';
import { PLAN } from './plan';
import { PUT } from './props';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const [{ prints, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), hands(PUT)]); return { ...drawn, things: [...streetThings(PLAN, prints), ...put], zone }; }
