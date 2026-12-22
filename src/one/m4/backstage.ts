// The fourth mission behind the stage: painted streets, a sandbag, and shields that walk him towards the lit cloth. The room's own things are src/kit/brought.ts.
import type { Beat, Playing } from '../../../pages/one/types';
import { CREW } from '../../foes/clips/crew';
import { Brought, Sandbag, Street } from '../../kit/brought';
import { LinesView } from '../../kit/lines-view';
import type { Vec } from '../../core/hook';
import { Party } from './fights';
import { WALK } from './places';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** two waves of three out of the cable stair: one shield in the first, one in the second, who comes last */
const WAVES = [[['baton', -1.4, 12.4], ['baton', -0.4, 14.6], ['shield', -2.4, 16]], [['baton', -0.6, 14.8], ['baton', -2.6, 15.4], ['shield', -1.6, 16.6]]] as const;
let made = 0;
export const backstage: Beat = ({ game }) => {
  const { fight, hero } = game; hero.umbrella = false; game.put('start');
  // (names of their own at every try: what he used up the last time hangs there again)
  const n = ++made, brought = new Brought(fight, [
    new Street({ id: `street ${n}`, at: V(-1.2, 0, 5), yaw: 0, half: 2.7, high: 4, cleat: V(-5.7, 1.9, 2.2) }),
    new Sandbag({ id: `bag ${n}`, bag: V(3.5, 5.2, 2), rope: V(4.7, 1.1, 0.5), hook: V(4.6, WALK + 1.6, -0.1), up: V(4.4, WALK, -2.2) }),
  ]), party = new Party(game); let wave = 0, quiet = 0, view: LinesView | null = null;
  const come = (): void => { for (const [i, [k, x, z]] of WAVES[wave].entries()) party.comes(k, V(x, 0, z), PI, k === 'baton' ? CREW[(wave * 2 + i) % CREW.length] : undefined); wave++; game.sound('boots', V(-1.6, 0, 17)); }; come();
  const playing: Playing = {
    tick(dt) {
      brought.tick(game.cam); party.tick(dt); if (fight.fighter.down) return 'lost'; const left = party.up.length;
      if (left <= 1 && wave < WAVES.length) come(); quiet = party.up.length ? 0 : quiet + dt; return quiet > 1.4 ? 'done' : 'on';
    },
    draw(dt) { view ??= new LinesView({ brought }, { hero, fight, place: fight.place }, game.scene); (view as unknown as { draw(dt: number, feet: Vec, eye: unknown): void }).draw(dt, hero.pos, game.camera); },
    get count() { return `${6 - party.up.length - (WAVES.length - wave) * 3} of 6`; },
    stop() { party.clear(); for (const t of brought.all) { fight.place.anchors.removeBuilding(t.id); const b = (t as unknown as { body?: Parameters<typeof fight.phys.movePlatform>[0] | null }).body; if (b) fight.phys.movePlatform(b, 0, -900, 0); } },
  };
  return Object.assign(playing, { party, brought });
};
