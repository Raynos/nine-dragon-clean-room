import hours from '../../../../story/city-hours.json';
import { settledBy } from '../../city/district';
import type { Visit } from '../../visit';
import type { Work } from '../work';

// The card changes under cover. The street's orders and pins go with the
// card. A saved step is a piece of stage business, never a world coordinate.
export const open = () => settledBy().includes(hours.rent);
export const fallen = () => settledBy().includes(hours.stair);
export function carried(turns: Work['turns'], later: Work['turns']): Work['turns'] {
  return fallen() ? later : turns;
}

type Story = Pick<Visit['quests'], 'holds' | 'done'>;
export function leaving(q: Story): boolean {
  return q.holds({ past: [hours.stair, 'roof'] }) && !fallen();
}
export function quiet(q: Story): boolean {
  return leaving(q) || (fallen() && !q.done(hours.burial));
}
// Read the dressing the story has actually put up. Called when hanging
// the souvenir, never on the drawing loop.
export function family(streets: Pick<Visit['streets'], 'places' | 'at'>): 'one' | 'four' | undefined {
  for (const place of streets.places()) {
    const seen = streets.at(place);
    if (seen.includes('kwong-at-the-window')) return 'one';
    if (seen.includes('case-of-brushes')) return 'four';
  }
}
