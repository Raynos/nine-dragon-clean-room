// Who stands in the city: where they are before any quest moves them, and what they say when nobody needs them.
// Siu Ling guides and talks. She never fights, and nothing in combat/ or foes/ knows that people exist.
import type { Where } from '../game/where';
import { VOICES, type VoiceId } from './lines';
import type { LineRef } from './types';

export type PersonId = Exclude<VoiceId, 'courier' | 'boy' | 'pole' | 'visor' | 'mask' | 'hawk'>;
export interface Person { id: PersonId; name: string; at: Where; /** when no quest wants them: the first whose flag is up; the last has none */ chat: readonly { flag?: string; say: readonly LineRef[] }[] }

const p = (id: PersonId, at: Where, ...chat: Person['chat']): Person => ({ id, name: VOICES[id].name, at, chat });
export const PEOPLE: readonly Person[] = [
  p('yeung', 'dragon-gate-square/rim-balcony@0.06', { say: ['yeung.mine'] }),
  p('ling', 'dragon-gate-square/rim-balcony@0.12', { say: ['ling.hook'] }),
  p('seven', 'dragon-gate-square/rim-terrace', { say: ['seven.weather'] }),
  p('pang', 'monorail/through-tower-station', { say: ['pang.mind'] }),
  p('yee', 'west-market/night-market', { say: ['yee.hung'] }),
  p('ho', 'taiping-ward/noodle-court', { say: ['ho.eat'] }),
  p('chow', 'dragon-vein/vein-foot', { say: ['chow.agree'] }),
  p('ma', 'dragon-vein/gauge-yard', { say: ['ma.edge'] }),
];
