// Mission 11 in one go, from the lamp in the dark to the warm wall, on the page's own runner and with every beat's real code: he goes by the flame, fights the pump
// pit, the droppers, the lamp breakers and the iron door with the keys, and ties the four ropes down the shaft. No beat is skipped. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { DrainBot } from '../../src/drains/bot';
import type { DrainGame } from '../../src/drains/game';
import { mission } from '../../src/one/m11';
import type { DoorFight } from '../../src/one/m11/door';
import { drained } from '../../src/one/m11/line';
import type { PitFight } from '../../src/one/m11/pit';
import { doorman, type Hands, pitman } from './m11-player';
import { noCanvas } from './no-canvas';
import { flat, through, type Now } from './m10-walks';

noCanvas(); { const d = document as unknown as { body?: unknown; createElement: (t: string) => object }, made = d.createElement; d.body ??= { append() {} }; d.createElement = (t) => Object.assign(made(t), { remove() {} }); }
const his = ({ g }: Now): Hands => ({ hand: g.hand, hero: g.hero, look: g.cam, fight: g.fight }), rulesOf = (n: Now): DrainGame => drained(n.g as never).rules;
/** he goes on by the ways feet can go, presses what is asked, and fights whoever is awake and near */
const onward = (way: readonly (readonly [number, number])[]) => (n: Now) => {
  const { g } = n, { hand, hero, cam, fight } = g, bot = new Bot(fight, ORDINARY, `m11 ${n.id} ${n.tries}`, { ranged: false, hook: false }, hand); let i = 0;
  return () => {
    const h = hero.pos, foe = fight.foes.some((f) => f.alive && !f.gone && !f.yielded && f.awake && flat(f.pos, h) < 8 && Math.abs(f.pos.y - h.y) < 2.5), { prompt } = n.p; if (foe) { hand.now -= 1 / 60; bot.think(); cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch; return; }
    if (prompt?.press === 'interact' && !/climb down/i.test(prompt.text)) hand.press('interact'); else { hand.release('interact'); const to = (n.p as { to?: { x: number; z: number } | null }).to; if (i < way.length - 1 && Math.hypot(h.x - way[i][0], h.z - way[i][1]) < 0.6) i++; const [x, z] = to ? [to.x, to.z] : way[i]; cam.yaw = Math.atan2(h.x - x, h.z - z); hand.move.y = 1; }
  };
};
/** down the rungs and from ring to ring, as whoever knows the drains does */
const shaft = (n: Now) => { const rules = rulesOf(n), { g } = n, bot = new DrainBot(rules, () => ({ ...rules.lamp.lean, tall: rules.lamp.tall })), look = { yaw: Math.PI / 2, pitch: 0 }; g.hand = bot.pad as never; return () => { bot.think(look); bot.pad.now -= 1 / 60; g.cam.yaw = look.yaw; if (bot.hands.held('interact')) bot.pad.press('interact' as never); else bot.pad.release('interact' as never); }; };

it('goes from the lamp in the dark to the warm wall in one go', { timeout: 170_000 }, async () => {
  const r = await through(mission, 11, { thinks: { pit: (n) => pitman(his(n), (n.p as unknown as { pit: PitFight }).pit), forks: onward([[0, 3.6], [6, 7], [9, 8], [9, 47], [10, 50.6], [36.6, 50.1]]), drop: shaft, door: (n) => doorman(his(n), (n.p as unknown as { door: DoorFight }).door) } });
  const text = `THROUGH ${JSON.stringify(r.took)} tries ${JSON.stringify(r.tries)}`; console.log(text); expect(r.over, text).toBe(true); expect(r.order).toEqual(mission.beats.map((b) => b.id)); expect(r.done).toBe(true);
});
