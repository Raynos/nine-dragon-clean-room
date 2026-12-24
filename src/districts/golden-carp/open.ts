// Is the Golden Carp open? The village asks: the railing at the east end of its topmost gallery has a gap where the gangway begins.
import { CARDS } from '../../zone/city/district';

export const carpOpen = (): boolean => CARDS.some((c) => c.id === 'golden-carp' && c.open);
