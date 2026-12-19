// Who stands in the city: where they are before any quest moves them, and what they say when nobody needs them.
// Siu Ling guides and talks. She never fights, and nothing in combat/ or foes/ knows that people exist.
import type { Where } from './places';
import { VOICES, type VoiceId } from './lines';
import type { LineRef } from './types';

export type PersonId = Exclude<VoiceId, 'courier' | 'boy' | 'pole' | 'visor' | 'mask' | 'hawk'>;
export interface Person { id: PersonId; name: string; at: Where; /** when no quest wants them: the first whose flag is up; the last has none */ chat: readonly { flag?: string; say: readonly LineRef[] }[] }

const p = (id: PersonId, at: Where, ...chat: Person['chat']): Person => ({ id, name: VOICES[id].name, at, chat });
export const PEOPLE: readonly Person[] = [
  p('yeung', 'dragon-gate-square:yeung', { say: ['yeung.mine'] }),
  p('ling', 'dragon-gate-square:ling', { say: ['ling.hook'] }),
  p('seven', 'dragon-gate-square:tea-stall', { say: ['seven.weather'] }),
  p('pang', 'through-tower-station:station', { say: ['pang.mind'] }),
  p('yee', 'west-market:heart', { say: ['yee.hung'] }),
  p('ho', 'taiping-ward:heart', { say: ['ho.eat'] }),
  p('chow', 'dragon-vein:way-in', { say: ['chow.agree'] }),
  p('ma', 'dragon-vein:heart', { say: ['ma.edge'] }),
];
