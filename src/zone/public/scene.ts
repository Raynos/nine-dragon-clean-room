// A stage is built once on entry. Its scan meshes, warm queue, bodies, light and cover all leave with it.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { river } from '../../districts/riverside/where';
import type { How } from '../big';
import { power } from '../city/now';
import type { Zone } from '../open';
import { Props } from '../stories/props';
import { Warm } from '../warm';
import { Crew } from './cast';
import { loadKit } from './load-kit';
import { brake, freightBrake } from './circuit';
import { Freight } from './freight';
import { awaitingHub } from './away';
import { brokenHub, cable, knot, market, over, point, quay, road, sites, type NewCause } from './sites';
import { FEEDS, type Work } from './work';
import * as art from './props';

const move = (p: Vec, x = 0, y = 0, z = 0): Vec => point(p.x + x, p.y + y, p.z + z);
const hand = 'held-lamp';
const barricades = [cable(179.5, -125.1), cable(183.8, -122.6), cable(191.5, -125.1)];
const shaft = point(140, 422.95, -111.8);
export class PublicScene {
  private readonly crew: Crew;
  private readonly props: Props;
  private readonly warm: Warm;
  private readonly groups: Record<string, Group> = {};
  private active = false;
  private state = '';
  private t = 0;
  private dark = false;
  private release?: () => void;
  private readonly freight?: Freight;
  constructor(private o: Zone, private id: NewCause, porters = false) {
    if (porters) this.freight = new Freight();
    this.props = new Props(o.game); this.crew = new Crew(o, id, porters);
    this.warm = new Warm(o.game.camera, g => this.props.makes(g));
  }
  async prepare(): Promise<void> {
    const { id, warm, groups } = this;
    const add = (name: string, draw: art.Draw, at: Vec, yaw = 0): Group => {
      const g = groups[name] = this.props.add(draw, at, yaw);
      g.name = 'street/' + id + '/' + name; warm.adds(g); return g;
    };
    const first = sites[id][0]!.at;
    if (id === 'blackout' || id === 'lamp-line') add(hand, art.lamp(true), first);
    switch (id) {
      case 'last-boat-up':
        for (let i = 0; i < 6; i++) {
          const z = -80 - 5 * i, place = quay(z, 5.4), r = river(z), turn = Math.atan2(r.wz, -r.wx);
          add('boat' + i, art.boat(i), place, turn);
          add('mast' + i, art.dockCrane, place, turn); add('line' + i, art.painter, place);
        }
        add('ladder', art.ladder, quay(-80, 8.1), -Math.PI / 2).scale.z = 3.3;
        add('wheel', art.wheel, quay(-93, 10.25), Math.PI / 2).position.y += 1;
        add('windlass', art.post(false), quay(-93, 10.45));
        add('cleat', art.post(false), quay(-82, 10.1));
        add('block', art.post(false), quay(-105, 10.1));
        add('register', art.register, quay(-82, 12.25)); break;
      case 'lamp-line':
        for (const [i, site] of sites[id].entries()) {
          const p = move(site.at, -0.48, -0.04);
          add('hot' + i, art.lamp(true), p); add('cold' + i, art.lamp(false), p);
          add('mark' + i, art.tick, move(site.at, 0.34, -0.043));
        }
        break;
      case 'the-knot':
        for (const [i, place] of sites[id].entries()) {
          const p = move(place.at, 0.57, -0.04);
          add('old' + i, art.post(false), p); add('new' + i, art.post(true), p);
          if (i < 3) {
            const next = sites[id][i+1]!.at, turn = Math.atan2(next.x - place.at.x, next.z - place.at.z);
            const len = Math.hypot(next.x - place.at.x, next.z - place.at.z) / 5;
            for (const bright of [false, true]) add((bright ? 'red' : 'flax') + i, art.line(bright), move(p, 0.05, 0.96), turn).scale.z = len;
          }
        }
        add('hooks', art.hooks, knot(-174.98, -110));
        add('beam', art.cover, knot(-174.7, -110.8)).rotation.x = 0.18;
        break;
      case 'payday':
        add('coats', art.coats(false), road(-132, 1.9), Math.PI / 2);
        add('sale', art.coats(true), road(-132, 1.9), Math.PI / 2);
        add('poster', art.tick, road(-132, -1.3));
        add('cage', over(this.o.visit,id) ? art.emptyCage : art.cage, cable(173, -125.46));
        add('line', s => {
          s.tube([[-14, 0, 0], [0, -0.31, 0], [14, 0, 0]], 0.035, { scan: 'plain', tint: [0.19, 0.12, 0.09] }, 6);
          for (const x of [-14, 14]) s.tube([[x, -3.55, 0], [x, 0.35, 0]], 0.081, { scan: 'plain', tint: [0.27, 0.15, 0.08] }, 8);
        }, move(cable(187.5), 0, 3.55, -1.65));
        barricades.forEach((p, i) => add('cover' + i, art.cover, p));
        break;
      case 'runaway':
        add('mast', art.mast, shaft); add('blades', art.blades(4), move(shaft, 0, 8.35, 1.2));
        add('flag', art.flag, move(shaft, 0, 14.75, 1.2));
        add('pennant', art.flag, move(shaft, 0.25, 2.1, 0.3)).scale.setScalar(0.46);
        add('hub', art.blades(1), brokenHub).rotation.x = Math.PI / 2;
        add('winch', art.wheel, point(136.45, 423.93, -115.6));
        add('winch-foot', art.post(false), point(136.45, 422.95, -115.81));
        add('coil', art.post(false), point(131.5, 330.12, -120.45));
        break;
      case 'blackout':
        if (this.freight) { this.freight.make(add); break; }
        FEEDS.forEach((p, i) => {
          add('off' + i, art.switchbox(i, false), p, -1.3);
          add('on' + i, art.switchbox(i, true), p, -1.3);
          add('pattern' + i, art.pattern(i), move(first, .53), -1.3);
        });
        for (const [i, p] of sites.blackout.entries()) {
          add('flare' + i, art.lamp(true), move(p.at, 0.53, 0.16));
          add('cold' + i, art.lamp(false), move(p.at, 0.53, 0.16));
          add('handle' + i, art.post(false), move(p.at, 0.53));
        }
        for (let i = 0; i < 7; i++) add('path' + i, art.lamp(true), market(-7 + i * 2.25, 3.45));
        add('wheel', art.wheel, move(market(3.6, -7.5), 0, 1), 1.23);
        add('meal', art.meal, market(-3.8, -7.25));
        add('cloth', s => s.box([-0.52, 0, -0.018], [0.52, 1.18, 0.018], { scan: 'plain', tint: [0.8, 0.78, 0.64] }), market(-4.3, -7.5, 2.2), 1.32);
        break;
    }
    const kit=id==='blackout'? loadKit(add,!!this.freight) : undefined;
    await this.crew.prepare(warm,groups[hand],kit);
  }
  get ready(): boolean { return this.warm.done; }
  private show(key: string, on = true): Group {
    const group = this.groups[key]!; group.visible = on; return group;
  }
  private hide(): void { for (const g of Object.values(this.groups)) g.visible = false; }
  private light(dark: boolean): void {
    if (this.id !== 'blackout' || dark === this.dark) return;
    this.dark = dark;
    if (this.freight) freightBrake(dark); else brake(dark);
    power(this.freight ? 'porters-row' : 'west-market', !dark, dark ? 2.8 : 1.5);
  }
  private cover(): void {
    if (this.id !== 'payday' || this.release) return;
    const { phys } = this.o.fight;
    const body = phys.addStatic(barricades.map(p => ({ ...p, y: p.y + 0.76, hx: 0.32, hy: 0.76, hz: 0.54 })));
    this.release = () => { phys.removeBody(body); this.release = undefined; };
  }
  activate(work: Work): void {
    this.warm.stop(); this.state = ''; this.t = 0; this.active = true; this.hide();
    this.crew.place(work.index); this.cover(); this.update(0, work);
  }
  update(dt: number, w: Work): void {
    this.t += dt;
    this.crew.move(w.index,dt);
    this.look(w, undefined, false, this.id === 'blackout');
  }
  private look(work: Work | undefined, how: How | undefined, fixed: boolean, cut: boolean): void {
    const { id, t } = this, live = !!work, n = work?.index ?? 0, win = how === 'won', missed = how === 'left';
    const on = (k: string, value = true) => this.show(k, value);
    switch (id) {
      case 'last-boat-up':
        on('cleat'); on('block'); on('windlass'); on('wheel').rotation.z = -(work?.wind ?? 0) * 1.55;
        for (let i = 0; i < 6; i++) {
          const risen = i < (work?.boats ?? 0), lifting = work?.mode === 'pull' && (n === 1 ? i === 0 : n === 3 ? i > 0 && i < 5 : i === 5);
          const height = lifting ? work!.wind / work!.haul : 0;
          // When a boat clears the quay its empty painter is all that remains here. Its next berth is at Coffin Row.
          const hull = on('boat' + i, (live && !risen) || (missed && !i));
          hull.position.y = missed ? 69.2 : 62.95 + (live && !i && !n ? 3.1 + Math.sin(t * 0.35) * 1.3 : height * 13.45);
          hull.rotation.z = Math.sin(t * 0.85 + i * 1.4) * (risen || win ? 0.025 : 0.04);
          on('mast' + i);
          const line = on('line' + i);
          line.position.y = hull.visible ? hull.position.y + 2.47 : 78.91;
          line.scale.y = 80.26 - line.position.y;
        }
        on('ladder', missed); on('register', fixed || win || how === 'lost'); break;
      case 'lamp-line':
        for (let i = 0; i < 7; i++) {
          const lit = win || (live && i < (n ? n - (work?.dark ?? 0) : 2));
          on('hot' + i, lit); on('cold' + i, !lit && !fixed && (missed || i < (live ? n : 4)));
          on('mark' + i, win || (how === 'lost' && i < 4) || (live && i < n));
        }
        break;
      case 'the-knot':
        for (let i = 0; i < 4; i++) {
          const tied = win || i < n;
          on('new' + i, tied); on('old' + i, !tied && (live || missed));
          if (i < 3) {
            on('red' + i, tied); on('flax' + i, !tied && (live || missed)).scale.y = missed ? 3 : 1.5 + Math.sin(t * 2) * 0.31;
          }
        }
        on('hooks', how === 'lost'); on('beam', missed).rotation.x = fixed ? 0 : 0.18; break;
      case 'payday': {
        const x = live && n === 2 ? 187.5 - 13.4 * Math.cos(Math.PI * (work?.swing ?? 0)) : n < 2 ? 174.1 : 194;
        const c = on('cage', live);
        c.position.x = x; c.position.y = (n === 3 ? 412.08 : 413.41 + 0.31 * Math.abs(x - 187.5) / 14);
        c.rotation.z = Math.sin(t * 1.3) * 0.055; on('line', live);
        on('coats', missed || live); on('sale', win || fixed); on('poster', how === 'lost');
        for (let i = 0; i < barricades.length; i++) on('cover' + i, live);
        break;
      }
      case 'runaway': {
        on('mast'); on('coil', live || fixed); on('winch'); on('winch-foot');
        const rotor = on('blades', live || win);
        rotor.rotation.z = live && n < 3 ? (n === 2 ? (work!.swing - 0.5) * Math.PI * 8 : t * 3) : 0;
        on('pennant', live || (fixed && how === 'lost')).rotation.z = work?.catchable && n === 2 ? -1.35 : 0.1 + Math.sin(t * 8) * 0.17;
        on('flag', win); on('hub', missed && !fixed && !awaitingHub(this.o.visit,id,how)); break;
      }
      case 'blackout':
        this.light(cut);
        if (this.freight) { this.freight.look(on, t, work, how, cut); break; }
        for (let i = 0; i < 3; i++) {
          on('pattern' + i, live && n === 0 && i === work?.shape);
          on('off' + i, live && (!n || i !== work?.shape)); on('on' + i, live && n > 0 && i === work?.shape);
        }
        for (let i = 0; i < 5; i++) {
          const lit = !cut || (live && (i < n || (t < 2.8 && i < 5 - t * 2)));
          on('handle' + i); on('flare' + i, lit).position.y = sites.blackout[i]!.at.y + 1.15;
          on('cold' + i, !lit).position.y = sites.blackout[i]!.at.y + 1.15;
        }
        for (let i = 0; i < 7; i++) on('path' + i, cut && (missed || i % 3 === 0));
        on('wheel').rotation.z = live && n >= 3 ? t * 0.69 : 0;
        on('meal', win); on('cloth', cut).rotation.x = Math.sin(t * 3) * 0.08;
        break;
    }
  }
  pause(): void { this.light(false); }
  finish(how: How, w: Work): void {
    this.active = false; this.release?.(); this.hide();
    if (this.id!=='blackout' || how==='won') this.crew.hide();
    this.look(undefined, how, false, this.id === 'blackout' && how !== 'won');
    if (this.id === 'blackout' && how === 'won') this.o.game.sound('blackout_up', w.stop.at);
  }
  private afterHours(): void {
    this.warm.stop();
    switch (this.id) {
      case 'last-boat-up':
        this.show('register'); this.show('cleat'); this.show('windlass');
        this.show('wheel').rotation.z = -.16*Math.sin(this.t*.8);
        break;
      case 'payday': {
        this.show('coats'); this.show('line');
        const cage = this.show('cage');
        cage.position.x = 194; cage.position.y = 412.08;
        cage.rotation.z = 0;
        break;
      }
      case 'runaway':
        this.show('coil'); this.show('winch'); this.show('winch-foot'); this.show('mast');
        break;
    }
  }
  rest(dt: number, how: How | undefined, repaired: boolean, cut: boolean, paused: boolean, late = false): void {
    if (this.active) return;
    this.t += dt;
    const key = [how, repaired, cut, paused, late].join('|');
    if (this.state !== key) {
      this.hide();
      if (!cut || paused || !how) this.crew.hide();
      this.state = key;
    }
    if (!how) { this.light(false); if (late && !paused) this.afterHours(); return; }
    this.warm.stop();
    this.look(undefined, how, repaired, cut && !paused);
    if (cut && !paused) {
      this.crew.move(0,dt,how==='lost');
    }
  }
  draw(): void { if (!this.warm.done) this.warm.draw(); }
  stop(): void { this.warm.stop(); this.light(false); this.release?.(); this.crew.stop(); this.props.stop(); }
}
