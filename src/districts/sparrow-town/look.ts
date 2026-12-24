// Sparrow Town as the city calls it when he comes near (src/zone/city/district.ts): its first street. What is drawn and what is solid is in shapes.ts.
import { tableLamp } from '../../life/table-look';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { PLAN } from './plan';
import { props } from './props';
import { Rivets } from './rivets';
import { Sparks } from './sparks';
import { carriesOfSzeto, lampsOfSzeto } from './szeto';
import { BEADS, zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  /* (the rivets' lamps come last in the list: `burns` calls them by their place in it) */ const { prints, ...drawn } = await shapesOf(card.id, { phone }), put = await props(), rivets = new Rivets(), cuts = new Sparks(), lamps = [...drawn.lamps, tableLamp(BEADS.spot)], flares = [...rivets.lamps(), ...cuts.lamps()], hers = drawn.lamps.length - lampsOfSzeto().length; let scene: object | null = null;
  return { ...drawn, lamps: [...lamps, ...flares.map(({ live: _, ...l }) => l)], burns: (tint) => { flares.forEach(({ colour: [r, g, b], live }, i) => { const k = live(); tint(lamps.length + i, r * k, g * k, b * k); }); }, things: [...streetThings(PLAN, prints), ...put, rivets.mesh, cuts.mesh], zone, begin: (game) => { scene = game.scene; return rivets.begin(game); }, carries: (hands) => { if (scene) carriesOfSzeto(hands, scene, hers); }, draw: (dt) => { rivets.draw(dt); cuts.draw(dt); }, /* the state of its lamps hangs on a mission */ end: () => { rivets.mesh.geometry.dispose(); cuts.end(); } };
}
