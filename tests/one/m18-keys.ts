// Mission 18 in the running city, by real key events: for the walks tools/walks/quiet.mjs, which bring this module into the page. He is the same as in its test (m18-hands.ts): he waits
// behind the people for a man's back, climbs the crates, catches the weight, lets men down and fights Zhen. No test is in here.
import { byKeys, type Where } from './by-keys';
import { hands18 } from './m18-hands';

interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m18 ?? '', over = visit.quests.done('m18'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page */
export const plays = () => byKeys(hands18, where);
