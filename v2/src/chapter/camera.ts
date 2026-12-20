// For the new city a person on camera has exactly the same clothes, hair and
// position as a person on the street. The pose override lasts one drawn frame.
import { witnesses } from '../town/game';
import { Object3D } from 'three/webgpu';
import type { Hero } from '../hero/hero';
import type { Stage } from '../game/play';
import type { Game } from '../game/game';
import type { PersonId } from '../quests/people';
import type { SceneId } from '../quests/types';
import type { Vec } from '../core/hook';
import type { ActorPose } from '../scene/score';
import { scenePage, type ScenePage } from '../scene/page';
import { ScenePlayer, type SceneLens } from '../scene/player';
import { ARRIVAL, ARRIVAL_SPEECH, pointAtTowel, FILMS, LUNCH, SLEEVE, CHECK } from './direction';
import { EVICTION, MARKS, KNIFE, SHEET } from './ward-scenes';
import { Negative } from './negative';
import { EndingProps, endingHands } from './ending-hands';
import { orderHands } from './order-hands';
import { THE_WHEEL, broadcast, BROADCASTS } from './ending-scenes';
import { LAST_TUESDAY } from './order-scene';
import { WINDOW_SEAT, ON_THE_WIRE } from './hawk-scenes';
import { blueCoat } from './blue-coat';
import { NEGATIVE_CUT, SHUTTERS_CUT, UNDER_SCALES } from './pole-scenes';
import { handoff } from './stair-hands';
import { inspectionHands } from './inspection-hands';
import { DeliveryProps } from './delivery';

type Axis = readonly [number, number, number];
const touch = ({ x, y, z }: Vec, fingers: Axis, back: Axis, elbow?: Axis) =>
  ({ x, y, z, palm: { fingers, back }, elbow });

