// Who stands in the city: where they are before any quest moves them, and what they say when nobody needs them.
// Siu Ling guides and talks. She never fights, and nothing in combat/ or foes/ knows that people exist.
import type { Where } from './places';
import { VOICES, type VoiceId } from './lines';
import type { LineRef } from './types';

export type PersonId = Exclude<VoiceId, 'porter' | 'onlooker' | 'courier' | 'boy' | 'pole' | 'visor' | 'mask' | 'hawk'>;
export interface Person { id: PersonId; name: string; at: Where; /** when no quest wants them: the first whose flag is up; the last has none */ chat: readonly { flag?: string; say: readonly LineRef[] }[]; /** where they live from then on: the last whose flag is up */ moves?: readonly { flag: string; at: Where }[] }

const p = (id: PersonId, at: Where, ...chat: Person['chat']): Person => ({ id, name: VOICES[id].name, at, chat });
export const PEOPLE: readonly Person[] = [
  p('yeung', 'dragon-gate-square:yeung', { say: ['yeung.mine'] }),
  p('ling', 'dragon-gate-square:ling', { say: ['ling.hook'] }),
  p('seven', 'dragon-gate-square:tea-stall', { flag: 'cat-home', say: ['seven.regards'] }, { say: ['seven.again'] }),
  p('pang', 'through-tower-station:station', { say: ['pang.mind'] }),
  p('yee', 'west-market:heart', { say: ['yee.hung'] }),
  p('ho', 'taiping-ward:heart', { say: ['ho.eat'] }),
  p('chow', 'dragon-vein:way-in', { say: ['chow.agree'] }),
  p('ma', 'dragon-vein:heart', { say: ['ma.edge'] }),
  p('lau', 'west-market:station', { flag: 'laus-home', say: ['lau.both'] }, { say: ['lau.wait'] }),
  p('mrs', 'eighteen-steps:station', { flag: 'laus-home', say: ['mrs.window'] }, { say: ['mrs.late-train'] }),
  { ...p('guo', 'west-market:old-well', { flag: 'ten-dumplings', say: ['guo.ten'] }, { say: ['guo.careful'] }), moves: [{ flag: 'guo-down', at: 'west-market:dumplings' }] },
  p('ping', 'west-market:dumplings', { flag: 'ten-dumplings', say: ['ping.lot'] }, { say: ['ping.ginger'] }),
  p('fei', 'eighteen-steps:cobbler', { flag: 'shoes-given', say: ['fei.next-year'] }, { say: ['fei.pair'] }),
  { ...p('bo', 'eighteen-steps:brother-up', { flag: 'shoes-mixed+shoes-given', say: ['bo.bench', 'jun.was'] }, { say: ['bo.so'] }), moves: [{ flag: 'shoes-mixed+shoes-given', at: 'eighteen-steps:bench' }] },
  { ...p('jun', 'eighteen-steps:brother-down', { flag: 'shoes-mixed+shoes-given', say: ['bo.bench', 'jun.was'] }, { flag: 'shoes-given', say: ['jun.good'] }, { say: ['jun.first'] }), moves: [{ flag: 'shoes-mixed+shoes-given', at: 'eighteen-steps:bench' }] },
  p('fong', 'taiping-ward:dentist', { say: ['fong.next'] }),
  p('tam', 'taiping-ward:dentist', { flag: 'tooth-stays', say: ['tam.stairs'] }, { say: ['tam.yesterday'] }),
  p('lan', 'dragon-vein:bath', { flag: 'bath-tonight', say: ['lan.steam'] }, { flag: 'bath-shut', say: ['lan.kettle'] }, { say: ['lan.nine'] }),
  p('dou', 'dragon-vein:bath', { flag: 'bath-tonight', say: ['dou.old'] }, { flag: 'bath-shut', say: ['dou.feet'] }, { say: ['dou.hot'] }),
];
