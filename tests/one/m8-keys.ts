// Whoever plays mission 8 in the running city, by real key events: for its walk (tools/walks/the-burying.mjs), which brings this module into the page. He carries as in the tests: wide
// round the corner, down under the beam, planted when somebody slips. At the wall and at the show he only goes where the script has him and presses what is offered. No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Coffin } from '../../src/kit/coffin';
import { BIER, SEAT } from '../../src/one/m8/bury';
import { LANE } from '../../src/one/m8/lane';
import { HATCH, roofOf } from '../../src/one/m8/roofs';
import type { ShekFight } from '../../src/one/m8/shek';
import { DOOR } from '../../src/one/m8/show';
import { CORNER, LEG, MID, NOON, ROOFS_AT, TOP, UP, WALL } from '../../src/one/m8/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { player, WHO } from './m8-player';
import { fights, plain } from './m12-hands';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), rests = (n: Now): void => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; };
/** straight there; says how far it still is */
const goes = (n: Now, to: { x: number; z: number }, near = 0.25): number => { const h = n.g.hero.pos, d = flat(h, to); if (d > near) { n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); n.look.pitch = -0.15; n.hand.move.y = 1; } return d; };
const press = (n: Now): boolean => { if (!n.p.use?.()) return false; if (n.t - n.pressed > 0.7) { n.pressed = n.t; n.hand.tap('interact'); } return true; };

