// For the new city a person on camera has exactly the same clothes, hair and
// position as a person on the street. The pose override lasts one drawn frame.
import type { Hero } from '../hero/hero';
import type { Stage } from '../game/play';
import type { Game } from '../game/game';
import type { PersonId } from '../quests/people';
import type { SceneId } from '../quests/types';
import type { Vec } from '../core/hook';
import type { ActorPose } from '../scene/score';
import { scenePage, type ScenePage } from '../scene/page';
import { ScenePlayer, type SceneLens } from '../scene/player';
import { ARRIVAL, ARRIVAL_SPEECH, FILMS, LUNCH } from './direction';
import { DeliveryProps } from './delivery';

export class ChapterScenes {
  readonly player: ScenePlayer;
  readonly page: ScenePage;
  readonly props: DeliveryProps;
  warm: number | null = null;
  private id: SceneId | null = null;
  private intro: boolean;
  constructor(private s: Stage, private game: Game, private courier: Hero) {
    const { hero, cam, sound, rides, place, begin } = s;
    this.intro = !begin.back && !begin.test && s.q.get('intro') !== '0';
    this.player = new ScenePlayer({
      hero, cam, phys: place.phys, rides, shelf: sound.shelf,
      stage: {
        do: () => {}, get: () => 0, set: () => {},
        sound: (id, p) => sound.audio.play(id, p && { pos: p }), mood: () => sound.audio.currentMood,
        music: (mood, n) => { sound.audio.setMood(mood); if (n !== undefined) sound.audio.setIntensity(n); },
      },
    });
    this.page = scenePage(this.player);
    this.props = new DeliveryProps(s.scene, courier);
    game.playScene = (id) => {
      if (!FILMS[id]) return false;
      if (!this.go(id)) game.sceneOver(id, false);
      return true;
    };
    if (!game.log.flag('shot')) this.player.prime(this.intro ? [ARRIVAL, LUNCH] : [LUNCH]);
  }

  private go(id: SceneId): boolean {
    const scene = FILMS[id];
    if (!scene || this.player.play(scene, true)) return false;
    this.id = id;
    this.game.framed = true;
    this.game.hushPartner();
    return true;
  }

  tick(walking: boolean): void {
    const { game: g, player: p } = this;
    if (this.intro) {
      if (walking || g.time > 1 || g.box) this.intro = false;
      else if (g.time > .07 && this.go('arrival')) this.intro = false;
    }
    if (walking && this.id === 'arrival' && p.main) {
      // Walking cancels the reveal on the first input. When the conversation
      // hasn't started, let it happen naturally beside the moving player.
      const early = p.time < 7;
      p.stop('skip');
      if (early) for (const line of ARRIVAL_SPEECH) g.bark(line);
    }
    p.tick({ danger: g.fight.fighting, dead: g.fight.fighter.down });
    if (this.id && !p.main) {
      const seen = p.last?.why === 'end' || p.last?.why === 'skip', id = this.id;
      g.framed = false;
      g.chapter!.staged.clear();
      this.s.lights?.focus(null);
      this.id = null;
      if (id !== 'arrival') g.sceneOver(id, seen);
    }
  }
  crown(_id: PersonId): null { return null; }
  lens(dt: number, aspect: number, k: number): SceneLens { return this.player.lens(dt, aspect, k); }

  draw(dt: number, k: number, _feet: Vec, _lens: SceneLens): (ActorPose & { talk: number }) | null {
    const p = this.player, g = this.game, run = p.main;
    const poses = g.chapter!.staged;
    if (run) {
      const now = p.actors(k, this.s.sound.audio.latency);
      g.chapter!.staged = now;
      const t = run.t;
      const speaker = run.score.lines.find((l) => t >= l.t - .1 && t <= l.end + .12)?.who;
      const actor = speaker && speaker !== 'courier' ? this.s.town?.view.actor(speaker) : this.courier;
      this.s.lights?.focus(actor?.group ?? null, run.data.id === 'the-table' ? 1.12 : 1.64);
      if (run.data.id === 'the-table') {
        const shot = t - run.score.lines.find((l) => l.id === 'shan.down')!.t;
        const last = run.score.lines.at(-1)!.end;
        for (const [who, a] of now) {
          if (who === 'qiao') {
            if (shot < -.14) a.seat = .5;
            else a.down = { t: shot + .14, way: 'back' };
          } else if (who === 'shan') {
            if (shot < -.68) a.seat = .5;
            else if (shot > .59) a.down = { t: shot - .59, way: 'back' };
          } else if (who === 'courier') {
            if (shot < -.04) a.seat = .5;
            else if (shot > .54 && t < last + 1.18) a.low = true;
          }
        }
        this.props.stand(shot, t - run.score.lines.find((l) => l.id === 'qiao.hand')!.t, g.time);
      }
      this.page.draw(dt);
      return now.get(run.score.hero) ?? null;
    }
    if (poses.size) poses.clear();
    this.props.carry(g.log.flag('shot'), g.time);
    this.page.draw(dt);
    return null;
  }
}
