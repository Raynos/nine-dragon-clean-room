// How Station Road looks: the houses over it, the railing at the drop, the station's things, posters, water and the train. The street itself is in shapes.ts.
import { openPosters } from '../../look/catalogue/posters';
import { Green } from '../../look/green/green';
import { lines, strongest } from '../../look/light/lines';
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import { type Asked, CARDS, type Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { railing } from './edge';
import { gateShape, HINGE, swings } from './gate';
import { bigLamp } from './hall';
import { CUT, PLAN } from './plan';
import { PAINTING, streaks } from './road';
import { roofPiece, stands } from './roof';
import { faces } from './signs';
import { furniture, POSTERS } from './things';
import { seen, train } from './train';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */
const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, rails, props, posters, painted, houses] = await Promise.all([shapesOf(card.id, { phone }), railing(), furniture(), openPosters(), faces(POSTERS), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]);
  let open = 0; const six = train(), old = new Green(), lamp = CUT ? bigLamp() : null; old.at(PAINTING.at, PAINTING.turn, () => posters.put(old, 'painting-tram'));
  // (the damp road shows the lamps over it as long lines; those of the hall under it, high on the cliff and in the evening's own light don't count)
  const over = (drawn.lamps ?? []).filter(({ at: [, y] }) => y > 251 && y < 257).map((l) => ({ ...l, power: l.power * .3, colour: [1, l.colour[1] * .8, l.colour[2] * .6] as const }));
  return { ...drawn, look: { ...drawn.look, damp: lines(strongest(over, phone ? 6 : 14)), movers: [{ shape: gateShape(), at: (_, m) => { m.makeRotationY(open).setPosition(HINGE.x, HINGE.y, HINGE.z); } }, ...(stands(CARDS) ? [roofPiece()] : [])] }, things: [...streetThings(PLAN, prints), ...rails.things, ...props.things, posters.mesh(old), ...painted, streaks(), ...six, ...houses, ...(lamp ? [lamp.thing] : [])], zone, ground: { solids: [...ground.solids, ...props.solids] }, draw: (dt, eye) => { open = swings(dt); rails.draw(eye); lamp?.tick(dt); seen(six); } };
};
