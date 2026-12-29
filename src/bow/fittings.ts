import cityHours from '../../story/city-hours.json';
import type { Fit, Gear } from '../game/items';
import type { Page, Row } from '../menu/data';
import type { Offer } from '../mmo/state';
import type { PictureId } from '../ui/icons';
import beatPart from '../zone/parts/beat';
import bowPart, { FITS, type Harness } from '../zone/parts/bow';
import type { Visit } from '../zone/visit';

/** A later mission can count its prerequisites without actually playing
 * their last beats. Such a visit still has M3's beat in the save. */
export const harness = (v: Visit): Harness | null =>
  v.quests.done(cityHours.door) && !(cityHours.door in v.file.mine.get(beatPart).at) ? v.file.hero.get(bowPart) : null;

interface Fitting { name: string; move: string; trade: string; price: number; picture: PictureId; trim: string }
export const FITTINGS: Record<Fit, Fitting> = {
  arc: {
    name: 'Arc crossbow', move: 'Hold a bolt to reach two more foes across water.',
    trade: 'No close finisher. Reload after four bolts.', price: 72, picture: 'crossbow', trim: 'Copper',
  },
  guard: {
    name: 'Guard brace', move: 'Plant your feet and parry to turn an ordinary foe.',
    trade: 'Your dodge travels 25% less.', price: 60, picture: 'plate-coat', trim: 'Blue steel',
  },
  runner: {
    name: 'Runner clasp', move: 'Cut just after a clean hook landing to step 1.4 m farther.',
    trade: 'Your coat adds half its usual health.', price: 60, picture: 'step-boots', trim: 'Red cord',
  },
};

/** No loose parts in the purse and no second copy to sell. The bow itself
 * takes a replaceable winding. Keep any winding an older hero already wore. */
export function fit(gear: Gear, h: Harness, id: Fit, spend: (price: number) => boolean): boolean {
  if (h.owned.includes(id) || (id === 'arc' && !h.lesson) || !spend(FITTINGS[id].price)) return false;
  h.owned.push(id);
  h.active = id;
  h.trim ??= id;
  if (id === 'arc' && !gear.worn.bow) gear.worn.bow = { id: gear.next++, base: 'tram-bow', grade: 1, level: 3 };
  return true;
}

export function fittingOffers(h: Harness, done: () => true): Offer[] {
  return FITS.map(id => {
    const { name, picture, move, trade, price } = FITTINGS[id];
    const worn = h.active === id, own = h.owned.includes(id);
    const now = h.active ? FITTINGS[h.active].name : 'Standard harness';
    return {
      id: 'fit/' + id, name, picture, price: own ? 0 : price, does: move,
      about: trade + ' Now wearing ' + now + '. Change back in Gear at no cost.',
      not: worn ? 'Already fitted' : own ? 'Owned' : id === 'arc' && !h.lesson ? 'Try the Arc first' : null,
      ...(own && !worn && { wear() {
        if (!h.owned.includes(id) || h.active === id) return false;
        h.active = id;
        return done();
      } }),
    };
  });
}

/** The first fitting can always be taken off. Changing the trim neither
 * switches the combat response nor consumes or replaces an earned item. */
export const fittingsPage = (h: Harness): Page => ({
  id: 'fittings', title: 'Smith fittings',
  rows: () => [
    { head: 'One at a time' },
    { act: 'Standard harness', note: 'Keep the close finisher, full coat and full dodge.', off: !h.active, do: () => { delete h.active; } },
    ...h.owned.map((id): Row => {
      const { name, move, trade } = FITTINGS[id];
      return { act: name, note: move + ' ' + trade, off: h.active === id, do: () => { h.active = id; } };
    }),
    ...(h.owned.includes('arc') ? [{
      pick: 'Bow trim', note: 'Appearance only', of: h.owned.map(id => [id, FITTINGS[id].trim] as const),
      get: () => h.trim ?? 'arc', set: (value: string) => { const found = h.owned.find(id => id === value); if (found) h.trim = found; },
    }] : []),
  ],
});
