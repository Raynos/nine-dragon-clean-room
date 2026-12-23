// The fourth mission, by day: the table on the theatre's roof, Fei and her lamp, the glide over three footbridges, and the queue on the hall's stair.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import addresses from '../../../story/talks/m4/addresses.json';
import { hash2 } from '../../core/rng';
import { CREW } from '../../foes/clips/crew';
import { Cast, atHim, far, pictured, speaks, type Views } from './cast';
import type { Goes } from '../plain';
import { Crowd4, type Sits } from './crowd';
import { Party } from './fights';
import { FEI, FONG, YUN } from './folk';
import { ROOF, STAIR } from './places';
import { SEATS } from './roof';
import { BRIDGES, DEEP, WARD } from '../../look/hall/ward';

const PI = Math.PI;
/** which lines of a talk are whose */
export const linesOf = (talk: { steps: readonly object[] }): Record<string, string[]> => { const out: Record<string, string[]> = {}; for (const s of talk.steps as { who?: string; id?: string }[]) if (s.who && s.id) (out[s.who] ??= []).push(s.id); return out; };

/** round the table over the theatre, each on a stool (roof.ts) */
function table(game: Game): Cast {
  const c = Cast.in(game), lines = linesOf(addresses);
  for (const [name, role] of [['fong', FONG], ['fei', FEI], ['yun', YUN]] as const) { const q = SEATS[name], s = c.has(name) ?? c.put(name, role, { x: q.x, y: ROOF, z: q.z, facing: q.facing }); s.st.mode = 'sit'; s.st.seat = q.seat; s.looks = atHim(game); s.speaks = speaks(game, lines, name); }
  return c;
}
/** all four first, then whoever speaks, across the bowls. (From behind his back the hat stood before old Mrs Fong, who speaks first) */
const VIEWS: Views = { all: [-1.25, ROOF + 2.35, -17.4, 0.5, ROOF + 0.95, -12.9, 34], fong: [-0.6, ROOF + 1.5, -13.85, 0.2, ROOF + 1.08, -11.98, 32], fei: [-0.5, ROOF + 1.42, -13.75, 1.55, ROOF + 1.05, -12.9, 32], yun: [0.5, ROOF + 1.42, -13.85, -1.55, ROOF + 1.05, -13.1, 32], tao: [0.5, ROOF + 1.2, -12.75, 0, ROOF + 1.45, -14.4, 36] };
export const talkAtTable: Beat = ({ game }) => { game.hero.umbrella = true; game.put('table'); table(game); return pictured(game, 'addresses', linesOf(addresses), VIEWS); };

/** where the wind sets him down: the middle of each bridge, then the ward's open street. Past `past` it carries him on to the next one */
const DOWN = [...BRIDGES.map(({ y, z }) => ({ y, z, past: z + DEEP - 0.8 })), { y: 0, z: 121, past: 126 }];
/** The wind won't hold all the way: over each street it lets go of him, so that he comes down on the next bridge, whether he only stepped off the last
 *  one or jumped twice. (By the umbrella alone, whoever jumped flew over all three.) He falls at most as fast as when it opens */
function wind(hero: Game['hero'], dt: number): void {
  const { pos, vel } = hero; if (hero.st !== 'glide' || vel.z < 4) return; const to = DOWN.find((d) => pos.z < d.past && pos.y > d.y - 0.3); if (!to) return;
  const sink = Math.min(6, Math.max(1.2, ((pos.y - to.y) * vel.z) / Math.max(1.5, to.z - pos.z))), most = 26 * dt; vel.y += Math.max(-most, Math.min(most, -sink - vel.y));
}
/** off the roof with a run, three times down on to a footbridge, and on foot whoever misses one */
export const glide: Beat = ({ game, fresh }) => {
  const { hero } = game, c = table(game), fei = c.has('fei')!; hero.umbrella = true; if (fresh) game.put('start');
  // (she is at the window with the lamp before him)
  fei.speaks = null; fei.st.mode = 'move'; const L = game.marks.lamp.at; if (fresh) fei.put(L.x, L.z, PI / 2); else fei.goes(L.x, L.z, PI / 2, 4.6);
  let air = 0; const playing: Goes = {
    get to() { const d = DOWN.find((n) => hero.pos.z < n.past && hero.pos.y > n.y - 0.3); return d ? { x: 0, y: d.y, z: d.z } : game.marks.ward.at; },
    hands: 'walk', tick(dt) { wind(hero, dt); air = hero.grounded || hero.st === 'glide' ? 0 : air + dt; return hero.grounded && hero.pos.z > 113 && hero.pos.y < 5 ? 'done' : 'on'; },
    get prompt() { return air > 0.25 ? { press: 'jump' as const, text: 'Hold: the umbrella' } : null; }, stop() {},
  };
  return playing;
};

