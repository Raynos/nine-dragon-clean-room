// The tailor: other cloth for his coat, seen on his own body at once. What he has on is kept, and is on him again when the page opens.
import type { Playing } from '../../../pages/one/types';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { shot } from '../../one/standing';
import { serves } from '../aside/aside';
import type { Part, Zone } from '../open';
import { clothesOf, dye, tailor } from '../shops/clothes';
import { counter, faces, ours, plain, type Keeper } from '../shops/stand';

const TAILOR: Keeper = { id: 'tailor', name: 'Tailor', word: 'Clothes', head: 'roofer', speaks: 'tailor', reach: 2.9, role: { seed: 1361, params: { height: 1.66, build: -0.2, muscle: 0, sex: 0, age: 66, skin: 0.4 }, outfit: plain([0.05, 0.06, 0.09], { towel: { col: [0.55, 0.5, 0.38], stripe: [0.05, 0.16, 0.2] } }) } };

/** s: he turns once round to the lens and looks down at himself */
const LASTS = 3.4, TURN = Math.PI * 1.5;
function looks({ game }: Zone): Playing {
  const p = { ...game.hero.pos }, from = game.hero.facing; let t = 0;
  // (from the open side of the counter: behind him as he came)
  const out = { x: -Math.sin(from), z: -Math.cos(from) }, mid = { x: p.x, y: p.y + 0.98, z: p.z };
  return {
    hands: 'none', skip() { t = LASTS; }, tick(dt) { t += dt; return t < LASTS ? 'on' : 'done'; }, stop() { game.hero.facing = from; },
    body(): HeroState { const k = Math.min(1, t / (LASTS - 0.9)), turn = k * k * (3 - 2 * k); return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: from - Math.PI / 2 + TURN * turn, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, lookAt: null }; },
    lens: () => shot({ x: p.x + out.x * 2.9, y: p.y + 1.35, z: p.z + out.z * 2.9 }, mid, 40, game.camera.aspect),
  };
}

export default {
  id: 'clothes', beside: true,
  begin(o) {
    const { visit, mmo, game } = o, on = clothesOf(visit), c = counter(o, TAILOR.id, ours(o, TAILOR.id, TAILOR)); let seen = false; dye(game.him, on.on);
    if (!c) return;
    o.marks([{ id: TAILOR.id, kind: 'shop', at: c.at, name: TAILOR.name }]);
    o.offers([{ id: TAILOR.id, at: c.at, reach: c.reach, word: TAILOR.word, press() { const who = c.stand?.k.speaks ?? c.by; faces(o, c.by); serves(o, TAILOR.id, 'hello', who); mmo.shop = tailor({ id: TAILOR.id, name: TAILOR.name, word: 'New cloth for your coat. Yours for good' }, visit, () => { dye(game.him, on.on); seen = true; mmo.shop = null; serves(o, TAILOR.id, 'thanks', who); o.soon(); }); } }]);
    return { tick(dt) { c.stand?.tick(dt); if (seen && o.plays(looks(o))) seen = false; }, draw(dt) { c.stand?.draw(dt); }, end() { c.stand?.end(); } };
  },
} satisfies Part;
