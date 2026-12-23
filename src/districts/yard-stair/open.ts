// Whether the way to the freight yard is open: until then the Foundry's yard gate is drawn shut and the gap in the yard's fence is closed.
import { CARDS } from '../../zone/city/district';

export const yardStair = (): boolean => CARDS.some((c) => c.id === 'yard-stair' && c.open);