/** who sits on the stair: one to a step on their luggage, to one side and the other, and a way between them; and whoever stands about in the ward */
const queues = new WeakSet<Game>();
function queue(game: Game): void {
  if (queues.has(game)) return; queues.add(game);
  const sits = Array.from({ length: STAIR.n * 2 }, (_, i): Sits => { const n = i >> 1, side = i % 2 ? 1 : -1; return { at: { x: side * (1.72 + 0.3 * hash2(i, 1)), y: STAIR.rise * (n + 1), z: STAIR.z + (n + 0.5) * STAIR.run }, facing: PI - side * (0.35 + 0.5 * hash2(i, 2)), seat: 0.4, holds: i % 3 ? [] : ['bag'] }; });
  const stands = Array.from({ length: 12 }, (_, i): Sits => { const side = i % 2 ? 1 : -1; return { at: { x: side * (WARD.half - 0.95 + 0.35 * hash2(i, 5)), y: 0, z: 119.8 + 1.1 * i }, facing: -side * PI / 2 + (hash2(i, 6) - 0.5), pose: (['fold', 'bag', 'talk', 'pockets', 'listen', 'hip'] as const)[i % 6], holds: i % 6 === 1 ? ['bag'] : i % 4 === 0 ? ['pack'] : [], child: i % 7 === 5 }; });
  game.extras.add(new Crowd4(game, [...sits, ...stands], true));
}
/** on the stair, or right at its foot, a fight treads off the chalk; so long of it, and the queue has lost its places (s) */
const TRODDEN = 5;
export const stairs: Beat = ({ game, fresh }) => {
  const { hero } = game; if (fresh) game.put('ward'); queue(game); for (const n of ['fong', 'yun', 'fei']) Cast.in(game).away(n);
  const party = new Party(game), on = (p: { x: number; z: number }): boolean => Math.abs(p.x) < STAIR.half + 0.6 && p.z > STAIR.z - 1.5; let came = false, trod = 0, done = false, t = 0;
  const playing: Goes = {
    get to() { return party.up.length ? null : game.marks.in.at; },
    tick(dt) {
      t += dt; if (game.fight.fighter.down || hero.dead) return 'lost';
      if (!came && (hero.pos.z > STAIR.z - 9 || t > 25)) { came = true; for (const [i, k] of ['shield', 'baton', 'shield', 'baton'].entries()) party.comes(k, { x: -2.7 + 1.8 * i, y: 0, z: 111 + (i % 2) }, 0, k === 'baton' ? CREW[i] : undefined); }
      party.tick(dt); const { up } = party;
      if (up.some((f) => far(game, f.pos) < 4) && (on(hero.pos) || up.some((f) => on(f.pos)))) trod += dt;
      if (came && !done && !up.length) { done = true; game.mark('stair', trod > TRODDEN ? 'lost' : 'kept'); }
      return done && far(game, game.marks.in.at) < 1.6 ? 'done' : 'on';
    },
    get count() { return came && !done ? `${4 - party.up.length} of 4` : null; },
    // (the door is held shut from inside while there are guards about)
    stop() { party.clear(); },
  };
  return Object.assign(playing, { party, trod: () => trod });
};
