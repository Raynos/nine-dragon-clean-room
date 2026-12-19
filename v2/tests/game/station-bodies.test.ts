// Through-Tower Station has three yards of Golden Carp Boys a street apart. Wherever the hero stands among them, and on the
// way from one to the next, every foe who is near or on the screen has a real body: nobody is ever a stand-in, and
// nobody strikes unseen. The same lending the page uses (combat/lend.ts), with the page's count of bodies.
import { expect, it } from 'vitest';
import { POOL } from '../../src/combat/bodies';
import { Hand } from '../../src/combat/bot';
import { Lending, NEAR, type Lent } from '../../src/combat/lend';
import type { Vec } from '../../src/core/hook';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { testSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { beginSunny, type Sunny } from './sunny';

const DENS = ['through-tower-station:toll-yard', 'through-tower-station:back-way', 'through-tower-station:freight'];
/** somebody killed lies this long before his body is free again (combat/bodies.ts: LIES + GOES) */
const LIES = 3.7;
type Body = Lent<Foe>;

/** the page's bodies, without their pictures */
function people(s: Sunny) {
  const all: Body[] = Object.entries(POOL).flatMap(([kind, n]) => Array.from({ length: n }, () => ({ kind, foe: null, lain: -1 })));
  const lend = new Lending<Foe, Body>(() => all), fight = s.game.fight;
  const hands = { give: (b: Body, f: Foe) => { b.foe = f; b.lain = -1; }, free: (b: Body) => { b.foe = null; b.lain = -1; }, lie: (b: Body) => { b.lain = 0; } };
  // on the screen: within a wide picture's angle of where the lens looks, however far (walls are not asked: more is seen here than on the page)
  const seen = (p: Vec): boolean => { const h = s.hero.pos, dx = p.x - h.x, dz = p.z - h.z; return Math.hypot(dx, dz) < 2 || Math.abs(angDiff(s.cam.yaw + Math.PI, Math.atan2(dx, dz))) < 1.05; };
  const got = { frames: 0, most: { cleaver_boy: 0, toll_shooter: 0 } as Record<string, number>, bare: [] as string[], unseenAwake: [] as string[] };
  const frame = (dt: number, where: string): void => {
    lend.assign(fight.foes, s.hero.pos, seen, hands);
    for (const b of all) if (b.lain >= 0 && (b.lain += dt) > LIES) { lend.drop(b); hands.free(b); }
    got.frames++;
    const count: Record<string, number> = {};
    for (const f of fight.foes) {
      if (!(f.kind.id in POOL)) continue;
      count[f.kind.id] = (count[f.kind.id] ?? 0) + 1;
      const d = Math.hypot(f.pos.x - s.hero.pos.x, f.pos.y - s.hero.pos.y, f.pos.z - s.hero.pos.z), has = !!lend.of(f);
      if (!has && (d < NEAR || seen(f.pos))) got.bare.push(`${where}: ${f.kind.id} ${Math.round(d)} m off, ${f.st}`);
      if (!has && f.awake) got.unseenAwake.push(`${where}: ${f.kind.id} ${Math.round(d)} m off`);
    }
    for (const k in count) got.most[k] = Math.max(got.most[k] ?? 0, count[k]);
  };
  return { frame, got };
}

it('at each of the Station\'s yards, and walking between them, every foe near or on the screen has a body', async () => {
  const s = await beginSunny(3, { save: () => testSave('doors-that-stick')! }), { game, hero } = s, hand = new Hand(), p = people(s);
  for (const id of DENS) game.dens.need(id);
  const mid = (id: string): Vec => { const b = game.fight.dens.box(id)!; return { x: (b.min.x + b.max.x) / 2, y: b.min.y + 0.2, z: (b.min.z + b.max.z) / 2 }; };
  const stand = (at: Vec): boolean => { const q = game.nav.nearest(at, 10); if (q) hero.teleport({ x: q.x, y: q.y + 0.1, z: q.z }); return !!q; };
  const play = (secs: number, where: string): void => {
    for (let i = 0; i < secs / M.tick; i++) {
      hand.now += M.tick;
      game.tick(hand, { yaw: s.cam.yaw, pitch: 0 });
      // (the lens turns as a player looks about: a quarter turn a second)
      if (i % 2 === 0) { s.cam.yaw += 2 * M.tick * 1.6; p.frame(2 * M.tick, where); }
    }
  };
  let stood = 0;
  // outside them all first, so that every yard is filled before anybody is woken
  const centres = DENS.map(mid);
  for (let n = 0; n < DENS.length; n++) {
    const from = centres[(n + DENS.length - 1) % DENS.length], to = centres[n];
    for (let k = 1; k <= 6; k++) { const t = k / 6; if (stand({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t })) { stood++; play(0.7, `to ${DENS[n]} ${k}/6`); } }
    play(4, DENS[n]);
  }
  expect(stood).toBeGreaterThan(12);
  expect(p.got.frames).toBeGreaterThan(400);
  // the yards were there, and more of them than one yard holds
  expect(p.got.most.cleaver_boy).toBeGreaterThanOrEqual(3);
  expect(p.got.most.toll_shooter).toBeGreaterThanOrEqual(2);
  expect(p.got.bare.slice(0, 6)).toEqual([]);
  expect(p.got.unseenAwake.slice(0, 6)).toEqual([]);
}, 120000);

it('the tower yard fought to its end by the bot: nobody in it is ever without a body, the dead and a called friend included', async () => {
  const s = await beginSunny(5, { save: () => testSave('doors-that-stick')! }), { game } = s, p = people(s);
  let fought = 0;
  for (let i = 0; i < 240 / M.tick && !game.log.isDone('doors-that-stick'); i++) {
    if (!s.tick()) continue;
    p.frame(2 * M.tick, `at ${Math.round(i * M.tick)} s`);
    if (game.fight.fighting) fought++;
  }
  expect(fought).toBeGreaterThan(60);
  expect(p.got.bare.slice(0, 6)).toEqual([]);
  expect(p.got.unseenAwake.slice(0, 6)).toEqual([]);
}, 240000);
