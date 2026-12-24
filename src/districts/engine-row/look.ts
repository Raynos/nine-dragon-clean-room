// Engine Row as the city calls it when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what turns in moving.ts.
import { lines } from '../../look/light/lines';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { BOLTED, BRAKES, card } from './card';
import { bolted } from './edge';
import { END, keepers } from './keepers';
import { moving } from './moving';
import { PLAN } from './plan';
import { ROAD, SHELF, TEA } from './where';
import { zone } from './zone';

export async function load({ phone, done }: Pick<Asked, 'phone' | 'done'>): Promise<Looks> {
  const [{ prints, ...drawn }, kept] = await Promise.all([shapesOf(card.id, { phone }), keepers()]), late = done?.(BRAKES.until) ?? false, ended = done?.(BOLTED.until) ?? false, works = moving(late, ended), { levers: _, ...unbraked } = zone;
  const { lamps = [] } = drawn, steam = steamMesh([...[-.42, -.08, .24].map((x) => ({ at: [END.x + x, ROAD + END.high + .24, END.z] as const, high: .75, wide: .16, thick: .5 })), { at: [TEA.x - .08, SHELF + 1.15, TEA.z], high: .9, wide: .14, thick: .6 }].map((p) => ({ ...p, at: [p.at[0], p.at[1], p.at[2]] })), lamps, bakeNoise());
  // the lamps along the boards draw long soft lines in them; faint ones, for the boards are worn and not wet
  const shine = lamps.filter((l) => l.at[0] > -229.6 && l.at[1] < ROAD + 5.5 && l.colour[0] >= l.colour[2]).sort((a, b) => b.power - a.power).slice(0, phone ? 6 : 14).map((l) => ({ ...l, power: Math.min(l.power, 22) * .25, wide: .5 }));
  return { ...drawn, ground: { ...drawn.ground, solids: [...drawn.ground?.solids ?? [], ...(ended ? [] : bolted())] }, look: { ...drawn.look, movers: works.movers, damp: lines(shine) }, things: [...streetThings(PLAN, prints), kept, steam.mesh, ...works.things], zone: late ? unbraked : zone, draw: (dt) => { steam.time.value += dt; works.draw(dt); }, begin: (game) => works.begin(game), end: () => works.end(),
    // engine five's brake; whoever pulls its lever asks for it by this name
    shows: (name, how) => name === 'engine-row.brake' && !late && works.brakes(how === 'on') };
}
