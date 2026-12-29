// Oi's two quiet turns and the meal use a shared view of Five. The ordinary
// neighbourhood book still owns the menus, saved steps and destination pins.
import type { Playing } from '../../../../pages/one/types';
import { M } from '../../../metrics';
import { weather } from '../../city/now';
import type { Offer, Running, Zone } from '../../open';
import { streetLife } from '../../street-life';
import { settle, take, turn, type Ticket, type Work } from '../work';
import { mount, Sight } from './beat';
import { breath, GAPS, meal, MEAL } from './orders';
import { axle, posts, racks, shades, stations, stops, type Site, type Station } from './places';

export function workAtFive(o: Zone): Running {
  const { visit, game, input, mmo } = o, { hero } = game;
  const life = streetLife(visit), gauge = new Sight(), detach = mount(visit, gauge);
  const now = () => visit.city.clock.now;
  const tell = (text: string) => mmo.note({ type: 'say', text });
  const beside = (site: Site) => hero.grounded && Math.abs(hero.pos.y - stops[site].y) < .56 && o.near(stops[site], 1.6);
  let active = true, key = '', next = 0, findBeltAt = 0, carrying = false, blown = false;
  let beltIndex = -1;

  function eligible(t: Ticket, site: Site): boolean {
    const q = life.read(t.id);
    return active && q?.step === t.step && !q.result && q.occurrence === t.occurrence && beside(site);
  }
  function finish(work: Work, t: Ticket, site: Site): void {
    if (!o.calm || !eligible(t, site)) return;
    const r = take(life, work, t, 0, now());
    if (!r?.changed) return;
    input.spends('interact');
    if (settle(life, work, kind => o.haul.gives(visit.earner.errand(kind), work.name, work.id)) &&
        mmo.followed === work.id) mmo.follows?.(null);
    tell(r.reply);
    game.sound('quest_step', stops[site]);
    o.soon();
    refresh();
  }

  function workByHand(work: Work, t: Ticket, site: Site): void {
    if (!o.calm || !eligible(t, site)) return;
    const screw = t.step === 'turn', index = shades.findIndex(s => s === site);
    let ready = false, tracing = false, time = 0, idle = 0, after = 0, done = false;
    const part = (): number => screw ? life.read(GAPS)?.progress ?? 0 : 0;
    const pulley = screw ? { x: axle.x, y: axle.y, z: axle.z + .321 }
      : index >= 0 ? { x: posts[index].x - .071, y: posts[index].y + 1.716, z: posts[index].z } : null;
    const shelf = work === meal ? racks[site as Station] : null;
    const aim = pulley ?? (shelf ? { x: shelf[0], y: stops[site].y + shelf[2], z: shelf[1] } : null);
    const move: Playing = {
      hands: 'none', use: () => null,
      // Keep the wrist within reach. The cord spans the distance to the machine.
      body() {
        const { pos, facing } = hero, tray = gauge.serving, hand = gauge.cord?.from;
        if (!aim || (!tray && !hand)) return null;
        const grip = (x: number) => ({ x: tray!.x + Math.cos(facing) * x, y: tray!.y + .19,
          z: tray!.z - Math.sin(facing) * x, curl: .82 });
        return { pos: { ...pos, y: pos.y - M.bodySkin }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true,
          mode: 'move', armed: false, lookAt: aim, contact: {
            weight: Math.min(1, time * 3), steady: .86,
            ...(tray ? { left: grip(.117), right: grip(-.117) } : { right: { ...hand!, curl: .84 } }),
          } };
      },
      get prompt() {
        const work = screw ? 'turn ' + (part() + 1) + ' of 2' : index < 0 ? 'hand over' : 'catch shade';
        const when = tracing ? 'measuring' : gauge.practice ? 'practice wheel' : index >= 0 ? 'on the stripe' : gauge.quiet ? 'gap now' : 'wait for hush';
        return { press: 'interact' as const, text: 'Hold to ' + work + ' · ' + when + ' · back to leave' };
      },
      tick(dt) {
        time += dt;
        const held = input.isHeld('interact');
        input.consume('interact');
        if (!held) { ready = true; tracing = false; }
        idle = ready && held ? 0 : idle + dt;
        if (idle >= 16 || !eligible(t, site) || o.fight.fighting || (time > .18 && input.move.y < -.68)) return 'done';
        if (aim) {
          if (screw) {
            aim.x = axle.x + (part() ? .244 : 0);
            aim.y = axle.y + (part() ? 0 : .244);
          }
          const p = hero.pos;
          const off = Math.atan2(aim.x - p.x, aim.z - p.z) - hero.facing;
          hero.facing += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 6);
          const sin = Math.sin(hero.facing), cos = Math.cos(hero.facing);
          if (shelf) {
            const u = Math.min(1, time * 1.8), reach = .478 * u, side = .391 * (1 - u);
            gauge.serving = { x: p.x + reach * sin - side * cos, y: p.y + .728 + .273 * u,
              z: p.z + reach * cos + side * sin };
          } else {
            const reach = held ? .365 + .047 * Math.sin(time * 5) : .5;
            gauge.cord = { from: { x: p.x + reach * sin - .194 * cos, y: p.y + (held ? 1.087 : 1.267),
              z: p.z + reach * cos + .194 * sin }, to: aim };
          }
        }
        if (!ready || !held || time < (shelf ? .71 : .32) || now() < after) return 'on';
        // Both edges matter. Letting go mid-shadow leaves the tool ready
        // to try again on the next blade, without consuming the reading.
        if (index >= 0) {
          if (gauge.shade(index) >= 0) { tracing = true; return 'on'; }
          if (!tracing) return 'on';
        } else if (!gauge.quiet) return 'on';
        if (screw && !part()) {
          life.advance(GAPS, t.occurrence, { step: t.step, progress: 1 });
          after = gauge.nextTurn;
          game.sound('lever', stops.hub);
          o.soon();
          return 'on';
        }
        done = true;
        return 'done';
      },
      stop() { gauge.serving = undefined; gauge.cord = undefined; input.letGo(); input.consume('interact', 9); },
    };
    o.plays(move, how => { if (how === 'done' && done) finish(work, t, site); });
  }

  function setDown(t: Ticket, site: Station): void {
    if (!o.calm || !eligible(t, site)) return;
    if (!life.advance(MEAL, t.occurrence, { step: 'rest-' + site, where: site, progress: 0, load: 'resting' })) return;
    input.spends('interact');
    game.sound('table_tap', stops[site]);
    tell('The lid sits flat. Leave the tray here as long as you like.');
    o.soon();
    refresh();
  }

  function refresh(): void {
    next = now() + .12;
    const gap = life.read(GAPS), tray = life.read(MEAL);
    const a = gap && !gap.result && breath.turns[gap.step]?.manual ? breath.turns[gap.step].at as Site : null;
    const b = tray?.step === 'carry' && !tray.result ? tray : null;
    carrying = !!b;
    if (!carrying) blown = false;
    const here = a && beside(a) ? a : null;
    // Both sides of a transfer own a fresh press. Otherwise a long touch
    // to pick the tray up immediately starts putting it down again.
    const shelf = tray && !tray.result && stations.find(s => (carrying || tray.step === 'rest-' + s) && beside(s));
    const hot = (b?.progress ?? 0) >= 2;
    const code = (here ?? '') + (shelf ? '/' + shelf + '/' + tray.occurrence + '/' + tray.step + '/' + hot : '');
    if (code === key) return;
    key = code;
    const offers: Offer[] = [];
    const make = (id: string, site: Site, word: string, press: () => void, hold?: number) =>
      offers.push({ id, word, at: stops[site], reach: 1.58, waits: 6, press, hold });
    if (here) {
      const t = turn(life, breath, now())!;
      make(GAPS + '/' + here, here, t.word, () => workByHand(breath, t, here));
    }
    if (shelf) {
      const t = turn(life, meal, now())!;
      const put = () => setDown(t, shelf);
      if (!carrying) {
        make(MEAL + '/lift', shelf, t.word, () => finish(meal, t, shelf), t.hold);
      } else if (shelf !== t.at || hot) {
        make(MEAL + '/' + shelf, shelf, hot ? 'Settle the loose lid' : 'Rest the tray', put, .36);
      } else {
        make(MEAL + '/serve', shelf, t.word, () => {
          if (!o.calm || !eligible(t, shelf) || (life.read(MEAL)?.progress ?? 0) >= 2) return;
          o.menu(shut => ({
            id: MEAL, title: meal.name, back: shut,
            rows: () => [{ text: 'The cover lifts a little in the wind. Wait for the hush or let it cool here.' },
              { act: t.acts[0].label, do() { shut(); workByHand(meal, t, shelf); } },
              { act: 'Rest the tray', do() { shut(); put(); } }, { act: 'Keep carrying', do: shut }],
          }));
        });
      }
    }
    o.offers(offers);
  }

  function carry(): void {
    const q = life.read(MEAL);
    if (!q || q.result || q.step !== 'carry' || !o.calm) return;
    const push = gauge.pull(life.read(GAPS)?.choice);
    if (push < .1) { blown = false; return; }
    // Only the open boards between the two receiving shelves catch the
    // crosswind. A job left in the book during a roof visit stays as it was.
    const { x, y, z } = hero.pos;
    if (Math.abs(y - stops.kitchen.y) > .8 || Math.abs(x - stops.kitchen.x) > 3.1 ||
        z < stops.three.z - 1.6 || z > stops.five.z + 1.6) return;
    if (blown || push < .34 || Math.hypot(hero.vel.x, hero.vel.z) < 1.2) return;
    blown = true;
    const previous = q.progress ?? 0;
    if (previous >= 2 || stations.some(s => beside(s))) return;
    if (life.advance(MEAL, q.occurrence, { step: q.step, progress: previous + 1 })) {
      game.sound('table_tap', hero.pos);
      tell(previous ? 'The lid is loose. Set down on any blue shelf, even at the end.' : 'A rattle. Walk between gusts or rest on a blue shelf.');
      o.soon();
    }
  }

  refresh();
  return {
    tick() {
      if (!active) return;
      const at = now(), { belts } = hero.catches;
      // Streaming can splice Five's belt out before the part retires.
      // Never sample a cached object after its wheel has gone.
      if (belts[beltIndex]?.id !== 'gust' && at >= findBeltAt) {
        beltIndex = belts.findIndex(b => b.id === 'gust');
        findBeltAt = at + 1;
      }
      const belt = belts[beltIndex];
      gauge.sample(at, belt?.id === 'gust' ? belt.speed ?? 0 : 0, weather()?.now ?? 0);
      if (carrying) carry();
      if (at >= next) refresh();
    },
    end() { active = false; detach(); o.offers([]); },
  };
}
