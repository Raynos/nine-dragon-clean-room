// Is the bridge's east open? The hall asks: then the painted flats across its last frame go, all but those on the walks outside the fins.
import { CARDS } from '../../zone/city/district';

export const bridgeEast = (): boolean => CARDS.some((c) => c.id === 'goodnight-bridge-east' && c.open);
