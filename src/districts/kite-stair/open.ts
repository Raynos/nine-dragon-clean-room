// Is the stair up the cliff open? The Four Towers ask: then the bronze gate behind their forecourt goes, and what nobody sees over it.
import { CARDS } from '../../zone/city/district';

export const kiteStair = (): boolean => CARDS.some((c) => c.id === 'kite-stair' && c.open);