export class ChapterScenes {
  readonly player: ScenePlayer;
  readonly page: ScenePage;
  readonly props: DeliveryProps;
  readonly ending: EndingProps;
  private readonly print: Negative;
  warm: number | null = null;
  private id: SceneId | null = null;
  private focus = new Object3D();
  private intro: boolean;
  private waitingForTable = false;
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
    this.print = new Negative(s.scene);
    this.ending = new EndingProps(s.scene);
    this.props = new DeliveryProps(s.scene, courier);
    game.playScene = (id) => {
      if (!FILMS[id]) return false;
      if (!this.go(id)) game.sceneOver(id, false);
      return true;
    };
    if (!game.log.flag('shot')) {
      // On the phone we used to fetch and unpack the entire meal while
      // still at the title. Even at a sprint it is several blocks away.
      if (s.phone) {
        this.waitingForTable = true;
        if (this.intro) this.player.prime([ARRIVAL]);
        else this.prepareTable();
      } else this.player.prime(this.intro ? [ARRIVAL, LUNCH] : [LUNCH]);
    }
    else if (!game.log.flag('seven-debt')) this.player.prime([SLEEVE]);
    else if (!game.log.flag('fare-paid')) this.player.prime([CHECK]);
    else if (!game.log.flag('steps-open')) this.player.prime([NEGATIVE_CUT, SHUTTERS_CUT, UNDER_SCALES]);
    else if (!game.log.flag('ward-open')) this.player.prime([EVICTION, MARKS]);
    else if (!game.log.flag('vein-open')) this.player.prime([KNIFE, SHEET]);
    else if (!game.log.flag('hawk-answered')) this.player.prime([WINDOW_SEAT, ON_THE_WIRE]);
    else if (!game.log.flag('charge-fired')) this.player.prime([LAST_TUESDAY]);
    else if (!game.log.flag('order-broadcast')) this.player.prime([THE_WHEEL,...BROADCASTS]);
  }

  private prepareTable(): void {
    const p = this.s.hero.pos, table = LUNCH.origin!;
    if ((p.x-table.x)**2 + (p.z-table.z)**2 > 44**2) return;
    this.player.prime([LUNCH]);
    this.waitingForTable = false;
  }

  private go(id: SceneId): boolean {
    const scene = id === 'the-last-car' ? broadcast(this.game.log.flag('pursue-ma'), this.game.log.flag('hawk-spared')) : FILMS[id];
    if (!scene || this.player.play(scene, true)) return false;
    if (id === 'under-the-scales' || id === 'on-the-wire') this.game.fight.boss.hideVerdict(true);
    this.id = id;
    this.game.framed = true;
    this.game.hushStreet();
    return true;
  }

  tick(walking: boolean): void {
    const { game: g, player: p } = this;
    if (this.intro) {
      if (walking || g.time > 1 || g.box) this.intro = false;
      else if (g.time > .07 && this.go('arrival')) this.intro = false;
    }
    if (this.waitingForTable && !this.intro && !this.id) this.prepareTable();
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
      // Release decoded dialogue from the opening and the table once
      // played. Held barks and conversations have their own shelf owners.
      if (this.s.phone && (id === 'arrival' || id === 'the-table')) p.prime([]);
      if (id !== 'arrival') g.sceneOver(id, seen);
      if (seen) {
        const next: Partial<Record<SceneId, string[]>> = {
          'the-table': ['tenant','guard'], 'carriage-three': ['pole'], 'shutters-down': ['visor','tenant'],
          'the-key-bowl': ['mask'], 'operating-light': ['hawk'], 'the-wheel': ['tenant','boy'],
        };
        if (next[id]) this.s.town?.view.prepare(witnesses(next[id]!, g.hero.pos));
      }
      if (seen && id === 'the-table') p.prime([SLEEVE]);
      if (seen && id === 'seven-sleeve') p.prime([CHECK]);
      if (seen && id === 'carriage-three') p.prime([NEGATIVE_CUT, SHUTTERS_CUT, UNDER_SCALES]);
      if (seen && id === 'under-the-scales') p.prime([EVICTION, MARKS]);
      if (seen && id === 'wet-paint') p.prime([KNIFE, SHEET]);
      if (seen && id === 'last-tuesday') p.prime([THE_WHEEL,...BROADCASTS]);
      if (seen && id === 'on-the-wire') p.prime([LAST_TUESDAY]);
      if (seen && id === 'a-sheet-of-carbon') p.prime([WINDOW_SEAT, ON_THE_WIRE]);
      if (id === 'under-the-scales' || id === 'on-the-wire') g.fight.boss.hideVerdict(false);
    }
  }
  crown(_id: PersonId): null { return null; }
  lens(dt: number, aspect: number, k: number): SceneLens { return this.player.lens(dt, aspect, k); }

  draw(dt: number, k: number, _feet: Vec, _lens: SceneLens): (ActorPose & { talk: number }) | null {
    const p = this.player, g = this.game, run = p.main;
    const poses = g.chapter!.staged;
    this.ending.hide();
    if (run?.data.id !== 'the-negative') this.print.show();
    if (run) {
      const now = p.actors(k, this.s.sound.audio.latency);
      g.chapter!.staged = now;
      const t = run.t;
      if (run.data.id === 'the-wheel' || run.data.id === 'the-last-car') endingHands(t, run.score, now, this.ending, g.rides, k);
      if (run.data.id === 'arrival') now.get('shan')!.contact = pointAtTowel(t - run.score.lines[0].t);
      if (this.id) handoff(this.id, t, run.score, now);
      const speaker = run.score.lines.find((l) => t >= l.t - .1 && t <= l.end + .12)?.who;
      const actor = speaker && speaker !== 'courier' ? this.s.town?.view.actor(speaker) : this.courier;
      const aim = run.score.shots[run.score.shotAt(t)]?.frame[0];
      const o = run.data.origin;
      if (o && aim && typeof aim !== 'string' && !run.data.aboard) {
        // At a close insert the case, or the person listening, is often
        // nearer the camera than the actor speaking off screen.
        this.focus.position.set(o.x + aim[0], o.y + aim[1] - .63, o.z + aim[2]);
        this.s.lights?.focus(this.focus, .75);
      } else this.s.lights?.focus(actor?.group ?? null, 1.64);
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
            else if (shot > 1.86 && t < last + 1.18) a.low = true;
          }
        }
        const hand = t - run.score.lines.find((l) => l.id === 'qiao.hand')!.t;
        const pulse = t - run.score.lines.find((l) => l.id === 'shan.hold')!.t;
        const shan = now.get('shan')!, hero = now.get('courier')!;
        const point = (x: number, y: number, z: number) => ({ x: -27.15 + x, y: 250 + y, z: -58.2 + z });
        const weight = (...a: number[]) => Math.max(0, Math.min(1, ...a));

        if (shot < -.3) {
          if (hand > -1 && hand < 3) {
            const pass = weight(hand * .61);
            hero.contact = {
              right: touch(point(.184, .92, .202 - .113 * pass), [-.11, -.073, -1], [0, 1, -.09]),
              weight: weight((hand + 1) * 1.8, (2.02 - hand) * 1.88), lean: .81 + .22 * pass, tilt: -.27, bow: .08, curl: .13,
            };
          }
          // Bowl centre (-.451, .038), rim radius .12. Wrap one hand around each side.
          if (t < 2) {
            const lift = weight(Math.min(Math.abs(t - 1.17),Math.abs(t - 1.47)) * 9);
            shan.contact = {
              right: touch(point(-.626, .793+.067*lift, .238), [.89, -.35, .16], [.25, 1, 0]),
              weight: weight(t*1.96,(2-t)*3.42), curl:.65, lean:.22, bow:.07,
            };
          } else if (t < 8.5) shan.contact = {
            left: touch(point(-.483, .832, -.075), [1, -.04, -.28], [-.28, .1, -1]),
            right: touch(point(-.492, .837, .151), [1, -.08, .32], [-.32, .09, 1]),
            weight: weight((t - 2) * 1.3, (8.5 - t) * 1.4), lean: .31, bow: .08, curl: .48,
          };
        } else if (shot > 1.26) {
          const w = weight((shot - 1.96) * 1.74, last + 1.08 - t);
          hero.contact = {
            stance: point(-1.512, 0, 2.399),
            weight: w, left: touch(point(-1.79, .245, 1.836), [-.46, -.25, -1], [-.23, 1, .18]),
            right: touch(point(-1.60, .247, 1.812), [-.2, -.28, -1], [.1, 1, .14]),
            lean: .41, bow: -.27 + .047 * Math.cos(2.2 * t), tilt: -.49 + .17 * weight(t - last + 1.1), turn: .41, curl: .11,
          };
          const grip = weight((pulse + .18) * 1.79, (last - 9 - t) * .76);
          shan.contact = {
            weight: grip, right: touch(point(-1.552, .376, 1.917), [-.65, .12, -.78], [-.04, 1, .59], [1, -.94, 1]),
            turn: .24, tilt: .16, curl: .24 + .53 * weight((pulse - .17) * 2.3),
          };
        }
        this.props.stand(shot, hand, g.time);
      } else if (run.data.id === 'seven-sleeve') {
        const when = (name: string) => t - run.score.lines.find((l) => l.id === name)!.t;
        const sleeve = when('seven.coat'), ticket = when('seven.chit');
        const weight = (...a: number[]) => Math.max(0, Math.min(1, ...a));
        const reach = weight((when('seven.debt') + .49) * 1.6, (1.27 - sleeve) * 1.7);
        const hero = now.get('courier')!, seven = now.get('seven')!;
        this.props.carry(true, g.time, sleeve > -.1);
        const ends = this.props.handoff(ticket);
        const point = (x: number, y: number, z: number) => ({ x: -75.5 + x, y: 250 + y, z: -31.4 + z });
        if (reach) {
          const cover = weight((sleeve + .58) * 1.24);
          hero.contact = { left: touch(point(.111, 1.146, .522), [.47, -.26, -1], [.65, .72, .13]),
            weight: reach, lean: .31, curl: .38 };
          // Seven supports the palm from underneath, then draws the sleeve over the mark.
          seven.contact = {
            right: touch(point(.096, 1.104, .509), [.47, .16, 1], [.1, -1, .11]),
            left: touch(point(.151 + .06 * cover, 1.21 + .036 * cover, .555 + .095 * cover), [-.08, .06, 1], [.94, .29, .11]),
            weight: reach, lean: .38 + .18 * cover, bow: .09, curl: .41,
          };
        } else if (ticket > -1.18 && ticket < 3.62) {
          const give = weight((ticket + 1.18) * 1.84, (1.97 - ticket) * 2.17);
          const take = weight((ticket + .39) * 1.77, (3.62 - ticket) * 1.93);
          if (give) {
            // Seven steadies the top corner during the lift. Her thumb lets
            // go first, once she can feel the Courier holding the far edge.
            const ease = weight((ticket - .36) * 1.47);
            const release = ease * ease * (3 - 2 * ease);
            const { x, y, z } = ends.corner;
            const guide = { x: x + .24 * release, y: y + .08 * release - .117 * release * release, z: z - .18 * release };
            seven.contact = {
              right: { ...touch(ends.seven, [-.12, .21, 1], [-.86, .39, .1]), pinch: true },
              left: { ...touch(guide, [-.58, -.38, .74], [.78, .19, .51], [1, -.39, .12]), pinch: true },
              weight: give, lean: .38 - .22 * release, curl: .78 - .37 * release,
            };
          }
          if (take) hero.contact = { right: { ...touch(ends.courier, [-.35, -.2, -1], [.78, -.57, -.1]), pinch: true },
            weight: take, lean: .655 + .087 * weight(ticket - 1.57), bow: .07, curl: .9 };
        }
      } else {
        const order = run.data.id === 'last-tuesday';
        if (order) orderHands(t, run.score, now);
        const unsealed = order ? t > run.score.lines.find(l => l.id === 'ling.seal')!.t - .19 : g.log.flag('charge-fired');
        this.props.carry(g.log.flag('shot'), g.time, !order && g.log.flag('seven-debt') && !unsealed, unsealed);
        if (order && t < run.score.lines.find(l => l.id === 'ling.order')!.t + .43) {
          this.props.unfold(t - run.score.lines.find(l => l.id === 'ling.seal')!.t);
        }
        if (run.data.id === 'the-negative') {
          const when = (id: string) => t - run.score.lines.find(l => l.id === id)!.t;
          const left = when('ling.left'), proof = when('ling.photo');
          const grips = this.print.show(proof, left);
          const weight = Math.max(0, Math.min(1, (proof + .31) * 3.4, (9.8 - proof) * 2.3));
          const bind = Math.max(0, Math.min(1, (2.67 - left) * 2.18));
          const ling = now.get('ling')!, hero = now.get('courier')!;
          const point = (x: number, y: number, z: number) => ({ x: -15+x, y: 248+y, z: 51+z });
          if (bind) {
            ling.contact = {
              weight: bind, lean: .14, curl: .34,
              left: touch(point(.065, 1.024, .473), [.05, -.29, 1], [.84, .54, .03]),
              right: touch(point(-.025, 1.024, .473), [-.05, -.29, 1], [-.84, .54, .03]),
            };
            hero.contact = { weight: bind, right: touch(grips.tool, [.12, -1, -.1], [.96, .22, -.17]),
              lean: .34, bow: .16, curl: .89 + .09 * Math.max(0, 1 - Math.abs(left - 1.68) * 4) };
          } else if (weight) {
            ling.contact = { weight, left: { ...touch(grips.ling, [.28, .24, 1], [.95, .16, -.2]), pinch: true },
              right: point(-.45, .83, .32), turn: .09, lean: .28, curl: .81 };
            hero.contact = { weight, right: { ...touch(grips.courier, [-.17, -.12, -1], [.95, .28, -.14]), pinch: true },
              left: point(-.15, .91, .98), lean: .16, curl: .83 };
          }
        }
        if (run.data.id === 'on-the-wire') blueCoat(t, run.score, now);
        if (run.data.id === 'under-the-scales') {
          const pole = now.get('pole')!;
          if (t < .93) pole.low = true;
          else pole.contact = { weight: Math.min(1, (t - .93) * 2), bow: .18, curl: .34 };
        }
        if (run.data.id === 'carriage-three') inspectionHands(t,run.score,now,g.rides,k);
      }
      this.page.draw(dt);
      return now.get(run.score.hero) ?? null;
    }
    if (poses.size) poses.clear();
    this.props.carry(g.log.flag('shot'), g.time, g.log.flag('seven-debt') && !g.log.flag('charge-fired'), g.log.flag('charge-fired'));
    this.page.draw(dt);
    return null;
  }
}
