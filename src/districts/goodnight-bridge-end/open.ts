// Is the bridge's eastern end open? The Four Towers ask: then the bronze gate across the south of their road goes, and what nobody sees over it.
import { CARDS } from '../../zone/city/district';

export const bridgeEnd = (): boolean => CARDS.some((c) => c.id === 'goodnight-bridge-end' && c.open);
