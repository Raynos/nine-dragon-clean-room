import cityHours from '../../../story/city-hours.json';
import type { Quest } from '../../mmo/state';
import type { Offer, Zone } from '../open';
import { settle, type Life, type Ticket } from '../neighbourhood/work';
import { handle, influence, leftover, rescue, status, work, type Extra } from './ledger';
import { orders } from './orders';
import { sign } from './say';
import { point, sites, type Site } from './sites';
import { lines, type Goods, type Line } from './timetable';

const area: Record<Goods, string> = {
  breakfast: 'Station Road', bedding: 'Rope Street', light: 'White Wards', materials: 'Sparrow Town', wind: 'Engine Row',
};
const addresses = Object.fromEntries(Object.entries(sites).map(([k,v]) => [k, point(v)])) as Record<Site, ReturnType<typeof point>>;

export function counters(o: Zone, life: Life) {
  const { mmo, visit, game } = o;
  let active = true, near: Offer[] = [], refresh = 0, oldLog = '';
  const now = () => visit.city.clock.now;
  const can = (site: Site) => active && o.calm && game.hero.grounded && o.near(addresses[site], 2.18);
  const tell = (text: string) => mmo.note({ type: 'say', text });
  function pay(r: Line): void {
    const job = orders[r.id];
    if (!o.calm || !life.read(job.id)?.pending) return;
    if (settle(life, job, kind => o.haul.gives(visit.earner.errand(kind), job.name, job.id))) o.soon();
  }
  function act(r: Line, site: Site, t: Ticket, index: number): void {
    if (!can(site) || (t.started && t.at !== site)) return;
    const done = handle(life, r, t, index, now());
    if (!done?.changed) return;
    const sound = r.id === 'materials' && t.step === 'ring' ? 'table_tap' :
      r.id === 'materials' && t.step === 'check' ? 'hit_metal' : 'quest_step';
    game.sound(sound, addresses[site]);
    pay(r);
    const result = life.read(t.id)?.result;
    if (result && mmo.followed === t.id) mmo.follows?.(null);
    tell(done.reply);
    o.soon(); collect();
  }
  function rest(r: Line, item: Extra) {
    if (!can(item.at) || !rescue(life, r, item, now(), visit.quests.done(cityHours.bothHands))) return;
    tell(item.read);
    game.sound('quest_step', addresses[item.at]); o.soon();
    if (life.read(item.id)?.result && mmo.followed === item.id) mmo.follows?.(null);
    collect();
  }
  function local(r: Line, site: Site, t: Ticket | null, more: Extra | undefined): Offer {
    const job = orders[r.id], at = addresses[site];
    const here = !!t?.started && t.at === site, answer = here || (t && !t.started);
    const q = status(life, r, now()), waiting = here && q.left > 0, extra = more?.at === site ? more : undefined;
    // Two successive orders can have the same destination. Change the ticket on
    // arrival even then, without replacing a hold button on every clock tick.
    const id = [job.id, site, t?.occurrence, t?.step, waiting, extra?.id, q.done, q.transit].join('/');
    const word = waiting ? 'Wait for Kam' : here ? t.word : extra?.word ?? (answer ? t!.word : job.name);
    const direct = here && t.direct && !waiting;
    return {
      id, at, word, reach: 2, waits: 6, hold: direct ? t.hold : undefined,
      press() {
        if (!can(site)) return;
        if (direct) return act(r, site, t, 0);
        if (waiting) return tell('Kam is coming from the travel post. The runner has to reach the pennant.');
        const stop = job.stops[site], note = sign(r, site, q.done, influence(visit, life));
        const statusLine = q.transit ? 'Stamped and out for delivery. The next load is due in about ' +
          Math.max(1, Math.ceil((q.arrives - now()) / 60)) + ' min.' : q.done && !t ? 'Another order comes with the next shift.' : undefined;
        o.menu(shut => ({
          id, title: job.name, back: shut,
          rows: () => [
            ...(stop && t && !t.started ? [{ text: stop }] : []),
            ...(note && !here ? [{ text: note }] : []),
            ...(statusLine ? [{ text: statusLine }] : []),
            ...(extra ? [{ text: extra.hint }, { act: extra.word, do: () => { shut(); rest(r, extra); } }] : []),
            ...(t?.started ? [{ text: t.hint }] : []),
            ...(answer ? t!.acts.map((a,index) => ({ act: a.label, note: a.note, do: () => { shut(); act(r, site, t!, index); } })) : []),
            { act: 'Leave it here', do: shut },
          ],
        }));
      },
    };
  }
  function collect(): void {
    const log: Quest[] = [], next: Offer[] = [], clock = now();
    for (const r of lines) {
      pay(r);
      const job = orders[r.id], t = work(life,r,clock), extra = leftover(life,r,clock,visit.quests.done(cityHours.bothHands));
      const places = Object.keys(job.stops) as Site[];
      if (t?.started) {
        const site = t.at as Site;
        log.push({ id: t.id, name: job.name, kind: 'side', state: 'running', away: true, area: area[r.id],
          lines: [{ text: t.hint }], at: addresses[site] });
        if (!places.includes(site)) places.push(site);
      }
      if (extra?.at === 'school') {
        log.push({ id: extra.id, name: 'The empty spool', kind: 'side', state: 'running', away: true, area: 'The Well',
          lines: [{ text: extra.hint }], at: addresses.school });
        places.push('school');
      }
      for (const site of places) {
        if (!o.near(addresses[site], 7)) continue;
        const item = local(r, site, t, extra);
        next.push(near.find(old => old.id === item.id) ?? item);
      }
    }
    const text = JSON.stringify(log);
    if (text !== oldLog) { oldLog = text; mmo.log('supply', log); }
    if (next.length !== near.length || next.some((item, i) => near[i] !== item)) { near = next; o.offers(next); }
    refresh = .36;
  }
  collect();
  return {
    tick(dt: number) { refresh -= dt; if (refresh <= 0) collect(); },
    stop() { active = false; mmo.log('supply', []); o.offers([]); },
  };
}
