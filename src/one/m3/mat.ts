// The gap where the door was (missions/m01-m05.md, M3, 6): fourteen of them on the stair, Kang on the right half of it with his iron bar and Tao on the
// left one. Whoever wants in must be stopped. When both have stopped one together, the push goes down the whole stair. (A first version, on src/kit/stand.ts.)
import type { Beat, Playing } from '../../../pages/one/types';
import { Stand } from '../../kit/stand';
import { Moves } from '../../moves/moves';
import { Folk } from './folk';
import { groundAt } from './stair';

export const MAT = { all: 14, up: 5, every: 1.3, /** so many inside, and the show is over */ most: 3, /** Kang stops the next one so long after him (s) */ after: 0.45, /** what the push costs each of them (share), and how far down it goes (m) */ costs: 0.55, far: 7, /** his half of the gap, and Kang's (x) */ his: 0.55, kangs: -0.62 } as const;

/** Kang's half of it is shut, whatever they try */
class Two extends Stand {
  override gap(near: number): number | null { const s = super.gap(near); return s === null || s < 0 ? null : s; }
  override shut(side: number): boolean { return side < 0.05 || super.shut(side); }
}
export const mat: Beat = ({ game, fresh }) => {
  const { fight, hero } = game, folk = Folk.of(game); if (fresh) game.put('mat');
  fight.moves ??= new Moves(fight, { does: (id) => id === 'stop' });
  const kang = folk.put('kang', MAT.kangs, 0.12, 0, 0), stand = new Two(fight, { at: { x: 0, y: 0, z: 0.1 }, out: 0, wide: 1.1, inside: { x: 0, y: 0, z: -6 } });
  kang.looks = null;
  let sent = 0, next = 0.4, inside = 0, push = -1, quiet = 0, told = false;
  stand.onEvent((e) => {
    if (e.type === 'in') inside++;
    if (e.type === 'stopped') { game.sound('table_tap', hero.pos); if (push < 0) push = MAT.after; }
  });
  const here = () => fight.foes.filter((f) => f.open && f.alive);
  return {
    hands: 'all', /** (for a bot) */ stand, get count() { return `${sent - here().length - inside} of ${MAT.all}`; },
    tick(dt) {
      stand.tick(); const near = Math.hypot(hero.pos.x - kang.pos.x, hero.pos.z - kang.pos.z) < 2.2; if (!told && near) { told = true; game.cue('beside-kang'); }
      if ((next -= dt) <= 0 && sent < MAT.all && here().length < MAT.up) { const z = 8 + (sent % 3) * 0.8; stand.send('cleaver', Math.max(1, fight.fighter.level), { x: sent % 2 ? 1.1 : -1.1, y: groundAt(z) + 0.1, z }); sent++; next = MAT.every; }
      if (push >= 0 && (push -= dt) < 0) {
        folk.stops('kang'); game.sound('table_tap', kang.pos); game.sound('land_heavy', { x: 0, y: 0, z: 1.2 }); game.cam.shake(0.35);
        for (const f of here()) { const r = stand.rel(f.pos); if (r.out < -0.3 || r.out > MAT.far) continue; f.hit({ amount: Math.ceil(f.maxHp * MAT.costs), poise: 4, knock: 0, heavy: false, dx: 0, dz: 1 }); if (f.alive) f.hurl(0, 5.5, 3.2); }
      }
      if (fight.fighter.down || hero.dead || inside >= MAT.most) return 'lost';
      quiet = sent === MAT.all && !here().length ? quiet + dt : 0; return quiet > 1.2 ? 'done' : 'on';
    },
    stop() { stand.end(); for (const f of [...fight.foes]) if (f.alive && !f.gone) fight.remove(f); },
  } as Playing;
};
