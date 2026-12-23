// The wheels' hall as the city calls it when he comes near: its stone, walkway and gratings are in shapes.ts, here is what moves (nave.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { moving, WARNS } from './nave';
import { rests, RUNS } from './runs';

export async function load({ phone = false, done }: Partial<Asked> = {}): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), { movers, group, draw } = moving(); /* (in the middle of the mission it stands as that has it) */ if (done?.(card.ways![0]!.until!)) rests(true);
  // (the first lamps are those over the slots: dark until an arm comes)
  return { ...drawn, look: { ...drawn.look, movers }, things: [group], draw(dt) { draw(dt); }, carries(hands) { for (let i = 0; i < WARNS; i++) hands.level(i, RUNS.warns[i]!, false); } };
}
