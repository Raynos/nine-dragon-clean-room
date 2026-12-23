// The dark stair as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { props } from '../sparrow-town/props';
import { card } from './card';
import { PUTS } from './homes';
import { spot } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, things: await props(PUTS, spot), zone }; }
