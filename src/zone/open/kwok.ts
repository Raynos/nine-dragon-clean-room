// Kwok in the great kitchen of the Golden Carp (story-v2/bosses-and-zone.md): two cleavers, and an order before every blow of the kitchen (src/districts/golden-carp/orders.ts). At half his health he
// has a cable cut, and the house swings (sway.ts). A place without his mark has no Kwok.
import * as THREE from 'three/webgpu';
import crews from '../../../story/crews.json';
import { ORDERS, Orders, touches } from '../../districts/golden-carp/orders';
import { OrdersView } from '../../districts/golden-carp/orders-view';
import { parts as cuts } from '../../districts/golden-carp/sway';
import { KITCHEN, O } from '../../districts/golden-carp/where';
import { KWOK_BODY } from '../../foes/bosses/kwok-body';
import { OWN } from '../../foes/kinds';
import { GridNav } from '../../foes/nav';
import { FoeBody } from '../../yard/bodies';
import { throwsUntil } from '../thrown';
import { worldBoss } from '../world-boss';

const ID = 'kwok', LEVELS = [15, 17] as const;
/** each time he has won he is a little kinder; so much of himself he has against a plain man with a cleaver */
const EASES = [1, .85, .7] as const, HP = 7, DMG = 1.35;
/** he can't be thrown further than this by the kitchen (m/s) */
const KNOCK = 5;
export default worldBoss({
  id: ID, name: 'Kwok', body: KWOK_BODY, reach: 3.2, greets: true, near: 34, left: { m: 26, s: 5 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: 'Listen to the orders: he calls out what comes next through the kitchen.',
  learns: { chop: 'His third chop goes in with all of him: step aside, and cut while the blade is stuck.', bury: 'His third chop goes in with all of him: step aside, and cut while the blade is stuck.' },
  walks: (o) => { const { x0, x1, z0, z1 } = KITCHEN, nav = new GridNav(o.fight.phys, { min: { x: O.x + x0, y: O.y - .6, z: O.z + z0 }, max: { x: O.x + x1, y: O.y + 2.4, z: O.z + z1 } }); return nav.pos.length ? nav : null; },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const { game, fight } = o, k = EASES[Math.min(tries, EASES.length - 1)]!, his = { ...OWN.cleaver!, elite: true, name: 'Kwok', hp: OWN.cleaver!.hp * HP, dmg: DMG * k, poise: OWN.cleaver!.poise * 3 };
    const foe = fight.spawn('cleaver_boy', level, { ...mark.at }, { nav, own: his, facing: mark.facing, committed: true }), body = new FoeBody(foe, 'npc', { ...KWOK_BODY, holds: true }, parts), group = new THREE.Group(), cold = o.visit.won.camps.includes(crews.kwok.cold), view = new OrdersView(cold); group.add(body.body.group); game.scene.add(view.group);
    // (somebody waits at the end of the boards, beside the pass)
    const waits = throwsUntil(o, foe, crews.kwok.pass, { straight: true, from: () => ({ x: O.x + 5.3, y: O.y + 1.25, z: O.z + KITCHEN.z0 + .6 }) });
    let on = false, over = false, cut = false; const local = (): { x: number; y: number; z: number } => { const p = game.hero.pos; return { x: p.x - O.x, y: p.y - O.y, z: p.z - O.z }; };
    const orders = new Orders((what, aloud) => { game.sound('bell', foe.pos); if (aloud) o.mmo.note({ type: 'say', text: what.map((w) => ORDERS[w].calls).join('  ') }); }, (what) => {
      const { from, to, takes } = ORDERS[what], h = local(), { fighter } = fight, mid = { x: O.x + (from + to) / 2, y: O.y + .5, z: game.hero.pos.z }; game.sound(what === 'plates' ? 'boots' : what === 'soup' ? 'splash' : 'wind_rush', mid);
      // (the last of his health it leaves him: it is Kwok who beats him, not a pan)
      const share = Math.min(takes * k, (fighter.hp - 2) / fighter.maxHp); if (share > 0 && touches(what, h, cold)) fighter.scathe(what, share, { x: h.x < (from + to) / 2 ? -1 : 1, y: 0, z: 0 }, KNOCK, 'stagger');
    });
    return {
      foe, wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); } }, begins() { on = true; },
      tick(dt) {
        if (over || !on) return; waits.tick(dt); if (!foe.alive || foe.yielded) { over = true; beaten(); return; } if (!fight.fighter.alive) return; const share = foe.hp / foe.maxHp; orders.tick(dt, share, local());
        if (!cut && share < .5) { cut = true; cuts(); game.sound('steel_snap', foe.pos); o.mmo.note({ type: 'say', text: 'A cable is cut. The house swings: strike when they stagger.' }); }
      },
      draw(dt) { view.draw(dt, over ? [] : orders.all); waits.draw(dt); }, end() { over = true; view.end(); waits.end(); },
    };
  },
});
