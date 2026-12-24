// Mission 9 in the running city, by real key events: for the walk tools/walks/goodnight.mjs, which brings this module into the page. He heeds the word on the sledge, reads
// Lady Sung's eyes nearly always, and does at the gate what is offered. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Rng } from '../../src/core/rng';
import type { SledgeRun } from '../../src/one/m9/ride';
import type { SungFight } from '../../src/one/m9/sung';
import { ROOM_AT } from '../../src/one/m9/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';
import { reader, type Reads, READS } from './m9-player';

const DT = 1 / 60; let who: Reads = READS.knows, luck = 0;
/** what the screen says, 0.2 s after it says so */
function sledge(n: Now): () => void {
  const { fight: run } = n.p as Playing & { fight: SledgeRun }; let word: string | null = null, since = 0, did = false;
  return () => {
    const { hand } = n, is = run.says; if (!run.off) { if (n.t - n.pressed > 1) { n.pressed = n.t; hand.tap('interact'); } return; } if (is !== word) { word = is; since = 0; did = false; } since += DT; const now = is !== null && since > 0.2, left = run.next?.t ?? 9;
    if (now && is === 'bend') { if (!hand.isHeld('interact')) hand.press('interact'); } else if (hand.isHeld('interact')) hand.release('interact'); if (now && !did && is === 'root' && left < 0.55) { did = true; hand.tap('dodge'); } if (now && !did && is === 'gap' && left < 0.42) { did = true; hand.tap('jump'); }
  };
}
export const hands: Plays = {
  begins(n) {
    if (n.id === 'ride') n.think = sledge(n); else if (n.id === 'stair') { const blow = fights(n, 'm9 stair'); n.think = () => { if (n.g.fight.foes.some((f) => f.alive && f.awake && !f.gone && !f.yielded)) blow(); else plain(n); }; }
    else if (n.id === 'handle' || n.id === 'himself') { const { fight: w } = n.p as Playing & { fight: SungFight }; n.think = reader({ rng: new Rng(30 + luck + n.tries), w, hand: n.hand, hero: n.g.hero, look: n.look, from: (p) => ROOM_AT.from(p), get t() { return n.t; } }, who); }
  },
  acts(n) {
    if (n.id === 'ride') { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; n.think!(); return; } if (n.think && n.p.hands !== 'none') { if (n.id !== 'stair') n.hand.now += DT; n.think(); return; }
    if (n.id === 'cup' && n.p.hands === 'walk') { const { hero } = n.g, at = ROOM_AT.from(hero.pos), u = n.p.use?.(); n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; if (u) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; n.hand.tap('interact'); } return; } const to = ROOM_AT.to(0.55, 0, -3.2); if (Math.hypot(at.x - 0.55, at.z + 3.2) > 0.15) { n.look.yaw = Math.atan2(hero.pos.x - to.x, hero.pos.z - to.z); n.hand.move.y = 1; } return; }
    plain(n, n.id === 'out');
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m9 ?? '', over = visit.quests.done('m9'); return { id, on: !!id && !over && !!one.playing, over }; };
/** `as`: how well he reads her (m9-player.ts, READS); `seed`: another go of the same man */
export const plays = (as: keyof typeof READS = 'knows', seed = 0): ReturnType<typeof byKeys> => { who = READS[as]; luck = seed; return byKeys(hands, where); };
