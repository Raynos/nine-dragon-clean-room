// The last uniform on the roof is the one from the aisle. The cabin
// stays in the car, so he wears his face on the roof's own cached body.
import { Vector3 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { smooth } from '../../core/rng';
import type { FacePose } from '../../hero/anim/face';
import type { Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { Workwear } from '../../look/light/workwear';
import { Speaking } from '../../one/speaking';
import { headed } from '../../one/standing';
import { Wire } from '../../one/wire';
import { carryPail } from './bail';
import { bucketIn, lidOf } from './crew';

const actors = new WeakMap<Hero, FirstWeek>();

export function firstWeek(body: Hero): FirstWeek {
  let part = actors.get(body);
  if (!part) actors.set(body, part = new FirstWeek(body));
  return part;
}

class FirstWeek {
  readonly ready: Promise<void>;
  private game?: Game;
  private replyCue = '';
  private time = 0;
  private answer = 0;
  private readonly eyes = new Vector3();
  private readonly hand = new Vector3();
  private readonly lip = new Vector3();
  private speech = new Speaking();
  private wire = new Wire();
  private readonly kit;
  private readonly pail;
  private readonly carry;
  private readonly rest;

  constructor(private readonly body: Hero) {
    this.pail = bucketIn(body);
    this.carry = carryPail(body, this.pail);
    this.rest = body.sockets.gripR.rotation.z;
    this.kit = new Workwear(body, lidOf(body)!.children[0], 32);
    const draw = body.update.bind(body);
    body.update = (dt, st = null) => {
      if (!st || !this.game) { draw(dt, st); return; }
      const { face, gaze, speak } = st;
      this.time += dt;
      this.look(dt, st, this.game);
      draw(dt, st);
      st.face = face; st.gaze = gaze; st.speak = speak;
      this.hold(dt, this.game);
    };
    this.ready = typeof document === 'undefined' ? Promise.resolve() : headed(body, 'ho', false, false);
  }

  enter(game: Game, replyCue: string) {
    this.replyCue = replyCue;
    if (this.game) { this.wire = new Wire(); this.speech = new Speaking(); }
    this.kit.duty(game.scene);
    this.game = game; this.time = this.answer = 0;
  }

  private look(dt: number, st: HeroState, game: Game) {
    const says = game.saying === this.replyCue;
    if (st.action || st.down || st.mode !== 'move') return;
    const reply = this.speech.progress;
    // With "I can't" he checks the gap by his feet. It takes a beat
    // before he can meet Tao's eye again and finish the sentence.
    const doubt = says ? smooth(.06, .18, reply) * smooth(.47, .33, reply) : 0;
    const at = st.lookAt;
    if (at) {
      this.eyes.set(at.x, at.y, at.z);
      const distance = Math.hypot(at.x - st.pos.x, at.z - st.pos.z);
      this.eyes.y -= doubt * .48 * distance;
      this.eyes.x += doubt * .21 * distance;
      st.gaze = this.eyes;
    }
    const breath = Math.sin(this.time * 4.7);
    if (says) this.answer = Math.min(1, this.answer + dt * 3);
    const worry = this.answer;
    const feel: FacePose = {
      browSad: .32 + .39 * worry, browUpR: .14 + .19 * doubt,
      wideEyes: .23 + .12 * worry - .17 * doubt, frown: .13 + .21 * doubt,
    };
    if (says) {
      st.speak = 1;
      st.face = this.speech.face(game.scene, dt, feel);
    } else {
      feel.jaw = .072 + .047 * breath;
      feel.press = .17 * Math.max(0, -breath);
      st.face = feel;
    }
  }

  private hold(dt: number, game: Game) {
    const t = this.time, grip = this.body.sockets.gripR;
    const shake = Math.sin(t * 41) * .045 + Math.sin(t * 27) * .03;
    grip.rotation.z = this.rest + shake * (.86 + this.answer * .36);
    this.kit.outside(dt, game.scene);
    this.carry(dt);
    this.hand.setFromMatrixPosition(this.pail.matrixWorld);
    this.lip.set(0, -.175 * this.body.body.s, 0).applyMatrix4(this.pail.matrixWorld);
    const id = this.wire.step(dt, this.hand, this.lip, this.pail.userData.strike);
    if (id) game.sound(id, id === 'pail-wire' ? this.hand : this.lip);
  }
}
