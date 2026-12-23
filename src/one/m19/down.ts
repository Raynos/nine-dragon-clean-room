// Mission 19, step 1, Downhill (missions/m16-m20.md, M19): the 6:10 with no power and no lights, off its brake in the shed, over the black valley, through the flats with
// their candles, and down the long bend inside the west cliff. Mrs Fong's men drop on to the roof there. It is too dark to see them, until the Rail King touches the
// brake: a squeal, then two seconds of sparks. The rules are the ride's own (src/rides/run.ts, a train without power), the place is mission 2's train (m2/train.ts).
import type { Beat, Extra, Game, Host, PlayedGame, Playing } from '../../../pages/one/types';
import { damp } from '../../core/rng';
import type { EdgeLight } from '../../rides/edge-light';
import { AIR } from '../../rides/scenery';
import { TrainGame } from '../m2/train';
import { LEVEL } from './hall';

export const DOWN = {
  ride: { line: { crossings: 1, power: false }, against: 'gang', level: LEVEL, seed: 'the last day, downhill' },
  /** the cold edge on whoever is there: in the dark, what the brake's sparks add to it, and the soft light from the side (as on the ride's own page, src/rides/page.ts) */ edge: 0.15, sparks: 0.33, soft: 0.15,
  /** the train stands at the gate so long before the next part (s) */ stands: 2.2,
} as const;
/** what of the train's own picture the dark needs otherwise than the evening does */
interface Drawn { glint: EdgeLight; train: { power: { value: number } } }
class Dark implements Extra {
  private edge = 0; constructor(private readonly game: TrainGame) { (game as unknown as Drawn).train.power.value = 0; }
  draw(dt: number): void { const { glint } = this.game as unknown as Drawn; this.edge = damp(this.edge, DOWN.edge + DOWN.sparks * this.game.run.brake.glow, 8, dt); glint.level.value = this.edge; glint.soft.value = DOWN.soft + DOWN.sparks * this.game.run.brake.glow; }
  stop(): void { (this.game as unknown as Drawn).train.power.value = 1; }
}
export async function darkTrain(host: Host): Promise<PlayedGame> {
  const g = await TrainGame.open(host, { id: 'downhill', ride: { ...DOWN.ride, line: { ...DOWN.ride.line } }, air: (at) => (at.sort !== 'rock' ? AIR.night : at.id === 'the gate' ? AIR.rock : AIR.black) }); g.extras.add(new Dark(g)); return g;
}
/** From the shed to the gate. Whoever still stands on the roof there has nothing more to do on it */
export const downhill: Beat = ({ game }: { game: Game }): Playing => {
  const g = game as unknown as TrainGame, { run } = g, fell = run.falls; let t = 0, ducked = 0; run.passing.on((e) => { if (e.type === 'ducked') ducked++; });
  return {
    get prompt() { return ducked < 3 && g.beam !== null ? { press: 'dodge' as const, text: 'Get down' } : null; },
    tick(dt) { if (run.falls > fell && run.black > 0.6) return 'lost'; if (!run.arrived) return 'on'; if (t === 0) for (const f of [...run.fight.foes]) if (f.alive) run.fight.remove(f); t += dt; return t > DOWN.stands ? 'done' : 'on'; },
    stop() { /* the place goes with the train */ },
  };
};