/** the way of the coffin's front, in the ledge's metres */ const WAY = [[LANE.beam, MID], [CORNER - 4, MID - 0.3], [CORNER - 0.9, MID - 0.5], [CORNER, MID + 1.2], [CORNER, MID + 5], [CORNER, MID + LANE.end + 3]] as const;
function carries(n: Now): () => void {
  let i = 0; return () => {
    rests(n); /* (it is there a moment after the beat) */ const c = (n.p as unknown as { fight?: Coffin }).fight; if (!c?.box) return; const { hand } = n, at = LEG.from({ x: c.x, y: 0, z: c.z }), { prompt } = n.p, holds = (a: 'interact' | 'parry', yes: boolean): void => { if (yes && !hand.isHeld(a)) hand.press(a); else if (!yes && hand.isHeld(a)) hand.release(a); };
    if (c.wait) { holds('parry', false); if (hand.isHeld('interact')) hand.release('interact'); else if (n.t - n.pressed > 0.8) { n.pressed = n.t; hand.tap('interact'); } return; }
    holds('parry', !!c.slip && c.slip.t > 0.3); /* (until the back of it is through as well) */ const beam = Math.abs(at.x - LANE.beam - 0.7) < 2.9; holds('interact', beam); if (c.slip || c.downT > 0) return; if (beam && prompt?.hold && c.low < 0.9) return;
    while (i < WAY.length - 1 && Math.hypot(WAY[i]![0] - at.x, WAY[i]![1] - at.z) < 0.7) i++; const q = LEG.to(WAY[i]![0], UP, WAY[i]![1]); n.look.yaw = Math.atan2(c.x - q.x, c.z - q.z); n.look.pitch = -0.25; hand.move.y = 1;
  };
}
/** up to the coffin, and there he waits for the others */ const mourns = (n: Now) => (): void => { rests(n); if (press(n)) return; if (n.p.hands !== 'none') goes(n, WALL.to(BIER.x - 2, TOP, BIER.z), 0.3); };
/** He sits down, gets up at the knock, goes round the door on to the mat and asks; and when she has said it he goes */
function sits(n: Now): () => void {
  let sat = 0, tried = false, i = 0, asked = 0; const { mine } = SEAT, side = Math.sign(mine.x) || -1, /* (past the rows, and between the tailor's table and the frame) */ round = [[side * 2.9, mine.z + 0.4], [side * 3, 3.7], [side * 1.35, 4.1], [side * 1.3, DOOR.mat.z], [0, DOOR.mat.z]] as const; return () => {
    rests(n); const word = n.p.use?.()?.word; if (!sat) { if (word === 'Sit down') { tried = press(n); return; } if (tried && n.p.hands === 'none') { sat = n.t; return; } goes(n, NOON.to(mine.x, 0, mine.z), 0.3); return; }
    if (word) { press(n); asked = n.t; return; } if (asked) { if (n.t - asked > 11) goes(n, NOON.to(3, 0, DOOR.mat.z)); return; }
    /* (seated he gets up as soon as it says so) */ if (n.p.hands === 'none') { if ((n.p as { prompt?: unknown }).prompt && n.t - n.pressed > 0.7) { n.pressed = n.t; n.hand.tap('interact'); } return; } if (goes(n, NOON.to(round[i]![0], 0, round[i]![1]), 0.2) < 0.45 && i < round.length - 1) i++;
  };
}
/** He steps back from Shek, and with a wall behind him he did so for 75 s: whoever has stood still for 3 s goes out to the middle of the yard for 2 */
function outOfCorners(n: Now, middle: { x: number; z: number }, does: () => void): () => void { let at = { ...n.g.hero.pos }, since = n.t, out = -9; return () => { n.hand.now += DT; const h = n.g.hero.pos; if (flat(h, at) > 0.4) { at = { ...h }; since = n.t; } else if (n.t - since > 3) { out = n.t + 2; since = n.t; } if (n.t < out && flat(h, middle) > 1) { n.hand.move.x = n.hand.move.y = 0; goes(n, middle); } else does(); }; }
/** Who is near him is fought; else he goes where the goal says, and through the door there: up to the marksman no blow reaches */
function streets(n: Now): () => void { const blow = fights(n, 'm8 hats'); return () => { const h = n.g.hero.pos, near = n.g.fight.foes.some((f) => f.alive && f.awake && !f.gone && !f.yielded && flat(f.pos, h) < 9 && Math.abs(f.pos.y - h.y) < 2.5); if (near) blow(); else plain(n); }; }
/** Over the roofs: up to each edge and off it, on the second down to the wall and along it. A guard who stands on the same roof is fought first */
function leaps(n: Now): () => void {
  const blow = fights(n, 'm8 roofs'), his = n.hand; let off = 0, ran = 0, since = 9; return () => {
    const h = n.g.hero, p = ROOFS_AT.from(h.pos), near = n.g.fight.foes.some((f) => f.alive && f.awake && !f.yielded && flat(f.pos, h.pos) < 5 && Math.abs(f.pos.y - h.pos.y) < 1.6); if (near && h.grounded) { blow(); return; }
    n.hand = his; rests(n); if (press(n)) return; const k = roofOf(p), to = (x: number, z: number): void => { goes(n, ROOFS_AT.to(x, 0, z), 0.1); }; off = h.grounded ? 0 : off + DT; const jump = (yes: boolean): void => { if (yes && !n.hand.isHeld('jump')) n.hand.press('jump'); else if (!yes && n.hand.isHeld('jump')) n.hand.release('jump'); };
    since += DT; if (h.grounded) ran = 0;
    /* (nearly to the wall's end, then off it, and from there away from it) */ if (h.st === 'wallrun') { ran += DT; to(3.6, p.z - 4); if (ran > 0.85) { since = 0; jump(true); } else jump(false); return; } /* (by his hands on the edge of a roof: up) */ if (h.st === 'hang') { jump(Math.floor(n.t * 5) % 2 === 0); to(-1.4, p.z - 4); return; } if (k === 3) { jump(false); to(HATCH.x, HATCH.z + 1); return; }
    const [x, edge, over] = k === 0 ? [0, -14.2, -19] : k === 1 ? [2.6, -24.6, -40] : [-1.4, -48.8, -53]; if (h.grounded) { /* (from the second roof he runs at the wall from close by it: from its middle he would not reach it) */ if (k === 1 && p.x < 2.1 && p.z < edge + 2.2) { jump(false); to(2.6, edge + 2.6); return; } jump(p.z <= edge); to(p.z <= edge + 0.6 && k === 1 ? 5 : x, p.z <= edge + 0.6 ? p.z - 4 : Math.min(p.z - 1.5, edge - 1)); } else { /* (longer, and his umbrella opens: he would sail over the roof) */ jump(ran ? since < 0.16 : off < 0.16); /* (in the air too he leans into the wall: straight along it, he never catches it) */ if (!ran && k === 1) to(5, p.z - 6); else to(ran ? -0.9 : x, over); }
  };
}
export const hands8: Plays = {
  begins(n) {
    /* (why he begins again: the walk's log has it) */ if (n.tries && n.tries < 12) { const { pos, dead, st } = n.g.hero as unknown as { pos: Vec; dead: boolean; st: string }, f = n.g.fight.fighter; console.info(`him: ${n.id} again, ${n.tries}: ${[pos.x, pos.y, pos.z].map((v) => v.toFixed(1)).join(' ')} ${st}, hp ${Math.round(f.hp)}${f.down ? ', down' : ''}${dead ? ', dead' : ''}, ${(n.p as { roams?: unknown }).roams ? 'in the open' : 'in the beat'}, hands ${n.p.hands}`); }
    const { id } = n, w = (n.p as unknown as { fight?: ShekFight }).fight;
    n.think = id === 'carry' ? carries(n) : id === 'flowers' ? mourns(n) : id === 'sit' ? sits(n) : id === 'hats' ? streets(n) : id === 'roofs' ? leaps(n) : id === 'shek' && w ? outOfCorners(n, w.o.at, player({ rng: new Rng(30 + n.tries), w, hand: n.hand, hero: n.g.hero, look: n.look, fight: n.g.fight, get t() { return n.t; } }, WHO.knows)) : null;
  },
  acts(n) { if (n.think && (n.p.hands !== 'none' || n.id === 'sit')) n.think(); else plain(n); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: Playing | null }
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m8 ?? '', over = visit.quests.done('m8'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page (tools/zone/mission-kit.mjs asks for `plays`) */ export const plays = () => byKeys(hands8, where);
