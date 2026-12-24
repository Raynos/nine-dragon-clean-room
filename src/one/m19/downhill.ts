// Mission 19, step 1, "Downhill" (missions/m16-m20.md, M19), in the city: the 6:10 with no power and no lamp, off its brake at the eastern cliff, rolls over the whole city to
// the western one. Mrs Fong's men come over the roofs. The Rail King brakes for Tao: a squeal, and for as long as the sparks fly none of them stands firm. In the script it is so
// dark that only the sparks show them; the city's sky has an hour of its own, so here one hears it, and sees them stagger, by day too.
//
// The train is mission 2's (../m2/line.ts), its brake the ride's (src/rides/run.ts).
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { AHEAD, TRACK } from '../../rides/city-train';
import { BRAKE, Brake } from '../../rides/run';
import { comesTo } from '../../zone/city/now';
import type { Tools } from '../../zone/stories/story';
import { SixTen } from '../m2/line';
import type { Goes } from '../plain';
import { LEVEL } from './hall';

export const DOWN19 = {
  /** the middle of the train as it stands there, whole in the open behind the platform; his car, of nine from the west */ from: 128, car: 4, /** m/s: it rolls, and while he brakes */ rolls: 5.2, brakes: 3,
  /** they come in twos, the next pair so long after the last one lies (s): over the roof before his, and over the one behind */ pairs: [['knives', 'knives'], ['dashsword', 'knives'], ['spear', 'dashsword']] as const, next: 1.6, hp: 1.35, poise: 3,
  /** from the first of them on he brakes so often (s), and never sooner after the last sparks than his brake lets him */ every: 5.5, /** how loud it rolls */ loud: 0.5, /** and so long he looks out over the city when the last one lies (s) */ ends: 2.4,
} as const;

export class Downhill {
  six: SixTen | null = null; private made: Promise<void> | null = null; private extra: Extra | null = null;
  constructor(private readonly t: Tools) {}
  private get game(): Game { return this.t.o.game; }
  /** it takes the place of the one at the platform */
  readies(): Promise<void> {
    return (this.made ??= (async () => { const six = (this.six = new SixTen(this.game, true)); this.game.extras.add((this.extra = { draw: (dt) => { six.draw(dt); this.rolls(six); }, stop: () => undefined })); six.dead(true); await six.readies(); })());
  }
  private rolls({ train }: SixTen): void { this.t.o.audio?.loop('monorail', DOWN19.loud * Math.min(1, train.v / 2.5), 0.55 + 0.05 * train.v); }
  /** he is on its roof, and the city is round him */
  async begins(): Promise<SixTen> {
    await comesTo({ x: DOWN19.from + AHEAD - DOWN19.car * 14, y: TRACK.y, z: TRACK.z }); await this.readies(); const six = this.six!; six.on(true); six.train.stands(DOWN19.from); six.put(DOWN19.car, 0, 0); return six;
  }
  ends(): void { const { six, extra } = this; if (six) this.t.o.audio?.loop('monorail', 0, 1); if (extra) this.game.extras.delete(extra); six?.stop(); this.six = this.made = this.extra = null; }
}

/** over the city, from cliff to cliff. Whoever still stands on the roof at the other end has nothing more to do there */
export const downhill = (ride: Downhill): Beat => ({ game }) => {
  const six = ride.six!, { fight } = game, brake = new Brake(), men: Foe[] = [], lies = new Set<Foe>(), { pairs } = DOWN19; let wave = 0, wait = 2.2, since = 0, over = -1, pulled = false;
  const comes = (): void => { for (const [i, kind] of pairs[wave]!.entries()) { const at = Math.max(0, Math.min(7, (six.train.ride.aboard ?? DOWN19.car) + (i ? 1 : -1))), f = fight.spawn('cleaver_boy', LEVEL, six.point(at, i ? 0.5 : -0.5, i ? -3 : 3), { nav: six.roofs, facing: i ? -Math.PI / 2 : Math.PI / 2, committed: true, own: { ...OWN[kind]!, hp: DOWN19.hp, poise: DOWN19.poise } }); f.wake(); men.push(f); } wave++; };
  const up = (): Foe[] => men.filter((f) => f.alive && !f.gone), playing: Goes = {
    get count() { return `${lies.size} of ${pairs.length * 2}`; },
    tick(dt) {
      if (fight.fighter.down || game.hero.dead) return 'lost'; for (const f of men) if (!f.alive || f.gone) lies.add(f); const stands = up();
      brake.tick(); since += dt; if (stands.length && since > DOWN19.every && !brake.on) { brake.pull(); if (brake.on) { since = 0; pulled = false; game.sound('squeal', game.hero.pos); } }
      if (brake.on && !pulled && brake.t > BRAKE.squeal) { pulled = true; for (const f of stands) f.reel(BRAKE.sparks, false); } six.glow = brake.glow; six.goes('west', brake.on ? DOWN19.brakes : DOWN19.rolls);
      if (over < 0 && !stands.length && (wait -= dt) <= 0) { if (wave < pairs.length) { comes(); wait = DOWN19.next; since = DOWN19.every - 2.5; } else over = 0; }
      if (over < 0 && six.train.left < 0.05 && six.train.v < 0.05) { for (const f of stands) fight.remove(f); over = 0; } if (over >= 0) over += dt; return over > DOWN19.ends ? 'done' : 'on';
    },
    skip() { if (over >= 0) over = DOWN19.ends; }, stop() { six.glow = 0; for (const f of men) if (f.alive && !f.gone && fight.foes.includes(f)) fight.remove(f); },
  };
  return playing;
};
