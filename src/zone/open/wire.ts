import cityHours from '../../../story/city-hours.json';
// The city-wide Wire has one listener, one pin and at most one request. As with a district's
// actual residents, the near walkers belong to the crowd. The scheduler keeps no distant body.
import { keyName } from '../../core/keys';
import type { Page } from '../../menu/data';
import { settings } from '../../ui/settings';
import { whose } from '../city/district';
import { stands, weather } from '../city/now';
import type { Offer, Part, Zone } from '../open';
import { HANDLES, type Handle } from '../parts/wire';
import { street } from '../people';
import { atCounter, counters, type Counter, Receiver } from '../wire/counter';
import { landmark, markOf, type Turn } from '../wire/guide';
import { Kit } from '../wire/kit';
import { atWork, Line } from '../wire/line';
import { type Desk, personPage, wirePage } from '../wire/panel';
import { floorsOf } from '../wire/path';
import { callsWith, connectWire, wireKey } from '../wire/pause';
import { regulars } from '../wire/regulars';
import { gap } from '../wire/routes';
import { closed, duty, type Duty } from '../wire/shift';
import { belowRace, returnWay, sail } from '../wire/wind';
import { Walker } from '../wire/walker';
import { sits } from './seats';

const shown = 44, gone = 53, refresh = .8;
export default {
  id:'wire', places:['city'],
  begin(o) {
    if (o.inside) return;
    const { game, visit, mmo, input } = o, { hero, scene } = game;
    const floor = floorsOf(o.fight.nav), line = new Line(visit,floor,() => o.soon());
    const actors = new Map<Handle,Walker>(), sets = counters(), receiver = new Receiver();
    let district = '', nearSet: Counter | undefined, kit: Kit | undefined, seat = false;
    let rescue = false;
    let next = 0, shownPin: Turn | undefined, wet = false, host = '', signal = '', live = true;
    const blank = () => !live || closed(visit,district) || closed(visit,mmo.area?.id ?? '')
      || visit.quests.on(cityHours.boarding) || !!o.film || o.fight.fighter.down;
    const available = () => !blank() && o.calm && !game.line && !game.saying && !hero.dead;
    const present = (id: Handle) => {
      const d = duty(visit,id,wet), actor = actors.get(id);
      // Finish a visible ordinary leg before moving a whole shift between two streets.
      return actor && d && !actor.work.event && !d.event && line.caller !== id ? actor.work : d;
    };
    const contacts = (): Duty[] => {
      const here: Duty[] = [];
      for (const id of HANDLES) {
        const d = present(id);
        if (!d || closed(visit,d.district)) continue;
        if (id === line.caller || actors.has(id) || d.district === district || line.file.met[id]
          || (id === 'long-step' || id === 'tin-cup') || (d.event && visit.earner.person.level >= d.event.level)) here.push(d);
      }
      const order = (d: Duty) => d.id === line.caller ? 0 : d.event && d.district === district ? 1 : d.district === district ? 2 : d.event ? 3 : 4;
      return here.sort((a,b) => order(a)-order(b));
    };
    const desk = (shut?: () => void): Desk => {
      const code = wireKey(settings.keys);
      return { line, hero:hero.pos, yaw:game.cam.yaw, actor:id => actors.get(id), contacts, shut,
        keep:() => o.soon(), shortcut: code ? keyName(code) : undefined };
    };
    const page = (shut?: () => void, where?: string): Page => wirePage(desk(shut),where);
    const unplug = connectWire({ available, keys: () => settings.keys, open: () => page() });
    const call = (e: KeyboardEvent) => {
      if (input.blocked || !callsWith(e,settings.keys) || document.hidden || !available()) return;
      e.preventDefault(); o.menu(shut => page(shut));
    };
    if (typeof window !== 'undefined') window.addEventListener('keydown',call);

    function update(id: Handle, d: Duty | null): void {
      const old = actors.get(id), near = old && gap(old.live.pos,hero.pos) < gone;
      const canShow = d && stands(d.district) && gap(d.meeting.at,hero.pos) < (old ? gone : shown);
      if (old && (old.work.key !== d?.key || !canShow)) {
        if (near && d && !old.work.event && !d.event && line.caller !== id && stands(old.on)) return;
        if (line.caller === id) line.lift();
        old.end(); actors.delete(id);
      }
      if (!canShow || !d || actors.has(id) || blank()) return;
      const from = old && near && old.on === d.district && gap(old.live.pos,d.meeting.at)<34
        && Math.abs(old.live.pos.y-d.meeting.at.y)<6 ? old.live.pos : undefined;
      const walker = Walker.make(floor,d,o.clock.now,from);
      if (!walker) return;
      walker.show(scene); actors.set(id,walker);
    }
    function scan(): void {
      next = refresh;
      district = whose(hero.pos,district)?.id ?? '';
      wet = (weather()?.now ?? 0) > .25;
      nearSet = sets.find(site => site.district === district && gap(hero.pos,site.foot) < 30);
      receiver.attach(scene,nearSet);
      for (const id of HANDLES) update(id,duty(visit,id,wet));
    }
    function showKit(d: Duty | null, dt: number, open: boolean): void {
      if (seat) return;
      const act = line.request;
      const key = d && open && act?.kind === 'round' && !d.event && actors.has(d.id) ? d.key : '';
      if (key !== host) {
        kit?.end(); kit = undefined; host = key;
        if (key && d) kit = new Kit(scene,floor,d.id,d.strip,d.id === 'last-leaf' && sail(visit).patched);
      }
      const low = !!kit && d?.id === 'paper-bird' && belowRace(hero.pos);
      if (low && !rescue) tell(returnWay(hero.pos,hero.umbrella));
      if (!low && rescue && kit && d?.id === 'paper-bird') tell('Rematch at '+landmark(d.meeting.name)+'.');
      rescue = low;
      if (d && act?.kind === 'round') {
        const a = actors.get(d.id);
        kit?.move(dt,!!act.step,a?.ready && act.step && !act.alone ? a.live.pos : undefined,rescue);
      }
    }
    function tell(text: string): void {
      if (!line.file.quiet) mmo.note({ type:'say',text });
    }
    function offers(d: Duty | null, free: boolean): void {
      const list: Offer[] = [], p = hero.pos, radio = nearSet;
      if (radio && atCounter(p,radio)) list.push({
        id:'wire-handset', at:radio.at, reach:.88, waits:2, shut:false,
        word:line.file.on ? 'Read Street Wire' : 'Street Wire · city characters',
        press() { if (available() && atCounter(hero.pos,radio)) o.menu(shut => page(shut,radio.name)); },
      });
      const actor = d ? actors.get(d.id) : undefined;
      const h = d && free ? line.hand(d,actor) : undefined;
      if (d && h && atWork(p,h.at)) list.push({
        id:'wire-hand', at:h.at, reach:1.95, word:h.word, shut:false, waits:1.8,
        press() {
          const shift = present(h.id);
          if (!available() || shift?.key !== d.key || !free || !atWork(hero.pos,h.at)) return;
          const message = line.act(d,actor,hero.pos,h);
          if (!message) return;
          if (h.id === 'small-hours') street.turns?.(h.at,1.6);
          if (h.id === 'last-leaf' && h.step === 1) {
            seat = true; sits(o,{ at:floor.nearest(h.at,.8) ?? h.at, facing:0, up:.43 });
          }
          tell(message);
          next = 0;
        },
      });
      // Leave the dial and the active work free even when the mender comes to inspect them.
      if (!list.length && (!radio || gap(p,radio.radio) > .83)) {
        for (const [id,a] of actors) {
          if (gap(p,a.live.pos)>2 || closed(visit,a.on) || (line.caller === id && h && atWork(p,h.at))) continue;
          if (Math.abs(a.live.pos.y-p.y)>1.25 || !floor.lineClear(p,a.live.pos)) continue;
          list.push({ id:'wire-speak-'+id, at:a.live.pos, reach:1.7, word:'Talk to '+regulars[id].name, shut:false, waits:3,
            press() {
              const who = present(id);
              if (!who || !available() || gap(hero.pos,a.live.pos)>1.85) return;
              o.menu(shut => personPage(desk(shut),who,true));
            } });
        }
      }
      o.offers(list);
    }

    return {
      early() { if (!district) scan(); },
      tick(dt) {
        if (seat && !o.played) seat = false;
        const inspect = (next -= dt) <= 0;
        if (inspect) scan();
        const active = line.caller, d = active ? duty(visit,active,wet) : null;
        // Recheck the one live request each tick. A grab can change the next handle before the
        // next ordinary walk is due. All the unrequested shifts are only sampled by scan().
        const chosen = active ? actors.get(active) : undefined;
        if (active && chosen && d?.key !== chosen.work.key) { update(active,d); next = 0; }
        const a = active ? actors.get(active) : undefined;
        const free = !blank() && !o.played && !(o.busy && o.step < 3) && (!o.fight.fighting || !!d?.event)
          && (!street.event || street.event === 'shower' || street.event === d?.event?.id);
        for (const [id,body] of actors) {
          if (seat && id === 'last-leaf') continue;
          body.tick(dt,o.clock.now,hero.pos,line.request,!!o.film || (active === id && !free));
        }
        line.advance(dt,d,a,hero.pos,free,Math.hypot(hero.vel.x,hero.vel.z));
        // Only a requested hand announces its arrival, once per real handoff. A quiet line
        // keeps the physical prompt available at the station.
        const end = line.request;
        if (!end || !d || line.alone) signal = '';
        else if (free && a?.ready && available() && (!d.event || line.helping)) {
          const phase = d.key + '/' + (end.kind === 'round' ? end.step : 'public');
          const at = line.next(d) ?? d.meeting;
          if (phase !== signal) {
            const action = line.hand(d,a)?.word ?? 'In place';
            tell(regulars[d.id].name + ' · ' + action + ' at ' + landmark(at.name));
          }
          signal = phase;
        }
        if (line.turn) {
          if (blank()) line.clearTurn();
          else line.checkTurn(hero.pos,present(line.turn.id),inspect);
        }
        const pin = available() ? line.turn : undefined;
        if (pin !== shownPin) { mmo.pin('wire',pin ? [markOf(pin)] : []); shownPin = pin; }
        showKit(d,dt,free);
        if (available()) offers(d,free);
        else o.offers([]);
      },
      end() {
        live = false; unplug(); line.lift(); receiver.end(); kit?.end(); mmo.pin('wire',[]);
        if (typeof window !== 'undefined') window.removeEventListener('keydown',call);
        for (const a of actors.values()) a.end();
        actors.clear();
      },
    };
  },
} satisfies Part;
